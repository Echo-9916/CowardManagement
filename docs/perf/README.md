# 性能测试说明

Apifox 负责接口功能、场景和回归；JMeter 负责只读与用户侧写入的性能边界。当前性能资产只保留隔离登录、带断言的计划及其结果。

- 用户只读计划：[crowdfunding-readonly.jmx](jmeter/crowdfunding-readonly.jmx)
- 管理端只读计划：[crowdfunding-admin.jmx](jmeter/crowdfunding-admin.jmx)
- 用户写接口计划：[crowdfunding-write.jmx](jmeter/crowdfunding-write.jmx)
- 执行说明与命令：[impl.md](impl.md)
- 写接口夹具：[sql/perf-fixture.sql](sql/perf-fixture.sql)，清理：[sql/perf-cleanup.sql](sql/perf-cleanup.sql)，校验：[sql/perf-verify.sql](sql/perf-verify.sql)

## 一、测试口径

| 项 | 约定 |
|---|---|
| 计划拆分 | 用户接口用 `crowdfunding-readonly.jmx`，管理端接口用 `crowdfunding-admin.jmx`，各自生成 HTML |
| 管理员并发 | **固定 1 线程**，系统中只有一位管理员 |
| 用户并发 | 200 / 500 / 1,000 线程阶梯 |
| 测量隔离 | `setUp ThreadGroup` 先登录并写会话池，测量阶段不含 BCrypt |
| 断言 | HTTP 200/201、业务 code、data 非空；写接口额外校验返回字段 |
| 只读时长 | 每档 60 秒，ramp 15 秒 |
| 写接口 | 签约 20–800 线程 × 10 单/线程；发布 20–100 线程 × 1 单/线程 |
| 数据校验 | 每轮签约后校验 `COUNT(*) = SUM(amount) = CURRENT_AMOUNT` |

## 二、只读接口边界（用户端与管理端分开）

用户端与管理端使用两份独立计划：`crowdfunding-readonly.jmx` 只含用户读接口，`crowdfunding-admin.jmx` 只含管理端读接口。两份报告各自生成 HTML，不再把管理端指标混进用户图表。

### 2.1 用户端读接口

用户端 200 / 500 / 1,000 线程，每档 60 秒：

| 用户线程 | 请求数 | RPS | 平均 | P95 | P99 | 错误 |
|---:|---:|---:|---:|---:|---:|---:|
| 200 | 162,685 | 2,491.4 | 64.9 ms | 293 ms | 375 ms | 0 |
| 500 | 175,741 | 2,694.2 | 150.1 ms | 417 ms | 526 ms | 1 |
| 1,000 | 168,999 | 2,554.6 | 312.5 ms | 562 ms | 601 ms | 0 |

关键用户接口 P95：

| 接口 | 200 线程 | 500 线程 | 1,000 线程 |
|---|---:|---:|---:|
| 大厅默认 | 310 ms | 430 ms | 581 ms |
| 融资统计 | 95 ms | 391 ms | 541 ms |
| 项目详情 | 89 ms | 385 ms | 537 ms |
| 我的合同 | 187 ms | 405 ms | 567 ms |

结论：

- 200 → 500 线程吞吐只增加约 8%，500 → 1,000 线程反而下降约 5%，吞吐在 500 线程进入平台期。
- P95 从 293 ms 升到 562 ms，1,000 线程超过 500 ms 阈值，只读边界约在 500 线程。
- 500 线程的 1 个失败是压测机本地 `BindException`，不是服务端 5xx；其余档 0 错误。

### 2.2 管理端读接口（单独 1 线程）

管理端计划固定 1 线程，运行 60 秒，不与用户接口混在同一份报告：

| 指标 | 结果 |
|---|---|
| 请求数 | 18,307 |
| RPS | 303.8 |
| 平均 | 3.1 ms |
| P95 / P99 | 8 ms / 9 ms |
| 工作台概览 P95 | 10 ms |
| 错误 | 0 |

结论：管理员单独运行时管理端查询很快；之前把管理端与用户端合在一张报告里，会让 Total 和管理端曲线被对方的并发量带偏，因此现在分别采集、分别出图。结果：`docs/perf/results/split/html-admin-read/`。

### 2.3 30 分钟长稳（500 用户线程，单独运行）

在 500 个用户线程下单独运行 1,800 秒，不混入管理端接口：

| 指标 | 结果 |
|---|---|
| 请求数 | 4,910,520 |
| RPS | 2,722.3 |
| 平均 | 180.1 ms |
| P95 / P99 | 253 ms / 296 ms |
| 错误 | 3（`java.net.BindException`，压测机本地端口耗尽） |
| 错误率 | 0.00006% |

按 5 分钟切分，P95 曲线在预热后保持平稳，最后阶段没有继续上抬，RPS 保持在 2,600–2,800，**30 分钟内没有持续劣化，也没有内存或连接泄漏迹象**。3 个失败样本是压测机本地 `BindException`，不是服务端 5xx。

结果：`docs/perf/results/soak/html-split-user-500/`。

## 三、用户侧写接口边界

### 3.1 签约

测试项目 `9001`：目标 9,000 万、单人限额 10 万，`PERF-SIGN-基准项目`，由夹具创建。每个线程登录 `lin@backer.com`，每单 100 元。

| 签约线程 | 签约数 | 签约 RPS | 平均 | P95 | P99 | 错误 |
|---:|---:|---:|---:|---:|---:|---:|
| 20 | 200 | 20.9 | 10.9 ms | 14 ms | 89 ms | 0 |
| 50 | 500 | 50.8 | 8.8 ms | 12 ms | 16 ms | 0 |
| 100 | 1,000 | 100.6 | 8.1 ms | 10 ms | 12 ms | 0 |
| 200 | 2,000 | 200.8 | 7.5 ms | 10 ms | 12 ms | 0 |
| 400 | 4,000 | 400.8 | 10.1 ms | 17 ms | 27 ms | 0 |
| **800** | **8,000** | **539.0** | **448.4 ms** | **787 ms** | **827 ms** | **0** |

结论：

- 20–400 线程签约吞吐近似线性增长，单笔 P95 稳定在 10–17 ms，Oracle 行锁没有形成明显排队。
- 400 → 800 线程，吞吐只增加 34%，P95 从 17 ms 升到 787 ms，**签约边界在 400–800 线程之间**。
- 每轮结束后 `COUNT(*) = SUM(SUPPORT_AMOUNT) = CROWD_PROJECT.CURRENT_AMOUNT`，未出现丢失更新。

### 3.2 发布

| 发布线程 | 发布数 | 平均 | P95 | P99 | 错误 |
|---:|---:|---:|---:|---:|---:|
| 20 | 20 | 16.8 ms | 21 ms | 91 ms | 0 |
| 50 | 50 | 11.5 ms | 14 ms | 15 ms | 0 |
| 100 | 100 | 11.6 ms | 16 ms | 22 ms | 0 |

发布是插入 + 写日志，100 并发内 P95 仍为 16 ms，未出现边界；继续加压会快速增加待审核项目，需先扩充夹具与清理策略。

### 3.3 管理端不参与写入压测

管理端接口已在 2.2 用独立 1 线程计划单独测试，不放进签约/发布报告。这样写入报告只包含用户签约和发布曲线，管理端报告只包含管理端曲线，避免两类接口混在一张图里造成 Total 和曲线偏差。

## 四、验收阈值

| 指标 | 只读接口 | 写入接口 |
|---|---|---|
| P95 | ≤ 500 ms | ≤ 1000 ms |
| 错误率 | ≤ 1% | ≤ 1% |
| 2xx 比例 | ≥ 99% | ≥ 99% |
| 数据一致性 | — | 合同数 × 单笔金额 = CURRENT_AMOUNT |

## 五、运行与清理

写接口必须先建夹具、跑完校验、再清理：

```powershell
# 夹具
docker exec -i oracle-dev bash -lc "export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus -S user_coward/coward123@//localhost:1521/FREEPDB1 @/dev/stdin" < docs/perf/sql/perf-fixture.sql

# 签约：800 线程 × 10 单
"C:/Users/admin/Application/apache-jmeter-5.5/apache-jmeter-5.5/bin/jmeter" -n `
  -t docs/perf/jmeter/crowdfunding-write.jmx `
  -JsignThreads=800 -JsignLoops=10 -JpublishThreads=1 -JpublishLoops=0 `
  -JsetupThreads=800 -JadminLoops=20 -JsignRamp=10 `
  -JsessionDir="$env:TEMP\jm-write" `
  -l docs/perf/results/write/split-sign-800.jtl

# 校验
docker exec -i oracle-dev bash -lc "export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus -S user_coward/coward123@//localhost:1521/FREEPDB1 @/dev/stdin" < docs/perf/sql/perf-verify.sql

# 清理
docker exec -i oracle-dev bash -lc "export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus -S user_coward/coward123@//localhost:1521/FREEPDB1 @/dev/stdin" < docs/perf/sql/perf-cleanup.sql
```

`perf-cleanup.sql` 结束时会输出 `residual_projects / residual_contracts / residual_logs`，三列都应为 0；它只清性能夹具和 `PERF-PUB-*` 项目，不会回滚 Apifox 写流程套件造成的用户、项目状态和日志变化。已实测：建夹具 → 2 线程签约 + 1 个发布 → cleanup，三列 residual 均为 0，`CROWD_PROJECT` 回到 34、`FUNDING_CONTRACT` 回到 2407。跑过写流程套件后，用 `backend/db/reset_demo.sql` 做完整恢复（内部依次执行 `crebas → plsql → demo_projects → verify`，最后一条 `EXIT` 保证 SQL*Plus 自动退出）；该脚本也已按文档命令实测通过。

只读阶梯：

```powershell
"C:/Users/admin/Application/apache-jmeter-5.5/apache-jmeter-5.5/bin/jmeter" -n `
  -t docs/perf/jmeter/crowdfunding-readonly.jmx `
  -Jthreads=500 -Jramp=15 -Jduration=60 -Jloops=-1 `
  -JsessionDir="$env:TEMP\jm-read" `
  -l docs/perf/results/split/read-user-500.jtl
```

结果文件：`results/split/read-user-*.jtl`、`results/split/admin-read.jtl`、`results/write/split-sign-*.jtl`、`results/write/split-publish-*.jtl`、`results/soak/html-split-user-500/`。

## 六、结果解读

- 管理端与用户端分计划采集：管理端固定 1 线程单独出图，用户端只含用户接口，两边的 Total、P95 和曲线不能混合比较。
- 只读边界在 500 线程左右；签约边界在 400–800 线程之间；发布在 100 并发内未饱和。
- 写入压测会改变演示库，必须用 `perf-fixture.sql` / `perf-cleanup.sql` 或完整重建脚本恢复。
- 数字来自本机单 JVM + Docker Oracle + 同机 JMeter，不能直接外推为生产容量。

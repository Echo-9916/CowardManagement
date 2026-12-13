# JMeter 只读压测实施方案

> 计划文件：[crowdfunding-readonly.jmx](jmeter/crowdfunding-readonly.jmx)
>
> 执行顺序固定为：**先修隔离与断言 → 再补齐覆盖 → 最后拉长时间与阶梯加压**。前一步不通过，不进入下一步。

## 〇、前置条件

- 后端已在 `8080` 启动，Oracle 容器与演示数据可用：

```powershell
Invoke-RestMethod http://localhost:8080/api/health | ConvertTo-Json -Depth 4
# data.db = UP, data.projectCount = 34
```

- 使用 JMeter 5.5 + Java 21 运行。执行脚本为 [run-jmeter.ps1](run-jmeter.ps1)，默认路径：

```powershell
$JmeterHome = 'C:\Users\admin\Application\apache-jmeter-5.5\apache-jmeter-5.5'
$JavaHome   = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot'
```

机器路径不同时，运行脚本加 `-JmeterHome` / `-JavaHome` 覆盖。

- 压测期间不要同时跑 Apifox 套件或前端自动化，避免把其他请求计入延迟。

## 一、为什么要按这个顺序

只有 5 个用户请求、2 个管理请求且没有响应断言的计划，登录混在测量循环里，得到的“0 错误”只代表网络层没有失败：401、403、404、500 都会被当成成功；登录的 BCrypt 开销也会混进读接口延迟。覆盖不足时，最先到拐点的可能是未被覆盖的统计/筛选 SQL，而不是大厅。

因此：

1. 先让结果可信：登录预热与测量隔离、每个样本带 HTTP/业务/数据断言。
2. 再让覆盖完整：补管理端和筛选、统计接口。
3. 最后才谈容量：用固定时长和阶梯并发压出延迟拐点与吞吐平台期。

## 二、阶段一：隔离与断言

### 2.1 隔离方式

- **用户接口和管理端接口分成两份计划**：`crowdfunding-readonly.jmx` 只含用户端读接口，`crowdfunding-admin.jmx` 只含管理员读接口。两份计划各自生成 HTML，图表不再混入对方的指标。
- 用户计划用 `lin@backer.com`、管理员计划用 `zhoumin@admin.com`，分别在 `setUp ThreadGroup` 登录并写会话池；主线程组通过 CSV 读取会话，测量阶段不含 BCrypt。
- 管理员计划固定 1 线程（系统中只有一位管理员）；用户计划按 200/500/1,000 线程放大。
- 只读接口，不创建项目、合同、分类，可反复运行。
- 每次运行前清空 `sessionDir`，避免旧会话累积。

### 2.2 断言口径

每个线程组挂三条线程组级断言，任一失败都计入 `Err`：

| 断言          | 实现                                           | 拦截的问题             |
| ------------- | ---------------------------------------------- | ---------------------- |
| HTTP 200      | `ResponseAssertion`                          | 401/403/404/500        |
| 业务 code 200 | `JMESPathAssertion`，`code`                | 统一响应体里的业务失败 |
| data 非空     | `JMESPathAssertion`，表达式 `data != null` | 成功状态但返回空数据   |

登录预热组额外用 BeanShell 断言检查 `session != NOT_FOUND`，防止提取失败后带着空 Cookie 跑完全程。

> 自检方法：临时把 `合同详情` 路径改成 `/api/contracts/9999`，应出现 1 个失败样本；恢复后再进入正式采集。

### 2.3 启动命令

所有命令在仓库根目录的 **Windows PowerShell** 中执行。统一入口是 [run-jmeter.ps1](run-jmeter.ps1)，它负责设置 `JAVA_HOME`、`HEAP`、清理会话池、选择输出目录，并在轮数模式下检查失败样本数。

| `-Phase`    | 用户/管理线程                         | 轮数或时长                      | 输出                                   |
| ------------- | ------------------------------------- | ------------------------------- | -------------------------------------- |
| `smoke`     | 2 / 1                                 | 1 轮                            | `results/jmeter-smoke.jtl`           |
| `baseline`  | 20 / 1                                | 5 轮                            | `results/jmeter-baseline.jtl`        |
| `coverage`  | 20 / 1                                | 10 轮                           | `results/jmeter-coverage.jtl` + HTML |
| `stage`     | `-Threads` / 1                     | `-Duration`，默认 300 秒      | `results/stress/stage-N.jtl` + HTML  |
| `staircase` | `-Stages`，默认 50/100/200/500/1000 | 每档 `-Duration`，默认 300 秒 | 每档独立 JTL + HTML                    |
| `soak`      | 500 / —                               | `-Duration`，默认 1800 秒     | `results/soak/split-user-500.jtl` + HTML |

```powershell
# 1) 冒烟：2 用户 + 1 管理员，1 轮，确认断言与登录预热都通
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 -Phase smoke
```

冒烟应看到约 40 个样本、`Err: 0`、`failed samples=0`。若失败样本大于 0，脚本会直接抛错，不要继续加压。

```powershell
# 2) 可信基线：20 用户 + 10 管理员，5 轮
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 -Phase baseline
```

本机实测：1,880 样本、`Err: 0`。RPS 受 JVM 启动与预热影响（约 190–340 req/s），该基线只用于确认链路健康，不作为容量结论。

## 三、阶段二：补齐管理端与筛选/统计接口

计划已从 7 个请求扩到 24 个，每轮迭代覆盖：

**用户端 13 个**

- 大厅：默认、关键词、分类、金额区间、成功率区间、最新排序、最近 30 天
- 项目详情
- 融资统计：默认、按分类、按金额
- 我的合同、合同详情

**管理端 11 个**

- 工作台概览
- 审核列表：默认、待审核、已驳回、关键词
- 管理端项目详情、分类列表
- 平台统计（`range=12`）
- 操作日志：默认、模块/结果/时间筛选、关键词

这些请求覆盖了 `PROJECT` 多条件筛选、`STATS` 聚合、`ADMIN_STATS` 聚合和 `OPERATION_LOG` 多条件查询，都是比大厅更重的 SQL。

```powershell
# 覆盖回归：20 用户 + 10 管理员，10 轮，输出 HTML
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 -Phase coverage
```

验收：`Err: 0`；在 HTML 报告里按 label 看 P95，重点比较 `融资统计`、`统计按分类`、`平台统计`、`操作日志筛选` 与 `大厅默认` 的差距。

本机实测：3,730 样本、`Err: 0`，HTML 报告已生成。RPS 同样受 JVM 启动影响，不作为容量结论。

## 四、阶段三：拉长时间与阶梯加压

### 4.1 固定时长模式

覆盖和基线用轮数控制；找拐点改用**固定时长**，避免“轮数不同导致 RPS 不可比”。脚本在 `stage` / `soak` / `staircase` 模式下自动设置 `loops=-1`：

- `-Duration 300`：每档跑 300 秒；
- `-Ramp 60`：60 秒线性加压，避免瞬时冲击；
- `-Threads` / `-AdminThreads`：用户端阶梯变量，管理端默认 1（系统只有一位管理员）；
- `-WarmupRamp 10`：登录预热线程组的加压时间，避免大线程数瞬时打满 BCrypt。

### 4.2 阶梯命令

```powershell
# 50 → 100 → 200 → 500 → 1000，每档 300 秒、ramp 60 秒
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 `
  -Phase staircase -Stages 50,100,200,500,1000 -Duration 300
```

只跑单档时：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 `
  -Phase stage -Threads 500 -Duration 300
```

每档 5 分钟；五个档位约 25 分钟。若 1,000 线程仍无错误且 RPS 未平台，继续加 2,000、5,000，但先确认 JMeter 自身 CPU 未饱和。

管理端接口单独跑 1 线程，不与用户图表合并：

```powershell
"C:/Users/admin/Application/apache-jmeter-5.5/apache-jmeter-5.5/bin/jmeter" -n `
  -t docs/perf/jmeter/crowdfunding-admin.jmx `
  -JadminThreads=1 -Jramp=1 -Jduration=60 -Jloops=-1 `
  -JsessionDir="$env:TEMP\jm-admin" `
  -l docs/perf/results/split/admin-read.jtl `
  -e -o docs/perf/results/split/html-admin-read
```

### 4.3 长稳压测

阶梯找到疑似拐点后，在拐点前一档跑 30 分钟，区分“短时抖动”和“持续劣化”：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/perf/run-jmeter.ps1 `
  -Phase soak -Threads 500 -Duration 1800
```

本机结果：4,910,520 个请求、2,722 RPS、P95 253 ms、P99 296 ms，3 次压测机本地 `BindException`；5 分钟窗口曲线后段平稳，未持续劣化。

### 4.4 拐点判定

满足任意一条即记为拐点，并保留该档报告：

1. **延迟拐点**：只读 P95 首次超过 500 ms，写入超过 1,000 ms。
2. **吞吐平台期**：相邻两档 RPS 增幅都低于 10%，同时并发仍在增加。
3. **错误拐点**：`Err > 1%`，或断言失败开始出现。
4. **工具瓶颈**：JMeter 进程 CPU 持续 > 80%、GC 频繁，或 JTL 出现大量非服务端错误；此时结论只能说明“压测机到极限”，不能说明后端容量。

### 4.5 用户侧写入边界

只读计划不能代表写入容量。写接口单独用 [crowdfunding-write.jmx](jmeter/crowdfunding-write.jmx)：

- 签约：夹具项目 `9001`，每线程每轮 100 元；线程数 20 → 800，每线程 10 单。
- 发布：线程数 20 → 100，每线程 1 单；标题前缀 `PERF-PUB-`，测试后清理。
- 管理员线程固定 1，与写入同时运行，观察单管理员延迟。

```powershell
# 1) 建夹具
docker exec -i oracle-dev bash -lc "export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus -S user_coward/coward123@//localhost:1521/FREEPDB1 @/dev/stdin" < docs/perf/sql/perf-fixture.sql

# 2) 签约：800 线程 × 10 单
"C:/Users/admin/Application/apache-jmeter-5.5/apache-jmeter-5.5/bin/jmeter" -n `
  -t docs/perf/jmeter/crowdfunding-write.jmx `
  -JsignThreads=800 -JsignLoops=10 -JpublishThreads=1 -JpublishLoops=0 `
  -JsetupThreads=800 -JadminLoops=20 -JsignRamp=10 `
  -JsessionDir="$env:TEMP\jm-write" `
  -l docs/perf/results/write/split-sign-800.jtl

# 3) 一致性校验
docker exec -i oracle-dev bash -lc "export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus -S user_coward/coward123@//localhost:1521/FREEPDB1 @/dev/stdin" < docs/perf/sql/perf-verify.sql

# 4) 清理
docker exec -i oracle-dev bash -lc "export NLS_LANG=AMERICAN_AMERICA.AL32UTF8; sqlplus -S user_coward/coward123@//localhost:1521/FREEPDB1 @/dev/stdin" < docs/perf/sql/perf-cleanup.sql
```

`perf-cleanup.sql` 会输出三个 residual 列，必须全部为 0；它只清性能夹具。跑过 Apifox 写流程套件后，用 `backend/db/reset_demo.sql` 做完整恢复。

实测边界：签约 400 线程内 P95 10–17 ms，800 线程 P95 787 ms、吞吐只增加 34%，边界在 400–800；发布 100 并发内 P95 16 ms，未饱和；管理端另用 1 线程计划单独测试，P95 8 ms。

## 五、指标口径与结果解读

- `Err` 包含网络错误、HTTP 非 200、业务 `code != 200`、`data` 为空；不再只看 HTTP 连接是否成功。
- 登录样本只出现在 `setUp ThreadGroup`，分析读接口延迟时应按 label 过滤掉 `登录 lin@backer.com` / `登录 zhoumin@admin.com`。
- 阶梯各档必须保持相同的 `duration` 和 `ramp`，否则 RPS 不可横向比较。
- 管理端固定 1 线程（系统中只有一位管理员）；如果管理端 P95 随用户流量上升，说明单运营人员已被用户负载拖慢。
- 本机为单 JVM + Docker Oracle + 回环网络，绝对 RPS 不能外推为生产容量；只看同一环境下的相对变化。
- 每轮 24 个请求的采集口径与早期 7 请求脚本不同，两批结果不能逐行对比。

## 六、输出文件

| 文件                                                         | 内容           |
| ------------------------------------------------------------ | -------------- |
| `results/jmeter-smoke.jtl`                                 | 阶段一冒烟     |
| `results/jmeter-baseline.jtl`                              | 阶段一可信基线 |
| `results/jmeter-coverage.jtl` / `jmeter-coverage-html/`  | 阶段二覆盖回归 |
| `results/stress/stage-<threads>.jtl` / `html-<threads>/` | 阶段三各档阶梯 |
| `results/soak/split-user-500.jtl` / `html-split-user-500/` | 长稳压测 |

会话池文件写入 `results/sessions/`，每次运行前删除；不要提交到仓库。

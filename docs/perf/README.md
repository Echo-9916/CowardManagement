# 性能测试说明

Apifox 负责接口功能、场景和回归；性能测试单独执行，避免把功能断言和压测混在一起。当前仓库提供一个无第三方依赖的只读压测脚本，并用它得到本地基线。

## 一、测试目标

| 场景 | 目标 |
|---|---|
| 项目大厅 / 项目详情 | 验证公开读接口在并发下的响应和错误率 |
| 融资统计 | 验证统计聚合的开销 |
| 我的合同 | 验证登录态下个人合同查询 |
| 管理工作台 / 操作日志 | 验证管理端只读接口 |
| 登录 | BCrypt 校验是 CPU 密集点，单独压测 |
| 合同签署 | 验证 Oracle 行锁和 `CURRENT_AMOUNT` 累加，需独立测试数据 |
| 管理员审核 | 有状态变更，不适合反复压同一项目，建议只做小并发验证 |

## 二、只读基线

执行：

```bash
node docs/perf/readonly-load.mjs
```

可用环境变量：

```bash
BASE_URL=http://localhost:8080 \
CONCURRENCY=20 \
ITERATIONS=10 \
node docs/perf/readonly-load.mjs
```

脚本会：

1. 分别登录普通用户和管理员。
2. 对 6 个只读接口各发 `CONCURRENCY × ITERATIONS` 个请求。
3. 输出平均、P50、P95、P99、RPS、错误率和状态码分布。
4. 将结果写入 `docs/perf/results/`。

本地一次基线结果见 [baseline-readonly.json](results/baseline-readonly.json)：

| 接口 | 请求数 | 平均 | P95 | P99 | RPS | 错误 |
|---|---:|---:|---:|---:|---:|---:|
| 项目大厅 | 200 | 15.4 ms | 27.7 ms | 33.7 ms | 1154.0 | 0 |
| 项目详情 | 200 | 9.3 ms | 19.9 ms | 22.4 ms | 1984.5 | 0 |
| 融资统计 | 200 | 13.4 ms | 17.8 ms | 19.2 ms | 1388.5 | 0 |
| 我的合同 | 200 | 9.7 ms | 12.3 ms | 14.1 ms | 1976.9 | 0 |
| 管理工作台 | 200 | 23.2 ms | 36.6 ms | 39.9 ms | 816.0 | 0 |
| 操作日志 | 200 | 10.8 ms | 15.9 ms | 18.5 ms | 1719.8 | 0 |

环境：本机 Spring Boot + Oracle Docker，单实例，20 并发 × 10 轮；这是开发基线，不是生产容量结论。

## 三、建议验收阈值

| 指标 | 只读接口 | 写入接口 |
|---|---|---|
| P95 | ≤ 500 ms | ≤ 1000 ms |
| 错误率 | ≤ 1% | ≤ 1% |
| 2xx 比例 | ≥ 99% | ≥ 99% |
| 数据库 | 无持续锁等待、连接池不耗尽 | 观察行锁等待 |

脚本默认在错误率 > 1% 或 P95 > 500 ms 时返回非 0。

## 四、JMeter 对应配置

已提供可直接打开的 [crowdfunding-readonly.jmx](jmeter/crowdfunding-readonly.jmx)：

```bash
jmeter -n -t perf/jmeter/crowdfunding-readonly.jmx \
  -l perf/results/jmeter-readonly.jtl \
  -e -o perf/results/jmeter-html
```

JMeter 5.5 已配置，使用 Java 21 运行；最近一次执行 1,030 个请求、0 错误、约 206.7 req/s。计划结构如下：

- 线程组「用户读接口」：20 threads，ramp-up 5s，loop 10。
- 登录响应通过正则提取 `JSESSIONID`，后续请求显式带 `Cookie` 头（避免 Cookie Manager 在不同线程组下的作用域问题）。
- HTTP Request Defaults：`localhost` / `8080`。
- HTTP Header Manager：`Content-Type: application/json`。
- 请求顺序：
  1. `POST /api/auth/login`（`lin@backer.com` / `123456`）
  2. `GET /api/projects`
  3. `GET /api/projects/1`
  4. `GET /api/stats/summary`
  5. `GET /api/contracts`
- 线程组「管理读接口」：10 threads，先登录 `zhoumin@admin.com`，再请求 `/api/admin/workbench/overview`、`/api/admin/logs`。
- 监听器：Aggregate Report、Summary Report；正式报告用 HTML dashboard。
- 断言：HTTP 200、`$.code == 200`、`$.data` 存在。

脚本和 JMeter 使用同一批 URL、账号和阈值，结果可横向对照。
JMeter 本次结果（20 用户线程 × 10 轮 + 10 管理线程 × 10 轮）：

| 接口 | 样本数 | 平均 | P95 | P99 | 错误 |
|---|---:|---:|---:|---:|---:|
| 登录 林知远 | 20 | 54.1 ms | 74 ms | 74 ms | 0 |
| 登录 周敏 | 10 | 55.7 ms | 74 ms | 74 ms | 0 |
| 项目大厅 | 200 | 4.8 ms | 7 ms | 9 ms | 0 |
| 项目详情 | 200 | 2.0 ms | 3 ms | 5 ms | 0 |
| 融资统计 | 200 | 4.4 ms | 6 ms | 7 ms | 0 |
| 我的合同 | 200 | 4.1 ms | 6 ms | 8 ms | 0 |
| 管理工作台 | 100 | 10.2 ms | 13 ms | 39 ms | 0 |
| 操作日志 | 100 | 4.6 ms | 7 ms | 8 ms | 0 |

HTML 报告：`docs/perf/results/jmeter-html/index.html`。


## 四之一、压力递增测试

20 并发 × 10 轮只是基线，不足以观察抗压能力。JMeter 计划已参数化，可逐级提高并发：

```bash
jmeter -n -t docs/perf/jmeter/crowdfunding-readonly.jmx   -Jthreads=1000   -JadminThreads=10   -Jloops=3   -Jramp=15   -l docs/perf/results/stress/stress-1000.jtl   -e -o docs/perf/results/stress/html-1000
```

本次实测曲线（管理端固定 10 线程，用户端线程递增）：

| 用户线程 | 轮数 | 请求数 | RPS | P95 | P99 | 错误 |
|---:|---:|---:|---:|---:|---:|---:|
| 50 | 10 | 2,260 | 227.8 | 9 ms | 52 ms | 0 |
| 100 | 10 | 4,310 | 430.0 | 7 ms | 52 ms | 0 |
| 200 | 10 | 8,410 | 838.2 | 8 ms | 56 ms | 0 |
| 500 | 5 | 10,610 | 706.5 | 9 ms | 57 ms | 0 |
| 1,000 | 3 | 13,070 | 871.2 | 56 ms | 61 ms | 0 |
| 2,000 | 2 | 18,050 | 601.8 | 58 ms | 62 ms | 0 |
| 5,000 | 1 | 25,030 | 833.1 | 357 ms | 553 ms | 0 |
| 10,000 | 1 | 50,030 | 833.9 | 161 ms | 363 ms | 0 |

说明：

- 1,000 / 2,000 线程时 P95 从个位数上升到约 56–58 ms，但错误率仍为 0。
- 5,000 线程时 P95 升到 357 ms、P99 553 ms，仍无错误；说明只读链路已经明显进入高压区，但尚未压出失败请求。
- 10,000 线程时 P95 161 ms、P99 363 ms，仍为 0 错误；由于 ramp-up 拉长到 60 秒，延迟分布比 5,000 线程的 30 秒 ramp 更平缓，不能直接横向比较。
- 轮数不同，RPS 不能直接横向比较；这里主要观察同一批接口在并发上升时的延迟和错误。
- 5,000 / 10,000 线程时吞吐约 833 req/s，基本进入平台期；JMeter 单机线程调度、BCrypt 登录和后端连接池都可能成为瓶颈，不能单独作为后端容量上限。
- 5,000 线程的登录 P95 为 432 ms，BCrypt 是主要延迟来源；普通读接口 P95 约 262–413 ms。
- 当前 10,000 线程仍未压出错误；如需继续找饱和点，建议改用多台 JMeter 压测机或做 30 分钟 soak，而不是继续在当前单机上加线程。
- 登录接口包含 BCrypt，单次约 54–74 ms，是比普通读接口更明显的 CPU 热点。

结果文件：[stress-summary.json](results/stress-summary.json)。

## 五、写入接口压测

合同签署会修改 `CURRENT_AMOUNT` 并写日志，不能直接对演示库无限压测。建议：

1. 新建专用测试项目（高目标金额、足够单人限额）。
2. 用多个测试账号登录，每个线程持独立 Cookie。
3. 只对同一个测试项目签署少量合同，观察 Oracle 行锁等待和 P95。
4. 压测后执行 `crebas.sql → plsql.sql → demo_projects.sql → verify.sql` 恢复演示数据。

管理员审核是一次性状态流转，不建议作为持续压力接口；只做少量并发验证即可。

## 六、结果解读

- RPS 高不代表生产容量：本地 Oracle、单 JVM、回环网络会显著放大数字。
- 关注 P95/P99 和错误率，不只看平均值。
- 登录压测要单独看 CPU；BCrypt 会增加延迟。
- 写入压测要同时看 Oracle `v$session`、锁等待和连接池指标。

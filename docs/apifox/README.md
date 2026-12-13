# 双创众筹管理系统 · Apifox 测试资产

本目录是可直接导入/迁移到 Apifox 的接口与自动化测试资产。

## 一、Apifox 项目

| 项         | 值                                              |
| ---------- | ----------------------------------------------- |
| 项目名     | 双创众筹管理系统接口测试                        |
| 项目 ID    | `9134246`                                     |
| 只读用例   | main（92 条，可重复运行）；断言更新分支 `ai/20261213-from-main-case-assertions` |
| 写流程分支 | `ai/20261213-from-main-write-cases`（23 条，需重置数据） |
| 环境       | 本地开发（`50999973`）                        |
| Base URL   | `http://localhost:8080`                       |
| 管理员账号 | `zhoumin@admin.com` / `123456`              |
| 用户账号   | `lin@backer.com` / `123456`                 |

> 只读用例、2 条场景与只读套件在 main；断言优化已在 AI 分支 `ai/20261213-from-main-case-assertions` 更新，合并后套件 47173 生效。23 条写流程用例与写流程套件在 AI 分支 `ai/20261213-from-main-write-cases`。写流程会改变项目状态、合同与日志数量，运行前执行 `backend/db/reset_demo.sql`（内部依次重建表、PL/SQL、演示数据并校验），不要与只读套件混跑。覆盖审计见 [coverage.md](coverage.md)。
>
> 环境 `50999973` 的 `baseUrls` 需要同时包含 `default` 和空字符串键，否则无服务归属的接口运行时会拼出 `http:///api/...`：
>
> ```json
> { "default": "http://localhost:8080", "": "http://localhost:8080" }
> ```
>
> 导入前请使用干净项目，或先删除目标项目中已有的同名目录/接口；导入到已有同名资源会再次产生重复目录。

## 二、文件说明

| 文件/目录                      | 内容                                                        |
| ------------------------------ | ----------------------------------------------------------- |
| `openapi.json`               | OpenAPI 3.0.3 接口定义，25 个接口、22 个路径、31 个数据模型 |
| `crowdfunding.apifox.json`   | 已合并重复根目录的原生导出：25 个接口、2 条场景、1 个套件、31 个数据模型；不含单接口测试用例定义 |
| `cases/`                     | 92 个只读单接口用例载荷，均包含三层断言 |
| `write-cases/`               | 23 个写流程用例载荷（成功/失败/边界/鉴权） |
| `suites/full-suite.json`     | 只读回归套件（92 个用例 + 2 条场景） |
| `suites/write-suite.json`    | 写流程套件（23 个用例，运行前重置数据） |
| `test-data/`                 | 账号、项目、合同 CSV 测试数据                               |

### OpenAPI 质量指标

- paths：22
- operations：25
- schemas：31
- 写接口：11
- 带 requestBody 的写接口：10
- 空对象 requestBody：0

## 三、导入方式

### 方式 A：导入原生项目（推荐）

```bash
apifox import --project <目标项目ID> --format apifox \
  --file docs/apifox/crowdfunding.apifox.json \
  --module-import-mode match-name
```

原生文件已通过 `scripts/clean-apifox-export.mjs` 合并重复根目录；包含接口、两条场景、套件和数据模型。**Apifox 原生导出不会携带单接口测试用例**，92 个用例需在 AI 分支中查看，或使用 `cases/` 中的载荷重新创建。

### 方式 B：导入 OpenAPI 后创建单接口用例

```bash
apifox import --project <目标项目ID> --format openapi \
  --file docs/apifox/openapi.json

# 先查询导入后的接口 ID，再按 cases/ 中对应接口创建用例
apifox test-case create --project <目标项目ID> \
  --file docs/apifox/cases/001-登录成功.json
```

> `cases/` 中的 `apiDetailId` 与 `categoryId` 对应本次项目 `9134246` 的接口和分类 ID；导入到其他项目后需按新接口 ID 更新。

## 四、单接口用例（92 只读 + 23 写流程）

用例按“等价类 / 边界值 / 场景法 / 错误推测”设计，统一使用三层断言：

1. `HTTP 状态码`：`httpCode` 与预期一致。
2. 业务 `code`：`$.code` 与预期一致。
3. `data`：成功断言 `$.data` 存在并校验关键字段/范围；失败断言 `$.data` 为空，并校验 `$.message` 存在。

创建时使用项目内置分类：

| 分类   | categoryId   |
| ------ | ------------ |
| 正向   | `15146350` |
| 负向   | `15146351` |
| 边界值 | `15146352` |
| 安全性 | `15146353` |

覆盖内容：

- 认证：登录成功/密码错误/邮箱格式错误/空邮箱/短密码/不存在账号、管理员登录、注册/重置密码校验、登录态查询/退出
- 项目：默认列表、分类/关键词/金额/成功率/时间筛选、排序、页码和页大小边界、详情 200/404/400、发布与重新提交校验、我的项目 401/403
- 合同：未登录、金额 0、超单人限额、项目不存在、非众筹中、合同列表与详情、合同 404
- 统计：默认、分类/金额/成功率筛选、日期格式错误
- 上传：缺少文件 400
- 管理端：工作台/审核列表/详情/分类/统计/日志的 401/403、状态筛选、关键词、审核校验、分类校验

### 写流程用例（23 个）

`write-cases/` 覆盖成功、失败、边界与鉴权：注册/重置密码成功、发布/重新提交成功、签约成功（等于单人限额）、审核通过/驳回、合同非本人 403、管理员查看他人合同、大厅与合同第二页、成功率排序、分类/日志筛选、管理员 1 线程下的趋势键断言等。

写用例会改变用户、项目、合同与日志数量，运行前执行 `backend/db/reset_demo.sql`（内部依次重建表、PL/SQL、演示数据并校验）。完整审计见 [coverage.md](coverage.md)。

## 五、场景用例

### 场景 1：用户认购主流程（ID `9139245`）

```text
登录（林知远）
→ 项目大厅列表（pageNum=1, pageSize=4）
→ 项目详情（projectId=1）
→ 我的认购合同
→ 合同详情（提取列表首条 contractId）
```

断言：登录角色为普通用户、大厅总数 28 / 每页 4 条、项目标题为“青禾智能温室控制终端”且状态为 1、合同总数 21 且列表非空、合同编号存在且认购金额大于 0。登录步骤用 `responseCookie` 提取 `JSESSIONID`，后续步骤以 `Cookie: JSESSIONID={{session}}` 传递会话。

### 场景 2：管理员审核主流程（ID `9139246`）

```text
登录（周敏）
→ 工作台概览
→ 已驳回项目列表（status=4）
→ 管理端项目详情（提取列表首条 projectId）
→ 平台统计
→ 操作日志（pageNum=1, pageSize=10）
```

断言：管理员角色为 1、KPI 存在、已驳回项目 3 个、详情项目 ID 存在、统计概览存在、日志总数不少于 1。选择已驳回项目是因为待审核项目的 `rejectReason` 为 `null`，会触发接口契约中 `rejectReason` 必须为 string 的结构校验失败。

> 两条场景在**重置后的演示库**上运行，因此保留 28、21、3 这类演示数据快照；单接口用例已不再断言固定总数，改用分页长度、逐行谓词和统计不变量。场景如果要在写流程之后运行，先执行 `backend/db/reset_demo.sql`。

## 六、测试套件

| 套件 | ID | 内容 | 运行前提 |
|---|---:|---|---|
| 双创众筹系统全量接口回归 | `47173` | 92 个只读用例 + 2 条场景，共 103 步 | 演示数据完整，可反复运行 |
| 双创众筹写流程回归 | `47681` | 23 个写流程用例 | 先重置演示数据；会改变用户/项目/合同/日志数量 |

只读断言优化已在分支 `ai/20261213-from-main-case-assertions` 验证：92/92 用例通过、384 条断言 0 失败；合并后 main 的套件 47173 使用新断言。

只读套件（main）：

```bash
apifox test-suite run 47173 \
  --project 9134246 \
  --environment 50999973 \
  --reporters cli,json,junit \
  --out-dir ./apifox-reports
```

写流程套件（AI 分支）：

```bash
apifox test-suite run 47681 \
  --project 9134246 \
  --branch ai/20261213-from-main-write-cases \
  --environment 50999973 \
  --reporters cli,json,junit \
  --out-dir ./apifox-write-reports
```

写流程套件本地执行 23/23 通过、96 条断言 0 失败。用例选择与残余手工项见 [coverage.md](coverage.md)。

## 七、测试数据

| 文件                        | 用途                              |
| --------------------------- | --------------------------------- |
| `test-data/accounts.csv`  | 普通用户 / 管理员登录数据         |
| `test-data/projects.csv`  | 项目大厅、管理端审核详情使用的项目 ID（含已驳回/待审核） |
| `test-data/contracts.csv` | 合同列表 / 合同详情使用的合同 ID  |

CSV 可直接作为 Apifox 迭代运行数据：

```bash
apifox test-case run 440535442 \
  --project 9134246 \
  --branch ai/20261209-from-main-full-build \
  --environment 50999973 \
  --iteration-data docs/apifox/test-data/accounts.csv
```

当前项目未创建云端测试数据集，CSV 文件即为可迭代数据源。

## 八、注意事项

- 只读套件不会创建项目、合同或分类，可反复运行。
- 写入型流程（发布、审核、签约）请使用演示手册中的界面流程，或在重置演示数据后执行。
- 接口响应中的 `rejectReason` 在待审核项目上为 `null`；管理员场景改用已驳回项目，避免把合法的 `null` 误报为结构错误。
- 当前原生导出包含接口、2 条场景、1 个套件和 31 个数据模型；不含调试用例、单接口测试用例与云端测试数据集，单接口用例以 `cases/` 下的源文件为准。

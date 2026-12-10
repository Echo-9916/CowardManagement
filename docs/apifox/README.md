# 双创众筹管理系统 · Apifox 测试资产

本目录是可直接导入/迁移到 Apifox 的接口与自动化测试资产。

## 一、Apifox 项目

| 项         | 值                                              |
| ---------- | ----------------------------------------------- |
| 项目名     | 双创众筹管理系统接口测试                        |
| 项目 ID    | `9134246`                                     |
| 编辑分支   | `ai/20261209-from-main-full-build` |
| 环境       | 本地开发（`50999973`）                        |
| Base URL   | `http://localhost:8080`                       |
| 管理员账号 | `zhoumin@admin.com` / `123456`              |
| 用户账号   | `lin@backer.com` / `123456`                 |

> 全部接口、单接口用例、场景和套件保存在 AI 分支 `ai/20261209-from-main-full-build`。CLI 直接合并回 main 需要先在 Apifox 客户端「项目设置 - 功能设置 - 外部 AI 编辑权限」开启主分支写入开关；未开启时请在客户端手动合并该 AI 分支。Apifox 原生导出不会携带单接口用例定义，导入文件后请切换到该 AI 分支查看/运行。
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
| `cases/`                     | 92 个单接口用例的 `test-case-create` 载荷，均包含三层断言 |
| `suites/full-suite.json`     | 全量回归套件定义（92 个用例 + 2 条场景）                    |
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

## 四、单接口用例（92 个）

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

## 六、测试套件

套件：`双创众筹系统全量接口回归`（ID `47173`）

Apifox 项目 AI 分支内包含 92 个单接口用例和 2 条场景，共 103 个步骤、148 次请求、408 条断言；本地执行 0 失败、退出码 0。原生导出文件因 Apifox 导出限制不包含单接口用例定义，需切换到 AI 分支查看。

运行：

```bash
apifox test-suite run 47173 \
  --project 9134246 \
  --branch ai/20261209-from-main-full-build \
  --environment 50999973 \
  --reporters cli,json,junit \
  --out-dir ./apifox-reports
```

本地已执行通过（103/103 步骤，0 失败）。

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

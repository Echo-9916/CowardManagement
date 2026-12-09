# 双创众筹管理系统 · Apifox 测试资产

本目录是可直接导入/迁移到 Apifox 的接口与自动化测试资产。

## 一、Apifox 项目

| 项         | 值                                              |
| ---------- | ----------------------------------------------- |
| 项目名     | 双创众筹管理系统接口测试                        |
| 项目 ID    | `9131724`                                     |
| 编辑分支   | `ai/20261209-from-main-ai-crowdfunding-tests` |
| 环境       | 本地联调（`50982638`）                        |
| Base URL   | `http://localhost:8080`                       |
| 管理员账号 | `zhoumin@admin.com` / `123456`              |
| 用户账号   | `lin@backer.com` / `123456`                 |

> AI 分支尚未合并回主分支；确认资产无误后，在 Apifox 中发起合并或让 CLI 执行合并。
>
> 导入前请使用干净项目，或先删除目标项目中已有的同名目录/接口；导入到已有同名资源会再次产生重复目录。

## 二、文件说明

| 文件/目录                      | 内容                                                        |
| ------------------------------ | ----------------------------------------------------------- |
| `openapi.json`               | OpenAPI 3.0.3 接口定义，25 个接口、22 个路径、31 个数据模型 |
| `crowdfunding.apifox.json`   | 已清理重复目录的原生导出：1 个模块、12 个目录、25 个接口、53 条调试用例、2 条场景、31 个数据模型 |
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

原生文件已通过 `scripts/clean-apifox-export.mjs` 清理重复目录；包含接口、调试用例、两条场景和数据模型。单接口测试用例定义以 `cases/` 源文件为准，建议导入到干净项目。

### 方式 B：导入 OpenAPI 后创建单接口用例

```bash
apifox import --project <目标项目ID> --format openapi \
  --file docs/apifox/openapi.json

# 先查询导入后的接口 ID，再按 cases/ 中对应接口创建用例
apifox test-case create --project <目标项目ID> \
  --file docs/apifox/cases/001-登录成功.json
```

> `cases/` 中的 `apiDetailId` 对应本次项目 `9131724` 的接口 ID；导入到其他项目后需按新接口 ID 更新。

## 四、单接口用例（92 个）

用例按“等价类 / 边界值 / 场景法 / 错误推测”设计，统一使用三层断言：

1. `HTTP 状态码`：`httpCode` 与预期一致。
2. 业务 `code`：`$.code` 与预期一致。
3. `data`：成功断言 `$.data` 存在并校验关键字段/范围；失败断言 `$.data` 为空，并校验 `$.message` 存在。

创建时使用项目内置分类：

| 分类   | categoryId   |
| ------ | ------------ |
| 正向   | `15131409` |
| 负向   | `15131410` |
| 边界值 | `15131411` |
| 安全性 | `15131412` |

覆盖内容：

- 认证：登录成功/密码错误/邮箱格式错误/空邮箱/短密码/不存在账号、管理员登录、注册/重置密码校验、登录态查询/退出
- 项目：默认列表、分类/关键词/金额/成功率/时间筛选、排序、页码和页大小边界、详情 200/404/400、发布与重新提交校验、我的项目 401/403
- 合同：未登录、金额 0、超单人限额、项目不存在、非众筹中、合同列表与详情、合同 404
- 统计：默认、分类/金额/成功率筛选、日期格式错误
- 上传：缺少文件 400
- 管理端：工作台/审核列表/详情/分类/统计/日志的 401/403、状态筛选、关键词、审核校验、分类校验

## 五、场景用例

### 场景 1：用户端只读链路（ID `9133285`）

```text
登录（林知远）
→ 项目大厅列表
→ 项目详情（projectId=1）
→ 我的认购合同
```

断言：登录角色为普通用户、项目总数 28、项目标题匹配、合同总数 21。

### 场景 2：管理端只读链路（ID `9133286`）

```text
登录（周敏）
→ 工作台概览
→ 待审核项目列表（status=0）
→ 管理端项目详情（projectId=31）
→ 平台统计（range=6）
→ 操作日志
```

断言：待审 3 个、管理端详情 ID 31、统计 20 个项目、日志 20 条。

## 六、测试套件

套件：`双创众筹系统全量接口回归`（ID `47030`）

Apifox 项目内包含 92 个单接口用例和 2 条只读场景；本地执行退出码 0。原生导出文件因当前导出限制，保留场景组；单接口用例定义以 `cases/` 源文件为准。

运行：

```bash
apifox test-suite run 47030 \
  --project 9131724 \
  --branch ai/20261209-from-main-ai-crowdfunding-tests \
  --environment 50982638 \
  --reporters cli,json,junit \
  --out-dir ./apifox-reports
```

本地已执行通过（退出码 0）。

## 七、测试数据

| 文件                        | 用途                              |
| --------------------------- | --------------------------------- |
| `test-data/accounts.csv`  | 普通用户 / 管理员登录数据         |
| `test-data/projects.csv`  | 项目大厅、详情、统计使用的项目 ID |
| `test-data/contracts.csv` | 合同列表 / 合同详情使用的合同 ID  |

CSV 可直接作为 Apifox 迭代运行数据：

```bash
apifox test-case run 440238490 \
  --project 9131724 \
  --branch ai/20261209-from-main-ai-crowdfunding-tests \
  --environment 50982638 \
  --iteration-data docs/apifox/test-data/accounts.csv
```

Apifox 云端测试数据集：`众筹演示测试数据`（ID `4401458`），用于在客户端继续维护数据行。

## 八、注意事项

- 只读套件不会创建项目、合同或分类，可反复运行。
- 写入型流程（发布、审核、签约）请使用演示手册中的界面流程，或在重置演示数据后执行。
- 接口响应中的 `rejectReason` 可能为 `null`；场景步骤已解除该步骤的响应契约绑定，避免把合法的 `null` 误报为结构错误。
- AI 分支导出文件当前包含接口、成功/失败调试用例、场景、套件和测试数据集；单接口自动化用例定义以 `cases/` 下的源文件为准。

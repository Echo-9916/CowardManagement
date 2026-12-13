# 单接口用例覆盖审计

审计对象：25 个契约接口（消息接口与 `/api/health` 不计入）与 `cases/` 的 92 条只读用例、`write-cases/` 的 23 条写流程用例。

## 一、结论

- 原 92 条用例之间**没有完全重复**的请求与预期组合，不需要删除。
- 原用例的主要问题不是冗余，而是**写接口成功路径和若干错误分支缺失**，以及少数筛选断言只验证“有结果”（`total >= 1`），证明力不足。
- 拆成两套，避免写用例污染可重复的只读回归：
  - 只读回归：92 条，可反复运行。
  - 写流程：23 条，运行前重置演示库，运行后按需恢复。
- 上传成功、上传非法类型和分类新增/改名/删除成功链依赖二进制文件或动态分类 ID，放入手工/场景验证，不塞进单接口用例。

## 二、逐接口覆盖

| 接口 | 原例数 | 已覆盖 | 处理 |
|---|---:|---|---|
| POST /api/auth/login | 7 | 成功、密码错误、邮箱/空值/短密码、管理员 | 保留 |
| POST /api/auth/register | 4 | 校验、边界 | 新增成功、邮箱已注册 |
| POST /api/auth/password/reset | 2 | 校验 | 新增成功、邮箱未注册 |
| GET /api/auth/me | 2 | 成功、401 | 保留 |
| POST /api/auth/logout | 1 | 成功 | 保留 |
| GET /api/projects | 9 | 成功、筛选、排序、分页归一化 | 新增第二页、成功率排序 |
| GET /api/projects/{id} | 5 | 成功、404、400 | 保留 |
| POST /api/projects | 6 | 校验、边界、401 | 新增成功、限额>目标 |
| POST /api/projects/{id}/resubmit | 3 | 401、403、状态冲突 | 新增成功 |
| GET /api/my/projects | 2 | 成功、401 | 保留 |
| POST /api/contracts/sign | 5 | 校验、边界、401/404、状态冲突 | 新增成功（等于单人限额） |
| GET /api/contracts | 2 | 成功、401 | 新增第二页 |
| GET /api/contracts/{id} | 3 | 成功、401、404 | 新增非本人 403、管理员放行 |
| GET /api/stats/summary | 5 | 成功、筛选、日期错误 | 保留 |
| POST /api/uploads | 1 | 缺文件 400 | 成功/类型留给手工验证 |
| GET /api/admin/workbench/overview | 3 | 成功、401、403 | 新增趋势键断言 |
| GET /api/admin/projects | 7 | 成功、401、403、状态/关键词 | 新增分类筛选 |
| GET /api/admin/projects/{id} | 2 | 成功、404 | 新增普通用户 403 |
| POST /api/admin/projects/{id}/audit | 5 | 校验、401、403 | 新增通过、驳回、404 |
| GET /api/admin/categories | 5 | 成功、401、403、usage/keyword | 保留 |
| POST /api/admin/categories | 3 | 403、校验 | 成功链放在分类场景 |
| PUT /api/admin/categories/{id} | 2 | 404、有引用 | 新增普通用户 403 |
| DELETE /api/admin/categories/{id} | 2 | 404、有引用 | 新增普通用户 403 |
| GET /api/admin/stats/summary | 2 | 成功、403 | 新增 range=12 |
| GET /api/admin/logs | 4 | 成功、403、outcome | 新增模块+类型筛选 |

## 三、写流程用例（23 条）

文件：`write-cases/`。运行前执行 `crebas.sql → plsql.sql → demo_projects.sql → verify.sql`，再运行；用例会改变用户、项目、合同与日志数量，不能与只读套件混跑。

覆盖：

- 注册成功 / 邮箱已注册
- 重置密码成功 / 邮箱未注册
- 发布成功 / 限额超过目标
- 重新提交成功
- 签署成功（等于单人限额）
- 合同详情非本人 403 / 管理员查看他人合同 200
- 大厅第二页 / 成功率排序 / 我的合同第二页
- 审核通过 / 审核驳回 / 审核不存在 404
- 管理端项目详情普通用户 403
- 审核列表分类筛选
- 分类修改/删除普通用户 403
- 平台统计 range=12
- 操作日志模块+类型筛选
- 工作台 7/30/90 日趋势键

## 四、残余手工项

| 项目 | 原因 | 方式 |
|---|---|---|
| 上传成功 | 需要真实二进制文件与 `file://` 路径 | 手工上传 + `uploads/` 落盘检查 |
| 上传非法类型 | 同上 | 手工上传 `.exe`，期望 400 |
| 分类新增→改名→重名→删除成功链 | 需要运行时分类 ID 与清理 | Apifox 场景用例，四步串联 |

## 五、断言质量

已删除“我的合同 21、我的项目 5、审核列表 34、日志 20、大厅 28”这类固定演示总数，改为与业务逻辑相关的不变量：

- 分页：断言 `list.length == pageSize`（大厅 12、合同 10、审核列表 10）。
- 单页数据：`total >= 1` + 列表字段有效，不再断言整个库的固定总数。
- 筛选：逐行谓词断言，例如分类筛选每行 `categoryId == 1`、关键词每行标题含“青禾”、待审每行 `status == 0`、失败日志每行 `outcome == FAIL`。
- 统计：断言 `byCategory.projectCount` 之和等于 `overview.totalProjects`。
- 工作台：断言 `kpi.pendingCount` 存在、`trend.7/30/90` 存在，不再写死待审 3 个。
- 写流程：签约后校验合同 ID/金额有效，发布后校验 `status == 0`，合同数×金额=CURRENT_AMOUNT 由性能测试脚本单独校验。

这样用例不会因为演示数据被新增合同或日志而误报；固定数字只保留在资源身份（如项目 ID 31、合同 ID 10）和枚举值（状态 0/1/4）上。2 条场景用例仍在重置后的演示库上保留 28/21/3 快照断言，运行前需执行 `backend/db/reset_demo.sql`。

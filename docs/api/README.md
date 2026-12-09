# 众筹管理系统 · 接口文档（test_api）

> 本目录**只写接口契约**，不改动原型页面与数据库。
> 契约风格沿用 `docs/requirements/Profile.md` 第四章「统一接口契约设定」：统一响应体、小驼峰命名、金额两位小数、时间 `yyyy-MM-dd HH:mm:ss`、分页 `pageNum/pageSize` + `{ list, total }`，每个接口固定 5 项（路由与方法 / 权限 / 请求示例 / 响应示例 / 后端落地方式）。

---

## 一、目录

| 文件 | 内容 |
|---|---|
| `README.md` | 契约总则、枚举字典、接口清单、页面 ↔ 字段对照、本轮文本审计记录 |
| `client-api.md` | 用户端接口：登录注册、项目大厅、项目详情、合同签署、个人中心、发布项目、融资统计 |
| `admin-api.md` | 管理端接口：工作台、项目审核、项目管理、分类管理、平台统计、操作日志 |
| `requests.http` | 可直接执行/导入的请求样例（VS Code REST Client、Apifox 均可导入） |
| `mock/` | 关键接口的响应样例，前端可先按此联调 |

---

## 二、契约总则

### 2.1 统一响应体

```json
{ "code": 200, "message": "操作成功", "data": {} }
```

| code | 含义 | 使用场景 |
|---|---|---|
| 200 | 成功 | 查询、更新、删除成功 |
| 201 | 已创建 | 注册、发布项目、签署合同、新增分类 |
| 203 | 成功但需提示 | 状态变更类（如审核通过后提示「已进入众筹中」） |
| 204 | 成功无返回体 | 删除类操作 |
| 400 | 参数校验失败 | 必填缺失、金额越限、分类重名 |
| 401 | 未登录 | 未携带/已过期 `SESSION` |
| 403 | 无权限 | 非管理员访问 `/api/admin/**` |
| 404 | 资源不存在 | 项目 / 合同 / 分类 ID 不存在 |
| 500 | 服务端异常 | 兜底 |

### 2.2 命名与格式

| 规则 | 说明 |
|---|---|
| 字段命名 | 数据库 `UPPER_SNAKE`（`TARGET_AMOUNT`）→ JSON `camelCase`（`targetAmount`） |
| 金额 | `NUMBER(10,2)`，JSON 统一保留两位小数，单位**元**（如 `300000.00`）；页面展示为「万」时除以 10000 并保留 1 位小数 |
| 时间 | `TIMESTAMP` → `yyyy-MM-dd HH:mm:ss` |
| 分页入参 | `pageNum`（从 1 开始）、`pageSize` |
| 分页出参 | `{ "list": [], "total": 0 }` |
| 鉴权 | 登录态存 `HttpSession`，接口从 session 取 `userId`；管理员接口再校验 `ROLE = 1` |

### 2.3 枚举字典

| 枚举 | 取值 |
|---|---|
| `USER_INFO.ROLE` | `0` 普通用户 / `1` 管理员 |
| `CROWD_PROJECT.STATUS` | `0` 审核中 / `1` 众筹中 / `2` 筹款成功 / `3` 筹款失败 / `4` 已驳回 |
| `CHAT_MESSAGE.IS_READ` | `0` 未读 / `1` 已读 |
| `OPERATION_LOG.MODULE` | `项目审核` / `项目管理` / `分类管理` |
| `OPERATION_LOG.BEAR_ID` | 被操作对象 ID：项目 / 分类 / 用户 ID |
| `OPERATION_LOG.OPERATION_TYPR` | `审核通过` / `审核驳回` / `状态变更` / `新增分类` / `修改分类` / `删除分类` |
| `OPERATION_LOG.OPERATION_RESULT` | `成功 · 摘要` 或 `失败 · 摘要`（`VARCHAR2(20 CHAR)`，页面按前缀渲染状态标签） |
| 材料文件白名单 | `PDF, DOCX, PPT, PPTX, JPG, PNG, JPEG, MP3, MP4` |

> `OPERATION_LOG` 的列名按建表脚本原样保留拼写：`OPERATION_TYPR`、`OPTERATION_TIME`，JSON 侧为 `operationTypr`、`opertationTime`（不做「纠正」，避免与库不一致）。

### 2.4 金额与成功率口径（全站统一）

| 指标 | 口径 |
|---|---|
| 意向认购金额 | `CROWD_PROJECT.CURRENT_AMOUNT` = 该项目下 `SUM(FUNDING_CONTRACT.SUPPORT_AMOUNT)`；系统线下交割，**不代表平台实际到账** |
| 完成率 | `CURRENT_AMOUNT / TARGET_AMOUNT × 100%` |
| 支持人次 | `COUNT(*) FROM FUNDING_CONTRACT WHERE PROJECT_ID = ?` |
| 剩余天数 | `CEIL(DEADLINE - SYSDATE)` |
| 项目成功率 | `COUNT(STATUS = 2) ÷ COUNT(STATUS IN (2, 3))`，审核中与众筹中不计入分母 |
| 分类关联项目数 | `COUNT(*) FROM CROWD_PROJECT WHERE CATEGORY_ID = ?` |

---

## 三、接口清单

### 3.1 用户端（详见 `client-api.md`）

| # | 方法 | 路径 | 权限 | 对应页面 |
|---|---|---|---|---|
| 1 | POST | `/api/auth/login` | 公开 | 登录弹窗 |
| 2 | POST | `/api/auth/register` | 公开 | 注册弹窗 |
| 3 | POST | `/api/auth/password/reset` | 公开 | 找回密码 |
| 4 | GET | `/api/auth/me` | 登录 | 顶栏昵称 |
| 5 | GET | `/api/projects` | 公开 | 项目大厅（筛选 + 分页） |
| 6 | GET | `/api/projects/{id}` | 公开 | 项目详情 |
| 7 | POST | `/api/contracts/sign` | 登录 | 签署认购协议 |
| 8 | GET | `/api/contracts` | 登录 | 个人中心「我认购的」 |
| 9 | GET | `/api/contracts/{id}` | 登录 | 合同详情页 |
| 10 | GET | `/api/my/projects` | 登录 | 个人中心「我发起的」 |
| 11 | POST | `/api/projects` | 登录 | 发布项目 |
| 12 | POST | `/api/projects/{id}/resubmit` | 登录 | 已驳回项目重新提交 |
| 13 | GET | `/api/messages/conversations` | 登录 | 规划中，当前未实现 |
| 14 | GET | `/api/messages` | 登录 | 规划中，当前未实现 |
| 15 | POST | `/api/messages` | 登录 | 规划中，当前未实现 |
| 16 | GET | `/api/stats/summary` | 公开 | 融资统计 |

### 3.2 管理端（详见 `admin-api.md`）

| # | 方法 | 路径 | 权限 | 对应页面 |
|---|---|---|---|---|
| 17 | GET | `/api/admin/workbench/overview` | 管理员 | 工作台 |
| 18 | GET | `/api/admin/projects` | 管理员 | 项目管理列表 / 审核列表 |
| 19 | GET | `/api/admin/projects/{id}` | 管理员 | 项目管理详情 / 审核详情 |
| 20 | POST | `/api/admin/projects/{projectId}/audit` | 管理员 | 审核通过 / 驳回 |
| 21 | GET | `/api/admin/categories` | 管理员 | 分类管理列表 |
| 22 | POST | `/api/admin/categories` | 管理员 | 新增分类 |
| 23 | PUT | `/api/admin/categories/{id}` | 管理员 | 修改分类（仅无关联项目） |
| 24 | DELETE | `/api/admin/categories/{id}` | 管理员 | 删除分类（仅无关联项目） |
| 25 | GET | `/api/admin/stats/summary` | 管理员 | 平台统计 |
| 26 | GET | `/api/admin/logs` | 管理员 | 操作日志 |

---

## 四、页面 ↔ 字段 / 运算 对照（本次核对结果）

### 4.1 用户端

| 页面元素 | 来源 |
|---|---|
| 顶栏昵称 / 头像 | `USER_INFO.USERNAME`（头像取首字） |
| Hero：累计意向认购 | `SUM(FUNDING_CONTRACT.SUPPORT_AMOUNT)` |
| Hero：参与支持人次 | `COUNT(FUNDING_CONTRACT)` |
| Hero：在筹项目 | `COUNT(CROWD_PROJECT WHERE STATUS = 1)` |
| Hero：历史成功率 | `COUNT(STATUS = 2) / COUNT(STATUS IN (2,3))` |
| 大厅卡片：标题 / 分类 / 简介 | `TITLE` / `PROJECT_CATEGORY.CATEGORY_NAME`（经 `CATEGORY_ID`）/ `DESCRIPTION` |
| 大厅卡片：意向认购 / 目标 / 完成率 | `CURRENT_AMOUNT` / `TARGET_AMOUNT` / 派生 |
| 大厅卡片：N 人已认购 | `COUNT(FUNDING_CONTRACT)` |
| 详情：单人限额 | `LIMIT_AMOUNT` |
| 详情：剩余天数 | `CEIL(DEADLINE - SYSDATE)` |
| 详情：材料（图 / 视频 / 文档） | `MATERIALS_URL` 按 `IMG|` `VID|` `DOC|` 行解析 |
| 合同：金额 / 大写 / 编号 / 签署时间 | `SUPPORT_AMOUNT` / `AMOUNT_UPPER` / `CONTRACT_NO` / `SIGN_TIME` |
| 合同：甲乙方 | `CROWD_PROJECT.USER_ID`→`USER_INFO`、`FUNDING_CONTRACT.USER_ID`→`USER_INFO` |
| 个人中心：我认购的 | `FUNDING_CONTRACT WHERE USER_ID = 当前用户` |
| 个人中心：我发起的 | `CROWD_PROJECT WHERE USER_ID = 当前用户` |
| 消息：会话与未读 | `CHAT_MESSAGE`（`SENDER_ID` / `RECEIVER_ID` / `IS_READ`） |
| 融资统计：累计 / 人次 / 平均单笔 / 成功率 | `SUM(SUPPORT_AMOUNT)` / `COUNT(*)` / `SUM/COUNT` / 成功率口径 |

### 4.2 管理端

| 页面元素 | 来源 |
|---|---|
| 工作台：待审核项目 / 队列 | `CROWD_PROJECT WHERE STATUS = 0`，按 `PROJECT_CREATE_TIME` 升序 |
| 工作台：等待时长、超 48h 标红 | `SYSDATE - PROJECT_CREATE_TIME`（阈值是页面规则，不落库） |
| 工作台：今日新增认购 | `SUM(SUPPORT_AMOUNT) WHERE SIGN_TIME` 为当日 |
| 工作台：近 7 日通过率 | `OPERATION_LOG` 近 7 天审核结论条数（通过 ÷ 总数） |
| 工作台：最近审核记录 | `OPERATION_LOG ORDER BY OPTERATION_TIME DESC` |
| 项目管理：全部列 | `TITLE`、`USERNAME`、`CATEGORY_NAME`、`TARGET_AMOUNT`、`CURRENT_AMOUNT`、完成率、`DEADLINE`、`STATUS` |
| 项目管理详情：更新时间 | `PROJECT_UPDATE_TIME` |
| 项目审核：审核要点 | 派生：介绍字数、`MATERIALS_URL` 资源数、金额设置 |
| 分类管理：关联项目数 / 创建 / 更新 | `COUNT(CROWD_PROJECT)`、`PROJECT_CATEGORY.CREATE_TIME`、`UPDATE_TIME` |
| 平台统计：四指标 / 分布 / 趋势 | 全部为 `CROWD_PROJECT` + `FUNDING_CONTRACT` 聚合 |
| 操作日志：五列 | `OPTERATION_TIME` / `MODULE` / `BEAR_ID`（关联标题）/ `OPERATION_TYPR` / `OPERATION_RESULT` |

---

## 五、本轮文本与数据审计记录

| # | 位置 | 问题 | 处理 |
|---|---|---|---|
| 1 | 用户端首页「平台保障 / 认证与风控 / 资金与协议」三段文案 | 使用「已筹金额」，与「意向认购（线下交割）」口径不一致 | 改为「意向认购金额」 |
| 2 | 项目详情页统计块标签 | 「已筹金额」 | 改为「意向认购金额」 |
| 3 | 融资统计：气泡图说明、排行榜表头、排序按钮、tooltip | 「已筹」 | 统一为「意向认购」 |
| 4 | `design/STRUCTURE.md` 对上述页面的描述 | 同上 | 同步改写 |
| 5 | 管理端分类管理、项目管理、平台统计、操作日志 | 文案已符合口径（意向认购 / 成功率分母 / 操作结果前缀） | 无需改动 |
| 6 | 数据库侧 `OPERATION_LOG.OPERATION_RESULT` | 早期演示数据超 `VARCHAR2(20)` | 已统一为「成功/失败 · 摘要」且 ≤20 字符 |

> 原型结构、布局、交互一律保持不变；以上仅替换文案。

---

## 六、与当前实现的联调方式

1. `frontend/` 的 Vue 页面已直接调用本文档接口，不再读取 `design/client/data.js`、`design/admin/admin-data.js`；`design/` 仅保留为视觉原型参考。
2. 数据库初始化：先跑 `backend/db/crebas.sql` 建表，再跑 `backend/db/plsql.sql` 安装触发器与 PL/SQL 包，然后执行 `backend/db/demo_projects.sql`（页面演示数据，同时也是校验数据），最后跑 `backend/db/verify.sql` 确认 12 项不变式全部通过；
3. 响应样例见 `mock/`，可直接用于 Mock Server。

---

## 七、当前实现补充（前端原型对齐）

以下两项是为了让 Vue 页面与 `design/client` 原型完全一致而补充的，不改变原契约已列出的接口和字段：

| 补充 | 说明 |
|---|---|
| `GET /api/projects` 的 `maxSuccessRate`、`createdWithinDays` | 原型筛选需要「成功率低于 50% / 50%-99%」和「近 30 / 90 / 180 天」两个区间；前者用 `minSuccessRate + maxSuccessRate`，后者用 `createdWithinDays`。不传时行为与原契约一致。 |
| `sort=default` | 项目大厅默认按 `PROJECT_ID ASC` 返回，以匹配原型的项目顺序；`latest` / `ending` / `amount` / `rate` 仍可用。 |
| `POST /api/auth/logout` | 顶栏头像菜单的「退出登录」需要销毁 `HttpSession`；原契约没有该接口，这里作为实现补充，退出后 `GET /api/auth/me` 返回 401。 |
| `GET /api/projects/{id}` 的可见性 | 只返回 `STATUS IN (1,2,3)` 的项目；审核中、已驳回与不存在的 ID 均返回 404，避免未公开项目被直接访问。 |
| `POST /api/uploads` | 发布/重新提交页的文件上传，原契约未列。登录用户可用，文件保存在 `uploads/`，返回 `{ url, name, size }`；白名单 `jpg/jpeg/png/gif/pdf/doc/docx/ppt/pptx/mp3/mp4/mov`。 |

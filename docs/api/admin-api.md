# 管理端接口（admin-api）

> 全部接口要求 `ROLE = 1`（`USER_INFO.ROLE`），否则返回 `{"code": 403, "message": "无权限"}`。
> 统一响应体、命名、分页规则同 `client-api.md`。管理端所有写操作都会追加一行 `OPERATION_LOG`。

---

## 17. 工作台概览

- **接口地址**：`GET /api/admin/workbench/overview`
- **权限要求**：管理员
- **后端落地方式**：多条聚合 SQL（KPI、近 7 日通过率、待审队列、最近日志、日认购趋势），由 `WorkbenchService` 组装成 KPI、队列、关注项和 `trend`。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "kpi": {
      "pendingCount": 3,
      "longestWaitHours": 90,
      "todayIntentAmount": 43886.00,
      "fundingCount": 17,
      "passRate7d": 75.00
    },
    "queue": [
      {
        "projectId": 1041,
        "title": "校园二手书循环计划",
        "categoryName": "公益",
        "creatorName": "陈一舟",
        "targetAmount": 60000.00,
        "submitTime": "2026-12-08 08:20:00",
        "waitHours": 6,
        "overdue": false
      }
    ],
    "recentLogs": [
      {
        "logId": 2000,
        "opertationTime": "2026-12-08 10:42:00",
        "module": "项目审核",
        "bearId": 31,
        "bearTitle": "开源农业气象站",
        "operationTypr": "审核通过",
        "operationResult": "成功 · 转入众筹中"
      }
    ],
    "attention": [
      { "type": "OVERDUE_AUDIT", "count": 1, "note": "最长等待项目：开源农业气象站" }
    ],
    "trend": {
      "7": {
        "labels": ["12-03", "12-04", "12-05", "12-06", "12-07", "12-08", "12-09"],
        "current": [59619, 52412, 56729, 50350, 36983, 41238, 43886],
        "previous": [52199, 33496, 32255, 46613, 57977, 44700, 46729]
      }
    }
  }
}
```

> `longestWaitHours = MAX(SYSDATE - PROJECT_CREATE_TIME) WHERE STATUS = 0`；48 小时标红是**页面规则**，不落库。`trend` 以 7 / 30 / 90 天为键，`current` 与 `previous` 为对应日期的意向认购金额（元），供工作台折线图使用。

---

## 18. 项目管理 / 审核列表

- **接口地址**：`GET /api/admin/projects`
- **权限要求**：管理员
- **后端落地方式**：MyBatis XML 自定义分页。全状态查询；审核页复用同一接口，传 `status=0` 即待审核队列。
- **查询参数**：

| 参数 | 说明 |
|---|---|
| `status` | 0–4，空为全部 |
| `categoryId` | 分类筛选 |
| `keyword` | 项目名 / 发起人 / 项目编号 |
| `sort` | `createTime` / `deadline` |
| `pageNum` / `pageSize` | 分页（管理端每页 10） |

- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "total": 34,
    "list": [
      {
        "projectId": 1,
        "title": "青禾智能温室控制终端",
        "creatorName": "青禾农业科技",
        "categoryId": 1,
        "categoryName": "科技",
        "targetAmount": 300000.00,
        "intentAmount": 216500.00,
        "successRate": 72.17,
        "supporterCount": 107,
        "deadline": "2027-01-18 23:59:59",
        "daysLeft": 41,
        "status": 1,
        "statusText": "众筹中",
        "projectCreateTime": "2026-10-08 00:00:00",
        "projectUpdateTime": "2026-10-09 10:30:00"
      }
    ]
  }
}
```

---

## 19. 项目详情（管理端）

- **接口地址**：`GET /api/admin/projects/{id}`
- **权限要求**：管理员
- **后端落地方式**：CRUD + 聚合。主表 join 分类与发起人；材料解析 `MATERIALS_URL`；审核时间线由 `PROJECT_CREATE_TIME` 与当前 `STATUS` 推导（提交审核 / 审核通过 / 审核驳回 / 项目结项）。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "projectId": 1041,
    "title": "校园二手书循环计划",
    "categoryName": "公益",
    "creatorName": "陈一舟",
    "creatorEmail": "chenyz@campus.edu.cn",
    "description": "校内每年毕业季会产生约 2 万册闲置教材……",
    "targetAmount": 60000.00,
    "intentAmount": 0.00,
    "limitAmount": 600.00,
    "status": 0,
    "rejectReason": null,
    "deadline": "2027-03-10 23:59:59",
    "projectCreateTime": "2026-12-08 08:20:00",
    "projectUpdateTime": "2026-12-08 08:20:00",
    "materials": { "images": [], "videos": [], "docs": [] },
    "checks": [
      { "key": "DESCRIPTION_FILLED", "label": "项目介绍", "pass": true, "note": "已填写项目介绍" },
      { "key": "HAS_COVER", "label": "封面与图片", "pass": true, "note": "3 张图片" },
      { "key": "HAS_PLAN", "label": "商业计划书", "pass": true, "note": "2 份文档" },
      { "key": "AMOUNT_VALID", "label": "金额设置", "pass": true, "note": "目标 ¥6 万 · 单人限额 ¥600" },
      { "key": "MATERIAL_COUNT", "label": "材料数量", "pass": true, "note": "共 5 项，建议不少于 2 项" }
    ],
    "history": [
      { "action": "提交审核", "time": "2026-12-08 08:20:00", "note": "由陈一舟提交，材料 3 项" }
    ]
  }
}
```

---

## 20. 审核项目（通过 / 驳回）

- **接口地址**：`POST /api/admin/projects/{projectId}/audit`
- **权限要求**：管理员
- **后端落地方式**：PL/SQL 过程 `pkg_admin_project.audit_project`。数据库内校验当前 `STATUS = 0`；`APPROVE` → `STATUS = 1`，`REJECT` → `STATUS = 4` 且 `REJECT_REASON` 必填；同时 `PROJECT_UPDATE_TIME = SYSDATE` 并写 `OPERATION_LOG`（`MODULE = 项目审核`，结果「成功 · 转入众筹中」/「失败 · 驳回原因摘要」）。
- **请求体**：

```json
{ "action": "APPROVE", "rejectReason": "" }
```

```json
{ "action": "REJECT", "rejectReason": "材料中缺少商业计划书，请补齐后重新提交。" }
```

- **响应体**：

```json
{
  "code": 200,
  "message": "审核操作完成",
  "data": { "projectId": 1041, "status": 1, "rejectReason": null, "projectUpdateTime": "2026-12-08 21:20:00" }
}
```

- **失败样例**：

```json
{ "code": 400, "message": "驳回原因不能为空", "data": null }
```

```json
{ "code": 400, "message": "该项目当前状态不可审核", "data": null }
```

---

## 21. 分类列表

- **接口地址**：`GET /api/admin/categories`
- **权限要求**：管理员
- **后端落地方式**：自定义 SQL 聚合。`PROJECT_CATEGORY` 左连接 `COUNT(CROWD_PROJECT)`，支持排序 `sort=countDesc|countAsc` 与筛选 `usage=all|used|empty`、`keyword`。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "total": 6,
    "list": [
      {
        "categoryId": 1,
        "categoryName": "科技",
        "projectCount": 7,
        "createTime": "2026-03-12 09:20:00",
        "updateTime": "2026-11-26 15:40:00",
        "editable": false,
        "deletable": false
      }
    ]
  }
}
```

> `editable` / `deletable` 由 `projectCount = 0` 推导：**有引用项目的分类既不能改名也不能删除**。

---

## 22. 新增分类

- **接口地址**：`POST /api/admin/categories`
- **权限要求**：管理员
- **后端落地方式**：CRUD。`CATEGORY_ID = SEQ_CATEGORY.NEXTVAL`，`CREATE_TIME = UPDATE_TIME = SYSDATE`；业务层校验名称非空、不重名（建表未加唯一索引）；写 `OPERATION_LOG`（`MODULE = 分类管理`，`OPERATION_TYPR = 新增分类`）。
- **请求体**：

```json
{ "categoryName": "教育" }
```

- **响应体**：

```json
{ "code": 201, "message": "分类已创建", "data": { "categoryId": 7, "categoryName": "教育", "createTime": "2026-12-08 21:30:00" } }
```

---

## 23. 修改分类

- **接口地址**：`PUT /api/admin/categories/{id}`
- **权限要求**：管理员
- **后端落地方式**：CRUD。**先校验该分类下 `COUNT(CROWD_PROJECT) = 0`**，否则返回 400；通过后 `UPDATE CATEGORY_NAME = ?, UPDATE_TIME = SYSDATE`；写 `OPERATION_LOG`（`OPERATION_TYPR = 修改分类`，失败时结果「失败 · 分类有引用」）。
- **请求体**：

```json
{ "categoryName": "数码" }
```

- **响应体**：

```json
{ "code": 200, "message": "已保存", "data": { "categoryId": 7, "categoryName": "数码", "updateTime": "2026-12-08 21:35:00" } }
```

- **失败样例**：

```json
{ "code": 400, "message": "该分类下还有 7 个关联项目，需先调整项目分类后再改名", "data": null }
```

---

## 24. 删除分类

- **接口地址**：`DELETE /api/admin/categories/{id}`
- **权限要求**：管理员
- **后端落地方式**：CRUD。同样先校验无关联项目（外键 `FK_CROWD_PR_INCLUDE_PROJECT_` 兜底）；`DELETE PROJECT_CATEGORY`；写 `OPERATION_LOG`（`OPERATION_TYPR = 删除分类`）。
- **响应体**：

```json
{ "code": 204, "message": "已删除", "data": null }
```

- **失败样例**：

```json
{ "code": 400, "message": "该分类下还有 5 个关联项目，无法删除", "data": null }
```

---

## 25. 平台统计

- **接口地址**：`GET /api/admin/stats/summary`
- **权限要求**：管理员
- **后端落地方式**：`AdminStatsMapper` 按 `range=6|12` 查询项目行，再由 `AdminStatsService` 聚合概览、状态、分类、月份和金额/完成率区间。
- **查询参数**：`range`（`6` / `12`，按 `PROJECT_CREATE_TIME` 过滤）
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "range": 6,
    "overview": {
      "totalProjects": 20,
      "totalTargetAmount": 4410000.00,
      "totalIntentAmount": 2144100.00,
      "endedCount": 1,
      "successCount": 1,
      "failedCount": 0,
      "successRate": 100.00
    },
    "statusDistribution": [
      { "status": 0, "statusText": "审核中", "count": 3 },
      { "status": 1, "statusText": "众筹中", "count": 13 },
      { "status": 2, "statusText": "筹款成功", "count": 1 },
      { "status": 3, "statusText": "筹款失败", "count": 0 },
      { "status": 4, "statusText": "已驳回", "count": 3 }
    ],
    "byCategory": [
      { "categoryId": 1, "categoryName": "科技", "projectCount": 5, "targetAmount": 1880000.00, "intentAmount": 698500.00 }
    ],
    "byPeriod": [
      { "periodLabel": "2026-12", "projectCount": 7, "intentAmount": 296000.00 }
    ],
    "targetBuckets": [
      { "label": "10 万以下", "projectCount": 7 },
      { "label": "10-20 万", "projectCount": 10 }
    ],
    "rateBuckets": [
      { "label": "20% 以下", "projectCount": 0 },
      { "label": "100% 及以上", "projectCount": 7 }
    ]
  }
}
```

> `successRate = successCount ÷ (successCount + failedCount) × 100`，审核中与众筹中不计入分母；`totalIntentAmount` 为意向认购，不代表实际到账。

---

## 26. 操作日志

- **接口地址**：`GET /api/admin/logs`
- **权限要求**：管理员
- **后端落地方式**：MyBatis XML 分页。默认 `ORDER BY OPTERATION_TIME DESC`；结果标签由 `OPERATION_RESULT` 前缀（成功 / 失败）推导，不额外建列。
- **查询参数**：

| 参数 | 说明 |
|---|---|
| `module` | `MODULE` 精确匹配 |
| `operationTypr` | `OPERATION_TYPR` 精确匹配 |
| `outcome` | `SUCCESS` / `FAIL`，按 `OPERATION_RESULT` 前缀过滤 |
| `range` | `7` / `30` / `90`（天），`OPTERATION_TIME >= SYSDATE - N` |
| `keyword` | 类型 / 结果 / 时间模糊匹配 |
| `pageNum` / `pageSize` | 分页（每页 10） |

- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "total": 38,
    "list": [
      {
        "logId": 2000,
        "opertationTime": "2026-12-08 10:42:00",
        "module": "项目审核",
        "bearId": 31,
        "bearTitle": "开源农业气象站",
        "operationTypr": "审核通过",
        "operationResult": "成功 · 转入众筹中",
        "outcome": "SUCCESS",
        "detail": "转入众筹中"
      }
    ]
  }
}
```

> 列名沿用建表脚本拼写：`OPTERATION_TIME` → `opertationTime`、`OPERATION_TYPR` → `operationTypr`。

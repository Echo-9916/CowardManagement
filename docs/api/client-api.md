# 用户端接口（client-api）

> 统一响应体 `{ code, message, data }`；字段小驼峰；金额单元两位小数；时间 `yyyy-MM-dd HH:mm:ss`；分页 `pageNum` / `pageSize` → `{ list, total }`。
> 鉴权：登录态存 `HttpSession`，接口从 session 取 `userId`。

---

## 1. 登录

- **接口地址**：`POST /api/auth/login`
- **权限要求**：公开
- **后端落地方式**：MyBatis-Plus CRUD。按 `EMAIL` 查 `USER_INFO`，BCrypt 校验 `PASSWORD`，成功后把 `USER_ID`、`ROLE` 写入 session。
- **请求体**：

```json
{ "email": "lin@backer.com", "password": "123456" }
```

- **响应体**：

```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "userId": 1,
    "username": "林知远",
    "email": "lin@backer.com",
    "role": 0,
    "userCreateTime": "2026-03-12 10:20:00"
  }
}
```

---

## 2. 注册

- **接口地址**：`POST /api/auth/register`
- **权限要求**：公开
- **后端落地方式**：MyBatis-Plus CRUD。校验邮箱唯一性 → BCrypt 加密 `PASSWORD` → `INSERT USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)`，`USER_ID` 取 `SEQ_USER_INFO.NEXTVAL`，`ROLE = 0`。
- **请求体**：

```json
{ "username": "张小明", "email": "zhang@example.com", "password": "123456", "verifyCode": "123456" }
```

- **响应体**：

```json
{ "code": 201, "message": "注册成功", "data": { "userId": 21, "username": "张小明", "role": 0 } }
```

---

## 3. 找回密码

- **接口地址**：`POST /api/auth/password/reset`
- **权限要求**：公开
- **后端落地方式**：MyBatis-Plus CRUD。校验 `EMAIL` 存在与验证码 → `UPDATE USER_INFO SET PASSWORD = ?, USER_UPDATE_TIME = SYSDATE`。
- **请求体**：

```json
{ "email": "lin@backer.com", "password": "654321", "verifyCode": "123456" }
```

- **响应体**：

```json
{ "code": 200, "message": "密码已重置", "data": null }
```

---

## 4. 当前登录用户

- **接口地址**：`GET /api/auth/me`
- **权限要求**：登录
- **后端落地方式**：CRUD。`SELECT USER_ID, USERNAME, EMAIL, ROLE FROM USER_INFO WHERE USER_ID = session.userId`。
- **响应体**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": { "userId": 1, "username": "林知远", "email": "lin@backer.com", "role": 0 }
}
```

---

## 5. 项目大厅（筛选 + 分页）

- **接口地址**：`GET /api/projects`
- **权限要求**：公开（游客可访问）
- **后端落地方式**：MyBatis XML 自定义分页 SQL。默认只返回 `STATUS IN (1,2,3)`；`COUNT` 走同一套条件。
- **查询参数**：

| 参数 | 说明 |
|---|---|
| `keyword` | 模糊匹配 `TITLE`（可扩展 `DESCRIPTION`） |
| `categoryId` | `CROWD_PROJECT.CATEGORY_ID` |
| `minAmount` / `maxAmount` | `TARGET_AMOUNT` 区间（元） |
| `minSuccessRate` / `maxSuccessRate` | 完成率区间，派生条件 `CURRENT_AMOUNT / TARGET_AMOUNT` |
| `createdWithinDays` | 仅返回最近 N 天内创建的项目（30 / 90 / 180） |
| `sort` | `default` / `latest` / `ending` / `amount` / `rate` |
| `pageNum` / `pageSize` | 分页 |

- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "total": 28,
    "list": [
      {
        "projectId": 1,
        "title": "青禾智能温室控制终端",
        "categoryId": 1,
        "categoryName": "科技",
        "summary": "青禾把温湿度传感、灌溉阀控和手机端提醒做进一台 300 元级的终端……",
        "targetAmount": 300000.00,
        "intentAmount": 216500.00,
        "successRate": 72.17,
        "supporterCount": 107,
        "deadline": "2027-01-18 23:59:59",
        "daysLeft": 41,
        "status": 1,
        "coverUrl": "./assets/images/project-01.jpg",
        "projectCreateTime": "2026-10-08 00:00:00"
      }
    ]
  }
}
```

> 字段映射：`intentAmount` = `CURRENT_AMOUNT`（意向认购，线下交割）、`supporterCount` = `COUNT(FUNDING_CONTRACT)`、`coverUrl` = `MATERIALS_URL` 第一条 `IMG`、`daysLeft` = `CEIL(DEADLINE - SYSDATE)`。

---

## 6. 项目详情

- **接口地址**：`GET /api/projects/{id}`
- **权限要求**：公开
- **后端落地方式**：CRUD + 聚合。主表 join `PROJECT_CATEGORY`、`USER_INFO`；材料按 `MATERIALS_URL` 解析；支持人次用子查询计数。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "projectId": 1,
    "title": "青禾智能温室控制终端",
    "description": "青禾把温湿度传感、灌溉阀控……",
    "categoryId": 1,
    "categoryName": "科技",
    "creatorName": "青禾农业科技",
    "creatorEmail": "qinghe@creator.com",
    "targetAmount": 300000.00,
    "intentAmount": 216500.00,
    "limitAmount": 5000.00,
    "successRate": 72.17,
    "supporterCount": 107,
    "deadline": "2027-01-18 23:59:59",
    "daysLeft": 41,
    "status": 1,
    "materials": {
      "images": ["./assets/images/project-01.jpg", "./assets/images/project-03.jpg"],
      "videos": [{ "url": "./assets/media/5s_video.mp4", "name": "项目宣传片.mp4", "size": "3.4 MB" }],
      "docs": [{ "format": "PDF", "name": "商业计划书.pdf", "size": "1.2 KB", "url": "./assets/docs/business-plan-demo.pdf" }]
    },
    "projectCreateTime": "2026-10-08 00:00:00",
    "projectUpdateTime": "2026-10-09 10:30:00"
  }
}
```

---

## 7. 签署电子认购合同

- **接口地址**：`POST /api/contracts/sign`
- **权限要求**：登录
- **后端落地方式**：PL/SQL 事务 `pkg_contract.sign_contract`。校验项目 `STATUS = 1`、`supportAmount <= LIMIT_AMOUNT`、金额 > 0；生成 `CONTRACT_NO`（`CF-yyyyMMdd-000n`）与人民币大写 `AMOUNT_UPPER`；`INSERT FUNDING_CONTRACT` 并 `UPDATE CROWD_PROJECT SET CURRENT_AMOUNT = CURRENT_AMOUNT + ?, PROJECT_UPDATE_TIME = SYSDATE`，同时写 `OPERATION_LOG`（`MODULE = 项目管理`，`OPERATION_TYPR = 状态变更`）。
- **请求体**：

```json
{ "projectId": 1, "supportAmount": 10000.00 }
```

- **响应体**：

```json
{
  "code": 201,
  "message": "电子认购协议签署成功",
  "data": {
    "contractId": 5001,
    "contractNo": "CF-20261208-0001",
    "projectId": 1,
    "projectTitle": "青禾智能温室控制终端",
    "creatorName": "青禾农业科技",
    "creatorEmail": "qinghe@creator.com",
    "investorName": "林知远",
    "investorEmail": "lin@backer.com",
    "supportAmount": 10000.00,
    "amountUpper": "壹万元整",
    "signTime": "2026-12-08 15:05:00"
  }
}
```

- **失败样例**：

```json
{ "code": 400, "message": "认购金额超过单人限额", "data": null }
```

---

## 8. 我的认购（分页）

- **接口地址**：`GET /api/contracts?pageNum=1&pageSize=10`
- **权限要求**：登录
- **后端落地方式**：CRUD 分页。`SELECT * FROM FUNDING_CONTRACT WHERE USER_ID = ? ORDER BY SIGN_TIME DESC`，关联项目标题与封面。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "total": 2,
    "summary": { "contractCount": 2, "totalAmount": 7000.00 },
    "list": [
      {
        "contractId": 2,
        "contractNo": "CF-20261201-0001",
        "projectId": 7,
        "projectTitle": "星图少儿编程机器人",
        "coverUrl": "./assets/images/project-07.jpg",
        "supportAmount": 5000.00,
        "signTime": "2026-12-01 09:15:44"
      }
    ]
  }
}
```

---

## 9. 合同详情

- **接口地址**：`GET /api/contracts/{id}`
- **权限要求**：登录（仅本人或管理员）
- **后端落地方式**：CRUD。合同 join 项目与双方用户，供合同页渲染条款。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "contractId": 2,
    "contractNo": "CF-20261201-0001",
    "projectId": 7,
    "projectTitle": "星图少儿编程机器人",
    "targetAmount": 300000.00,
    "creatorName": "星图教育科技",
    "creatorEmail": "xingtu@creator.com",
    "investorName": "林知远",
    "investorEmail": "lin@backer.com",
    "supportAmount": 5000.00,
    "amountUpper": "伍仟元整",
    "signTime": "2026-12-01 09:15:44",
    "projectCreateTime": "2026-11-12 00:00:00"
  }
}
```

---

## 10. 我发起的项目

- **接口地址**：`GET /api/my/projects`
- **权限要求**：登录
- **后端落地方式**：CRUD。`SELECT * FROM CROWD_PROJECT WHERE USER_ID = ? ORDER BY PROJECT_CREATE_TIME DESC`，附分类名、完成率、支持人次。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "total": 2,
    "list": [
      {
        "projectId": 12,
        "title": "社区旧衣再生工坊",
        "categoryId": 5,
        "categoryName": "公益",
        "targetAmount": 120000.00,
        "intentAmount": 48600.00,
        "successRate": 40.50,
        "supporterCount": 37,
        "status": 1,
        "deadline": "2027-02-20 23:59:59",
        "projectCreateTime": "2026-11-25 00:00:00"
      },
      {
        "projectId": 13,
        "title": "AI 智能错题本",
        "status": 4,
        "rejectReason": "项目介绍只写了功能设想，未说明资金的具体用途；材料中缺少商业计划书，请补齐后重新提交。"
      }
    ]
  }
}
```

---

## 11. 发布项目

- **接口地址**：`POST /api/projects`
- **权限要求**：登录
- **后端落地方式**：MyBatis-Plus CRUD。`INSERT CROWD_PROJECT`：`PROJECT_ID = SEQ_PROJECT.NEXTVAL`、`USER_ID = session.userId`、`STATUS = 0`、`CURRENT_AMOUNT = 0`、`MATERIALS_URL` 由上传结果按 `IMG|` `VID|` `DOC|` 拼接、`PROJECT_CREATE_TIME = PROJECT_UPDATE_TIME = SYSDATE`；同时写 `OPERATION_LOG`（`MODULE = 项目审核`，`OPERATION_TYPR = 状态变更`，结果「成功 · 提交待审核」）。
- **请求体**：

```json
{
  "title": "校园二手书循环计划",
  "categoryId": 5,
  "description": "校内每年毕业季会产生约 2 万册闲置教材……",
  "targetAmount": 60000.00,
  "limitAmount": 600.00,
  "deadline": "2027-03-10 23:59:59",
  "materialsUrl": "IMG|./assets/images/project-01.jpg\nDOC|PDF|商业计划书.pdf|1.2 MB|./assets/docs/business-plan-demo.pdf"
}
```

- **响应体**：

```json
{ "code": 201, "message": "项目已提交，等待审核", "data": { "projectId": 101, "status": 0 } }
```

---

## 12. 重新提交（已驳回 → 审核中）

- **接口地址**：`POST /api/projects/{id}/resubmit`
- **权限要求**：登录（仅发起人）
- **后端落地方式**：PL/SQL 过程。校验 `STATUS = 4` 且 `USER_ID = session.userId`，`UPDATE STATUS = 0, REJECT_REASON = NULL, PROJECT_UPDATE_TIME = SYSDATE`；写 `OPERATION_LOG`。
- **请求体**：同发布项目（只传改动字段亦可，后端按非空覆盖）。
- **响应体**：

```json
{ "code": 200, "message": "已重新提交，等待审核", "data": { "projectId": 13, "status": 0 } }
```

---

> 消息接口（13-15）为规划功能，当前版本暂未实现；个人中心「消息」页为占位。

## 13. 消息会话列表

- **接口地址**：`GET /api/messages/conversations`
- **权限要求**：登录
- **后端落地方式**：自定义 SQL。按对方 `USER_ID` 分组取最后一条消息与未读数：`COUNT(*) FILTER (IS_READ = 0)`；对方昵称取 `USER_INFO.USERNAME`。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "list": [
      {
        "peerId": 17,
        "peerName": "星图教育科技",
        "projectId": 7,
        "lastContent": "配套课程后续会另外收费吗？",
        "lastSendTime": "2026-12-06 19:03:00",
        "unreadCount": 2
      }
    ]
  }
}
```

---

## 14. 会话消息

- **接口地址**：`GET /api/messages?peerId=17&projectId=7`
- **权限要求**：登录
- **后端落地方式**：CRUD。`WHERE (SENDER_ID = me AND RECEIVER_ID = peer) OR (SENDER_ID = peer AND RECEIVER_ID = me) ORDER BY SEND_TIME`。
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "list": [
      { "chatId": 6, "senderId": 17, "receiverId": 1, "content": "编程机器人支持平板操作吗？", "isRead": 0, "sendTime": "2026-12-06 19:02:00" }
    ]
  }
}
```

---

## 15. 发送消息

- **接口地址**：`POST /api/messages`
- **权限要求**：登录
- **后端落地方式**：CRUD。`INSERT CHAT_MESSAGE`，`CHAT_ID = SEQ_CHAT.NEXTVAL`、`SENDER_ID = session.userId`、`IS_READ = 0`、`SEND_TIME = SYSDATE`。
- **请求体**：

```json
{ "receiverId": 17, "content": "支持平板，课程按学期更新。" }
```

- **响应体**：

```json
{ "code": 201, "message": "已发送", "data": { "chatId": 8, "sendTime": "2026-12-08 21:10:00" } }
```

---

## 16. 融资统计

- **接口地址**：`GET /api/stats/summary`
- **权限要求**：公开（普通用户与管理员共用）
- **后端落地方式**：`StatsMapper` 按分类、时间段、额度区间、成功率查询项目行，再由 `StatsService` 聚合 `overview` / `byCategory` / `byPeriod` / `ranking` / `scatter`。
- **查询参数**：`categoryId`、`startTime`、`endTime`、`minAmount`、`maxAmount`、`minSuccessRate`、`maxSuccessRate`
- **响应体（节选）**：

```json
{
  "code": 200,
  "message": "查询成功",
  "data": {
    "overview": {
      "totalProjects": 28,
      "totalIntentAmount": 4220100.00,
      "totalSupporters": 2407,
      "averageAmount": 1753.26,
      "overallSuccessRate": 54.55
    },
    "byCategory": [
      { "categoryId": 1, "categoryName": "科技", "projectCount": 6, "targetAmount": 2450000.00, "intentAmount": 1526500.00, "successRate": 50.00 }
    ],
    "byPeriod": [
      { "periodLabel": "2026-11", "projectCount": 3, "intentAmount": 372000.00 }
    ],
    "ranking": [
      { "projectId": 1, "title": "青禾智能温室控制终端", "intentAmount": 216500.00, "successRate": 72.17, "daysLeft": 41 }
    ],
    "scatter": [
      { "projectId": 1, "title": "青禾智能温室控制终端", "targetAmount": 300000.00, "successRate": 72.17, "intentAmount": 216500.00, "categoryName": "科技" }
    ]
  }
}
```

> `overallSuccessRate` 分母只算 `STATUS IN (2, 3)`；`averageAmount` = `SUM(SUPPORT_AMOUNT) / COUNT(FUNDING_CONTRACT)`，页面显示为整数元。

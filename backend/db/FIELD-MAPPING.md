# 页面数据 ↔ 数据库表 映射

> 数据库结构以 `backend/db/crebas.sql` 为准（6 张表，字段与类型不做任何变更）。
> 本文逐项说明：**页面上每一个可见信息，来自哪张表的哪一列，或者是哪几列算出来的。**

---

## 一、表结构速览

| 表 | 主键 | 关键列 | 承载什么 |
|---|---|---|---|
| `USER_INFO` | `USER_ID` | `USERNAME` `PASSWORD` `EMAIL` `ROLE` `USER_CREATE_TIME` `USER_UPDATE_TIME` | 普通用户 / 项目发起人 / 管理员 |
| `PROJECT_CATEGORY` | `CATEGORY_ID` | `CATEGORY_NAME` `CREATE_TIME` `UPDATE_TIME` | 科技 / 美食 / 家电 / 文化 / 公益 / 其他 |
| `CROWD_PROJECT` | `PROJECT_ID` | `USER_ID` `CATEGORY_ID` `TITLE` `DESCRIPTION` `TARGET_AMOUNT` `CURRENT_AMOUNT` `LIMIT_AMOUNT` `MATERIALS_URL` `STATUS` `REJECT_REASON` `DEADLINE` `PROJECT_CREATE_TIME` `PROJECT_UPDATE_TIME` | 项目主体 |
| `FUNDING_CONTRACT` | `CONTRACT_ID` | `PROJECT_ID` `USER_ID` `CONTRACT_NO` `SUPPORT_AMOUNT` `AMOUNT_UPPER` `SIGN_TIME` | 认购合同（一次认购一行） |
| `CHAT_MESSAGE` | `CHAT_ID` | `SENDER_ID` `RECEIVER_ID` `CONTENT` `IS_READ` `SEND_TIME` | 站内消息 |
| `OPERATION_LOG` | `LOG_ID` | `MODULE` `BEAR_ID` `OPERATION_TYPR` `OPERATION_RESULT` `OPTERATION_TIME` | 后台操作留痕（审核、分类增删改、状态变更） |

字段含义补充：

- `CROWD_PROJECT.CURRENT_AMOUNT`：意向认购金额。生产写入由签署接口累加维护；演示数据由生成器按该项目全部合同金额求和写入，因此与 `SUM(SUPPORT_AMOUNT)` 一致。
- `CROWD_PROJECT.STATUS`：见第四节取值表。
- `CROWD_PROJECT.REJECT_REASON`：审核驳回时填写的原因，仅 `STATUS = 4` 时有值。
- `CROWD_PROJECT.PROJECT_UPDATE_TIME`：项目最后一次被修改的时间（审核结论回写、`CURRENT_AMOUNT` 回写、信息变更都要更新它）。
- `PROJECT_CATEGORY.CREATE_TIME` / `UPDATE_TIME`：分类管理页「创建时间 / 更新时间」的来源，新建取 `CREATE_TIME`，改名或删除时刷新 `UPDATE_TIME`。
- `USER_INFO.USER_UPDATE_TIME`：账号资料最后修改时间。
- `OPERATION_LOG` 的列名按建表脚本原样保留拼写 `OPERATION_TYPR`（操作类型）与 `OPTERATION_TIME`（操作时间），查询与写入都沿用数据库拼写，不要在代码里「纠正」成 OPERATION_TYPE / OPERATION_TIME。
- `FUNDING_CONTRACT.AMOUNT_UPPER`：金额大写，签合同时由前端生成后落库，保证合同文本与数据一致。
- 上述创建时间 / 更新时间由 `plsql.sql` 中的触发器自动维护，规则见第十一节；后端 UPDATE 不必再手写更新时间。

---

## 二、页面字段映射

### 2.1 顶栏 / 页脚（所有页面）

| 页面元素 | 来源 |
|---|---|
| 右上角昵称「林知远」 | `USER_INFO.USERNAME`（当前登录用户） |
| 右上角头像圆点 | 派生：`USERNAME` 首字 + 固定底色，无头像列 |
| 品牌名、导航文案、页脚条款 | 静态文案，不落库 |

### 2.2 首页 hero 统计条

| 页面元素 | 来源 / 公式 |
|---|---|
| 累计意向认购 ¥127.3万 | `SUM(FUNDING_CONTRACT.SUPPORT_AMOUNT)` |
| 参与支持人次 1,829 | `COUNT(*) FROM FUNDING_CONTRACT` |
| 在筹项目 6 | `COUNT(*) FROM CROWD_PROJECT WHERE STATUS = 1` |
| 历史成功率 67% | `COUNT(STATUS=2) / COUNT(STATUS IN (2,3))` |

### 2.3 项目大厅

| 页面元素 | 来源 / 公式 |
|---|---|
| 分类标签（全部/科技/美食…） | `SELECT CATEGORY_NAME FROM PROJECT_CATEGORY` |
| 搜索「项目名称」 | `CROWD_PROJECT.TITLE`（可扩展 `DESCRIPTION` 模糊匹配） |
| 发布时间筛选 | `CROWD_PROJECT.PROJECT_CREATE_TIME` |
| 众筹额度筛选 | `CROWD_PROJECT.TARGET_AMOUNT` |
| 当前成功率筛选 | 派生：`CURRENT_AMOUNT / TARGET_AMOUNT` |
| 「共 N 个项目」 | 当前筛选条件下的 `COUNT(*)` |
| 卡片封面 | `MATERIALS_URL` 中第一条 `IMG` |
| 卡片状态角标 | `STATUS` → 文字/样式（第四节） |
| 卡片分类文字 | `PROJECT_CATEGORY.CATEGORY_NAME` |
| 卡片标题 | `CROWD_PROJECT.TITLE` |
| 卡片简介（3 行截断） | `CROWD_PROJECT.DESCRIPTION` 截断 |
| 进度条 / 完成率 72% | `CURRENT_AMOUNT / TARGET_AMOUNT` |
| 「¥ 21.6万 / 30万」 | 派生：`CURRENT_AMOUNT`、`TARGET_AMOUNT` 转「万」 |
| 「268 人已认购」 | `COUNT(*) FROM FUNDING_CONTRACT WHERE PROJECT_ID = ?` |
| 「剩余 46 天 / 已达成目标 / 已结束」 | `DEADLINE` 与当前日期比较；`STATUS = 2/3` 时直接给状态文案 |
| 分页 | 总数与每页 12 条，服务端 `ROWNUM` 分页 |

### 2.4 项目详情页

| 页面元素 | 来源 / 公式 |
|---|---|
| 面包屑项目名 | `CROWD_PROJECT.TITLE` |
| 封面 + 图集 | `MATERIALS_URL` 中 `IMG` 行（第一条即封面） |
| 演示视频（首图位） | `MATERIALS_URL` 中 `VID` 行 |
| 状态角标、分类、标题 | `STATUS`、`CATEGORY_NAME`、`TITLE` |
| 项目介绍正文 | `CROWD_PROJECT.DESCRIPTION` |
| 目标金额 / 意向认购金额 / 个人限额 | `TARGET_AMOUNT` / `CURRENT_AMOUNT` / `LIMIT_AMOUNT` |
| 完成率、支持人次、剩余天数 | 派生（同上） |
| 发起人名称 / 邮箱 | `USER_INFO.USERNAME` / `EMAIL`（由 `CROWD_PROJECT.USER_ID` 关联） |
| 发起时间、截止时间 | `PROJECT_CREATE_TIME` / `DEADLINE` |
| 「项目材料」列表 | `MATERIALS_URL` 中 `DOC` 行（格式、文件名、大小、地址） |
| 「相关内容」两栏 | 同分类且 `STATUS = 1` 的其他项目，按 `PROJECT_CREATE_TIME` 倒序取前 2 |
| 支持卡片「可支持金额」上限 | `LIMIT_AMOUNT` |
| 已支持状态 / 已认购金额 | 当前用户在该项目下的 `FUNDING_CONTRACT` 记录 |

### 2.5 合同签署页

| 页面元素 | 来源 |
|---|---|
| 合同编号 `CF-20261201-0001` | `FUNDING_CONTRACT.CONTRACT_NO` |
| 甲方（项目发起方）名称 / 邮箱 | `USER_INFO.USERNAME` / `EMAIL` |
| 乙方（认购人） | 当前用户 `USER_INFO` |
| 项目名称、目标金额、个人限额 | `CROWD_PROJECT` 对应列 |
| 认购金额 | `FUNDING_CONTRACT.SUPPORT_AMOUNT`（≤ `LIMIT_AMOUNT`） |
| 金额大写 | `FUNDING_CONTRACT.AMOUNT_UPPER` |
| 甲方签署日期 | `CROWD_PROJECT.PROJECT_CREATE_TIME`（甲方即发布方，发布日期视为甲方签署时点） |
| 乙方签署日期与时间 | `FUNDING_CONTRACT.SIGN_TIME`（签署后才有值） |

### 2.6 个人中心

| 页面元素 | 来源 / 公式 |
|---|---|
| 昵称、邮箱、角色、注册时间 | `USER_INFO.USERNAME` / `EMAIL` / `ROLE` / `USER_CREATE_TIME` |
| 头像圆点 | 派生：`USERNAME` 首字 |
| 已认购合同数 | `COUNT(*) FROM FUNDING_CONTRACT WHERE USER_ID = ?` |
| 累计认购金额 | `SUM(SUPPORT_AMOUNT) WHERE USER_ID = ?` |
| 参与项目数 | `COUNT(DISTINCT PROJECT_ID) WHERE USER_ID = ?` |
| 我的认购列表 | `FUNDING_CONTRACT` JOIN `CROWD_PROJECT`，按 `SIGN_TIME` 倒序 |
| 列表内金额 / 合同号 / 签署日期 | `SUPPORT_AMOUNT` / `CONTRACT_NO` / `SIGN_TIME` |
| 列表缩略图 | 对应项目 `MATERIALS_URL` 首条 `IMG` |
| 我发起的项目 | `SELECT * FROM CROWD_PROJECT WHERE USER_ID = 当前用户`；状态取 `STATUS`（演示账号拥有项目 11，状态为已驳回 `4`，用于演示重新提交），驳回原因取 `REJECT_REASON`，进度由 `CURRENT_AMOUNT / TARGET_AMOUNT` 派生 |
| 重新提交 | 读原项目行回显到发布表单；确认提交时 `UPDATE STATUS = 0, REJECT_REASON = NULL`（由「已驳回」回到审核队列） |
| 消息会话列表 | `CHAT_MESSAGE` 按对方 `USER_ID` 分组，取最后一条 `CONTENT` / `SEND_TIME` |
| 未读红点 | `COUNT(*) WHERE RECEIVER_ID = ? AND IS_READ = 0` |
| 气泡文本与时间 | `CHAT_MESSAGE.CONTENT` / `SEND_TIME` |
| 会话对象名称 | 对方 `USER_INFO.USERNAME` |

---

### 2.7 发布项目页

| 页面元素 | 写入 / 来源 |
|---|---|
| 项目标题输入框（0/100） | `CROWD_PROJECT.TITLE` |
| 分类胶囊（科技…其他） | `PROJECT_CATEGORY.CATEGORY_NAME` → 提交时换 `CATEGORY_ID` |
| 项目介绍文本域（0/2000） | `CROWD_PROJECT.DESCRIPTION` |
| 目标金额 | `CROWD_PROJECT.TARGET_AMOUNT` |
| 个人限额 | `CROWD_PROJECT.LIMIT_AMOUNT`（校验 ≤ 目标金额） |
| 截止日期（最早为明天） | `CROWD_PROJECT.DEADLINE`；下限由「当前时间 + 1 天」实时算出，页面不写死日期 |
| 项目图片（可多张） | `MATERIALS_URL` 的 `IMG` 行：第一条为封面，其余即详情页图集 |
| 补充材料（PDF/PPTX/视频） | `MATERIALS_URL` 的 `DOC` / `VID` 行 |
| 发起人 | `CROWD_PROJECT.USER_ID` = 当前登录用户 |
| 提交前《合规承诺与责任声明》勾选 | 不落库（真实实现可记一条签署日志）；确认后写入 `STATUS = 0` 进入审核队列 |
| 提交后状态 | `CROWD_PROJECT.STATUS = 0`（审核中） |
| 发布时间 | `CROWD_PROJECT.PROJECT_CREATE_TIME` |
| 右上角预览、完成情况清单 | 由上述字段实时派生，不额外落库 |

---

### 2.8 融资统计页

| 页面元素 | 来源 / 公式 |
|---|---|
| 累计意向认购 | `SUM(CROWD_PROJECT.CURRENT_AMOUNT)` |
| 参与支持人次 | `COUNT(*) FROM FUNDING_CONTRACT` |
| 平均单笔支持 | `SUM(SUPPORT_AMOUNT) / COUNT(*)` |
| 项目成功率（口径：已结束项目中达标比例） | `COUNT(STATUS=2) / COUNT(STATUS IN (2,3))` |
| 规模 × 完成率气泡图 | 横轴 `TARGET_AMOUNT`、纵轴 `CURRENT_AMOUNT / TARGET_AMOUNT`、气泡大小 `CURRENT_AMOUNT`、颜色 = 分类 |
| 分类项目数玫瑰图 | `GROUP BY PROJECT_CATEGORY.CATEGORY_NAME`：`COUNT(*)` |
| 筛选：分类 | `CROWD_PROJECT.CATEGORY_ID` → `PROJECT_CATEGORY.CATEGORY_NAME` |
| 筛选：时间段 | `CROWD_PROJECT.PROJECT_CREATE_TIME`（近 30 / 90 / 180 天） |
| 筛选：众筹额度 | `CROWD_PROJECT.TARGET_AMOUNT` 四档（≤10 万 / 10–30 万 / 30–50 万 / ≥50 万） |
| 筛选：成功率 | 派生 `CURRENT_AMOUNT / TARGET_AMOUNT`（<50% / 50–99% / ≥100%） |
| 排行表：剩余天数 | `CEIL(DEADLINE - SYSDATE)`，结束项目改用状态文案 |
| 排行表：单人限额 | `CROWD_PROJECT.LIMIT_AMOUNT` |
| 项目排行 | `ORDER BY CURRENT_AMOUNT DESC` / 完成率 / `DEADLINE` |
| 排行行内信息 | 缩略图 = `MATERIALS_URL` 首条 `IMG`；分类 / 状态 / 金额同详情页口径 |

---

### 2.9 登录 / 注册弹窗

| 页面元素 | 写入 / 查询 |
|---|---|
| 登录：电子邮箱 | 查询条件 `USER_INFO.EMAIL` |
| 登录：密码 | `USER_INFO.PASSWORD`（演示不做比对，真实实现比对 BCrypt 哈希） |
| 注册：电子邮箱 | 写入 `USER_INFO.EMAIL`（唯一性校验） |
| 注册：邮箱验证码 | 不落库；演示固定 `123456`，真实实现为 Spring Mail + 内存缓存（5 分钟过期） |
| 注册：用户名 | 写入 `USER_INFO.USERNAME` |
| 注册：密码 | 写入 `USER_INFO.PASSWORD`（真实实现存 BCrypt 哈希） |
| 角色 | 写入 `USER_INFO.ROLE`，普通用户 `0`、管理员 `1` |
| 注册时间 | 写入 `USER_INFO.USER_CREATE_TIME` |
| 忘记密码：邮箱 + 验证码 + 新密码 | 校验 `USER_INFO.EMAIL` 存在，成功后更新 `USER_INFO.PASSWORD` |
| 登录后顶栏昵称 | 读取 `USER_INFO.USERNAME`（头像取首字） |

---

### 2.10 管理员端（工作台 / 项目审核 / 项目管理 / 分类管理 / 平台统计）

**工作台**

| 页面元素 | 来源 / 公式 |
|---|---|
| 待审核项目数、队列 | `SELECT * FROM CROWD_PROJECT WHERE STATUS = 0`（按 `PROJECT_CREATE_TIME` 排序） |
| 等待时长、超 48 小时标红 | `SYSDATE - PROJECT_CREATE_TIME`（48 小时阈值是页面规则，不落库） |
| 今日新增意向认购 | `SUM(SUPPORT_AMOUNT) FROM FUNDING_CONTRACT WHERE SIGN_TIME` 为当日 |
| 众筹中项目数 | `COUNT(*) FROM CROWD_PROJECT WHERE STATUS = 1` |
| 近 7 日审核通过率 | `OPERATION_LOG WHERE MODULE = '项目审核' AND OPTERATION_TIME` 近 7 天，通过条数 ÷ 结论条数 |
| 最近审核记录 | `SELECT * FROM OPERATION_LOG ORDER BY OPTERATION_TIME DESC`（`OPERATION_TYPR` 取「审核通过 / 审核驳回」，`OPERATION_RESULT` 取结果说明） |
| 需要关注 | 派生聚合：超期未审数、分类零新增、驳回率 |

**项目审核**

| 页面元素 | 来源 / 公式 |
|---|---|
| 审核列表 | `CROWD_PROJECT` join `USER_INFO`、`PROJECT_CATEGORY`；待审 = `STATUS = 0`，已通过 = `STATUS = 1`，已驳回 = `STATUS = 4` |
| 审核要点（介绍 / 图片 / 文档 / 金额 / 材料数） | 派生：`LENGTH(DESCRIPTION)`、`MATERIALS_URL` 解析出的资源条数、`TARGET_AMOUNT`、`LIMIT_AMOUNT` |
| 材料区（图 / 视频 / 文档） | `MATERIALS_URL` 按第三节规则解析 |
| 通过 | `UPDATE CROWD_PROJECT SET STATUS = 1, PROJECT_UPDATE_TIME = SYSDATE WHERE PROJECT_ID = ?` |
| 驳回 | `UPDATE CROWD_PROJECT SET STATUS = 4, REJECT_REASON = ?, PROJECT_UPDATE_TIME = SYSDATE`；原因写入 `REJECT_REASON` |
| 审核记录时间线 | 由 `PROJECT_CREATE_TIME`（提交）+ 对应 `OPERATION_LOG` 行拼出 |

**项目管理**

| 页面元素 | 来源 / 公式 |
|---|---|
| 统计概览 | 全部由 `CROWD_PROJECT` 聚合（总数、众筹中意向认购、成功率、7 天内截止） |
| 表格：项目 / 发起人 / 分类 / 目标金额 | `TITLE`、`USER_INFO.USERNAME`、`CATEGORY_NAME`、`TARGET_AMOUNT` |
| 表格：意向认购 / 完成率 | `CURRENT_AMOUNT`、`CURRENT_AMOUNT / TARGET_AMOUNT` |
| 表格：截止时间 | `DEADLINE`（众筹中另派生剩余天数） |
| 表格：状态 | `STATUS`（取值见第四节） |
| 详情：融资信息 | 同上 + `COUNT(FUNDING_CONTRACT)` 作为支持人次 |
| 详情：更新时间 | `PROJECT_UPDATE_TIME`（当前原型未展示，接口预留） |

**分类管理**

| 页面元素 | 来源 / 写入 |
|---|---|
| 分类列表、关联项目数 | `PROJECT_CATEGORY` + `COUNT(CROWD_PROJECT WHERE CATEGORY_ID = ?)` |
| 创建时间 / 更新时间 | `CREATE_TIME` / `UPDATE_TIME` |
| 新增分类 | `INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME) VALUES (SEQ_CATEGORY.NEXTVAL, ?, SYSDATE, SYSDATE)` |
| 编辑分类（改名） | **仅当该分类没有关联项目时允许**：先查 `COUNT(CROWD_PROJECT WHERE CATEGORY_ID = ?)`，> 0 直接拒绝并提示先调整项目分类；= 0 才 `UPDATE PROJECT_CATEGORY SET CATEGORY_NAME = ?, UPDATE_TIME = SYSDATE`。项目通过 `CATEGORY_ID` 关联，改名本身不需要动 `CROWD_PROJECT` |
| 删除分类 | 同样要求无关联项目：`COUNT(CROWD_PROJECT)` > 0 直接拒绝（外键 `FK_CROWD_PR_INCLUDE_PROJECT_` 也会拦）；= 0 才 `DELETE` |
| 名称非空 / 不重复 | `CATEGORY_NAME` 非空 + 业务层唯一性校验（建表未加唯一索引） |

**平台统计**

| 页面元素 | 来源 / 公式 |
|---|---|
| 四个核心指标 | `COUNT(CROWD_PROJECT)`、`SUM(TARGET_AMOUNT)`、`SUM(CURRENT_AMOUNT)`、成功率 |
| 项目成功率 | `COUNT(STATUS = 2) / COUNT(STATUS IN (2, 3))`，即分母只算「筹款成功 + 筹款失败」，审核中与众筹中不计入 |
| 月度趋势 | `TO_CHAR(PROJECT_CREATE_TIME,'YYYY-MM')` 分组统计项目数与认购金额 |
| 分类对比 | `GROUP BY CATEGORY_ID` 汇总 `TARGET_AMOUNT` / `CURRENT_AMOUNT` |
| 状态分布 | `GROUP BY STATUS` |
| 目标金额区间 | 对 `TARGET_AMOUNT` 分桶计数 |
| 完成率分布 | 对 `CURRENT_AMOUNT / TARGET_AMOUNT` 分桶，仅统计 `STATUS IN (1,2,3)` |

> 两套状态枚举不要混用：`CROWD_PROJECT.STATUS` 是数据库口径（0 审核中 / 1 众筹中 / 2 筹款成功 / 3 筹款失败 / 4 已驳回）；「项目审核」页显示的「待审核 / 已通过 / 已驳回」是同一列在审核语境下的文案（0 / 1 / 4）。

---

### 2.11 操作日志

| 页面元素 | 来源 / 写入 |
|---|---|
| 操作时间 | `OPERATION_LOG.OPTERATION_TIME`，默认倒序 |
| 所属模块 | `OPERATION_LOG.MODULE`（项目审核 / 项目管理 / 分类管理） |
| 被操作者 | `OPERATION_LOG.BEAR_ID`；按模块关联 `CROWD_PROJECT.PROJECT_ID` / `PROJECT_CATEGORY.CATEGORY_ID` / `USER_INFO.USER_ID`，页面显示标题与编号 |
| 操作类型 | `OPERATION_LOG.OPERATION_TYPR`（审核通过、审核驳回、状态变更、新增分类、修改分类、删除分类） |
| 操作结果标签 | 取 `OPERATION_RESULT` 的前缀：`成功 · …` → 绿色「成功」，`失败 · …` → 红色「失败」 |
| 操作结果说明 | `OPERATION_RESULT` 去掉前缀后的摘要 |
| 模块 / 类型 / 结果筛选 | 分别过滤 `MODULE`、`OPERATION_TYPR`、`OPERATION_RESULT` 前缀 |
| 时间范围筛选 | `OPTERATION_TIME >= SYSDATE - N`（近 7 / 30 / 90 天） |
| 关键词搜索 | `MODULE`、`OPERATION_TYPR`、`OPERATION_RESULT`、被操作者标题模糊匹配 |
| 分页 | `ORDER BY OPTERATION_TIME DESC` 分页查询，每页 10 条 |

> `OPERATION_RESULT` 为 `VARCHAR2(20 CHAR)`，结果文案统一写成「成功 · 摘要」或「失败 · 摘要」，总长度不超过 20 个字符。必须使用 `CHAR` 语义——Oracle 默认按字节计长，中文每字约 3 字节，`VARCHAR2(20)` 装不下这些文案。

---

## 三、`MATERIALS_URL` 编码规范（图集 / 视频 / 材料）

数据库没有独立的图片表，所有媒体资源都放在 `CROWD_PROJECT.MATERIALS_URL`（`VARCHAR2(2000)`）里：
**一行一个资源，字段用 `|` 分隔**。

```
IMG|./assets/images/project-01.jpg            图片；第一条 IMG 即封面，其余进图集
VID|./assets/media/5s_video.mp4|项目宣传片.mp4|3.4 MB
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx
DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav
```

解析规则（`design/client/data.js` 的 `parseMaterialsUrl()` 即此实现）：

1. 按行切分，忽略空行；
2. 首段是类型：`IMG` / `VID` / `DOC`；
3. `IMG` → 图集（第 1 条作为封面）；`VID` → 详情页首图位视频；`DOC` → 「项目材料」列表；
4. `DOC` 的格式决定打开方式：`PDF` 新标签页打开，`PPTX` / `WAV` 下载；
5. 2000 字符足够放 3 张图 + 1 个视频 + 3 份材料（演示数据约 400 字符）。

---

## 四、`STATUS` 取值

| 值 | 页面文案 | 卡片角标样式 | 说明 |
|---|---|---|---|
| 0 | 审核中 | 深色半透明 | 提交待审，不出现在大厅默认筛选里 |
| 1 | 众筹中 | 黑色半透明 | 正常募集 |
| 2 | 筹款成功 | 白色 | 到期达标 |
| 3 | 筹款失败 | 白色（弱） | 到期未达标 |
| 4 | 已驳回 | 深色半透明 | 审核不通过，配合 `REJECT_REASON` 显示原因 |

---

## 五、派生值清单（不落库，查询时算）

| 派生值 | 公式 |
|---|---|
| 完成率 | `CURRENT_AMOUNT / TARGET_AMOUNT` |
| 剩余天数 | `CEIL(DEADLINE - SYSDATE)`，已结束项目改用状态文案 |
| 支持人次 | `COUNT(FUNDING_CONTRACT)` |
| 金额「万」文案 | `FLOOR(amount / 10000 * 10) / 10`，整数不带小数 |
| 头像 | `USERNAME` 首字 |
| 合同编号 | 生成规则 `CF-yyyymmdd-000n`，落库在 `CONTRACT_NO` |

---

## 六、演示数据与数据库的关系

- `backend/db/demo_projects.sql`：**唯一的演示数据脚本**，同时承担两个职责——
  1. **页面数据**：432 个用户、34 个项目——其中 28 个已发布（众筹中 / 筹款成功 / 筹款失败）、3 个审核中、3 个已驳回；覆盖 6 个分类、不同额度/成功率/发布时间，含发起人、`MATERIALS_URL`、2,407 份认购合同、24 条消息与 20 条操作日志。演示账号林知远拥有 5 个不同状态的项目、21 份认购合同；
  2. **校验数据**：导入后执行 `verify.sql`，12 项不变式应全部返回 0 行（6.2 管理员数量应返回 1）。
- `design/client/data.js`：用户端页面投影，字段名与列名对应关系见文件内行内注释。
- `design/admin/admin-data.js`：管理员端投影，`ADMIN_PROJECTS` ↔ `CROWD_PROJECT`、`ADMIN_CATEGORIES` ↔ `PROJECT_CATEGORY`、`ADMIN_ACTIVITY` ↔ `OPERATION_LOG`。

> 早期另有一份 `seed.sql` 专门做校验 fixture，已合并进本文件：两者的差异只在「意向认购金额是否等于合同合计」，而演示数据需要在页面上显示历史累计值，因此该项校验随合并一并取消。

---

## 七、将来要用到的数据（同样不改表）

| 规划功能 | 需要的数据 | 现有列是否够 |
|---|---|---|
| 融资统计（按分类 / 时间 / 金额聚合） | `CROWD_PROJECT` 全表 + `PROJECT_CATEGORY` + `FUNDING_CONTRACT` | 够，纯聚合查询 |
| 发起项目（填写表单） | INSERT `CROWD_PROJECT`（`STATUS = 0`） | 够 |
| 项目审核 / 驳回 | UPDATE `STATUS`、`REJECT_REASON`、`PROJECT_UPDATE_TIME` | 够 |
| 后台操作留痕（审核 / 分类增删改） | INSERT `OPERATION_LOG`（`MODULE`、`BEAR_ID`、`OPERATION_TYPR`、`OPERATION_RESULT`、`OPTERATION_TIME`） | 够，按被操作对象查询时按模块关联项目/分类/用户 |
| 分类管理（增删改 + 创建/更新时间） | `PROJECT_CATEGORY` 的 `CREATE_TIME` / `UPDATE_TIME` | 够 |
| 支付与签约 | INSERT `FUNDING_CONTRACT`，同时回写 `CURRENT_AMOUNT` | 够 |
| 消息中心 | INSERT / UPDATE `CHAT_MESSAGE`（`IS_READ`） | 够 |
| 个人中心 | `USER_INFO` + `FUNDING_CONTRACT` + `CROWD_PROJECT` | 够 |
| 项目进度更新（若要做） | 复用 `OPERATION_LOG`（`MODULE = '项目进展'`）记录，正文仍放 `DESCRIPTION` 或另加表 | 记录日志够用；独立进展表**需补充**（页面暂不展示） |

---

## 八、核对方式

1. 打开任意页面，找到一处文字 → 在本文第二节查到对应列；
2. 需要验证具体数值时执行：

```sql
-- 某个项目在页面上会显示的全部字段
SELECT p.PROJECT_ID, p.TITLE, c.CATEGORY_NAME, p.DESCRIPTION,
       p.TARGET_AMOUNT, p.CURRENT_AMOUNT, p.LIMIT_AMOUNT,
       p.STATUS, p.DEADLINE, p.PROJECT_CREATE_TIME, p.PROJECT_UPDATE_TIME, p.MATERIALS_URL,
       u.USERNAME AS CREATOR_NAME, u.EMAIL AS CREATOR_EMAIL,
       ROUND(p.CURRENT_AMOUNT / p.TARGET_AMOUNT * 100, 0) AS RATE,
       (SELECT COUNT(*) FROM FUNDING_CONTRACT f WHERE f.PROJECT_ID = p.PROJECT_ID) AS SUPPORTERS
FROM CROWD_PROJECT p
JOIN PROJECT_CATEGORY c ON c.CATEGORY_ID = p.CATEGORY_ID
JOIN USER_INFO u ON u.USER_ID = p.USER_ID
WHERE p.PROJECT_ID = 1;
```

---

## 九、序列（SEQUENCE）用法

建表脚本为每张业务表各建了一条序列，插入时不手工指定主键：

| 序列 | 用于 | 插入示例 |
|---|---|---|
| `SEQ_USER_INFO` | `USER_INFO.USER_ID` | `INSERT INTO USER_INFO (USER_ID, ...) VALUES (SEQ_USER_INFO.NEXTVAL, ...)` |
| `SEQ_CATEGORY` | `PROJECT_CATEGORY.CATEGORY_ID` | 分类新增 |
| `SEQ_PROJECT` | `CROWD_PROJECT.PROJECT_ID` | 发布项目 |
| `SEQ_CONTRACT` | `FUNDING_CONTRACT.CONTRACT_ID` | 签署认购 |
| `SEQ_CHAT` | `CHAT_MESSAGE.CHAT_ID` | 发送消息 |
| `SEQ_OPERATION_LOG` | `OPERATION_LOG.LOG_ID` | 写后台操作日志 |

演示数据（`demo_projects.sql`）为便于复现，直接写了固定主键；脚本末尾把 `SEQ_USER_INFO` / `SEQ_CATEGORY` / `SEQ_PROJECT` / `SEQ_CHAT` / `SEQ_OPERATION_LOG` 重启到 `1000`，`SEQ_CONTRACT` 重启到 `5000`，避免后续插入与演示主键冲突。生产写入仍走序列。

---

## 十、`OPERATION_LOG` 口径

后台每一次会改变数据的操作都追加一行日志，不修改、不删除历史行：

| 列 | 取值约定 |
|---|---|
| `MODULE` | 操作发生的模块：`项目审核` / `项目管理` / `分类管理` / `用户管理` |
| `BEAR_ID` | 被操作对象 ID：项目审核/项目管理为项目 ID，分类管理为分类 ID，用户管理为用户 ID；日志页按模块关联对应标题 |
| `OPERATION_TYPR` | 操作类型：`审核通过` `审核驳回` `新增分类` `修改分类` `删除分类` `状态变更` |
| `OPERATION_RESULT` | 结果与影响，如「项目 1041 转入众筹中」「分类 3 已删除」；驳回时写入原因摘要 |
| `OPTERATION_TIME` | 操作时间戳，写 `SYSDATE` |

列名拼写以建表脚本为准（`OPERATION_TYPR`、`OPTERATION_TIME`）。工作台「最近审核记录」直接读这张表最新的若干行；项目审核详情里的时间线则是 `CROWD_PROJECT.PROJECT_CREATE_TIME` 加上该项目相关的日志行。

---

## 十一、创建 / 更新时间触发器

`plsql.sql` 为三张带创建 / 更新时间的表建立了触发器：

| 触发器 | 表 | INSERT | UPDATE |
|---|---|---|---|
| `TRG_USER_INFO_TIME` | `USER_INFO` | `USER_CREATE_TIME` 为空则取 `SYSTIMESTAMP`；`USER_UPDATE_TIME` 为空则等于 `USER_CREATE_TIME` | `USER_UPDATE_TIME = SYSTIMESTAMP` |
| `TRG_PROJECT_CATEGORY_TIME` | `PROJECT_CATEGORY` | `CREATE_TIME` / `UPDATE_TIME` 规则同上 | `UPDATE_TIME = SYSTIMESTAMP` |
| `TRG_CROWD_PROJECT_TIME` | `CROWD_PROJECT` | `PROJECT_CREATE_TIME` / `PROJECT_UPDATE_TIME` 规则同上 | `PROJECT_UPDATE_TIME = SYSTIMESTAMP` |

- INSERT 时显式传入的非空时间不会被覆盖，`demo_projects.sql` 的历史时间因此能原样保留。
- UPDATE 时更新时间一律刷新为当前系统时间；后端不必再手写 `PROJECT_UPDATE_TIME = SYSDATE`。
- 重新执行 `crebas.sql` 会先删表，触发器随之删除；随后执行 `plsql.sql` 重建触发器与 PL/SQL 包。
- `FUNDING_CONTRACT`、`CHAT_MESSAGE`、`OPERATION_LOG` 只有单一时间列，不加触发器。

-- ==========================================================
-- 双创众筹管理系统 - 数据不变式校验（对账脚本）
-- 用途：
--   1. 每次导入 demo_projects.sql 后执行，确认数据自洽
--   2. 第六章"系统测试"中的数据库一致性测试用例
--   3. 后端联调阶段排查"进度条对不上"问题的第一步
--
-- 说明：「已筹金额 = 合同合计」这项不再校验——演示数据里的 CURRENT_AMOUNT
--   是页面上的历史累计值，只落了少量合同明细，两者本就不同源。
-- 判定标准：每条查询都应返回 0 行（检查 5.2 例外，应返回 1 且数量为 1）。
-- 任一条返回数据，说明该不变式被破坏，需立即修复。
-- ==========================================================


-- ----------------------------------------------------------
-- 检查 1：单份合同金额不得超过项目的单人限额
-- 预期：0 行
-- ----------------------------------------------------------
SELECT c.CONTRACT_NO            AS "合同编号",
       c.PROJECT_ID             AS "项目ID",
       c.USER_ID                AS "认购人ID",
       c.SUPPORT_AMOUNT         AS "认购金额",
       p.LIMIT_AMOUNT           AS "单人限额"
FROM FUNDING_CONTRACT c
JOIN CROWD_PROJECT p ON p.PROJECT_ID = c.PROJECT_ID
WHERE c.SUPPORT_AMOUNT > p.LIMIT_AMOUNT;


-- ----------------------------------------------------------
-- 检查 2：同一用户在同一项目上的累计认购额不得超过单人限额
--        （即使单份合规，多份累加也可能越限）
-- 预期：0 行
-- ----------------------------------------------------------
SELECT c.PROJECT_ID                AS "项目ID",
       c.USER_ID                   AS "认购人ID",
       SUM(c.SUPPORT_AMOUNT)       AS "累计认购额",
       MAX(p.LIMIT_AMOUNT)         AS "单人限额",
       COUNT(*)                    AS "合同份数"
FROM FUNDING_CONTRACT c
JOIN CROWD_PROJECT p ON p.PROJECT_ID = c.PROJECT_ID
GROUP BY c.PROJECT_ID, c.USER_ID
HAVING SUM(c.SUPPORT_AMOUNT) > MAX(p.LIMIT_AMOUNT);


-- ----------------------------------------------------------
-- 检查 3：状态为"筹款成功"(2) 的项目，已筹必须达到目标
-- 预期：0 行
-- ----------------------------------------------------------
SELECT p.PROJECT_ID     AS "项目ID",
       p.TITLE          AS "项目名称",
       p.TARGET_AMOUNT  AS "目标金额",
       p.CURRENT_AMOUNT AS "已筹金额"
FROM CROWD_PROJECT p
WHERE p.STATUS = 2
  AND p.CURRENT_AMOUNT < p.TARGET_AMOUNT;


-- ----------------------------------------------------------
-- 检查 4：状态为"筹款成功"(2) 或"筹款失败"(3) 的项目，截止时间必须已过
--        （状态 1 众筹中 的项目截止时间必须未到）
-- 预期：0 行
-- ----------------------------------------------------------
SELECT p.PROJECT_ID AS "项目ID",
       p.TITLE      AS "项目名称",
       p.STATUS     AS "状态",
       p.DEADLINE   AS "截止时间",
       CASE WHEN p.DEADLINE < SYSTIMESTAMP THEN '已过期' ELSE '未到期' END AS "实际状态"
FROM CROWD_PROJECT p
WHERE (p.STATUS IN (2, 3) AND p.DEADLINE > SYSTIMESTAMP)
   OR (p.STATUS = 1      AND p.DEADLINE < SYSTIMESTAMP);


-- ----------------------------------------------------------
-- 检查 5：角色取值只能是 0 或 1，且全平台有且仅有一个管理员
-- 预期：检查 5.1 返回 0 行；检查 5.2 返回 1 行且数量为 1
-- ----------------------------------------------------------
-- 5.1 非法角色值
SELECT USER_ID AS "用户ID", USERNAME AS "用户名", ROLE AS "角色值"
FROM USER_INFO
WHERE ROLE NOT IN (0, 1) OR ROLE IS NULL;

-- 5.2 管理员数量
SELECT COUNT(*) AS "管理员数量" FROM USER_INFO WHERE ROLE = 1;


-- ----------------------------------------------------------
-- 检查 6：分类必须是需求规定的六大类之一，且不能重复
-- 预期：0 行
-- ----------------------------------------------------------
SELECT CATEGORY_ID AS "分类ID", CATEGORY_NAME AS "分类名称"
FROM PROJECT_CATEGORY
WHERE CATEGORY_NAME NOT IN ('科技', '美食', '家电', '文化', '公益', '其他');

SELECT CATEGORY_NAME AS "重复分类", COUNT(*) AS "出现次数"
FROM PROJECT_CATEGORY
GROUP BY CATEGORY_NAME
HAVING COUNT(*) > 1;


-- ----------------------------------------------------------
-- 检查 7：合同的数字金额与人民币大写必须匹配、编号必须唯一
--        大写文本无法用 SQL 反算，此处只校验非空与编号唯一性；
--        金额大写转换的等价性由后端单元测试保证。
-- 预期：0 行
-- ----------------------------------------------------------
SELECT c.CONTRACT_NO AS "合同编号"
FROM FUNDING_CONTRACT c
WHERE c.AMOUNT_UPPER IS NULL
   OR TRIM(c.AMOUNT_UPPER) IS NULL
   OR c.SUPPORT_AMOUNT <= 0;

SELECT CONTRACT_NO AS "重复合同编号", COUNT(*) AS "出现次数"
FROM FUNDING_CONTRACT
GROUP BY CONTRACT_NO
HAVING COUNT(*) > 1;


-- ----------------------------------------------------------
-- 检查 8：合同不得指向不存在或状态不可认购的项目
--        合法可认购状态：1 众筹中（历史合同所属项目可为 2 成功 / 3 失败）
-- 预期：0 行
-- ----------------------------------------------------------
SELECT c.CONTRACT_NO AS "合同编号", p.STATUS AS "项目状态"
FROM FUNDING_CONTRACT c
JOIN CROWD_PROJECT p ON p.PROJECT_ID = c.PROJECT_ID
WHERE p.STATUS IN (0, 4);   -- 审核中 / 已驳回的项目不应存在认购合同


-- ----------------------------------------------------------
-- 检查 9：驳回的项目必须填写驳回原因
-- 预期：0 行
-- ----------------------------------------------------------
SELECT PROJECT_ID AS "项目ID", TITLE AS "项目名称"
FROM CROWD_PROJECT
WHERE STATUS = 4 AND (REJECT_REASON IS NULL OR TRIM(REJECT_REASON) IS NULL);


-- ----------------------------------------------------------
-- 检查 10：项目更新时间不得早于创建时间
-- 预期：0 行
-- ----------------------------------------------------------
SELECT PROJECT_ID AS "项目ID", TITLE AS "项目名称",
       PROJECT_CREATE_TIME AS "创建时间", PROJECT_UPDATE_TIME AS "更新时间"
FROM CROWD_PROJECT
WHERE PROJECT_UPDATE_TIME IS NOT NULL
  AND PROJECT_CREATE_TIME IS NOT NULL
  AND PROJECT_UPDATE_TIME < PROJECT_CREATE_TIME;

-- ----------------------------------------------------------
-- 检查 11：分类更新时间不得早于创建时间
-- 预期：0 行
-- ----------------------------------------------------------
SELECT CATEGORY_ID AS "分类ID", CATEGORY_NAME AS "分类名称",
       CREATE_TIME AS "创建时间", UPDATE_TIME AS "更新时间"
FROM PROJECT_CATEGORY
WHERE UPDATE_TIME IS NOT NULL
  AND CREATE_TIME IS NOT NULL
  AND UPDATE_TIME < CREATE_TIME;

-- ----------------------------------------------------------
-- 检查 12：后台操作日志的关键列不得为空
--        列名沿用建表脚本拼写 OPERATION_TYPR / OPTERATION_TIME
-- 预期：0 行
-- ----------------------------------------------------------
SELECT LOG_ID AS "日志ID", MODULE AS "模块"
FROM OPERATION_LOG
WHERE MODULE IS NULL
   OR OPERATION_TYPR IS NULL
   OR OPTERATION_TIME IS NULL;

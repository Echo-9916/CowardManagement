/*==============================================================*/
/* 演示数据：与页面一致的 11 个项目（含 1 个审核中、1 个已驳回）   */
/*                                                              */
/* 用途：在空库上跑一遍，页面大厅/详情/个人中心里看到的每一个值   */
/*       都能在此查到出处（字段映射见 FIELD-MAPPING.md）。        */
/* 与 verify.sql 的关系：本文件同时充当数据不变式的校验数据，     */
/*       导入后执行 verify.sql 应全部返回 0 行。                   */
/*                                                              */
/* 执行顺序：先跑 crebas.sql 建表，再执行本文件。                 */
/*==============================================================*/

-- 分类：与页面筛选标签一致
INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME)
VALUES (1, '科技', TIMESTAMP '2026-03-12 09:20:00', TIMESTAMP '2026-11-26 15:40:00');
INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME)
VALUES (2, '美食', TIMESTAMP '2026-03-12 09:45:00', TIMESTAMP '2026-11-18 10:22:00');
INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME)
VALUES (3, '家电', TIMESTAMP '2026-03-12 10:08:00', TIMESTAMP '2026-12-02 09:05:00');
INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME)
VALUES (4, '文化', TIMESTAMP '2026-03-15 11:30:00', TIMESTAMP '2026-10-30 16:48:00');
INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME)
VALUES (5, '公益', TIMESTAMP '2026-03-15 14:05:00', TIMESTAMP '2026-12-05 14:12:00');
INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME)
VALUES (6, '其他', TIMESTAMP '2026-04-02 08:55:00', TIMESTAMP '2026-09-21 11:30:00');

-- 用户：1 号是演示登录账号「林知远」，2 号是管理员「周敏」，11–19 是 9 个项目的发起人
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (1, '林知远', '$2b$10$demo', 'lin@backer.com', 0, TIMESTAMP '2026-03-12 10:20:00', TIMESTAMP '2026-03-12 10:20:00');

INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (2, '周敏', '$2b$10$demo', 'zhoumin@admin.com', 1, TIMESTAMP '2026-03-10 09:00:00', TIMESTAMP '2026-12-08 20:00:00');

INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (11, '青禾农业科技', '$2b$10$demo', 'qinghe@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (12, '老灶台食品', '$2b$10$demo', 'laozaotai@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (13, '静眠电器', '$2b$10$demo', 'jingmian@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (14, '运河影像工作室', '$2b$10$demo', 'yunhe@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (15, '山花助学计划', '$2b$10$demo', 'shanhua@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (16, '竹语新材料', '$2b$10$demo', 'zhuyu@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (17, '星图教育科技', '$2b$10$demo', 'xingtu@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (18, '云岭茶业', '$2b$10$demo', 'yunling@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (20, '陈一舟', '$2b$10$demo', 'chenyz@campus.edu.cn', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');
INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (21, '李朔', '$2b$10$demo', 'lishuo@zhike.ai', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');

INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME)
VALUES (19, '暖芯生活', '$2b$10$demo', 'nuanxin@creator.com', 0, TIMESTAMP '2026-09-02 09:00:00', TIMESTAMP '2026-09-02 09:00:00');

-- 项目：MATERIALS_URL 编码见 FIELD-MAPPING.md 第三节
-- 项目 1：科技 | 众筹中 | 目标 30 万 / 限额 5,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  1, 11, 1,
  '青禾智能温室控制终端',
  '青禾把温湿度传感、灌溉阀控和手机端提醒做进一台 300 元级的终端，农户不需要改造大棚电路，插上就能用。目前已在 3 个县域的 60 个大棚完成试点，平均节水 23%、减少病害损失 18%。本轮募集用于模具开模与小批量生产。',
  300000.00, 216500.00, 5000.00,
  'IMG|./assets/images/project-01.jpg
IMG|./assets/images/project-03.jpg
IMG|./assets/images/project-07.jpg
VID|./assets/media/5s_video.mp4|项目宣传片.mp4|3.4 MB
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx
DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav',
  1, NULL,
  TO_TIMESTAMP('2027-01-18 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-10-08 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-10-09 10:30:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 2：美食 | 筹款成功 | 目标 12 万 / 限额 2,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  2, 12, 2,
  '老灶台·非遗手工辣酱',
  '老灶台辣酱坚持柴火慢熬 6 小时，不加防腐剂与增稠剂。第三代传承人计划把家庭作坊升级为符合 SC 标准的标准化车间，产能从每月 800 瓶提升到 5000 瓶，同时保留手工熬制工艺。',
  120000.00, 131200.00, 2000.00,
  'IMG|./assets/images/project-02.jpg
IMG|./assets/images/project-08.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx',
  2, NULL,
  TO_TIMESTAMP('2026-11-30 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-08-15 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-30 23:59:59', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 3：家电 | 众筹中 | 目标 50 万 / 限额 10,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  3, 13, 3,
  '静眠低噪除湿机 S1',
  '传统除湿机在卧室里像一台小空调，静眠 S1 用双转子压缩机 + 阻尼风道把运行噪音压到 28 分贝，夜间模式几乎听不见。日除湿量 12L，适合 15–25㎡ 卧室与衣柜空间。',
  500000.00, 187300.00, 10000.00,
  'IMG|./assets/images/project-03.jpg
IMG|./assets/images/project-09.jpg
IMG|./assets/images/project-01.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav',
  1, NULL,
  TO_TIMESTAMP('2027-01-10 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-02 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-03 09:15:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 4：文化 | 众筹中 | 目标 20 万 / 限额 3,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  4, 14, 4,
  '《运河人家》口述史纪录片',
  '摄制组用两年时间走访京杭运河沿线 6 个城市，记录 40 位平均年龄 74 岁的老船工的口述与生活影像，剪辑成 90 分钟纪录片与 12 集短视频，成片将捐赠给沿线地方志馆与高校图书馆。',
  200000.00, 98000.00, 3000.00,
  'IMG|./assets/images/project-04.jpg
IMG|./assets/images/project-05.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf',
  1, NULL,
  TO_TIMESTAMP('2027-01-28 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-09-20 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-09-21 14:20:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 5：公益 | 众筹中 | 目标 8 万 / 限额 1,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  5, 15, 5,
  '山区小学图书角计划',
  '每 4000 元即可为一所山村小学配齐 300 册分级读物、两个书架与一年的阅读课培训。项目由当地教育局协助选点，图书清单公开可查，执行进度按校公示。',
  80000.00, 76400.00, 1000.00,
  'IMG|./assets/images/project-05.jpg
IMG|./assets/images/project-04.jpg
IMG|./assets/images/project-02.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx
DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav',
  1, NULL,
  TO_TIMESTAMP('2027-01-05 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-10-25 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-10-26 11:05:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 6：其他 | 筹款失败 | 目标 25 万 / 限额 3,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  6, 16, 6,
  '竹语可降解餐具',
  '竹语用竹纤维 + 玉米淀粉复合压制餐具，耐 100℃ 热水 30 分钟不塌软，工业堆肥条件下 180 天降解率超过 90%。本轮资金用于采购成型模具与建设一条日产 5 万套的产线。',
  250000.00, 61000.00, 3000.00,
  'IMG|./assets/images/project-06.jpg
IMG|./assets/images/project-02.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx',
  3, NULL,
  TO_TIMESTAMP('2026-10-30 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-07-01 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-10-30 23:59:59', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 7：科技 | 众筹中 | 目标 40 万 / 限额 5,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  7, 17, 1,
  '星图少儿编程机器人',
  '星图把图形化编程做进实体积木：孩子拼出小车，用手机拖拽指令就能让车跑起来，再逐步过渡到 Python。配套 48 节课程与教师手册，已进入 120 所小学的课后服务。',
  400000.00, 352000.00, 5000.00,
  'IMG|./assets/images/project-07.jpg
IMG|./assets/images/project-01.jpg
IMG|./assets/images/project-03.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx
DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav',
  1, NULL,
  TO_TIMESTAMP('2027-02-12 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-12 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-13 16:40:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 8：美食 | 众筹中 | 目标 15 万 / 限额 2,000
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  8, 18, 2,
  '云岭古树普洱茶庄',
  '云岭与西双版纳 3 个村寨的 42 户茶农签订保底收购协议，在产区建设一座标准化初制所，鲜叶从采摘到杀青控制在 4 小时内，让古树茶卖出应有的价格。',
  150000.00, 42000.00, 2000.00,
  'IMG|./assets/images/project-08.jpg
IMG|./assets/images/project-02.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav',
  1, NULL,
  TO_TIMESTAMP('2027-01-22 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-20 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-21 09:50:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 9：家电 | 筹款成功 | 目标 10 万 / 限额 500
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  9, 19, 3,
  '暖芯便携式电热饭盒',
  '暖芯内置 5000mAh 电池与石墨烯发热膜，插上 Type-C 就能在 30 分钟内把 60℃ 以下变温的饭菜加热到 75℃，支持 8 小时保温，整机可水洗。',
  100000.00, 108600.00, 500.00,
  'IMG|./assets/images/project-09.jpg
IMG|./assets/images/project-03.jpg
IMG|./assets/images/project-08.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf
DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx',
  2, NULL,
  TO_TIMESTAMP('2026-11-28 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-06-10 00:00:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-11-28 23:59:59', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 10：公益 | 审核中 | 目标 6 万 / 单人限额 600（管理端待审核队列演示）
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  10, 20, 5,
  '校园二手书循环计划',
  '校内每年毕业季会产生约 2 万册闲置教材，多数被当作废纸处理。计划在教学楼与宿舍区设立 6 个回收点，按学科分类回收后消毒、修补与定价，以二手教材价格回售给低年级学生。',
  60000.00, 0.00, 600.00,
  'IMG|./assets/images/project-02.jpg
IMG|./assets/images/project-06.jpg
DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf',
  0, NULL,
  TO_TIMESTAMP('2027-03-10 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-12-08 08:20:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-12-08 08:20:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 项目 11：科技 | 已驳回 | 目标 80 万 / 单人限额 8,000（驳回原因必填）
INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT,
                           LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME)
VALUES (
  11, 21, 1,
  'AI 智能错题本',
  '拍照录入错题，自动归类知识点并生成同类练习，家长端可查看薄弱环节周报。',
  800000.00, 0.00, 8000.00,
  'IMG|./assets/images/project-04.jpg',
  4, '项目介绍只写了功能设想，未说明资金的具体用途；材料中缺少商业计划书，请补齐后重新提交。',
  TO_TIMESTAMP('2027-03-01 23:59:59', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-12-06 11:05:00', 'YYYY-MM-DD HH24:MI:SS'),
  TO_TIMESTAMP('2026-12-08 09:58:00', 'YYYY-MM-DD HH24:MI:SS')
);

-- 认购合同：个人中心「我认购的」两条记录（老灶台 ¥2,000、星图 ¥5,000）
-- 注：页面上的 CURRENT_AMOUNT 含大量历史认购，演示只落这 2 条明细
INSERT INTO FUNDING_CONTRACT (CONTRACT_ID, PROJECT_ID, USER_ID, CONTRACT_NO, SUPPORT_AMOUNT, AMOUNT_UPPER, SIGN_TIME)
VALUES (1, 2, 1, 'CF-20261118-0001', 2000.00, '贰仟元整', TIMESTAMP '2026-11-18 14:32:07');

INSERT INTO FUNDING_CONTRACT (CONTRACT_ID, PROJECT_ID, USER_ID, CONTRACT_NO, SUPPORT_AMOUNT, AMOUNT_UPPER, SIGN_TIME)
VALUES (2, 7, 1, 'CF-20261201-0001', 5000.00, '伍仟元整', TIMESTAMP '2026-12-01 09:15:44');

-- 站内消息：个人中心「消息」两个会话，星图 2 条未读
INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (1, 11, 1, '您好，温室终端一台能覆盖多大的大棚？', 1, TIMESTAMP '2026-12-05 10:20:00');
INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (2, 1, 11, '单台覆盖 200㎡ 左右，多台可以组网。', 1, TIMESTAMP '2026-12-05 10:26:00');
INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (3, 11, 1, '需要改动原来的灌溉管路吗？', 1, TIMESTAMP '2026-12-05 10:31:00');
INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (4, 1, 11, '不用，接在现有阀门上就能用。', 1, TIMESTAMP '2026-12-05 10:33:00');
INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (5, 11, 1, '明白了，我这就去支持一份。', 1, TIMESTAMP '2026-12-05 10:40:00');

INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (6, 17, 1, '编程机器人支持平板操作吗？', 0, TIMESTAMP '2026-12-06 19:02:00');
INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME)
VALUES (7, 17, 1, '配套课程后续会另外收费吗？', 0, TIMESTAMP '2026-12-06 19:03:00');

-- 后台操作留痕：对齐工作台「最近审核记录」与项目审核时间线
-- 列名沿用建表脚本拼写 OPERATION_TYPR / OPTERATION_TIME
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (1, '分类管理', '新增分类', '成功 · 新增分类其他', TIMESTAMP '2026-04-02 08:55:00');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (2, '分类管理', '修改分类', '成功 · 更新分类说明', TIMESTAMP '2026-12-02 09:05:00');

INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (3, '项目审核', '审核通过', '成功 · 转入众筹中', TIMESTAMP '2026-08-16 10:42:00');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (4, '项目审核', '审核通过', '成功 · 转入众筹中', TIMESTAMP '2026-10-09 10:30:00');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (5, '项目审核', '审核通过', '成功 · 转入众筹中', TIMESTAMP '2026-11-03 09:15:00');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (6, '项目审核', '审核通过', '成功 · 转入众筹中', TIMESTAMP '2026-11-13 16:40:00');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (7, '项目审核', '审核驳回', '失败 · 材料与描述不符', TIMESTAMP '2026-07-02 09:58:00');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (8, '项目管理', '状态变更', '成功 · 结项为筹款成功', TIMESTAMP '2026-11-28 23:59:59');
INSERT INTO OPERATION_LOG (LOG_ID, MODULE, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME)
VALUES (9, '项目审核', '审核驳回', '失败 · 缺商业计划书', TIMESTAMP '2026-12-08 09:58:00');

COMMIT;
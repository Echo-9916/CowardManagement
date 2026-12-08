// 模拟数据：与 CROWD_PROJECT / PROJECT_CATEGORY / OPERATION_LOG 一一对应，接后端时一处替换
//   ADMIN_PROJECTS   ← CROWD_PROJECT（含 PROJECT_CREATE_TIME / PROJECT_UPDATE_TIME）
//   ADMIN_CATEGORIES ← PROJECT_CATEGORY（含 CREATE_TIME / UPDATE_TIME）
//   ADMIN_ACTIVITY   ← OPERATION_LOG（MODULE / OPERATION_TYPR / OPERATION_RESULT / OPTERATION_TIME）
//   ADMIN_QUEUE      ← CROWD_PROJECT WHERE STATUS = 0
const ADMIN_KPIS = [
  {
    label: "待审核项目",
    value: "8",
    unit: "个",
    note: "最久等待 26 小时",
    tone: "warn",
    icon: "ph-seal-warning",
  },
  {
    label: "今日新增认购",
    value: "¥86.4",
    unit: "万",
    note: "较昨日 +12%",
    tone: "neutral",
    icon: "ph-hand-coins",
  },
  {
    label: "众筹中项目",
    value: "62",
    unit: "个",
    note: "5 个 7 天内到期",
    tone: "warn",
    icon: "ph-rocket",
  },
  {
    label: "近 7 日通过率",
    value: "87",
    unit: "%",
    note: "驳回 6 个",
    tone: "neutral",
    icon: "ph-check-square",
  },
];

// 待审核队列（按提交时间倒序，即排队时长正序）
const ADMIN_QUEUE = [
  {
    id: 1041,
    title: "校园二手书循环计划",
    category: "公益",
    submitter: "陈一舟",
    submittedAt: "2026-12-08 08:20",
    waitHours: 6,
    target: 6,
  },
  {
    id: 1039,
    title: "非遗竹编灯具重塑",
    category: "文化",
    submitter: "林墨",
    submittedAt: "2026-12-07 21:05",
    waitHours: 17,
    target: 12,
  },
  {
    id: 1036,
    title: "低糖气泡茶饮实验室",
    category: "美食",
    submitter: "许清",
    submittedAt: "2026-12-07 15:40",
    waitHours: 22,
    target: 20,
  },
  {
    id: 1033,
    title: "老年人跌倒预警手环",
    category: "科技",
    submitter: "周其",
    submittedAt: "2026-12-07 09:12",
    waitHours: 29,
    target: 35,
  },
  {
    id: 1029,
    title: "阳台自动补光种植柜",
    category: "家电",
    submitter: "吴桐",
    submittedAt: "2026-12-06 18:33",
    waitHours: 44,
    target: 18,
  },
  {
    id: 1024,
    title: "乡村儿童编程漂流箱",
    category: "公益",
    submitter: "苏南",
    submittedAt: "2026-12-06 10:05",
    waitHours: 52,
    target: 9,
  },
  {
    id: 1021,
    title: "社区共享工具图书馆",
    category: "公益",
    submitter: "何书",
    submittedAt: "2026-12-05 19:40",
    waitHours: 66,
    target: 8,
  },
  {
    id: 1018,
    title: "手作陶艺体验工作坊",
    category: "文化",
    submitter: "沈禾",
    submittedAt: "2026-12-05 11:15",
    waitHours: 74,
    target: 15,
  },
  {
    id: 1015,
    title: "智能蜂箱温控套件",
    category: "科技",
    submitter: "罗一鸣",
    submittedAt: "2026-12-05 08:20",
    waitHours: 77,
    target: 22,
  },
  {
    id: 1012,
    title: "山野蜂蜜溯源计划",
    category: "美食",
    submitter: "邓小满",
    submittedAt: "2026-12-04 20:05",
    waitHours: 89,
    target: 9,
  },
  {
    id: 1009,
    title: "旧家电上门修复服务",
    category: "家电",
    submitter: "谭未",
    submittedAt: "2026-12-04 14:30",
    waitHours: 95,
    target: 7,
  },
  {
    id: 1006,
    title: "城市屋顶花园共建",
    category: "公益",
    submitter: "白露",
    submittedAt: "2026-12-04 09:50",
    waitHours: 100,
    target: 11,
  },
];

// 近 30 天趋势：新增认购额（万元），以及上一周期的对照曲线
const ADMIN_TREND = {
  "7": {
    labels: ["12-02", "12-03", "12-04", "12-05", "12-06", "12-07", "12-08"],
    current: [64, 71, 69, 78, 83, 79, 86.4],
    previous: [58, 62, 66, 64, 71, 73, 74],
  },
  "30": {
    labels: ["11-09", "11-14", "11-19", "11-24", "11-29", "12-04", "12-08"],
    current: [42, 48, 52, 58, 63, 75, 86.4],
    previous: [36, 40, 44, 47, 52, 58, 64],
  },
  "90": {
    labels: ["09-10", "10-01", "10-22", "11-12", "12-03", "12-08"],
    current: [24, 31, 37, 44, 68, 86.4],
    previous: [21, 26, 30, 36, 49, 60],
  },
};

const ADMIN_ACTIVITY = [
  { ok: true, title: "老灶台·非遗手工辣酱", note: "审核通过，已进入众筹中", time: "今天 10:42" },
  { ok: false, title: "AI 智能错题本", note: "驳回：缺商业计划书、资金用途不明", time: "今天 09:58" },
  { ok: true, title: "星图少儿编程机器人", note: "审核通过，已进入众筹中", time: "昨天 17:20" },
  { ok: true, title: "云岭古树普洱茶庄", note: "审核通过，已进入众筹中", time: "昨天 16:05" },
  { ok: false, title: "共享自习室智能插座", note: "驳回：材料与项目描述不一致", time: "昨天 11:37" },
];

const ADMIN_ATTENTION = [
  {
    tone: "warn",
    icon: "ph-clock-countdown",
    title: "2 个项目已超 24 小时未审",
    text: "最长 52 小时：乡村儿童编程漂流箱",
    action: "去审核",
    tab: "review",
  },
  {
    tone: "warn",
    icon: "ph-trend-down",
    title: "「其他」分类连续 3 天无新增项目",
    text: "该分类当前仅 1 个项目在筹",
    action: "去分类管理",
    tab: "categories",
  },
  {
    tone: "normal",
    icon: "ph-warning-circle",
    title: "近 7 日驳回率 32%",
    text: "主要集中在材料不全（4 个）",
    action: "查看驳回记录",
    tab: "review",
  },
];

/* =========================================================================
   项目审核
   待审核部分由工作台队列派生（同一批 12 个项目），保证两个页面数字一致；
   另外补 6 条已通过 / 已驳回的历史，供筛选与状态展示使用。
   ========================================================================= */

const REVIEW_IMAGES = Array.from({ length: 6 }, (_, i) => `./assets/images/project-0${i + 1}.jpg`);

const REVIEW_DOCS = [
  { name: "商业计划书.pdf", format: "PDF", size: "1.2 MB", href: "./assets/docs/business-plan-demo.pdf" },
  { name: "项目路演稿.pptx", format: "PPTX", size: "29 MB", href: "./assets/docs/pitch-deck-demo.pptx" },
];

// 有完整材料的项目：逐条给出介绍与材料
const REVIEW_PROFILES = {
  1041: {
    email: "chenyz@campus.edu.cn",
    target: 6,
    limit: 600,
    deadline: "2027-03-10",
    description:
      "校内每年毕业季会产生约 2 万册闲置教材，多数被当作废纸处理。我们计划在教学楼与宿舍区设立 6 个回收点，按学科分类回收后再做消毒、修补与定价，以二手教材的价格回售给低年级学生，并在每学期末把未售出的教材捐赠给合作中学。资金主要用于回收柜体、消毒设备与首期仓储租金。",
    images: [REVIEW_IMAGES[0], REVIEW_IMAGES[1], REVIEW_IMAGES[2]],
    docs: REVIEW_DOCS,
    video: "./assets/media/5s_video.mp4",
  },
  1039: {
    email: "linmo@bamboo.studio",
    target: 12,
    limit: 1200,
    deadline: "2027-02-28",
    description:
      "把东阳竹编的编织技法用到灯具上：灯罩由老匠人手工编成，内部配可调色温的灯带，底座用回收铝材。首批计划做 4 款，分别对应餐厅、卧室与书房场景。发起团队已与当地两位非遗传承人达成合作，样灯在本地市集试售 37 盏，复购意向来自 3 家民宿。",
    images: [REVIEW_IMAGES[3], REVIEW_IMAGES[4]],
    docs: REVIEW_DOCS.slice(0, 1),
  },
  1036: {
    email: "xuqing@tealab.cn",
    target: 20,
    limit: 999,
    deadline: "2027-01-20",
    description:
      "研发低糖气泡茶饮的配方与便携气泡机。茶底用凤凰单丛冷萃，糖度控制在 3g/100ml 以下，气泡由设备现场打入，避免瓶装存放导致的风味衰减。团队已完成 3 轮口味盲测，综合评分 4.2/5，现需要资金开模具与做首批 2000 台的供应链验证。",
    images: [REVIEW_IMAGES[5], REVIEW_IMAGES[0]],
    docs: REVIEW_DOCS,
  },
  1033: {
    email: "zhouqi@eldercare.tech",
    target: 35,
    limit: 1500,
    deadline: "2027-04-05",
    description:
      "面向独居老人的跌倒预警手环。设备用 6 轴传感器做姿态识别，跌倒后 10 秒内未取消即向家属与社区网格员推送带定位的求助信息，同时支持一键通话与用药提醒。已完成 42 位老人的为期 3 个月试用，误报率 1.8%，续航 9 天。本轮资金用于结构开模与二版电路。",
    images: [REVIEW_IMAGES[1], REVIEW_IMAGES[2], REVIEW_IMAGES[3]],
    docs: REVIEW_DOCS,
    video: "./assets/media/5s_video.mp4",
  },
};

// 其余待审项目：按公开信息拼一份合理介绍，材料给默认组合
function makeReviewDetail(item) {
  return {
    email: `${item.id}@demo-mail.cn`,
    limit: item.limit || Math.round(item.target * 100),
    deadline: item.deadline || "2027-03-31",
    description: `${item.title}由${item.submitter}发起，属于${item.category}类项目。项目计划围绕产品打样、小批量试产与首批用户验证三个阶段推进，本轮众筹资金主要用于模具、原材料采购与首批交付。团队已完成前期调研与原型验证，相关材料可在此页查看。`,
    images: [REVIEW_IMAGES[item.id % 6], REVIEW_IMAGES[(item.id + 2) % 6]],
    docs: [REVIEW_DOCS[0]],
  };
}

const REVIEW_PENDING = ADMIN_QUEUE.map((item) => ({
  ...item,
  ...makeReviewDetail(item),
  ...(REVIEW_PROFILES[item.id] || {}),
  status: 0,
  rejectReason: "",
  history: [
    { time: item.submittedAt, action: "提交审核", note: `由${item.submitter}提交，材料 ${3 + (item.id % 3)} 项` },
  ],
}));

const REVIEW_FINISHED = [
  {
    id: 1108,
    title: "老灶台·非遗手工辣酱",
    category: "美食",
    submitter: "王秀兰",
    email: "wangxl@laozaotai.cn",
    submittedAt: "2026-12-07 16:20",
    target: 15,
    limit: 800,
    deadline: "2027-02-10",
    status: 1,
    description: "沿用柴火慢炒的手工辣酱工艺，在县城建标准化灌装间，首批推出 3 种辣度。",
    images: [REVIEW_IMAGES[4], REVIEW_IMAGES[5]],
    docs: REVIEW_DOCS,
    rejectReason: "",
    history: [
      { time: "2026-12-07 16:20", action: "提交审核", note: "发起人提交材料 4 项" },
      { time: "2026-12-08 10:42", action: "审核通过", note: "周敏 · 材料齐全，转入众筹中" },
    ],
  },
  {
    id: 1107,
    title: "AI 智能错题本",
    category: "科技",
    submitter: "李朔",
    email: "lishuo@zhike.ai",
    submittedAt: "2026-12-06 11:05",
    target: 80,
    limit: 1000,
    deadline: "2027-03-01",
    status: 2,
    description: "拍照录入错题，自动归类知识点并生成同类练习。",
    images: [REVIEW_IMAGES[2]],
    docs: [],
    rejectReason: "项目介绍只写了功能设想，未说明资金的具体用途；材料中缺少商业计划书，请补齐后重新提交。",
    history: [
      { time: "2026-12-06 11:05", action: "提交审核", note: "发起人提交材料 1 项" },
      { time: "2026-12-08 09:58", action: "审核驳回", note: "周敏 · 材料不全、资金用途不明" },
    ],
  },
  {
    id: 1106,
    title: "星图少儿编程机器人",
    category: "科技",
    submitter: "郑好",
    email: "zhenghao@startchart.cn",
    submittedAt: "2026-12-05 15:40",
    target: 30,
    limit: 1200,
    deadline: "2027-01-25",
    status: 1,
    description: "面向 8-12 岁的图形化编程机器人，配套 24 节课程与可拆装结构件。",
    images: [REVIEW_IMAGES[0], REVIEW_IMAGES[3]],
    docs: REVIEW_DOCS,
    rejectReason: "",
    history: [
      { time: "2026-12-05 15:40", action: "提交审核", note: "发起人提交材料 4 项" },
      { time: "2026-12-07 17:20", action: "审核通过", note: "周敏 · 材料齐全，转入众筹中" },
    ],
  },
  {
    id: 1105,
    title: "共享自习室智能插座",
    category: "家电",
    submitter: "顾言",
    email: "guyan@studyplug.cn",
    submittedAt: "2026-12-05 09:12",
    target: 10,
    limit: 500,
    deadline: "2027-02-15",
    status: 2,
    description: "扫码取电的智能插座，按分钟计费。",
    images: [REVIEW_IMAGES[5]],
    docs: [REVIEW_DOCS[0]],
    rejectReason: "材料中的产品图片与项目描述不一致，且未提供消防安全认证说明，请补充后重新提交。",
    history: [
      { time: "2026-12-05 09:12", action: "提交审核", note: "发起人提交材料 2 项" },
      { time: "2026-12-07 11:37", action: "审核驳回", note: "周敏 · 材料与描述不一致" },
    ],
  },
  {
    id: 1104,
    title: "云岭古树普洱茶庄",
    category: "美食",
    submitter: "岩温",
    email: "yanwen@yunling.cn",
    submittedAt: "2026-12-04 14:05",
    target: 25,
    limit: 2000,
    deadline: "2027-03-18",
    status: 1,
    description: "在临沧锁定 12 棵古树茶，做单株采摘与小批量定制。",
    images: [REVIEW_IMAGES[1], REVIEW_IMAGES[4]],
    docs: REVIEW_DOCS,
    rejectReason: "",
    history: [
      { time: "2026-12-04 14:05", action: "提交审核", note: "发起人提交材料 4 项" },
      { time: "2026-12-07 16:05", action: "审核通过", note: "周敏 · 材料齐全，转入众筹中" },
    ],
  },
  {
    id: 1103,
    title: "社区旧衣再生工坊",
    category: "公益",
    submitter: "林知远",
    email: "lin@backer.com",
    submittedAt: "2026-12-03 10:30",
    target: 12,
    limit: 2000,
    deadline: "2027-02-20",
    status: 1,
    description: "把居民投放的旧衣物按材质分拣，八成新以上清洗消毒后低价回流，其余打碎重制成保温填充料。",
    images: [REVIEW_IMAGES[3], REVIEW_IMAGES[2]],
    docs: REVIEW_DOCS.slice(0, 1),
    rejectReason: "",
    history: [
      { time: "2026-12-03 10:30", action: "提交审核", note: "发起人提交材料 3 项" },
      { time: "2026-12-04 09:15", action: "审核通过", note: "周敏 · 材料齐全，转入众筹中" },
    ],
  },
];

const ADMIN_REVIEWS = [...REVIEW_PENDING, ...REVIEW_FINISHED];

// 审核要点：详情页右侧的自动检查项（全部由 CROWD_PROJECT 列派生，不额外落库）
function reviewChecks(item) {
  const hasCover = item.images.length > 0;
  const hasPlan = item.docs.length > 0;
  const descOk = item.description.trim().length > 0;
  const amountOk = item.target > 0 && item.limit > 0 && item.limit <= item.target * 10000;
  const materialOk = item.images.length + item.docs.length >= 2;

  return [
    { ok: descOk, label: "项目介绍", note: descOk ? "已填写项目介绍" : "尚未填写项目介绍" },
    { ok: hasCover, label: "封面与图片", note: `${item.images.length} 张图片` },
    { ok: hasPlan, label: "商业计划书", note: hasPlan ? `${item.docs.length} 份文档` : "尚未上传" },
    { ok: amountOk, label: "金额设置", note: `目标 ¥${item.target} 万 · 单人限额 ¥${item.limit}` },
    { ok: materialOk, label: "材料数量", note: `共 ${item.images.length + item.docs.length} 项，建议不少于 2 项` },
  ];
}

/* =========================================================================
   项目管理
   注意：项目状态与管理端「项目审核」的两套枚举不同——
   项目管理：0 审核中 / 1 众筹中 / 2 筹款成功 / 3 筹款失败 / 4 已驳回
   项目审核：0 待审核 / 1 已通过 / 2 已驳回
   ========================================================================= */

const PROJECT_STATUS = {
  0: { label: "审核中", cls: "a-badge--warning" },
  1: { label: "众筹中", cls: "a-badge--primary" },
  2: { label: "筹款成功", cls: "a-badge--success" },
  3: { label: "筹款失败", cls: "a-badge--neutral" },
  4: { label: "已驳回", cls: "a-badge--danger" },
};

const PROJECT_STATUS_LIST = [0, 1, 2, 3, 4];

// 目标金额 / 意向认购金额单位：万元
const PROJECT_SEED = [
  // 审核中
  { id: 1041, title: "校园二手书循环计划", category: "公益", submitter: "陈一舟", target: 6, raised: 0, supporters: 0, deadline: "2027-03-10", createdAt: "2026-12-08 08:20", status: 0 },
  { id: 1039, title: "非遗竹编灯具重塑", category: "文化", submitter: "林墨", target: 12, raised: 0, supporters: 0, deadline: "2027-02-28", createdAt: "2026-12-07 21:05", status: 0 },
  { id: 1036, title: "低糖气泡茶饮实验室", category: "美食", submitter: "许清", target: 20, raised: 0, supporters: 0, deadline: "2027-01-20", createdAt: "2026-12-07 15:40", status: 0 },
  { id: 1033, title: "老年人跌倒预警手环", category: "科技", submitter: "周其", target: 35, raised: 0, supporters: 0, deadline: "2027-04-05", createdAt: "2026-12-07 09:12", status: 0 },

  // 众筹中
  { id: 2001, title: "青禾智能温室控制终端", category: "科技", submitter: "何苗", target: 40, raised: 32.8, supporters: 214, deadline: "2027-01-15", createdAt: "2026-10-08 10:20", status: 1 },
  { id: 2002, title: "静眠低噪除湿机", category: "家电", submitter: "陈嘉", target: 50, raised: 27.4, supporters: 168, deadline: "2027-02-08", createdAt: "2026-11-02 14:05", status: 1 },
  { id: 2003, title: "竹语可降解餐具", category: "其他", submitter: "周舟", target: 18, raised: 9.6, supporters: 96, deadline: "2026-12-14", createdAt: "2026-11-10 09:30", status: 1 },
  { id: 2004, title: "《运河人家》口述史", category: "文化", submitter: "沈知白", target: 12, raised: 6.1, supporters: 74, deadline: "2026-12-20", createdAt: "2026-11-15 16:40", status: 1 },
  { id: 1108, title: "老灶台·非遗手工辣酱", category: "美食", submitter: "王秀兰", target: 15, raised: 9.8, supporters: 132, deadline: "2027-02-10", createdAt: "2026-12-07 16:20", status: 1 },
  { id: 1106, title: "星图少儿编程机器人", category: "科技", submitter: "郑好", target: 30, raised: 21.5, supporters: 187, deadline: "2027-01-25", createdAt: "2026-12-05 15:40", status: 1 },
  { id: 1104, title: "云岭古树普洱茶庄", category: "美食", submitter: "岩温", target: 25, raised: 16.2, supporters: 143, deadline: "2027-03-18", createdAt: "2026-12-04 14:05", status: 1 },
  { id: 1103, title: "社区旧衣再生工坊", category: "公益", submitter: "林知远", target: 12, raised: 4.86, supporters: 37, deadline: "2027-02-20", createdAt: "2026-12-03 10:30", status: 1 },

  // 筹款成功
  { id: 3001, title: "山区小学图书角计划", category: "公益", submitter: "苏南", target: 8, raised: 9.6, supporters: 158, deadline: "2026-11-30", createdAt: "2026-09-28 09:10", status: 2 },
  { id: 3002, title: "城市屋顶花园共建", category: "公益", submitter: "白露", target: 11, raised: 12.4, supporters: 176, deadline: "2026-11-18", createdAt: "2026-09-15 13:25", status: 2 },
  { id: 3003, title: "手动咖啡磨芯升级", category: "家电", submitter: "顾言", target: 6, raised: 6.9, supporters: 121, deadline: "2026-10-25", createdAt: "2026-08-20 11:00", status: 2 },
  { id: 3004, title: "山野蜂蜜溯源计划", category: "美食", submitter: "邓小满", target: 9, raised: 10.8, supporters: 96, deadline: "2026-11-08", createdAt: "2026-09-02 15:45", status: 2 },
  { id: 3005, title: "旧家电上门修复服务", category: "家电", submitter: "谭未", target: 7, raised: 7.6, supporters: 88, deadline: "2026-10-12", createdAt: "2026-08-05 10:35", status: 2 },

  // 筹款失败
  { id: 4001, title: "智能蜂箱温控套件", category: "科技", submitter: "罗一鸣", target: 22, raised: 6.8, supporters: 41, deadline: "2026-10-20", createdAt: "2026-08-01 09:50", status: 3 },
  { id: 4002, title: "手作陶艺体验工作坊", category: "文化", submitter: "沈禾", target: 15, raised: 4.2, supporters: 27, deadline: "2026-11-05", createdAt: "2026-09-10 14:15", status: 3 },
  { id: 4003, title: "社区共享工具图书馆", category: "公益", submitter: "何书", target: 8, raised: 2.9, supporters: 19, deadline: "2026-11-22", createdAt: "2026-09-25 17:05", status: 3 },

  // 已驳回
  { id: 1107, title: "AI 智能错题本", category: "科技", submitter: "李朔", target: 80, raised: 0, supporters: 0, deadline: "2027-03-01", createdAt: "2026-12-06 11:05", status: 4 },
  { id: 1105, title: "共享自习室智能插座", category: "家电", submitter: "顾言", target: 10, raised: 0, supporters: 0, deadline: "2027-02-15", createdAt: "2026-12-05 09:12", status: 4 },
  { id: 5001, title: "城市露营装备租赁", category: "其他", submitter: "吴桐", target: 14, raised: 0, supporters: 0, deadline: "2027-02-10", createdAt: "2026-12-02 10:40", status: 4 },
  { id: 5002, title: "宠物智能喂食器", category: "家电", submitter: "许清", target: 26, raised: 0, supporters: 0, deadline: "2027-03-22", createdAt: "2026-11-29 09:15", status: 4 },
];

const PROJECT_REJECT_REASONS = {
  1107: "项目介绍只写了功能设想，未说明资金的具体用途；材料中缺少商业计划书，请补齐后重新提交。",
  1105: "材料中的产品图片与项目描述不一致，且未提供消防安全认证说明，请补充后重新提交。",
  5001: "上传的器材清单与实际业务不符，且缺少合作营地授权证明。",
  5002: "缺少产品检测报告，重复提交了同一份材料，请补充后重新提交。",
};

function projectHistory(item) {
  const reject = PROJECT_REJECT_REASONS[item.id];
  const base = [{ time: item.createdAt, action: "提交审核", note: `由${item.submitter}提交，材料 3 项` }];
  const passed = { time: item.createdAt, action: "审核通过", note: "周敏 · 材料齐全，转入众筹中" };

  if (item.status === 0) return base;
  if (item.status === 4) {
    return [...base, { time: item.createdAt, action: "审核驳回", note: `周敏 · ${reject || "材料不齐全"}` }];
  }

  const ended = {
    time: item.deadline,
    action: item.status === 2 ? "筹款成功" : "筹款失败",
    note:
      item.status === 2
        ? `截止时达成 ${Math.round((item.raised / item.target) * 100)}%，已进入执行阶段`
        : `截止时仅达成 ${Math.round((item.raised / item.target) * 100)}%，未达目标，款项退回`,
  };

  return [base[0], passed, ended];
}

const ADMIN_PROJECTS = PROJECT_SEED.map((item, index) => ({
  ...item,
  email: `${item.id}@demo-mail.cn`,
  description:
    item.description ||
    `${item.title}由${item.submitter}发起，属于${item.category}类项目。项目围绕原型验证、小批量试产与首批用户交付三个阶段推进，本轮众筹资金主要用于模具、原材料采购与首批交付。团队已完成前期调研与原型验证，相关材料可在此页查看。`,
  images: [REVIEW_IMAGES[item.id % 6], REVIEW_IMAGES[(item.id + 2) % 6], REVIEW_IMAGES[(item.id + 4) % 6]],
  docs: index % 4 === 0 ? [REVIEW_DOCS[0]] : REVIEW_DOCS,
  video: index % 5 === 0 ? "./assets/media/5s_video.mp4" : "",
  history: projectHistory(item),
}));

// 完成率（%）：意向认购 ÷ 目标金额
function projectRate(item) {
  if (!item.target) return 0;
  return Math.round((item.raised / item.target) * 100);
}

// 距截止还有多少天（用当前时间算，不写死）
function projectDaysLeft(item) {
  const end = new Date(`${item.deadline}T23:59:59`);
  const diff = end.getTime() - Date.now();
  return Math.ceil(diff / 86400000);
}

/* =========================================================================
   分类管理
   PROJECT_CATEGORY 的模拟数据（创建时间 / 更新时间对应 CREATE_TIME / UPDATE_TIME）；
   关联项目数由 ADMIN_PROJECTS 实时统计，不落库
   ========================================================================= */

const ADMIN_CATEGORIES = [
  { id: 1, name: "科技", createdAt: "2026-03-12 09:20", updatedAt: "2026-11-26 15:40" },
  { id: 2, name: "美食", createdAt: "2026-03-12 09:45", updatedAt: "2026-11-18 10:22" },
  { id: 3, name: "家电", createdAt: "2026-03-12 10:08", updatedAt: "2026-12-02 09:05" },
  { id: 4, name: "文化", createdAt: "2026-03-15 11:30", updatedAt: "2026-10-30 16:48" },
  { id: 5, name: "公益", createdAt: "2026-03-15 14:05", updatedAt: "2026-12-05 14:12" },
  { id: 6, name: "其他", createdAt: "2026-04-02 08:55", updatedAt: "2026-09-21 11:30" },
];

// 某个分类下的项目数
function categoryProjectCount(name, projects) {
  return projects.filter((item) => item.category === name).length;
}

// ── 历史项目（2026-03 ~ 07）：让趋势图有足够的月份可看 ────────────
PROJECT_SEED.push(
  { id: 6001, title: "便携净水杯", category: "家电", submitter: "顾言", target: 9, raised: 11.2, supporters: 134, deadline: "2026-04-25", createdAt: "2026-03-10 09:40", status: 2 },
  { id: 6002, title: "社区食堂共享厨房", category: "公益", submitter: "林知远", target: 12, raised: 13.4, supporters: 168, deadline: "2026-05-02", createdAt: "2026-03-18 14:20", status: 2 },
  { id: 6003, title: "山野露营炊具套装", category: "其他", submitter: "吴桐", target: 18, raised: 6.2, supporters: 48, deadline: "2026-05-20", createdAt: "2026-04-02 10:15", status: 3 },
  { id: 6004, title: "非遗蓝染布艺", category: "文化", submitter: "沈禾", target: 8, raised: 9.1, supporters: 96, deadline: "2026-05-28", createdAt: "2026-04-11 16:05", status: 2 },
  { id: 6005, title: "智能睡眠眼罩", category: "科技", submitter: "周其", target: 25, raised: 8.4, supporters: 61, deadline: "2026-06-10", createdAt: "2026-04-22 11:30", status: 3 },
  { id: 6006, title: "掌心咖啡烘焙机", category: "美食", submitter: "王秀兰", target: 30, raised: 33.6, supporters: 245, deadline: "2026-06-22", createdAt: "2026-05-06 15:55", status: 2 },
  { id: 6007, title: "旧物改造工具箱", category: "其他", submitter: "谭未", target: 6, raised: 6.8, supporters: 78, deadline: "2026-07-01", createdAt: "2026-05-19 09:25", status: 2 },
  { id: 6008, title: "社区宠物驿站", category: "公益", submitter: "白露", target: 10, raised: 4.1, supporters: 37, deadline: "2026-07-15", createdAt: "2026-06-03 13:40", status: 3 },
  { id: 6009, title: "桌面新风净化器", category: "家电", submitter: "陈嘉", target: 22, raised: 24.6, supporters: 183, deadline: "2026-07-30", createdAt: "2026-06-15 10:50", status: 2 },
  { id: 6010, title: "方言童谣绘本", category: "文化", submitter: "苏南", target: 7, raised: 7.9, supporters: 112, deadline: "2026-08-16", createdAt: "2026-07-02 09:10", status: 2 },
  { id: 6011, title: "户外便携储能", category: "科技", submitter: "何苗", target: 45, raised: 18.3, supporters: 92, deadline: "2026-08-28", createdAt: "2026-07-14 17:20", status: 3 },
  { id: 6012, title: "农场直供蔬菜包", category: "美食", submitter: "邓小满", target: 12, raised: 12.9, supporters: 156, deadline: "2026-09-08", createdAt: "2026-07-25 08:35", status: 2 },
);

// 历史项目同样需要补齐详情 / 材料 / 审核记录
ADMIN_PROJECTS.push(
  ...PROJECT_SEED.slice(-12).map((item, index) => ({
    ...item,
    email: `${item.id}@demo-mail.cn`,
    description: `${item.title}由${item.submitter}发起，属于${item.category}类项目。项目已完成原型与首批用户验证，本轮众筹资金用于小批量生产与交付。`,
    images: [REVIEW_IMAGES[item.id % 6], REVIEW_IMAGES[(item.id + 3) % 6]],
    docs: [REVIEW_DOCS[0]],
    video: "",
    history: projectHistory(item),
  })),
);

/* =========================================================================
   操作日志（OPERATION_LOG）
   列对应：操作时间 = OPTERATION_TIME、模块 = MODULE、类型 = OPERATION_TYPR、结果 = OPERATION_RESULT
   结果列规范：「成功 · 摘要」或「失败 · 摘要」，整体不超过 VARCHAR2(20)
   ========================================================================= */

const ADMIN_LOG_ROWS = [
  ["2026-12-08 10:42", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-12-08 09:58", "项目审核", "审核驳回", "失败 · 缺商业计划书"],
  ["2026-12-08 09:15", "项目管理", "状态变更", "成功 · 结项为筹款成功"],
  ["2026-12-07 18:20", "分类管理", "修改分类", "失败 · 分类有引用"],
  ["2026-12-07 17:20", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-12-07 16:05", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-12-07 11:37", "项目审核", "审核驳回", "失败 · 材料与描述不符"],
  ["2026-12-06 15:30", "项目管理", "状态变更", "成功 · 结项为筹款失败"],
  ["2026-12-05 14:12", "分类管理", "修改分类", "成功 · 更新分类说明"],
  ["2026-12-05 10:26", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-12-04 16:48", "分类管理", "新增分类", "成功 · 新增分类教育"],
  ["2026-12-04 09:30", "项目审核", "审核驳回", "失败 · 目标金额不合理"],
  ["2026-12-03 15:05", "项目管理", "状态变更", "成功 · 结项为筹款成功"],
  ["2026-12-03 09:12", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-12-02 09:05", "分类管理", "修改分类", "成功 · 更新分类说明"],
  ["2026-12-01 17:40", "项目审核", "审核驳回", "失败 · 缺少资质证明"],
  ["2026-12-01 10:15", "项目管理", "状态变更", "成功 · 结项为筹款失败"],
  ["2026-11-30 16:20", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-11-29 14:35", "分类管理", "删除分类", "失败 · 分类有引用"],
  ["2026-11-28 23:59", "项目管理", "状态变更", "成功 · 结项为筹款成功"],
  ["2026-11-28 11:08", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-11-26 15:40", "分类管理", "修改分类", "成功 · 更新分类说明"],
  ["2026-11-25 10:50", "项目审核", "审核驳回", "失败 · 描述与材料不符"],
  ["2026-11-24 16:12", "项目管理", "状态变更", "成功 · 结项为筹款成功"],
  ["2026-11-21 09:50", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-11-18 10:22", "分类管理", "新增分类", "成功 · 新增分类其他"],
  ["2026-11-13 16:40", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-11-10 14:05", "项目管理", "状态变更", "成功 · 结项为筹款失败"],
  ["2026-11-03 09:15", "项目审核", "审核驳回", "失败 · 材料不齐全"],
  ["2026-10-30 16:48", "分类管理", "修改分类", "成功 · 更新分类说明"],
  ["2026-10-26 11:05", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-10-20 15:30", "项目管理", "状态变更", "成功 · 结项为筹款失败"],
  ["2026-10-09 10:30", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-09-21 11:30", "分类管理", "删除分类", "成功 · 删除分类测试项"],
  ["2026-09-15 09:40", "项目审核", "审核驳回", "失败 · 缺少商业计划书"],
  ["2026-09-02 14:20", "项目管理", "状态变更", "成功 · 结项为筹款成功"],
  ["2026-08-16 10:42", "项目审核", "审核通过", "成功 · 转入众筹中"],
  ["2026-08-05 09:05", "分类管理", "新增分类", "成功 · 新增分类其他"],
].map(([time, module, type, result], index) => ({
  id: ADMIN_LOG_ROWS_SEQ(index),
  time,
  module,
  type,
  result,
}));

function ADMIN_LOG_ROWS_SEQ(index) {
  return 2000 - index;
}

// 结果标签：从 OPERATION_RESULT 的前缀取「成功 / 失败」
function logOutcome(row) {
  return row.result.startsWith("失败") ? "失败" : "成功";
}

// 结果中的摘要（去掉「成功 · / 失败 · 」前缀）
function logDetail(row) {
  return row.result.replace(/^(成功|失败)\s*·\s*/, "");
}

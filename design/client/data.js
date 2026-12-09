// 全站共用的项目数据与格式化工具。
//
// 数据来源：本文件是数据库表在页面侧的一层投影，字段一一对应，映射关系见 backend/db/FIELD-MAPPING.md。
//   projects[]      ← CROWD_PROJECT + PROJECT_CATEGORY + USER_INFO（发起人）
//   材料/图集/视频   ← CROWD_PROJECT.MATERIALS_URL（多行资源清单，格式见下）
//   已认购人数       ← COUNT(FUNDING_CONTRACT)，演示值暂以常量占位
//   SEED_SIGNED     ← FUNDING_CONTRACT
//   conversations   ← CHAT_MESSAGE + USER_INFO
//
// MATERIALS_URL 约定（VARCHAR2(2000)，每行一个资源，用 | 分隔）：
//   IMG|图片地址                      第一行 IMG 即封面，其余按顺序进图集
//   VID|视频地址|文件名|大小
//   DOC|格式|文件名|大小|下载地址
const categories = ["科技", "美食", "家电", "文化", "公益", "其他"];
// 「今天」：每次加载读取当前时间并截到日，全站剩余天数与日期比较都以它为准
const referenceDate = (() => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
})();

function parseMaterialsUrl(raw) {
  const lines = String(raw || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const images = [];
  let video = null;
  const docs = [];

  lines.forEach((line) => {
    const [kind, ...rest] = line.split("|");
    if (kind === "IMG") images.push(rest[0]);
    else if (kind === "VID") video = { url: rest[0], name: rest[1], size: rest[2] };
    else if (kind === "DOC") {
      docs.push({ format: rest[0], name: rest[1], size: rest[2], url: rest[3] });
    }
  });

  return { images, video, docs };
}

// 页面内查看 -> 新标签页 -> 下载
const DOC_ACTIONS = { PDF: "new-tab", PPTX: "download", WAV: "download" };

// 材料行：DOC 按格式定行为，VID 一律在页面内播放
function buildMaterials(parsed) {
  const list = parsed.docs.map((doc) => ({
    name: doc.name,
    format: doc.format,
    size: doc.size,
    href: doc.url,
    action: DOC_ACTIONS[doc.format] || "download",
  }));

  if (parsed.video) {
    list.push({
      name: parsed.video.name,
      format: "MP4",
      size: parsed.video.size,
      href: parsed.video.url,
      action: "stage",
    });
  }

  const order = { stage: 0, "new-tab": 1, download: 2 };
  return list.sort((a, b) => (order[a.action] ?? 9) - (order[b.action] ?? 9));
}

// 媒体列表：有视频时视频排第一位，其余为图片
function buildMedia(parsed, title) {
  const list = [];

  if (parsed.video) {
    list.push({
      type: "video",
      src: parsed.video.url,
      poster: parsed.images[0],
      alt: `${title} 宣传片`,
    });
  }

  parsed.images.forEach((src, index) => {
    list.push({ type: "image", src, alt: `${title} 图片 ${index + 1}` });
  });

  return list;
}

// 项目发起人 ← USER_INFO（USERNAME / EMAIL），用 USER_ID 关联
const CREATORS = {
  1: { name: "青禾农业科技", email: "qinghe@creator.com" },
  2: { name: "老灶台食品", email: "laozaotai@creator.com" },
  3: { name: "静眠电器", email: "jingmian@creator.com" },
  4: { name: "运河影像工作室", email: "yunhe@creator.com" },
  5: { name: "山花助学计划", email: "shanhua@creator.com" },
  6: { name: "竹语新材料", email: "zhuyu@creator.com" },
  7: { name: "星图教育科技", email: "xingtu@creator.com" },
  8: { name: "云岭茶业", email: "yunling@creator.com" },
  9: { name: "暖芯生活", email: "nuanxin@creator.com" },
};

const PROJECT_PDF = "DOC|PDF|商业计划书.pdf|1.2 KB|./assets/docs/business-plan-demo.pdf";
const PROJECT_PPT = "DOC|PPTX|项目演示文稿.pptx|29 KB|./assets/docs/pitch-deck-demo.pptx";
const PROJECT_AUDIO = "DOC|WAV|项目介绍音频.wav|32 KB|./assets/media/intro-demo.wav";
const PROJECT_VIDEO = "VID|./assets/media/5s_video.mp4|项目宣传片.mp4|3.4 MB";

const projects = [
  {
    id: 1, // CROWD_PROJECT.PROJECT_ID
    title: "青禾智能温室控制终端", // TITLE
    category: "科技", // PROJECT_CATEGORY.CATEGORY_NAME（经 CATEGORY_ID）
    description:
      "青禾把温湿度传感、灌溉阀控和手机端提醒做进一台 300 元级的终端，农户不需要改造大棚电路，插上就能用。目前已在 3 个县域的 60 个大棚完成试点，平均节水 23%、减少病害损失 18%。本轮募集用于模具开模与小批量生产。", // DESCRIPTION
    target: 300000, // TARGET_AMOUNT
    current: 216500, // CURRENT_AMOUNT
    limit: 5000, // LIMIT_AMOUNT
    status: 1, // STATUS：0 审核中 / 1 众筹中 / 2 筹款成功 / 3 筹款失败 / 4 已驳回
    createTime: "2026-10-08", // PROJECT_CREATE_TIME
    deadline: "2027-01-18", // DEADLINE
    supporters: 268, // 派生：COUNT(FUNDING_CONTRACT WHERE PROJECT_ID=1)
    materialsUrl: [
      "IMG|./assets/images/project-01.jpg",
      "IMG|./assets/images/project-03.jpg",
      "IMG|./assets/images/project-07.jpg",
      PROJECT_VIDEO,
      PROJECT_PDF,
      PROJECT_PPT,
      PROJECT_AUDIO,
    ].join("\n"),
  },
  {
    id: 2,
    title: "老灶台·非遗手工辣酱",
    category: "美食",
    description:
      "老灶台辣酱坚持柴火慢熬 6 小时，不加防腐剂与增稠剂。第三代传承人计划把家庭作坊升级为符合 SC 标准的标准化车间，产能从每月 800 瓶提升到 5000 瓶，同时保留手工熬制工艺。",
    target: 120000,
    current: 131200,
    limit: 2000,
    status: 2,
    createTime: "2026-08-15",
    deadline: "2026-11-30",
    supporters: 142,
    materialsUrl: [
      "IMG|./assets/images/project-02.jpg",
      "IMG|./assets/images/project-08.jpg",
      PROJECT_PDF,
      PROJECT_PPT,
    ].join("\n"),
  },
  {
    id: 3,
    title: "静眠低噪除湿机 S1",
    category: "家电",
    description:
      "传统除湿机在卧室里像一台小空调，静眠 S1 用双转子压缩机 + 阻尼风道把运行噪音压到 28 分贝，夜间模式几乎听不见。日除湿量 12L，适合 15–25㎡ 卧室与衣柜空间。",
    target: 500000,
    current: 187300,
    limit: 10000,
    status: 1,
    createTime: "2026-11-02",
    deadline: "2027-01-10",
    supporters: 196,
    materialsUrl: [
      "IMG|./assets/images/project-03.jpg",
      "IMG|./assets/images/project-09.jpg",
      "IMG|./assets/images/project-01.jpg",
      PROJECT_PDF,
      PROJECT_AUDIO,
    ].join("\n"),
  },
  {
    id: 4,
    title: "《运河人家》口述史纪录片",
    category: "文化",
    description:
      "摄制组用两年时间走访京杭运河沿线 6 个城市，记录 40 位平均年龄 74 岁的老船工的口述与生活影像，剪辑成 90 分钟纪录片与 12 集短视频，成片将捐赠给沿线地方志馆与高校图书馆。",
    target: 200000,
    current: 98000,
    limit: 3000,
    status: 1,
    createTime: "2026-09-20",
    deadline: "2027-01-28",
    supporters: 88,
    materialsUrl: [
      "IMG|./assets/images/project-04.jpg",
      "IMG|./assets/images/project-05.jpg",
      PROJECT_PDF,
    ].join("\n"),
  },
  {
    id: 5,
    title: "山区小学图书角计划",
    category: "公益",
    description:
      "每 4000 元即可为一所山村小学配齐 300 册分级读物、两个书架与一年的阅读课培训。项目由当地教育局协助选点，图书清单公开可查，执行进度按校公示。",
    target: 80000,
    current: 76400,
    limit: 1000,
    status: 1,
    createTime: "2026-10-25",
    deadline: "2027-01-05",
    supporters: 321,
    materialsUrl: [
      "IMG|./assets/images/project-05.jpg",
      "IMG|./assets/images/project-04.jpg",
      "IMG|./assets/images/project-02.jpg",
      PROJECT_PDF,
      PROJECT_PPT,
      PROJECT_AUDIO,
    ].join("\n"),
  },
  {
    id: 6,
    title: "竹语可降解餐具",
    category: "其他",
    description:
      "竹语用竹纤维 + 玉米淀粉复合压制餐具，耐 100℃ 热水 30 分钟不塌软，工业堆肥条件下 180 天降解率超过 90%。本轮资金用于采购成型模具与建设一条日产 5 万套的产线。",
    target: 250000,
    current: 61000,
    limit: 3000,
    status: 3,
    createTime: "2026-07-01",
    deadline: "2026-10-30",
    supporters: 74,
    materialsUrl: [
      "IMG|./assets/images/project-06.jpg",
      "IMG|./assets/images/project-02.jpg",
      PROJECT_PDF,
      PROJECT_PPT,
    ].join("\n"),
  },
  {
    id: 7,
    title: "星图少儿编程机器人",
    category: "科技",
    description:
      "星图把图形化编程做进实体积木：孩子拼出小车，用手机拖拽指令就能让车跑起来，再逐步过渡到 Python。配套 48 节课程与教师手册，已进入 120 所小学的课后服务。",
    target: 400000,
    current: 352000,
    limit: 5000,
    status: 1,
    createTime: "2026-11-12",
    deadline: "2027-02-12",
    supporters: 407,
    materialsUrl: [
      "IMG|./assets/images/project-07.jpg",
      "IMG|./assets/images/project-01.jpg",
      "IMG|./assets/images/project-03.jpg",
      PROJECT_PDF,
      PROJECT_PPT,
      PROJECT_AUDIO,
    ].join("\n"),
  },
  {
    id: 8,
    title: "云岭古树普洱茶庄",
    category: "美食",
    description:
      "云岭与西双版纳 3 个村寨的 42 户茶农签订保底收购协议，在产区建设一座标准化初制所，鲜叶从采摘到杀青控制在 4 小时内，让古树茶卖出应有的价格。",
    target: 150000,
    current: 42000,
    limit: 2000,
    status: 1,
    createTime: "2026-11-20",
    deadline: "2027-01-22",
    supporters: 53,
    materialsUrl: [
      "IMG|./assets/images/project-08.jpg",
      "IMG|./assets/images/project-02.jpg",
      PROJECT_PDF,
      PROJECT_AUDIO,
    ].join("\n"),
  },
  {
    id: 9,
    title: "暖芯便携式电热饭盒",
    category: "家电",
    description:
      "暖芯内置 5000mAh 电池与石墨烯发热膜，插上 Type-C 就能在 30 分钟内把 60℃ 以下变温的饭菜加热到 75℃，支持 8 小时保温，整机可水洗。",
    target: 100000,
    current: 108600,
    limit: 500,
    status: 2,
    createTime: "2026-06-10",
    deadline: "2026-11-28",
    supporters: 119,
    materialsUrl: [
      "IMG|./assets/images/project-09.jpg",
      "IMG|./assets/images/project-03.jpg",
      "IMG|./assets/images/project-08.jpg",
      PROJECT_PDF,
      PROJECT_PPT,
    ].join("\n"),
  },
].map((project) => {
  const parsed = parseMaterialsUrl(project.materialsUrl);

  return {
    ...project,
    creator: CREATORS[project.id],
    coverage: parsed.images[0], // 封面 = MATERIALS_URL 第一条 IMG
    gallery: parsed.images,
    video: parsed.video ? parsed.video.url : null,
    materials: buildMaterials(parsed),
    media: buildMedia(parsed, project.title),
    // 派生展示文案：¥ {CURRENT_AMOUNT} / {TARGET_AMOUNT}
    amountLabel: `¥ ${formatWan(project.current)} / ${formatWan(project.target)}`,
  };
});

// 我发起的项目 ← SELECT * FROM CROWD_PROJECT WHERE USER_ID = 当前登录用户
// 演示账号「林知远」名下两个项目：一个众筹中、一个被驳回（含 REJECT_REASON）
const selfProjects = [
  {
    id: 101,
    title: "社区旧衣再生工坊",
    category: "公益",
    description:
      "把居民投放的旧衣物按材质分拣，八成新以上的经清洗消毒后低价回流，无法再穿的打碎重制成保温填充料与手工艺品，收益反哺社区公益岗位。首期在 3 个街道设点，每吨旧衣可减少 3.2 吨碳排放。",
    target: 120000, // TARGET_AMOUNT
    current: 48600, // CURRENT_AMOUNT
    limit: 2000, // LIMIT_AMOUNT
    status: 1, // STATUS：众筹中
    createTime: "2026-11-25",
    deadline: "2027-02-20",
    supporters: 37,
    rejectReason: "",
    materialsUrl: [
      "IMG|./assets/images/project-05.jpg",
      "IMG|./assets/images/project-02.jpg",
      PROJECT_PDF,
    ].join("\n"),
  },
  {
    id: 102,
    title: "AI 智能错题本",
    category: "科技",
    description:
      "拍照录入错题，自动归类知识点并生成同类练习，家长端可以看到薄弱环节的周报。",
    target: 80000,
    current: 0,
    limit: 1000,
    status: 4, // STATUS：已驳回
    createTime: "2026-11-30",
    deadline: "2027-03-01",
    supporters: 0,
    rejectReason: "项目介绍只写了功能设想，未说明资金的具体用途；材料中缺少商业计划书，请补齐后重新提交。",
    materialsUrl: ["IMG|./assets/images/project-07.jpg", PROJECT_PDF].join("\n"),
  },
].map((project) => {
  const parsed = parseMaterialsUrl(project.materialsUrl);
  const owner = readUser() || DEFAULT_USER; // 发起人 = 当前登录用户（游客态下退回演示账号）
  // 重新提交后本地会留下状态覆盖（如 已驳回 → 审核中）
  const override = readProjectState(project.id) || {};

  return {
    ...project,
    ...override,
    creator: { name: owner.name, email: owner.email },
    coverage: parsed.images[0],
    gallery: parsed.images,
    video: parsed.video ? parsed.video.url : null,
    materials: buildMaterials(parsed),
    media: buildMedia(parsed, project.title),
    amountLabel: `¥ ${formatWan(project.current)} / ${formatWan(project.target)}`,
  };
});

function rateOf(project) {
  return (project.current / project.target) * 100; // CURRENT_AMOUNT / TARGET_AMOUNT
}

function statusMeta(status) {
  if (status === 2) {
    return { label: "筹款成功", className: "bg-white/85 text-foreground-950", tone: "success" };
  }
  if (status === 3) {
    return { label: "筹款失败", className: "bg-white/60 text-foreground-800", tone: "failed" };
  }
  if (status === 0) {
    return { label: "审核中", className: "bg-foreground-950/70 text-white", tone: "pending" };
  }
  if (status === 4) {
    return { label: "已驳回", className: "bg-foreground-950/70 text-white", tone: "rejected" };
  }
  return { label: "众筹中", className: "bg-black/70 text-white", tone: "live" };
}

function deadlineLabel(project) {
  if (project.status === 2) return "已达成目标";
  if (project.status === 3) return "已结束";

  const deadline = new Date(`${project.deadline}T00:00:00+08:00`);
  const days = Math.ceil((deadline.getTime() - referenceDate) / 86400000);
  return days > 0 ? `剩余 ${days} 天` : "已截止";
}

// 金额转「xx.x万」，向下取一位小数，与卡片上已有的文案保持一致
function formatWan(value) {
  const wan = Math.floor((value / 10000) * 10) / 10;
  return `${Number.isInteger(wan) ? wan : wan.toFixed(1)}万`;
}

// 剩余天数（数字），用于详情页侧栏
function daysLeft(project) {
  const deadline = new Date(`${project.deadline}T00:00:00+08:00`);
  return Math.max(0, Math.ceil((deadline.getTime() - referenceDate) / 86400000));
}

// 历史认购（演示种子）← FUNDING_CONTRACT：CONTRACT_NO / SUPPORT_AMOUNT / SIGN_TIME
// 老灶台 ¥2,000、星图 ¥5,000；真实签署记录会覆盖同名项目
const SEED_SIGNED = {
  2: {
    contractNo: "CF-20261118-0001", // CONTRACT_NO
    amount: 2000, // SUPPORT_AMOUNT
    signedAt: "2026-11-18T14:32:07+08:00", // SIGN_TIME
    dateText: "2026年11月18日",
    timeText: "2026年11月18日 14:32:07",
  },
  7: {
    contractNo: "CF-20261201-0001",
    amount: 5000,
    signedAt: "2026-12-01T09:15:44+08:00",
    dateText: "2026年12月1日",
    timeText: "2026年12月1日 09:15:44",
  },
};

// 某个项目的签署记录：本地优先，其次演示种子
function signedRecord(projectId) {
  return readSigned(projectId) || SEED_SIGNED[projectId] || null;
}

// 我签署的全部合同 ← SELECT * FROM FUNDING_CONTRACT WHERE USER_ID = 当前用户 ORDER BY SIGN_TIME DESC
function signedOrders() {
  return projects
    .filter((item) => signedRecord(item.id))
    .map((item) => ({ project: item, record: signedRecord(item.id) }))
    .sort((a, b) => String(b.record.signedAt || "").localeCompare(String(a.record.signedAt || "")));
}

// 消息会话 ← CHAT_MESSAGE（SENDER_ID / RECEIVER_ID / CONTENT / SEND_TIME / IS_READ）
// peer = 对方在 USER_INFO.USERNAME，unread = COUNT(IS_READ = 0)，projectId 用于「查看项目」跳转
const conversations = [
  {
    id: 1,
    peer: "青禾农业科技",
    projectId: 1,
    unread: 0,
    messages: [
      { from: "them", text: "您好，温室终端一台能覆盖多大的大棚？", time: "12-05 10:20" },
      { from: "me", text: "单台覆盖 200㎡ 左右，多台可以组网。", time: "12-05 10:26" },
      { from: "them", text: "需要改动原来的灌溉管路吗？", time: "12-05 10:31" },
      { from: "me", text: "不用，接在现有阀门上就能用。", time: "12-05 10:33" },
      { from: "them", text: "明白了，我这就去支持一份。", time: "12-05 10:40" },
    ],
  },
  {
    id: 2,
    peer: "星图教育科技",
    projectId: 7,
    unread: 2,
    messages: [
      { from: "them", text: "编程机器人支持平板操作吗？", time: "12-06 19:02" },
      { from: "them", text: "配套课程后续会另外收费吗？", time: "12-06 19:03" },
    ],
  },
];

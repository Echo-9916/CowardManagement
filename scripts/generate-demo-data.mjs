import { writeFileSync } from 'node:fs'

const PASSWORD = '$2a$10$OCyCqow9vJGT61E0PUXt8eOI6VZ.5/NSBk56PE3UNgCQlpUrDBwV6'
const TODAY = new Date(2026, 11, 9)

function pad(n) {
  return String(n).padStart(2, '0')
}

function fmtDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function fmtDateTime(date) {
  return `${fmtDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function parseDate(value) {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

function sql(value) {
  if (value === null || value === undefined) return 'NULL'
  return `'${String(value).replaceAll("'", "''")}'`
}

function timestamp(value) {
  return `TIMESTAMP '${value}'`
}

function mulberry32(seed) {
  let a = seed
  return function random() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = mulberry32(20261209)
const randInt = (min, max) => Math.floor(random() * (max - min + 1)) + min

const DIGITS = '零壹贰叁肆伍陆柒捌玖'
const UNITS = ['', '拾', '佰', '仟']
const BIG = ['', '万', '亿', '万亿']

function toChineseAmount(value) {
  const num = Math.round(Number(value) * 100) / 100
  if (!Number.isFinite(num) || num <= 0) return ''

  const yuan = Math.floor(num)
  const rest = Math.round((num - yuan) * 100)
  const jiao = Math.floor(rest / 10)
  const fen = rest % 10
  let out = ''

  if (yuan > 0) {
    const groups = []
    let remaining = yuan
    do {
      groups.unshift(remaining % 10000)
      remaining = Math.floor(remaining / 10000)
    } while (remaining > 0)

    groups.forEach((group, index) => {
      const bigIndex = groups.length - 1 - index
      if (group === 0) {
        const hasLater = groups.slice(index + 1).some((g) => g > 0)
        if (out && hasLater && !out.endsWith('零')) out += '零'
        return
      }
      const str = String(group).padStart(4, '0')
      let segment = ''
      let pendingZero = false
      for (let i = 0; i < 4; i += 1) {
        const digit = Number(str[i])
        const unitIndex = 3 - i
        if (digit === 0) {
          pendingZero = true
          continue
        }
        if (pendingZero && segment) segment += '零'
        pendingZero = false
        segment += DIGITS[digit] + UNITS[unitIndex]
      }
      if (str[0] === '0' && out && !out.endsWith('零')) out += '零'
      out += segment + BIG[bigIndex]
    })
    out += '元'
  } else {
    out = '零元'
  }

  if (jiao === 0 && fen === 0) return `${out}整`
  if (fen === 0) return `${out}${DIGITS[jiao]}角整`
  if (jiao === 0) return `${out}零${DIGITS[fen]}分`
  return `${out}${DIGITS[jiao]}角${DIGITS[fen]}分`
}

const categories = ['科技', '美食', '家电', '文化', '公益', '其他']

const creators = [
  [11, '青禾农业科技', 'qinghe@creator.com'],
  [12, '老灶台食品', 'laozaotai@creator.com'],
  [13, '静眠电器', 'jingmian@creator.com'],
  [14, '运河影像工作室', 'yunhe@creator.com'],
  [15, '山花助学计划', 'shanhua@creator.com'],
  [16, '竹语新材料', 'zhuyu@creator.com'],
  [17, '星图教育科技', 'xingtu@creator.com'],
  [18, '云岭茶业', 'yunling@creator.com'],
  [19, '暖芯生活', 'nuanxin@creator.com'],
  [20, '校园循环社', 'xiaoyuan@creator.com'],
  [21, '藜麦工坊', 'limai@creator.com'],
  [22, '红糖研究所', 'hongtang@creator.com'],
  [23, '共享厨房', 'sharedkitchen@creator.com'],
  [24, '日光科技', 'riguang@creator.com'],
  [25, '宠物生活', 'pets@creator.com'],
  [26, '老街声音', 'oldstreet@creator.com'],
  [27, '年画社', 'nianhua@creator.com'],
  [28, '科学种子', 'kexue@creator.com'],
  [29, '暖屋计划', 'nuanwu@creator.com'],
  [30, '旧物新生', 'oldnew@creator.com'],
  [31, '夜跑实验室', 'yepao@creator.com'],
  [32, '无障碍地图', 'wuzhangai@creator.com'],
  [33, '声纹科技', 'shengwen@creator.com'],
  [34, '气泡茶实验室', 'qipao@creator.com'],
  [35, '净饮科技', 'jingyin@creator.com'],
  [36, '古籍修复', 'guji@creator.com'],
  [37, '菌菇厨房', 'jungu@creator.com'],
  [38, '衣物护理', 'yiwu@creator.com'],
  [39, '童谣绘本', 'tongyao@creator.com'],
  [40, '备用发起人', 'backup@creator.com'],
]

// 28 published + 3 pending + 3 rejected
const projects = [
  {
    id: 1, title: '青禾智能温室控制终端', category: 1, owner: 11, status: 1,
    target: 300000, current: 216500, limit: 5000,
    create: '2026-10-08 09:00:00', deadline: '2027-01-18 23:59:59',
    desc: '青禾把温湿度传感、灌溉阀控和手机端提醒做进一台 300 元级的终端，农户不需要改造大棚电路，插上就能用。目前已在 3 个县域的 60 个大棚完成试点，平均节水 23%、减少病害损失 18%。本轮募集用于模具开模与小批量生产。',
    images: [1, 3, 7], video: true, docs: ['PDF', 'PPTX', 'WAV'],
  },
  {
    id: 2, title: '老灶台·非遗手工辣酱', category: 2, owner: 12, status: 2,
    target: 120000, current: 130800, limit: 2000,
    create: '2026-08-15 10:00:00', deadline: '2026-11-30 23:59:59',
    desc: '老灶台辣酱坚持柴火慢熬 6 小时，不加防腐剂与增稠剂。第三代传承人计划把家庭作坊升级为符合 SC 标准的标准化车间，产能从每天 200 瓶提升到 2000 瓶，同时保留手工发酵的风味。',
    images: [2, 6], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 3, title: '静眠低噪除湿机 S1', category: 3, owner: 13, status: 1,
    target: 500000, current: 187300, limit: 10000,
    create: '2026-11-02 14:00:00', deadline: '2027-03-15 23:59:59',
    desc: '传统除湿机在卧室里像一台小空调，静眠 S1 用双转子压缩机 + 阻尼风道把运行噪音压到 28 分贝，夜间模式几乎听不见。日除湿量 20L，支持连续排水与手机远程控制，适合南方回南天和小户型。',
    images: [3, 1], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 4, title: '《运河人家》口述史纪录片', category: 4, owner: 14, status: 1,
    target: 200000, current: 98000, limit: 5000,
    create: '2026-09-20 11:00:00', deadline: '2027-02-28 23:59:59',
    desc: '摄制组用两年时间走访京杭运河沿线 6 个城市，记录 40 位平均年龄 74 岁的老船工的口述与生活影像，剪辑成 90 分钟纪录片和 12 集短视频。本轮资金用于后期调色、配乐、字幕与院线展映。',
    images: [4, 1], video: true, docs: ['PDF', 'PPTX'],
  },
  {
    id: 5, title: '山区小学图书角计划', category: 5, owner: 15, status: 1,
    target: 80000, current: 76400, limit: 2000,
    create: '2026-10-25 08:30:00', deadline: '2027-01-31 23:59:59',
    desc: '每 4000 元即可为一所山村小学配齐 300 册适龄图书、两个防潮书架和一套借阅登记工具。项目已签约 18 所学校，本轮计划再覆盖 20 所，并培训本地教师维护图书角。',
    images: [5], video: false, docs: ['PDF'],
  },
  {
    id: 6, title: '竹语可降解餐具', category: 6, owner: 16, status: 3,
    target: 250000, current: 61000, limit: 5000,
    create: '2025-12-01 10:00:00', deadline: '2026-06-30 23:59:59',
    desc: '竹语用竹纤维 + 玉米淀粉复合压制餐具，耐 100℃ 热水，埋土 180 天可降解。团队已完成中试，本轮原本用于自动化产线，但众筹期未达到目标，项目已结束，材料与报告保留供后续合作方查阅。',
    images: [6, 2], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 7, title: '星图少儿编程机器人', category: 1, owner: 17, status: 1,
    target: 400000, current: 352000, limit: 5000,
    create: '2026-11-12 09:30:00', deadline: '2027-05-31 23:59:59',
    desc: '星图把图形化编程做进实体积木：孩子拼出小车、机械臂或音乐盒，用手机拖拽指令就能让它动起来。配套 48 节课程与教师手册，已进入 120 所小学的课后服务，本轮用于课程迭代和教具量产。',
    images: [7, 1], video: true, docs: ['PDF', 'PPTX'],
  },
  {
    id: 8, title: '云岭古树普洱茶庄', category: 2, owner: 18, status: 1,
    target: 150000, current: 42000, limit: 3000,
    create: '2026-06-10 15:00:00', deadline: '2027-01-15 23:59:59',
    desc: '云岭与西双版纳 3 个村寨的 42 户茶农签约，按传统工艺制作古树普洱，减少中间商环节，让茶农获得更稳定的收购价。资金用于初制所改造、溯源系统与首批春茶压饼。',
    images: [8, 2], video: false, docs: ['PDF'],
  },
  {
    id: 9, title: '暖芯便携式电热饭盒', category: 3, owner: 19, status: 2,
    target: 100000, current: 108600, limit: 5000,
    create: '2025-06-10 10:00:00', deadline: '2026-11-28 23:59:59',
    desc: '暖芯内置 5000mAh 电池与石墨烯发热膜，插上 Type-C 就能在 30 分钟内把 60℃ 以下变温的饭菜加热到 75℃，支持 8 小时保温，整机可水洗。项目已达成目标并完成首批交付。',
    images: [9, 3, 8], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 10, title: '校园二手书循环计划', category: 5, owner: 20, status: 0,
    target: 60000, current: 0, limit: 600,
    create: '2026-12-08 08:20:00', deadline: '2027-03-10 23:59:59',
    desc: '校内每年毕业季会产生约 2 万册闲置教材，多数被当作废纸处理。计划在教学楼与宿舍区设立 6 个回收点，按学科分类回收后消毒、修补与定价，以二手教材价格回售给低年级学生。',
    images: [2, 6], video: false, docs: ['PDF'],
  },
  {
    id: 11, title: 'AI 智能错题本', category: 1, owner: 1, status: 4,
    target: 800000, current: 0, limit: 8000,
    create: '2026-12-06 11:05:00', deadline: '2027-03-01 23:59:59',
    desc: '拍照录入错题，自动归类知识点并生成同类练习，家长端可查看薄弱环节周报。',
    images: [4], video: false, docs: ['PDF'],
    rejectReason: '项目介绍只写了功能设想，未说明资金的具体用途；材料中缺少商业计划书，请补齐后重新提交。',
  },
  {
    id: 12, title: '光伏背包 · 户外随身电站', category: 1, owner: 1, status: 1,
    target: 200000, current: 130000, limit: 4000,
    create: '2026-09-12 10:00:00', deadline: '2027-03-31 23:59:59',
    desc: '把柔性光伏板、折叠支架和 65W 输出模块做成一只 1.8kg 的户外背包，晴天 4 小时可充满 1 万毫安时电源，适合露营与应急照明。本轮用于轻量化支架开模与安全认证。',
    images: [1, 7], video: true, docs: ['PDF', 'PPTX'],
  },
  {
    id: 13, title: '桌面级五轴机械臂', category: 1, owner: 1, status: 3,
    target: 800000, current: 336000, limit: 20000,
    create: '2026-02-10 09:00:00', deadline: '2026-08-31 23:59:59',
    desc: '团队把工业级五轴结构压缩到桌面尺寸，重复定位精度 0.02mm，配套图形化编程与教学案例，面向高校实验室和小型加工场景。募集资金主要用于谐波减速器采购与整机可靠性测试。',
    images: [7, 3], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 14, title: 'AI 方言保护录音笔', category: 1, owner: 1, status: 2,
    target: 150000, current: 162000, limit: 3000,
    create: '2026-04-18 13:00:00', deadline: '2026-10-31 23:59:59',
    desc: '面向方言濒危地区，做一支一键录音、自动转写并生成方言词条的便携设备，离线可连续工作 12 小时。资金用于方言语音库授权、硬件打样与乡村采集活动。',
    images: [1, 4], video: false, docs: ['PDF'],
  },
  {
    id: 15, title: '高原藜麦能量棒', category: 2, owner: 21, status: 1,
    target: 120000, current: 69600, limit: 2000,
    create: '2026-10-02 10:00:00', deadline: '2027-04-15 23:59:59',
    desc: '以高原藜麦、燕麦和坚果为基底，低温烘焙出低 GI 能量棒，单支 45g 可提供 4 小时饱腹感。本轮用于口味定型和第一条小批量生产线。',
    images: [2, 8], video: false, docs: ['PDF'],
  },
  {
    id: 16, title: '古法红糖姜茶', category: 2, owner: 22, status: 2,
    target: 90000, current: 100800, limit: 1500,
    create: '2026-03-05 09:30:00', deadline: '2026-09-30 23:59:59',
    desc: '复原古法熬糖工艺，用云南小黄姜与甘蔗红糖做成即冲姜茶，不添加香精与防腐剂。资金用于标准化熬制车间和第三方检测。',
    images: [2, 6], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 17, title: '城市共享厨房', category: 2, owner: 23, status: 1,
    target: 500000, current: 390000, limit: 10000,
    create: '2026-06-20 11:00:00', deadline: '2027-02-28 23:59:59',
    desc: '在社区里建共享厨房，提供按小时计费的干净灶台、冷藏与消毒设备，让家庭厨师和小餐饮创业者低成本试菜。募集用于首批三个点位的改造与设备采购。',
    images: [2, 3], video: true, docs: ['PDF', 'PPTX'],
  },
  {
    id: 18, title: '折叠式太阳能烘干箱', category: 3, owner: 24, status: 1,
    target: 260000, current: 96200, limit: 5000,
    create: '2025-12-15 10:00:00', deadline: '2027-01-31 23:59:59',
    desc: '把太阳能集热、热泵除湿和折叠箱体结合，阴雨天也能在 6 小时内烘干衣物与农产品，适合露营、民宿与山区家庭。资金用于控制系统迭代和样机测试。',
    images: [3, 9], video: false, docs: ['PDF'],
  },
  {
    id: 19, title: '静音宠物烘干机', category: 3, owner: 25, status: 3,
    target: 180000, current: 50400, limit: 3000,
    create: '2026-01-22 14:00:00', deadline: '2026-07-31 23:59:59',
    desc: '针对宠物洗完澡难吹干的问题，做一台 38 分贝的静音烘干机，内置温控与防应激风道，可折叠收纳。本轮用于风道模具和宠物安全测试。',
    images: [3, 5], video: false, docs: ['PDF'],
  },
  {
    id: 20, title: '老街声音档案馆', category: 4, owner: 26, status: 1,
    target: 100000, current: 118000, limit: 2000,
    create: '2026-11-01 09:00:00', deadline: '2027-05-31 23:59:59',
    desc: '走访老街居民，采集叫卖声、修鞋声、茶馆喧闹与方言童谣，建立可检索的声音档案，并向公众开放。资金用于录音设备、后期制作和线上展馆。',
    images: [4, 1], video: true, docs: ['PDF', 'PPTX'],
  },
  {
    id: 21, title: '非遗木版年画复刻', category: 4, owner: 27, status: 2,
    target: 160000, current: 168000, limit: 3200,
    create: '2026-02-28 10:00:00', deadline: '2026-09-15 23:59:59',
    desc: '与非遗传承人合作，复刻木版年画的老刻版与矿物颜料，推出限量装帧套装和体验课程，让年画回到日常。资金用于刻版修复、纸张采购与老师傅工坊。',
    images: [4, 6], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 22, title: '乡村儿童科学实验包', category: 5, owner: 28, status: 1,
    target: 80000, current: 73600, limit: 1200,
    create: '2026-08-08 08:00:00', deadline: '2027-02-28 23:59:59',
    desc: '把 12 个安全有趣的科学实验装进一个纸盒，配套图文手册和线上答疑，送往乡村小学。每 80 元即可覆盖一个孩子一学期的实验材料。',
    images: [5, 7], video: false, docs: ['PDF'],
  },
  {
    id: 23, title: '流浪动物冬季暖屋', category: 5, owner: 29, status: 3,
    target: 60000, current: 33000, limit: 1000,
    create: '2026-01-05 09:00:00', deadline: '2026-06-30 23:59:59',
    desc: '为流浪猫狗搭建可拆卸、可清洗的保温暖屋，内置隔热层与加热垫，冬季可维持 10℃ 以上。资金用于材料采购、组装和志愿者运输。',
    images: [5, 2], video: false, docs: ['PDF'],
  },
  {
    id: 24, title: '社区旧物交换小程序', category: 6, owner: 30, status: 1,
    target: 150000, current: 66000, limit: 3000,
    create: '2026-07-18 10:00:00', deadline: '2027-03-31 23:59:59',
    desc: '做一个以物换物的社区小程序，支持旧书、玩具、工具和绿植发布，线下自提、信用互评，减少闲置浪费。募集用于产品开发和首批社区运营。',
    images: [6, 9], video: false, docs: ['PDF'],
  },
  {
    id: 25, title: '城市夜跑安全灯', category: 6, owner: 31, status: 2,
    target: 120000, current: 132000, limit: 2400,
    create: '2026-03-30 10:00:00', deadline: '2026-10-15 23:59:59',
    desc: '把反光织带、LED 灯带和磁吸结构做进夜跑腰包与臂灯，雨夜可视距离提升到 200 米，续航 8 小时。资金用于模具、认证和小批量生产。',
    images: [9, 7], video: false, docs: ['PDF'],
  },
  {
    id: 26, title: '无障碍出行地图', category: 6, owner: 32, status: 3,
    target: 200000, current: 66000, limit: 4000,
    create: '2025-12-28 10:00:00', deadline: '2026-08-31 23:59:59',
    desc: '联合残障社群，绘制电梯、坡道、无障碍卫生间和盲道信息，做成可离线查询的城市地图。资金用于实地采集、数据审核与小程序开发。',
    images: [1, 5], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 27, title: '工业设备声纹监测贴', category: 1, owner: 33, status: 1,
    target: 600000, current: 330000, limit: 12000,
    create: '2026-05-12 09:00:00', deadline: '2027-04-30 23:59:59',
    desc: '把声纹传感器贴在工业设备外壳上，采集振动与噪声特征，提前 7-30 天预警轴承磨损和松动。本轮用于算法训练、硬件防爆认证与现场试点。',
    images: [1, 3], video: false, docs: ['PDF', 'PPTX'],
  },
  {
    id: 28, title: '低糖气泡茶饮实验室', category: 2, owner: 34, status: 1,
    target: 220000, current: 182600, limit: 4000,
    create: '2026-10-20 10:00:00', deadline: '2027-04-30 23:59:59',
    desc: '用冷萃茶底、天然代糖和气泡水做低糖茶饮，每瓶热量低于 25 千卡，保留茶香与气泡感。资金用于配方定型、灌装线调试和便利店试销。',
    images: [2, 8], video: false, docs: ['PDF'],
  },
  {
    id: 29, title: '模块化桌面净饮机', category: 3, owner: 35, status: 1,
    target: 350000, current: 364000, limit: 7000,
    create: '2026-09-28 10:00:00', deadline: '2027-03-31 23:59:59',
    desc: '把净水、即热和气泡水三个模块做进一台桌面设备，3 秒出热水，滤芯可单独更换，适合办公室与租房场景。募集用于水路模具和滤芯认证。',
    images: [3, 9], video: true, docs: ['PDF', 'PPTX'],
  },
  {
    id: 30, title: '古籍修复工具套装', category: 4, owner: 36, status: 1,
    target: 130000, current: 79300, limit: 2600,
    create: '2026-11-15 10:00:00', deadline: '2027-06-30 23:59:59',
    desc: '为古籍修复师设计一套可单手操作的镊子、毛刷、压条和补纸工具，采用防锈材料与人体工学手柄。资金用于小批量加工和修复师试用。',
    images: [4, 6], video: false, docs: ['PDF'],
  },
  {
    id: 31, title: '开源农业气象站', category: 1, owner: 1, status: 0,
    target: 180000, current: 0, limit: 3600,
    create: '2026-12-05 09:00:00', deadline: '2027-05-31 23:59:59',
    desc: '用开源硬件搭建低成本的农业气象站，监测温湿度、光照、风速和土壤墒情，数据可通过手机查看，适合家庭农场和校园劳动基地。',
    images: [1, 3], video: false, docs: ['PDF'],
  },
  {
    id: 32, title: '即食菌菇汤包', category: 2, owner: 37, status: 4,
    target: 50000, current: 0, limit: 1000,
    create: '2026-11-28 10:00:00', deadline: '2027-02-28 23:59:59',
    desc: '把菌菇汤包做成 3 分钟即食的常温产品，但当前材料只提供了口味设想，缺少配方、供应链和检测报告。',
    images: [2, 6], video: false, docs: ['PDF'],
    rejectReason: '项目介绍只写了产品设想，未提供配方、供应链与第三方检测报告。',
  },
  {
    id: 33, title: '可折叠衣物护理机', category: 3, owner: 38, status: 0,
    target: 300000, current: 0, limit: 6000,
    create: '2026-12-07 10:00:00', deadline: '2027-04-30 23:59:59',
    desc: '把挂烫、烘干和除味做进一台可折叠的衣物护理机，适合小户型，当前正在补充结构方案与安全测试计划。',
    images: [3, 9], video: false, docs: ['PDF'],
  },
  {
    id: 34, title: '方言童谣绘本', category: 4, owner: 39, status: 4,
    target: 70000, current: 0, limit: 1400,
    create: '2026-11-25 10:00:00', deadline: '2027-01-31 23:59:59',
    desc: '用方言童谣改编绘本并配套音频，但当前缺少版权授权证明和完整的出版计划。',
    images: [4, 6], video: false, docs: ['PDF'],
    rejectReason: '缺少童谣版权授权证明与出版计划，请补充后重新提交。',
  },
]

const docMeta = {
  PDF: ['商业计划书.pdf', '1.2 KB', './assets/docs/business-plan-demo.pdf'],
  PPTX: ['项目演示文稿.pptx', '29 KB', './assets/docs/pitch-deck-demo.pptx'],
  WAV: ['项目介绍音频.wav', '32 KB', './assets/media/intro-demo.wav'],
}

function materialsUrl(project) {
  const lines = project.images.map((n) => `IMG|./assets/images/project-${pad(n)}.jpg`)
  if (project.video) {
    lines.push('VID|./assets/media/5s_video.mp4|项目宣传片.mp4|3.4 MB')
  }
  project.docs.forEach((format) => {
    const [name, size, url] = docMeta[format]
    lines.push(`DOC|${format}|${name}|${size}|${url}`)
  })
  return lines.join('\n')
}

const projectById = new Map(projects.map((project) => [project.id, project]))

const users = [
  { id: 1, name: '林知远', email: 'lin@backer.com', role: 0 },
  { id: 2, name: '周敏', email: 'zhoumin@admin.com', role: 1 },
  ...creators.map(([id, name, email]) => ({ id, name, email, role: 0 })),
  ...Array.from({ length: 400 }, (_, index) => {
    const id = 201 + index
    return {
      id,
      name: `支持者${String(index + 1).padStart(3, '0')}`,
      email: `backer${String(index + 1).padStart(3, '0')}@example.com`,
      role: 0,
    }
  }),
]

const backers = users.filter((user) => user.id >= 201).map((user) => user.id)

const contracts = []
const usedBackers = new Map()
let nextContractId = 1
let contractCounter = 1000

function addContract(projectId, userId, amount, signTime, contractNo) {
  const upper = toChineseAmount(amount)
  contracts.push({
    id: nextContractId++,
    projectId,
    userId,
    amount,
    upper,
    signTime,
    contractNo:
      contractNo ||
      `CF-${signTime.slice(0, 10).replaceAll('-', '')}-${String(contractCounter++).padStart(4, '0')}`,
  })
}

// 固定保留的两份演示合同，个人中心「我认购的」和合同详情测试依赖
addContract(
  2,
  1,
  2000,
  '2026-11-18 14:32:07',
  'CF-20261118-0001',
)
addContract(
  7,
  1,
  5000,
  '2026-12-01 09:15:44',
  'CF-20261201-0001',
)

const demoOrderProjects = new Set([1, 3, 4, 5, 6, 8, 9, 15, 16, 18, 20, 21, 22, 24, 25, 26, 28, 29, 30])
const projectSums = new Map()
const projectContractCounts = new Map()

function randomSignTime(project) {
  const start = parseDate(project.create)
  const end = project.status === 1 ? new Date(TODAY) : parseDate(project.deadline)
  const maxEnd = end < start ? start : end
  const span = Math.max(0, Math.floor((maxEnd - start) / 86400000))
  const date = new Date(start)
  date.setDate(date.getDate() + randInt(0, span))
  date.setHours(randInt(8, 21), randInt(0, 59), randInt(0, 59))
  return fmtDateTime(date)
}

for (const project of projects) {
  if (![1, 2, 3].includes(project.status)) {
    projectSums.set(project.id, 0)
    projectContractCounts.set(project.id, 0)
    continue
  }

  let sum = 0
  let count = 0
  const used = new Set()

  const existing = contracts.filter((contract) => contract.projectId === project.id)
  existing.forEach((contract) => {
    sum += contract.amount
    count += 1
    used.add(contract.userId)
  })

  if (demoOrderProjects.has(project.id) && !used.has(1)) {
    const amount = Math.min(project.limit, randInt(800, 3000), project.current - sum)
    if (amount > 0) {
      addContract(project.id, 1, amount, randomSignTime(project))
      sum += amount
      count += 1
      used.add(1)
    }
  }

  while (sum < project.current && used.size < backers.length) {
    const remaining = project.current - sum
    let amount
    if (remaining <= project.limit) {
      amount = remaining
    } else {
      const min = Math.max(100, Math.floor(project.limit * 0.2))
      const max = Math.max(min, Math.floor(project.limit * 0.65))
      amount = randInt(min, max)
      if (amount > remaining) amount = remaining
    }
    if (amount <= 0) break

    let backerId
    do {
      backerId = backers[randInt(0, backers.length - 1)]
    } while (used.has(backerId))
    used.add(backerId)

    addContract(project.id, backerId, amount, randomSignTime(project))
    sum += amount
    count += 1
  }

  projectSums.set(project.id, sum)
  projectContractCounts.set(project.id, count)
}

for (const project of projects) {
  if ([1, 2, 3].includes(project.status) && projectSums.get(project.id) !== project.current) {
    throw new Error(`project ${project.id} sum ${projectSums.get(project.id)} != ${project.current}`)
  }
}

const lines = []
const push = (line = '') => lines.push(line)

push('-- ==========================================================')
push('-- 双创众筹管理系统 - 演示数据（由 scripts/generate-demo-data.mjs 生成）')
push('-- 28 个已发布项目 / 3 个审核中 / 3 个已驳回；覆盖 6 分类、3 种已发布状态、')
push('-- 不同额度、成功率、发布时间，以及大量认购合同与站内消息。')
push('-- 执行顺序：crebas.sql → plsql.sql → demo_projects.sql → verify.sql')
push('-- ==========================================================')
push()

push('-- 分类')
categories.forEach((name, index) => {
  push(
    `INSERT INTO PROJECT_CATEGORY (CATEGORY_ID, CATEGORY_NAME, CREATE_TIME, UPDATE_TIME) VALUES (${index + 1}, ${sql(name)}, TIMESTAMP '2025-01-10 09:00:00', TIMESTAMP '2026-11-01 09:00:00');`,
  )
})
push()

push('-- 用户：1 演示账号 / 2 管理员 / 11-40 发起人 / 201-600 支持者')
users.forEach((user, index) => {
  const created = index % 2 === 0 ? '2025-01-15 09:00:00' : '2025-06-01 09:00:00'
  push(
    `INSERT INTO USER_INFO (USER_ID, USERNAME, PASSWORD, EMAIL, ROLE, USER_CREATE_TIME, USER_UPDATE_TIME) VALUES (${user.id}, ${sql(user.name)}, ${sql(PASSWORD)}, ${sql(user.email)}, ${user.role}, TIMESTAMP '${created}', TIMESTAMP '${created}');`,
  )
})
push()

push('-- 项目')
projects.forEach((project) => {
  const current = project.current
  const update =
    project.status === 4 ? project.create.replace(/T/, ' ') : project.create
  const reject = project.rejectReason || null
  push(
    `INSERT INTO CROWD_PROJECT (PROJECT_ID, USER_ID, CATEGORY_ID, TITLE, DESCRIPTION, TARGET_AMOUNT, CURRENT_AMOUNT, LIMIT_AMOUNT, MATERIALS_URL, STATUS, REJECT_REASON, DEADLINE, PROJECT_CREATE_TIME, PROJECT_UPDATE_TIME) VALUES (${project.id}, ${project.owner}, ${project.category}, ${sql(project.title)}, ${sql(project.desc)}, ${project.target.toFixed(2)}, ${current.toFixed(2)}, ${project.limit.toFixed(2)}, ${sql(materialsUrl(project))}, ${project.status}, ${sql(reject)}, ${timestamp(project.deadline)}, ${timestamp(project.create)}, ${timestamp(update)});`,
  )
})
push()

push('-- 认购合同')
contracts.forEach((contract) => {
  push(
    `INSERT INTO FUNDING_CONTRACT (CONTRACT_ID, PROJECT_ID, USER_ID, CONTRACT_NO, SUPPORT_AMOUNT, AMOUNT_UPPER, SIGN_TIME) VALUES (${contract.id}, ${contract.projectId}, ${contract.userId}, ${sql(contract.contractNo)}, ${contract.amount.toFixed(2)}, ${sql(contract.upper)}, ${timestamp(contract.signTime)});`,
  )
})
push()

push('-- 站内消息')
for (let i = 1; i <= 24; i += 1) {
  const peer = creators[randInt(0, creators.length - 1)][0]
  const mine = i % 2 === 0
  const sender = mine ? 1 : peer
  const receiver = mine ? peer : 1
  const content = [
    '项目材料已经更新，欢迎再看看。',
    '请问支持后多久可以收到回报？',
    '线下交割的流程可以再说明一下吗？',
    '这一批样品已经完成测试。',
    '课程后续会单独收费吗？',
    '感谢支持，我们会同步项目进展。',
  ][i % 6]
  const time = `2026-${String(11 - (i % 3)).padStart(2, '0')}-${String(10 + (i % 18)).padStart(2, '0')} ${String(9 + (i % 10)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00`
  push(
    `INSERT INTO CHAT_MESSAGE (CHAT_ID, SENDER_ID, RECEIVER_ID, CONTENT, IS_READ, SEND_TIME) VALUES (${i}, ${sender}, ${receiver}, ${sql(content)}, ${i % 3 === 0 ? 1 : 0}, TIMESTAMP '${time}');`,
  )
}
push()

push('-- 操作日志')
const logRows = [
  ['项目审核', '审核通过', '成功 · 转入众筹中', 1],
  ['项目审核', '审核驳回', '失败 · 缺少商业计划书', 2],
  ['分类管理', '新增分类', '成功 · 新增分类其他', 6],
  ['分类管理', '修改分类', '成功 · 更新分类说明', 1],
  ['项目管理', '状态变更', '成功 · 结项为筹款成功', 3],
  ['项目审核', '审核通过', '成功 · 转入众筹中', 4],
  ['项目审核', '审核驳回', '失败 · 材料与描述不符', 5],
  ['项目审核', '审核通过', '成功 · 转入众筹中', 6],
  ['项目管理', '状态变更', '成功 · 新增认购合同', 7],
  ['项目审核', '审核驳回', '失败 · 版权证明缺失', 8],
  ['项目审核', '审核通过', '成功 · 转入众筹中', 9],
  ['项目管理', '状态变更', '成功 · 新增认购合同', 10],
  ['项目审核', '审核驳回', '失败 · 检测报告缺失', 11],
  ['分类管理', '删除分类', '成功 · 删除空分类', 5],
  ['项目审核', '审核通过', '成功 · 转入众筹中', 12],
  ['项目管理', '状态变更', '成功 · 新增认购合同', 13],
  ['项目审核', '审核驳回', '失败 · 供应链说明不足', 14],
  ['项目审核', '审核通过', '成功 · 转入众筹中', 15],
  ['项目管理', '状态变更', '成功 · 新增认购合同', 16],
  ['项目审核', '审核通过', '成功 · 转入众筹中', 17],
]
logRows.forEach(([module, type, result, bearId], index) => {
  const recent = index >= 14
  const day = String(recent ? 2 + (index - 14) : 1 + ((index * 3) % 28)).padStart(2, '0')
  const month = recent ? '12' : String(1 + (index % 11)).padStart(2, '0')
  const time = `2026-${month}-${day} ${String(9 + (index % 10)).padStart(2, '0')}:${String((index * 13) % 60).padStart(2, '0')}:00`
  push(
    `INSERT INTO OPERATION_LOG (LOG_ID, MODULE, BEAR_ID, OPERATION_TYPR, OPERATION_RESULT, OPTERATION_TIME) VALUES (${index + 1}, ${sql(module)}, ${bearId}, ${sql(type)}, ${sql(result)}, TIMESTAMP '${time}');`,
  )
})
push()

push('-- 序列越过演示数据中的固定主键')
push('ALTER SEQUENCE SEQ_USER_INFO RESTART START WITH 1000;')
push('ALTER SEQUENCE SEQ_CATEGORY RESTART START WITH 1000;')
push('ALTER SEQUENCE SEQ_PROJECT RESTART START WITH 1000;')
push('ALTER SEQUENCE SEQ_CONTRACT RESTART START WITH 5000;')
push('ALTER SEQUENCE SEQ_CHAT RESTART START WITH 1000;')
push('ALTER SEQUENCE SEQ_OPERATION_LOG RESTART START WITH 1000;')
push()
push('COMMIT;')
push()

writeFileSync(
  new URL('../backend/db/demo_projects.sql', import.meta.url),
  lines.join('\n'),
  'utf8',
)

const published = projects.filter((project) => [1, 2, 3].includes(project.status))
const pending = projects.filter((project) => project.status === 0)
const rejected = projects.filter((project) => project.status === 4)
const user1Contracts = contracts.filter((contract) => contract.userId === 1)
console.log(
  JSON.stringify(
    {
      users: users.length,
      projects: projects.length,
      published: published.length,
      pending: pending.length,
      rejected: rejected.length,
      contracts: contracts.length,
      user1Contracts: user1Contracts.length,
      user1Amount: user1Contracts.reduce((sum, contract) => sum + contract.amount, 0),
      currentSum: published.reduce((sum, project) => sum + project.current, 0),
    },
    null,
    2,
  ),
)

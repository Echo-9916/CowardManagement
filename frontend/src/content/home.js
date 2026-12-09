export const categories = [
  { id: 1, name: '科技' },
  { id: 2, name: '美食' },
  { id: 3, name: '家电' },
  { id: 4, name: '文化' },
  { id: 5, name: '公益' },
  { id: 6, name: '其他' },
]

export const categoryNames = ['全部', ...categories.map((item) => item.name)]

export const filterDefinitions = [
  {
    key: 'time',
    label: '发布时间',
    options: [
      { value: 'all', label: '不限' },
      { value: '30', label: '近 30 天' },
      { value: '90', label: '近 90 天' },
      { value: '180', label: '近半年' },
    ],
  },
  {
    key: 'amount',
    label: '众筹额度',
    options: [
      { value: 'all', label: '不限' },
      { value: 'lt10', label: '10 万以下' },
      { value: '10to30', label: '10 - 30 万' },
      { value: 'gt30', label: '30 万以上' },
    ],
  },
  {
    key: 'rate',
    label: '当前成功率',
    options: [
      { value: 'all', label: '不限' },
      { value: 'lt50', label: '低于 50%' },
      { value: '50to100', label: '50% - 99%' },
      { value: 'gte100', label: '已达成 100%' },
    ],
  },
]

export const steps = [
  {
    icon: 'ri-file-upload-line',
    title: '提交项目',
    description: '填写资金目标、单人限额，上传商业计划书与音视频材料',
  },
  {
    icon: 'ri-shield-check-line',
    title: '平台审核',
    description: '管理员人工审核材料，通过后进入「众筹中」公开展示',
  },
  {
    icon: 'ri-quill-pen-line',
    title: '签署意向协议',
    description: '支持者在限额内认购，在线签署《众筹项目意向认购协议》',
  },
  {
    icon: 'ri-line-chart-line',
    title: '追踪进度',
    description: '实时累计意向认购金额，按分类与成功率统计融资情况',
  },
]

export const safeguards = [
  {
    icon: 'ri-shield-check-line',
    title: '实名与资质核验',
    description: '发起人须完成实名认证，企业类项目额外提交营业执照与相关资质文件。',
    category: 'IDENTITY',
    accent: 'cobalt',
    visual: 'identity',
    result: '身份信息与企业资质双重核验',
    tags: ['实名认证', '资质文件'],
  },
  {
    icon: 'ri-file-search-line',
    title: '项目人工审核',
    description: '商业计划书、演示文稿与音视频材料由平台运营逐项人工审核，通过后才公开展示。',
    category: 'REVIEW',
    accent: 'teal',
    visual: 'review',
    result: '材料审核通过后才进入公开展示',
    tags: ['人工审核', '公开准入'],
  },
  {
    icon: 'ri-quill-pen-line',
    title: '电子合同存证',
    description: '认购协议带有唯一编号与签署时间，双方电子确认后留痕可查。',
    category: 'CONTRACT',
    accent: 'amber',
    visual: 'contract',
    result: '合同编号与签署时间全程留痕',
    tags: ['唯一编号', '签署时间'],
  },
  {
    icon: 'ri-line-chart-line',
    title: '资金流向公示',
    description: '意向认购金额、达成率与支持人次实时更新，众筹期满后按公示规则统一结算。',
    category: 'FUNDS',
    accent: 'graphite',
    visual: 'funds',
    result: '金额、达成率与支持人次实时公示',
    tags: ['实时更新', '统一结算'],
  },
]

export const faqs = [
  {
    question: '参与众筹需要满足什么条件？',
    answer:
      '完成注册即可浏览全部公开项目。参与认购需在项目详情页填写金额并签署《众筹项目意向认购协议》，金额不得超过该项目公示的单人限额。',
  },
  {
    question: '电子认购协议有法律效力吗？',
    answer:
      '有。您点击“确认并签署”之后，会得到一份带唯一编号与签署时间的电子协议，与纸质手写签字合同具有同等契约约束力，可随时在个人中心查阅。',
  },
  {
    question: '项目众筹失败，我的意向认购怎么办？',
    answer:
      '众筹期满未达到设定的最低资金目标时，甲方有义务无条件解除本意向协议，不得要求乙方继续履行出资义务。平台会同步把项目状态更新为“筹款失败”并停止接收新的认购。',
  },
  {
    question: '早期项目有哪些风险需要我注意？',
    answer:
      '早期创业项目受市场环境、技术研发、政策调整与团队运营能力影响，存在众筹失败、产品延期交付甚至项目终止的客观商业风险。平台仅提供信息展示与电子契约存证，不对项目收益作任何形式的担保。',
  },
  {
    question: '为什么每个项目都有单人限额？',
    answer:
      '单人限额用于控制单个支持者的风险敞口。额度由项目发起人在发布时设定，认购金额不得超过该上限，超出时无法提交签署。',
  },
]

export function formatWan(value) {
  const wan = Math.floor((Number(value) / 10000) * 10) / 10
  return `${Number.isInteger(wan) ? wan : wan.toFixed(1)}万`
}

export function statusMeta(status) {
  if (status === 2) {
    return { label: '筹款成功', className: 'bg-white/85 text-foreground-950', tone: 'success' }
  }
  if (status === 3) {
    return { label: '筹款失败', className: 'bg-white/60 text-foreground-800', tone: 'failed' }
  }
  if (status === 0) {
    return { label: '审核中', className: 'bg-foreground-950/70 text-white', tone: 'pending' }
  }
  if (status === 4) {
    return { label: '已驳回', className: 'bg-foreground-950/70 text-white', tone: 'rejected' }
  }
  return { label: '众筹中', className: 'bg-black/70 text-white', tone: 'live' }
}

export function deadlineLabel(project) {
  if (project.status === 2) return '已达成目标'
  if (project.status === 3) return '已结束'
  return project.daysLeft > 0 ? `剩余 ${project.daysLeft} 天` : '已截止'
}

export function assetUrl(url) {
  return url ? url.replace(/^\.\//, '/') : ''
}

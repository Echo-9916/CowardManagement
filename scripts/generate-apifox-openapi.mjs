import { mkdirSync, writeFileSync } from 'node:fs'

const str = (example = '', description = '') => ({
  type: 'string',
  ...(example ? { example } : {}),
  ...(description ? { description } : {}),
})
const num = (example, description = '') => ({
  type: 'number',
  ...(example !== undefined ? { example } : {}),
  ...(description ? { description } : {}),
})
const int = (example, description = '') => ({
  type: 'integer',
  ...(example !== undefined ? { example } : {}),
  ...(description ? { description } : {}),
})
const bool = (example) => ({ type: 'boolean', ...(example !== undefined ? { example } : {}) })
const arr = (items, example) => ({ type: 'array', items, ...(example ? { example } : {}) })
const object = (properties, required = []) => ({
  type: 'object',
  properties,
  ...(required.length ? { required } : {}),
})
const ref = (name) => ({ $ref: `#/components/schemas/${name}` })
const envelope = (data, code = 200, message = '操作成功') =>
  object({ code: int(code), message: str(message), data }, ['code', 'message'])
const ok = (schema, code = 200, message = '操作成功') => ({
  [code]: {
    description: message,
    content: { 'application/json': { schema: envelope(ref(schema), code, message) } },
  },
})
const jsonBody = (schema, example) => ({
  required: true,
  content: { 'application/json': { schema: ref(schema), ...(example ? { example } : {}) } },
})
const param = (name, where, schema, required = false, description = '') => ({
  name,
  in: where,
  required,
  schema,
  ...(description ? { description } : {}),
})
const page = (name, description) =>
  object({ total: int(1, description), list: arr(ref(name)) }, ['total', 'list'])

const schemas = {
  User: object({
    userId: int(1),
    username: str('林知远'),
    email: str('lin@backer.com'),
    role: int(0, '0 普通用户，1 管理员'),
    userCreateTime: str('2026-03-12 10:20:00'),
  }),
  ProjectCard: object({
    projectId: int(1),
    title: str('青禾智能温室控制终端'),
    categoryId: int(1),
    categoryName: str('科技'),
    summary: str('项目简介摘要'),
    targetAmount: num(300000),
    intentAmount: num(216500),
    successRate: num(72.17),
    supporterCount: int(107),
    deadline: str('2027-01-18 23:59:59'),
    daysLeft: int(41),
    status: int(1),
    coverUrl: str('./assets/images/project-01.jpg'),
    projectCreateTime: str('2026-10-08 00:00:00'),
  }),
  ProjectDetail: object({
    projectId: int(1),
    title: str('青禾智能温室控制终端'),
    description: str('项目详细介绍'),
    categoryId: int(1),
    categoryName: str('科技'),
    creatorName: str('青禾农业科技'),
    creatorEmail: str('qinghe@creator.com'),
    targetAmount: num(300000),
    intentAmount: num(216500),
    limitAmount: num(5000),
    successRate: num(72.17),
    supporterCount: int(107),
    deadline: str('2027-01-18 23:59:59'),
    daysLeft: int(41),
    status: int(1),
    materials: object({
      images: arr(str()),
      videos: arr(object({ url: str(), name: str(), size: str() })),
      docs: arr(object({ format: str('PDF'), name: str(), size: str(), url: str() })),
    }),
    projectCreateTime: str('2026-10-08 00:00:00'),
    projectUpdateTime: str('2026-10-09 10:30:00'),
  }),
  MyProject: object({
    projectId: int(11),
    title: str('AI 智能错题本'),
    categoryId: int(1),
    categoryName: str('科技'),
    description: str('项目介绍'),
    targetAmount: num(800000),
    intentAmount: num(0),
    limitAmount: num(5000),
    successRate: num(0),
    supporterCount: int(0),
    status: int(4),
    rejectReason: str('缺少商业计划书'),
    deadline: str('2027-03-01 23:59:59'),
    daysLeft: int(82),
    materialsUrl: str('IMG|./assets/images/project-01.jpg'),
    coverUrl: str('./assets/images/project-01.jpg'),
    projectCreateTime: str('2026-12-06 11:05:00'),
  }),
  Contract: object({
    contractId: int(2),
    contractNo: str('CF-20261201-0001'),
    projectId: int(7),
    projectTitle: str('星图少儿编程机器人'),
    coverUrl: str('./assets/images/project-07.jpg'),
    supportAmount: num(5000),
    signTime: str('2026-12-01 09:15:44'),
  }),
  ContractDetail: object({
    contractId: int(2),
    contractNo: str('CF-20261201-0001'),
    projectId: int(7),
    projectTitle: str('星图少儿编程机器人'),
    targetAmount: num(400000),
    creatorName: str('星图教育科技'),
    creatorEmail: str('xingtu@creator.com'),
    investorName: str('林知远'),
    investorEmail: str('lin@backer.com'),
    supportAmount: num(5000),
    amountUpper: str('伍仟元整'),
    signTime: str('2026-12-01 09:15:44'),
    projectCreateTime: str('2026-11-12 00:00:00'),
  }),
  StatsSummary: object({
    overview: object({
      totalProjects: int(28),
      totalIntentAmount: num(4220100),
      totalSupporters: int(2407),
      averageAmount: num(1753.26),
      overallSuccessRate: num(54.55),
    }),
    byCategory: arr(object({
      categoryId: int(1),
      categoryName: str('科技'),
      projectCount: int(6),
      targetAmount: num(2450000),
      intentAmount: num(1526500),
      successRate: num(50),
    })),
    byPeriod: arr(object({ periodLabel: str('2026-11'), projectCount: int(4), intentAmount: num(736600) })),
    ranking: arr(ref('ProjectCard')),
    scatter: arr(ref('ProjectCard')),
  }),
  AdminProject: object({
    projectId: int(1),
    title: str('青禾智能温室控制终端'),
    creatorName: str('青禾农业科技'),
    categoryId: int(1),
    categoryName: str('科技'),
    targetAmount: num(300000),
    intentAmount: num(216500),
    successRate: num(72.17),
    supporterCount: int(107),
    deadline: str('2027-01-18 23:59:59'),
    daysLeft: int(41),
    status: int(1),
    statusText: str('众筹中'),
    projectCreateTime: str('2026-10-08 00:00:00'),
    projectUpdateTime: str('2026-10-09 10:30:00'),
  }),
  AdminProjectDetail: object({
    projectId: int(31),
    title: str('开源农业气象站'),
    categoryId: int(1),
    categoryName: str('科技'),
    creatorName: str('林知远'),
    creatorEmail: str('lin@backer.com'),
    description: str('项目介绍'),
    targetAmount: num(180000),
    intentAmount: num(0),
    limitAmount: num(3600),
    successRate: num(0),
    supporterCount: int(0),
    status: int(0),
    statusText: str('审核中'),
    rejectReason: str(''),
    deadline: str('2027-05-31 23:59:59'),
    daysLeft: int(173),
    projectCreateTime: str('2026-12-05 09:00:00'),
    projectUpdateTime: str('2026-12-05 09:00:00'),
    materials: object({
      images: arr(str()),
      videos: arr(object({ url: str(), name: str(), size: str() })),
      docs: arr(object({ format: str('PDF'), name: str(), size: str(), url: str() })),
    }),
    checks: arr(object({
      key: str('DESCRIPTION_FILLED'),
      label: str('项目介绍'),
      pass: bool(true),
      note: str('已填写项目介绍'),
    })),
    history: arr(object({ action: str('提交审核'), time: str('2026-12-05 09:00:00'), note: str('由林知远提交') })),
  }),
  Workbench: object({
    kpi: object({
      pendingCount: int(3),
      longestWaitHours: int(90),
      todayIntentAmount: num(43886),
      fundingCount: int(17),
      passRate7d: num(75),
    }),
    queue: arr(object({
      projectId: int(31),
      title: str('开源农业气象站'),
      categoryName: str('科技'),
      creatorName: str('林知远'),
      targetAmount: num(180000),
      submitTime: str('2026-12-05 09:00:00'),
      waitHours: int(89),
      overdue: bool(true),
    })),
    recentLogs: arr(object({
      logId: int(20),
      opertationTime: str('2026-12-07 18:07:00'),
      module: str('项目审核'),
      bearId: int(20),
      bearTitle: str('城市共享厨房'),
      operationTypr: str('审核通过'),
      operationResult: str('成功 · 转入众筹中'),
    })),
    attention: arr(object({
      type: str('OVERDUE_AUDIT'),
      count: int(1),
      note: str('最长等待项目：开源农业气象站'),
    })),
    trend: object({
      '7': object({ labels: arr(str()), current: arr(num()), previous: arr(num()) }),
      '30': object({ labels: arr(str()), current: arr(num()), previous: arr(num()) }),
      '90': object({ labels: arr(str()), current: arr(num()), previous: arr(num()) }),
    }),
  }),
  Category: object({
    categoryId: int(1),
    categoryName: str('科技'),
    projectCount: int(6),
    createTime: str('2026-03-12 09:20:00'),
    updateTime: str('2026-11-26 15:40:00'),
    editable: bool(false),
    deletable: bool(false),
  }),
  AdminStats: object({
    range: int(6),
    overview: object({
      totalProjects: int(20),
      totalTargetAmount: num(4410000),
      totalIntentAmount: num(2144100),
      endedCount: int(1),
      successCount: int(1),
      failedCount: int(0),
      successRate: num(100),
    }),
    statusDistribution: arr(object({ status: int(0), statusText: str('审核中'), count: int(3) })),
    byCategory: arr(object({
      categoryId: int(1),
      categoryName: str('科技'),
      projectCount: int(5),
      targetAmount: num(1880000),
      intentAmount: num(698500),
    })),
    byPeriod: arr(object({ periodLabel: str('2026-11'), projectCount: int(4), intentAmount: num(736600) })),
    targetBuckets: arr(object({ label: str('10 万以下'), projectCount: int(7) })),
    rateBuckets: arr(object({ label: str('20% 以下'), projectCount: int(0) })),
  }),
  Log: object({
    logId: int(20),
    opertationTime: str('2026-12-07 18:07:00'),
    module: str('项目审核'),
    bearId: int(20),
    bearTitle: str('城市共享厨房'),
    operationTypr: str('审核通过'),
    operationResult: str('成功 · 转入众筹中'),
    outcome: str('SUCCESS'),
    detail: str('转入众筹中'),
  }),
  Upload: object({ url: str('/uploads/example.jpg'), name: str('project-01.jpg'), size: str('120 KB') }),
  Success: object({}),
  ProjectStatus: object({ projectId: int(1000), status: int(0) }),
  AuditResult: object({
    projectId: int(31),
    status: int(1),
    rejectReason: str(''),
    projectUpdateTime: str('2026-12-09 10:00:00'),
  }),
}

schemas.ProjectPage = page('ProjectCard', '项目总数')
schemas.ContractPage = object({
  total: int(21),
  summary: object({ contractCount: int(21), totalAmount: num(41204) }),
  list: arr(ref('Contract')),
})
schemas.MyProjectPage = page('MyProject', '我发起的项目数')
schemas.AdminProjectPage = page('AdminProject', '管理端项目数')
schemas.CategoryPage = page('Category', '分类数')
schemas.LogPage = page('Log', '日志数')
schemas.LoginRequest = object({
  email: { type: 'string', format: 'email' },
  password: { type: 'string', minLength: 6 },
}, ['email', 'password'])
schemas.RegisterRequest = object({
  username: { type: 'string', minLength: 2, maxLength: 50 },
  email: { type: 'string', format: 'email' },
  password: { type: 'string', minLength: 6 },
  verifyCode: str('123456'),
}, ['username', 'email', 'password', 'verifyCode'])
schemas.ResetPasswordRequest = object({
  email: { type: 'string', format: 'email' },
  password: { type: 'string', minLength: 6 },
  verifyCode: str('123456'),
}, ['email', 'password', 'verifyCode'])
schemas.PublishProjectRequest = object({
  title: str('校园共享自习舱'),
  categoryId: int(1),
  description: str('项目内容、资金用途和团队情况'),
  targetAmount: num(100000),
  limitAmount: num(2000),
  deadline: str('2027-06-30 23:59:59'),
  materialsUrl: str('IMG|/uploads/example.jpg'),
}, ['title', 'categoryId', 'description', 'targetAmount', 'limitAmount', 'deadline'])
schemas.ResubmitProjectRequest = object({
  title: str('AI 智能错题本'),
  categoryId: int(1),
  description: str('补充后的项目介绍'),
  targetAmount: num(800000),
  limitAmount: num(5000),
  deadline: str('2027-03-01 23:59:59'),
  materialsUrl: str('IMG|/uploads/example.jpg\nDOC|PDF|商业计划书.pdf|1.2 KB|/uploads/demo.pdf'),
})
schemas.SignContractRequest = object({ projectId: int(1), supportAmount: num(1000) }, ['projectId', 'supportAmount'])
schemas.AuditRequest = object({
  action: { type: 'string', enum: ['APPROVE', 'REJECT'] },
  rejectReason: str('缺少商业计划书'),
}, ['action'])
schemas.CategoryRequest = object({ categoryName: str('教育') }, ['categoryName'])

const security = [{ sessionCookie: [] }]
const paths = {
  '/api/auth/login': {
    post: {
      tags: ['认证'], summary: '登录', operationId: 'login',
      requestBody: jsonBody('LoginRequest', { email: 'lin@backer.com', password: '123456' }),
      responses: ok('User'),
    },
  },
  '/api/auth/register': {
    post: {
      tags: ['认证'], summary: '注册', operationId: 'register',
      requestBody: jsonBody('RegisterRequest', { username: '张小明', email: 'zhang@example.com', password: '123456', verifyCode: '123456' }),
      responses: ok('User', 201, '注册成功'),
    },
  },
  '/api/auth/password/reset': {
    post: {
      tags: ['认证'], summary: '重置密码', operationId: 'resetPassword',
      requestBody: jsonBody('ResetPasswordRequest', { email: 'lin@backer.com', password: '654321', verifyCode: '123456' }),
      responses: ok('Success'),
    },
  },
  '/api/auth/me': {
    get: { tags: ['认证'], summary: '当前登录用户', operationId: 'me', security, responses: ok('User') },
  },
  '/api/auth/logout': {
    post: { tags: ['认证'], summary: '退出登录', operationId: 'logout', security, responses: ok('Success') },
  },
  '/api/projects': {
    get: {
      tags: ['项目大厅'], summary: '项目大厅列表', operationId: 'listProjects',
      parameters: [
        param('keyword', 'query', str()), param('categoryId', 'query', int()),
        param('minAmount', 'query', num()), param('maxAmount', 'query', num()),
        param('minSuccessRate', 'query', num()), param('maxSuccessRate', 'query', num()),
        param('createdWithinDays', 'query', int()),
        param('sort', 'query', { type: 'string', enum: ['default', 'latest', 'ending', 'amount', 'rate'] }),
        param('pageNum', 'query', { type: 'integer', default: 1 }),
        param('pageSize', 'query', { type: 'integer', default: 12 }),
      ],
      responses: ok('ProjectPage'),
    },
    post: {
      tags: ['项目发布'], summary: '发布项目', operationId: 'publishProject', security,
      requestBody: jsonBody('PublishProjectRequest'),
      responses: ok('ProjectStatus', 201, '项目已提交，等待审核'),
    },
  },
  '/api/projects/{id}': {
    get: {
      tags: ['项目大厅'], summary: '项目详情', operationId: 'getProject',
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      responses: ok('ProjectDetail'),
    },
  },
  '/api/projects/{id}/resubmit': {
    post: {
      tags: ['项目发布'], summary: '重新提交项目', operationId: 'resubmitProject', security,
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      requestBody: jsonBody('ResubmitProjectRequest'),
      responses: ok('ProjectStatus', 200, '已重新提交，等待审核'),
    },
  },
  '/api/my/projects': {
    get: { tags: ['个人中心'], summary: '我发起的项目', operationId: 'myProjects', security, responses: ok('MyProjectPage') },
  },
  '/api/contracts/sign': {
    post: {
      tags: ['合同'], summary: '签署认购合同', operationId: 'signContract', security,
      requestBody: jsonBody('SignContractRequest', { projectId: 1, supportAmount: 1000 }),
      responses: ok('ContractDetail', 201, '电子认购协议签署成功'),
    },
  },
  '/api/contracts': {
    get: {
      tags: ['合同'], summary: '我的认购合同', operationId: 'listContracts', security,
      parameters: [param('pageNum', 'query', { type: 'integer', default: 1 }), param('pageSize', 'query', { type: 'integer', default: 10 })],
      responses: ok('ContractPage'),
    },
  },
  '/api/contracts/{id}': {
    get: {
      tags: ['合同'], summary: '合同详情', operationId: 'getContract', security,
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      responses: ok('ContractDetail'),
    },
  },
  '/api/stats/summary': {
    get: {
      tags: ['融资统计'], summary: '融资统计', operationId: 'statsSummary',
      parameters: [
        param('categoryId', 'query', int()), param('startTime', 'query', { type: 'string', format: 'date-time' }),
        param('endTime', 'query', { type: 'string', format: 'date-time' }), param('minAmount', 'query', num()),
        param('maxAmount', 'query', num()), param('minSuccessRate', 'query', num()), param('maxSuccessRate', 'query', num()),
      ],
      responses: ok('StatsSummary'),
    },
  },
  '/api/uploads': {
    post: {
      tags: ['文件上传'], summary: '上传材料', operationId: 'upload', security,
      requestBody: {
        required: true,
        content: { 'multipart/form-data': { schema: object({ file: { type: 'string', format: 'binary' } }, ['file']) } },
      },
      responses: ok('Upload'),
    },
  },
  '/api/admin/workbench/overview': {
    get: { tags: ['管理端-工作台'], summary: '工作台概览', operationId: 'workbenchOverview', security, responses: ok('Workbench') },
  },
  '/api/admin/projects': {
    get: {
      tags: ['管理端-项目审核'], summary: '项目管理/审核列表', operationId: 'adminProjects', security,
      parameters: [
        param('status', 'query', int()), param('categoryId', 'query', int()), param('keyword', 'query', str()),
        param('sort', 'query', { type: 'string', enum: ['createTime', 'deadline'] }),
        param('pageNum', 'query', { type: 'integer', default: 1 }), param('pageSize', 'query', { type: 'integer', default: 10 }),
      ],
      responses: ok('AdminProjectPage'),
    },
  },
  '/api/admin/projects/{id}': {
    get: {
      tags: ['管理端-项目审核'], summary: '管理端项目详情', operationId: 'adminProjectDetail', security,
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      responses: ok('AdminProjectDetail'),
    },
  },
  '/api/admin/projects/{id}/audit': {
    post: {
      tags: ['管理端-项目审核'], summary: '审核项目', operationId: 'auditProject', security,
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      requestBody: jsonBody('AuditRequest', { action: 'REJECT', rejectReason: '缺少商业计划书' }),
      responses: ok('AuditResult', 200, '审核操作完成'),
    },
  },
  '/api/admin/categories': {
    get: {
      tags: ['管理端-分类'], summary: '分类列表', operationId: 'adminCategories', security,
      parameters: [
        param('usage', 'query', { type: 'string', enum: ['all', 'used', 'empty'] }),
        param('keyword', 'query', str()),
        param('sort', 'query', { type: 'string', enum: ['countDesc', 'countAsc'] }),
      ],
      responses: ok('CategoryPage'),
    },
    post: {
      tags: ['管理端-分类'], summary: '新增分类', operationId: 'createCategory', security,
      requestBody: jsonBody('CategoryRequest', { categoryName: '教育' }),
      responses: ok('Category', 201, '分类已创建'),
    },
  },
  '/api/admin/categories/{id}': {
    put: {
      tags: ['管理端-分类'], summary: '修改分类', operationId: 'updateCategory', security,
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      requestBody: jsonBody('CategoryRequest', { categoryName: '数码' }),
      responses: ok('Category', 200, '已保存'),
    },
    delete: {
      tags: ['管理端-分类'], summary: '删除分类', operationId: 'deleteCategory', security,
      parameters: [param('id', 'path', { type: 'integer' }, true)],
      responses: ok('Success', 204, '已删除'),
    },
  },
  '/api/admin/stats/summary': {
    get: {
      tags: ['管理端-统计'], summary: '平台统计', operationId: 'adminStats', security,
      parameters: [param('range', 'query', { type: 'integer', enum: [6, 12], default: 6 })],
      responses: ok('AdminStats'),
    },
  },
  '/api/admin/logs': {
    get: {
      tags: ['管理端-日志'], summary: '操作日志', operationId: 'adminLogs', security,
      parameters: [
        param('module', 'query', str()), param('operationTypr', 'query', str()),
        param('outcome', 'query', { type: 'string', enum: ['SUCCESS', 'FAIL'] }),
        param('range', 'query', int()), param('keyword', 'query', str()),
        param('pageNum', 'query', { type: 'integer', default: 1 }),
        param('pageSize', 'query', { type: 'integer', default: 10 }),
      ],
      responses: ok('LogPage'),
    },
  },
}

const spec = {
  openapi: '3.0.3',
  info: {
    title: '双创众筹管理系统 API',
    version: '1.0.0',
    description: '双创众筹管理系统 C 端与管理端接口契约，可直接导入 Apifox。',
  },
  servers: [{ url: 'http://localhost:8080', description: '本地后端' }],
  tags: [
    { name: '认证' },
    { name: '项目大厅' },
    { name: '项目发布' },
    { name: '合同' },
    { name: '个人中心' },
    { name: '融资统计' },
    { name: '文件上传' },
    { name: '管理端-工作台' },
    { name: '管理端-项目审核' },
    { name: '管理端-分类' },
    { name: '管理端-统计' },
    { name: '管理端-日志' },
  ],
  paths,
  components: {
    securitySchemes: { sessionCookie: { type: 'apiKey', in: 'cookie', name: 'JSESSIONID' } },
    schemas,
  },
}

mkdirSync('docs/apifox', { recursive: true })
writeFileSync('docs/apifox/openapi.json', `${JSON.stringify(spec, null, 2)}\n`)
console.log('wrote docs/apifox/openapi.json')

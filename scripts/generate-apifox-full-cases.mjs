import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const POSITIVE = 15131409
const NEGATIVE = 15131410
const BOUNDARY = 15131411
const SECURITY = 15131412
const ENDPOINTS = {
  login: 546345853,
  register: 546345854,
  reset: 546345855,
  me: 546345856,
  logout: 546345857,
  projects: 546345858,
  projectDetail: 546345859,
  publish: 546345860,
  resubmit: 546345861,
  myProjects: 546345862,
  sign: 546345863,
  contracts: 546345864,
  contractDetail: 546345865,
  stats: 546345866,
  upload: 546345867,
  workbench: 546345868,
  adminProjects: 546345869,
  adminDetail: 546345870,
  audit: 546345871,
  categories: 546345872,
  createCategory: 546345873,
  updateCategory: 546345874,
  deleteCategory: 546345875,
  adminStats: 546345876,
  logs: 546345877,
}

const loginScript = (email) => `pm.sendRequest({
  url: 'http://localhost:8080/api/auth/login',
  method: 'POST',
  header: { 'Content-Type': 'application/json' },
  body: { mode: 'raw', raw: JSON.stringify({ email: '${email}', password: '123456' }) }
}, function (err, res) {
  if (err) { console.error(err); return; }
  var headers = res.headers || {};
  var raw = headers['set-cookie'] || headers['Set-Cookie'] || '';
  if (Array.isArray(raw)) raw = raw.join(';');
  var match = String(raw).match(/JSESSIONID=([^;]+)/);
  if (match) pm.variables.set('session', match[1]);
});`

const emptyParams = { path: [], query: [], header: [], cookie: [] }
const emptyCommon = { query: [], body: [], cookie: [], header: [] }
const noBody = { type: 'none', data: '', parameters: [], generateMode: 'Normal' }
const jsonBody = (data) => ({
  type: 'application/json',
  data: JSON.stringify(data, null, 2),
  parameters: [],
  generateMode: 'Normal',
})
const query = (values) => ({
  ...emptyParams,
  query: values.map(([name, value, type = 'string']) => ({
    id: `${name}#0`, relatedName: name, name, value: String(value), type,
    required: false, enable: true, description: '',
  })),
})
const path = (values) => ({
  ...emptyParams,
  path: values.map(([name, value, type = 'integer']) => ({
    id: `${name}#0`, relatedName: name, name, value: String(value), type,
    required: true, enable: true, description: '',
  })),
})
const auth = (email) => ({
  preProcessors: [{
    id: 'preProcessors.0.customScript',
    type: 'customScript',
    data: loginScript(email),
    defaultEnable: true,
    enable: true,
  }],
  header: [{
    id: 'Cookie#0', relatedName: 'Cookie', name: 'Cookie',
    value: 'JSESSIONID={{session}}', type: 'string', required: false,
    enable: true, description: '',
  }],
})

const assertion = (index, name, subject, comparison, value, pathValue = '') => ({
  id: `postProcessors.${index}.assertion`,
  type: 'assertion',
  data: { name, subject, comparison, value, path: pathValue },
  defaultEnable: true,
  enable: true,
})

const cases = []
function add({
  name, endpoint, category, method, requestPath, queryValues = [], pathValues = [],
  body = null, user = null, expectedHttp = 200, expectedCode = 200,
  success = true, emptyData = false, data = [],
}) {
  const authInfo = user ? auth(user) : { preProcessors: [], header: [] }
  const params = pathValues.length ? path(pathValues) : query(queryValues)
  params.header = authInfo.header
  const postProcessors = [
    assertion(0, `HTTP ${expectedHttp}`, 'httpCode', 'equal', String(expectedHttp)),
    assertion(1, `业务 code ${expectedCode}`, 'responseJson', 'equal', String(expectedCode), '$.code'),
  ]
  if (success && !emptyData) {
    postProcessors.push(assertion(postProcessors.length, 'data 存在', 'responseJson', 'exists', '', '$.data'))
  } else {
    postProcessors.push(assertion(postProcessors.length, 'data 为空', 'responseJson', 'isEmpty', '', '$.data'))
  }
  if (!success) {
    postProcessors.push(assertion(postProcessors.length, 'message 存在', 'responseJson', 'exists', '', '$.message'))
  }
  data.forEach(([label, comparison, value, pathValue]) => {
    postProcessors.push(assertion(postProcessors.length, label, 'responseJson', comparison, value, pathValue))
  })
  cases.push({
    name, categoryId: category, apiDetailId: endpoint, method, path: requestPath,
    parameters: params, commonParameters: emptyCommon,
    requestBody: body ? jsonBody(body) : noBody,
    preProcessors: authInfo.preProcessors,
    postProcessors,
    inheritPreProcessors: {},
    inheritPostProcessors: {},
  })
}

const user = 'lin@backer.com'
const admin = 'zhoumin@admin.com'
const loginBody = (email, password = '123456') => ({ email, password })
const validPublish = {
  title: '接口测试项目', categoryId: 1,
  description: '这是一段用于接口测试的有效项目介绍，长度超过二十个字符。',
  targetAmount: 100000, limitAmount: 2000,
  deadline: '2027-06-30 23:59:59', materialsUrl: 'IMG|/uploads/example.jpg',
}

// 认证
add({ name: '登录成功', endpoint: ENDPOINTS.login, category: POSITIVE, method: 'post', requestPath: '/api/auth/login', body: loginBody(user), data: [['用户名存在', 'exists', '', '$.data.username'], ['普通用户角色', 'equal', '0', '$.data.role']] })
add({ name: '登录失败：密码错误', endpoint: ENDPOINTS.login, category: NEGATIVE, method: 'post', requestPath: '/api/auth/login', body: loginBody(user, 'wrong123'), expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '登录失败：邮箱格式错误', endpoint: ENDPOINTS.login, category: NEGATIVE, method: 'post', requestPath: '/api/auth/login', body: loginBody('not-an-email'), expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '登录失败：邮箱为空', endpoint: ENDPOINTS.login, category: BOUNDARY, method: 'post', requestPath: '/api/auth/login', body: loginBody(''), expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '登录失败：密码不足 6 位', endpoint: ENDPOINTS.login, category: BOUNDARY, method: 'post', requestPath: '/api/auth/login', body: loginBody(user, '12345'), expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '登录失败：账号不存在', endpoint: ENDPOINTS.login, category: NEGATIVE, method: 'post', requestPath: '/api/auth/login', body: loginBody('nobody@example.com'), expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '管理员登录成功', endpoint: ENDPOINTS.login, category: POSITIVE, method: 'post', requestPath: '/api/auth/login', body: loginBody(admin), data: [['管理员角色', 'equal', '1', '$.data.role']] })
add({ name: '注册失败：缺少验证码', endpoint: ENDPOINTS.register, category: NEGATIVE, method: 'post', requestPath: '/api/auth/register', body: { username: '测试用户', email: 'newuser@example.com', password: '123456' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '注册失败：邮箱格式错误', endpoint: ENDPOINTS.register, category: NEGATIVE, method: 'post', requestPath: '/api/auth/register', body: { username: '测试用户', email: 'bad-email', password: '123456', verifyCode: '123456' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '注册失败：用户名仅 1 个字符', endpoint: ENDPOINTS.register, category: BOUNDARY, method: 'post', requestPath: '/api/auth/register', body: { username: 'A', email: 'newuser@example.com', password: '123456', verifyCode: '123456' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '注册失败：密码不足 6 位', endpoint: ENDPOINTS.register, category: BOUNDARY, method: 'post', requestPath: '/api/auth/register', body: { username: '测试用户', email: 'newuser@example.com', password: '12345', verifyCode: '123456' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '重置密码失败：验证码错误', endpoint: ENDPOINTS.reset, category: NEGATIVE, method: 'post', requestPath: '/api/auth/password/reset', body: { email: user, password: '654321', verifyCode: '000000' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '重置密码失败：邮箱格式错误', endpoint: ENDPOINTS.reset, category: NEGATIVE, method: 'post', requestPath: '/api/auth/password/reset', body: { email: 'bad-email', password: '654321', verifyCode: '123456' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '未登录访问当前用户', endpoint: ENDPOINTS.me, category: SECURITY, method: 'get', requestPath: '/api/auth/me', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '已登录访问当前用户', endpoint: ENDPOINTS.me, category: POSITIVE, method: 'get', requestPath: '/api/auth/me', user, data: [['邮箱匹配', 'equal', user, '$.data.email']] })
add({ name: '已登录退出', endpoint: ENDPOINTS.logout, category: POSITIVE, method: 'post', requestPath: '/api/auth/logout', user, emptyData: true })

// 项目大厅
add({ name: '项目大厅默认列表', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', data: [['项目总数 28', 'equal', '28', '$.data.total'], ['列表存在', 'exists', '', '$.data.list']] })
add({ name: '项目大厅分类筛选', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['categoryId', 1, 'integer']], data: [['科技分类 6 个', 'equal', '6', '$.data.total']] })
add({ name: '项目大厅关键词筛选', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['keyword', '青禾']], data: [['匹配 1 个', 'equal', '1', '$.data.total']] })
add({ name: '项目大厅金额区间', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['minAmount', 100000, 'number'], ['maxAmount', 200000, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.total']] })
add({ name: '项目大厅成功率区间', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['minSuccessRate', 80, 'number'], ['maxSuccessRate', 100, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.total']] })
add({ name: '项目大厅最近 30 天', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['createdWithinDays', 30, 'integer']], data: [['有结果', 'isAtLeast', '1', '$.data.total']] })
add({ name: '项目大厅按最新排序', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['sort', 'latest']], data: [['项目总数 28', 'equal', '28', '$.data.total']] })
add({ name: '项目大厅页码下界 0', endpoint: ENDPOINTS.projects, category: BOUNDARY, method: 'get', requestPath: '/api/projects', queryValues: [['pageNum', 0, 'integer'], ['pageSize', 4, 'integer']], data: [['总数仍为 28', 'equal', '28', '$.data.total'], ['每页 4 条', 'equal', '4', '$.data.list.length']] })
add({ name: '项目大厅页大小上界 101', endpoint: ENDPOINTS.projects, category: BOUNDARY, method: 'get', requestPath: '/api/projects', queryValues: [['pageSize', 101, 'integer']], data: [['总数仍为 28', 'equal', '28', '$.data.total'], ['回退为 12 条', 'equal', '12', '$.data.list.length']] })
add({ name: '项目详情：众筹中项目', endpoint: ENDPOINTS.projectDetail, category: POSITIVE, method: 'get', requestPath: '/api/projects/{id}', pathValues: [['id', 1]], data: [['标题匹配', 'equal', '青禾智能温室控制终端', '$.data.title']] })
add({ name: '项目详情：筹款成功项目', endpoint: ENDPOINTS.projectDetail, category: POSITIVE, method: 'get', requestPath: '/api/projects/{id}', pathValues: [['id', 2]], data: [['状态为 2', 'equal', '2', '$.data.status']] })
add({ name: '项目详情：已驳回项目不可见', endpoint: ENDPOINTS.projectDetail, category: NEGATIVE, method: 'get', requestPath: '/api/projects/{id}', pathValues: [['id', 11]], expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '项目详情：项目不存在', endpoint: ENDPOINTS.projectDetail, category: NEGATIVE, method: 'get', requestPath: '/api/projects/{id}', pathValues: [['id', 9999]], expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '项目详情：ID 类型错误', endpoint: ENDPOINTS.projectDetail, category: NEGATIVE, method: 'get', requestPath: '/api/projects/{id}', pathValues: [['id', 'abc', 'string']], expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '发布项目：未登录', endpoint: ENDPOINTS.publish, category: SECURITY, method: 'post', requestPath: '/api/projects', body: validPublish, expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '发布项目：缺少标题', endpoint: ENDPOINTS.publish, category: NEGATIVE, method: 'post', requestPath: '/api/projects', body: { ...validPublish, title: '' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '发布项目：介绍过短', endpoint: ENDPOINTS.publish, category: BOUNDARY, method: 'post', requestPath: '/api/projects', body: { ...validPublish, description: '太短' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '发布项目：目标金额为 0', endpoint: ENDPOINTS.publish, category: BOUNDARY, method: 'post', requestPath: '/api/projects', body: { ...validPublish, targetAmount: 0 }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '发布项目：截止时间已过', endpoint: ENDPOINTS.publish, category: BOUNDARY, method: 'post', requestPath: '/api/projects', body: { ...validPublish, deadline: '2020-01-01 00:00:00' }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '发布项目：分类不存在', endpoint: ENDPOINTS.publish, category: NEGATIVE, method: 'post', requestPath: '/api/projects', body: { ...validPublish, categoryId: 999 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '重新提交：未登录', endpoint: ENDPOINTS.resubmit, category: SECURITY, method: 'post', requestPath: '/api/projects/{id}/resubmit', pathValues: [['id', 11]], body: validPublish, expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '重新提交：非已驳回项目', endpoint: ENDPOINTS.resubmit, category: NEGATIVE, method: 'post', requestPath: '/api/projects/{id}/resubmit', pathValues: [['id', 31]], body: validPublish, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '重新提交：非本人项目', endpoint: ENDPOINTS.resubmit, category: SECURITY, method: 'post', requestPath: '/api/projects/{id}/resubmit', pathValues: [['id', 10]], body: validPublish, user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '我的项目：未登录', endpoint: ENDPOINTS.myProjects, category: SECURITY, method: 'get', requestPath: '/api/my/projects', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '我的项目：已登录', endpoint: ENDPOINTS.myProjects, category: POSITIVE, method: 'get', requestPath: '/api/my/projects', user, data: [['5 个项目', 'equal', '5', '$.data.total']] })

// 合同
add({ name: '签署合同：未登录', endpoint: ENDPOINTS.sign, category: SECURITY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 1000 }, expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '签署合同：金额为 0', endpoint: ENDPOINTS.sign, category: BOUNDARY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 0 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '签署合同：超过单人限额', endpoint: ENDPOINTS.sign, category: BOUNDARY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 6000 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '签署合同：项目不存在', endpoint: ENDPOINTS.sign, category: NEGATIVE, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 9999, supportAmount: 1000 }, user, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '签署合同：项目非众筹中', endpoint: ENDPOINTS.sign, category: NEGATIVE, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 11, supportAmount: 1000 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '我的合同：未登录', endpoint: ENDPOINTS.contracts, category: SECURITY, method: 'get', requestPath: '/api/contracts', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '我的合同：已登录', endpoint: ENDPOINTS.contracts, category: POSITIVE, method: 'get', requestPath: '/api/contracts', user, data: [['21 份合同', 'equal', '21', '$.data.total']] })
add({ name: '合同详情：未登录', endpoint: ENDPOINTS.contractDetail, category: SECURITY, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 2]], expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '合同详情：已登录', endpoint: ENDPOINTS.contractDetail, category: POSITIVE, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 2]], user, data: [['合同编号', 'equal', 'CF-20261201-0001', '$.data.contractNo']] })
add({ name: '合同详情：合同不存在', endpoint: ENDPOINTS.contractDetail, category: NEGATIVE, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 9999]], user, expectedHttp: 404, expectedCode: 404, success: false })

// 统计与上传
add({ name: '融资统计默认', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', data: [['28 个项目', 'equal', '28', '$.data.overview.totalProjects']] })
add({ name: '融资统计分类筛选', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['categoryId', 1, 'integer']], data: [['科技 6 个', 'equal', '6', '$.data.overview.totalProjects']] })
add({ name: '融资统计金额区间', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['minAmount', 100000, 'number'], ['maxAmount', 200000, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.overview.totalProjects']] })
add({ name: '融资统计成功率区间', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['minSuccessRate', 80, 'number'], ['maxSuccessRate', 100, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.overview.totalProjects']] })
add({ name: '融资统计日期格式错误', endpoint: ENDPOINTS.stats, category: NEGATIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['startTime', 'not-a-date']], expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '上传材料：缺少文件', endpoint: ENDPOINTS.upload, category: BOUNDARY, method: 'post', requestPath: '/api/uploads', body: null, expectedHttp: 400, expectedCode: 400, success: false, multipart: true })

// 管理端
add({ name: '工作台：未登录', endpoint: ENDPOINTS.workbench, category: SECURITY, method: 'get', requestPath: '/api/admin/workbench/overview', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '工作台：普通用户', endpoint: ENDPOINTS.workbench, category: SECURITY, method: 'get', requestPath: '/api/admin/workbench/overview', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '工作台：管理员', endpoint: ENDPOINTS.workbench, category: POSITIVE, method: 'get', requestPath: '/api/admin/workbench/overview', user: admin, data: [['待审 3 个', 'equal', '3', '$.data.kpi.pendingCount']] })
add({ name: '审核列表：未登录', endpoint: ENDPOINTS.adminProjects, category: SECURITY, method: 'get', requestPath: '/api/admin/projects', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '审核列表：普通用户', endpoint: ENDPOINTS.adminProjects, category: SECURITY, method: 'get', requestPath: '/api/admin/projects', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '审核列表：管理员全部', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', user: admin, data: [['全部 34 个', 'equal', '34', '$.data.total']] })
add({ name: '审核列表：待审核', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['status', 0, 'integer']], user: admin, data: [['待审 3 个', 'equal', '3', '$.data.total']] })
add({ name: '审核列表：已驳回', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['status', 4, 'integer']], user: admin, data: [['已驳回 3 个', 'equal', '3', '$.data.total']] })
add({ name: '审核列表：关键词', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['keyword', '青禾']], user: admin, data: [['匹配 1 个', 'equal', '1', '$.data.total']] })
add({ name: '审核列表：状态类型错误', endpoint: ENDPOINTS.adminProjects, category: NEGATIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['status', 'abc']], user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '管理端项目详情：正常', endpoint: ENDPOINTS.adminDetail, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects/{id}', pathValues: [['id', 31]], user: admin, data: [['项目 ID 31', 'equal', '31', '$.data.projectId']] })
add({ name: '管理端项目详情：不存在', endpoint: ENDPOINTS.adminDetail, category: NEGATIVE, method: 'get', requestPath: '/api/admin/projects/{id}', pathValues: [['id', 9999]], user: admin, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '审核项目：未登录', endpoint: ENDPOINTS.audit, category: SECURITY, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 31]], body: { action: 'REJECT', rejectReason: '缺少材料' }, expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '审核项目：普通用户', endpoint: ENDPOINTS.audit, category: SECURITY, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 31]], body: { action: 'REJECT', rejectReason: '缺少材料' }, user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '审核项目：驳回原因为空', endpoint: ENDPOINTS.audit, category: NEGATIVE, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 31]], body: { action: 'REJECT', rejectReason: '' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '审核项目：动作非法', endpoint: ENDPOINTS.audit, category: NEGATIVE, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 31]], body: { action: 'UNKNOWN', rejectReason: '测试' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '审核项目：非待审状态', endpoint: ENDPOINTS.audit, category: NEGATIVE, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 1]], body: { action: 'APPROVE', rejectReason: '' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '分类列表：未登录', endpoint: ENDPOINTS.categories, category: SECURITY, method: 'get', requestPath: '/api/admin/categories', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '分类列表：普通用户', endpoint: ENDPOINTS.categories, category: SECURITY, method: 'get', requestPath: '/api/admin/categories', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '分类列表：管理员', endpoint: ENDPOINTS.categories, category: POSITIVE, method: 'get', requestPath: '/api/admin/categories', user: admin, data: [['6 个分类', 'equal', '6', '$.data.total']] })
add({ name: '分类列表：无引用', endpoint: ENDPOINTS.categories, category: BOUNDARY, method: 'get', requestPath: '/api/admin/categories', queryValues: [['usage', 'empty']], user: admin, data: [['无引用分类 0 个', 'equal', '0', '$.data.total']] })
add({ name: '分类列表：关键词', endpoint: ENDPOINTS.categories, category: POSITIVE, method: 'get', requestPath: '/api/admin/categories', queryValues: [['keyword', '科技']], user: admin, data: [['匹配 1 个', 'equal', '1', '$.data.total']] })
add({ name: '新增分类：普通用户', endpoint: ENDPOINTS.createCategory, category: SECURITY, method: 'post', requestPath: '/api/admin/categories', body: { categoryName: '测试分类' }, user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '新增分类：名称为空', endpoint: ENDPOINTS.createCategory, category: BOUNDARY, method: 'post', requestPath: '/api/admin/categories', body: { categoryName: '' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '新增分类：名称重复', endpoint: ENDPOINTS.createCategory, category: NEGATIVE, method: 'post', requestPath: '/api/admin/categories', body: { categoryName: '科技' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '修改分类：不存在', endpoint: ENDPOINTS.updateCategory, category: NEGATIVE, method: 'put', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 9999]], body: { categoryName: '测试' }, user: admin, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '修改分类：有引用', endpoint: ENDPOINTS.updateCategory, category: NEGATIVE, method: 'put', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 1]], body: { categoryName: '数码' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '删除分类：有引用', endpoint: ENDPOINTS.deleteCategory, category: NEGATIVE, method: 'delete', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 1]], user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '删除分类：不存在', endpoint: ENDPOINTS.deleteCategory, category: NEGATIVE, method: 'delete', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 9999]], user: admin, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '平台统计：普通用户', endpoint: ENDPOINTS.adminStats, category: SECURITY, method: 'get', requestPath: '/api/admin/stats/summary', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '平台统计：管理员', endpoint: ENDPOINTS.adminStats, category: POSITIVE, method: 'get', requestPath: '/api/admin/stats/summary', queryValues: [['range', 6, 'integer']], user: admin, data: [['近 6 月 20 个', 'equal', '20', '$.data.overview.totalProjects']] })
add({ name: '操作日志：普通用户', endpoint: ENDPOINTS.logs, category: SECURITY, method: 'get', requestPath: '/api/admin/logs', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '操作日志：管理员', endpoint: ENDPOINTS.logs, category: POSITIVE, method: 'get', requestPath: '/api/admin/logs', user: admin, data: [['20 条日志', 'equal', '20', '$.data.total']] })
add({ name: '操作日志：失败筛选', endpoint: ENDPOINTS.logs, category: POSITIVE, method: 'get', requestPath: '/api/admin/logs', queryValues: [['outcome', 'FAIL']], user: admin, data: [['有失败日志', 'isAtLeast', '1', '$.data.total']] })
add({ name: '操作日志：时间范围类型错误', endpoint: ENDPOINTS.logs, category: NEGATIVE, method: 'get', requestPath: '/api/admin/logs', queryValues: [['range', 'abc']], user: admin, expectedHttp: 400, expectedCode: 400, success: false })

// upload multipart special-case body
for (const item of cases) {
  if (item.name === '上传材料：缺少文件') {
    item.requestBody = { type: 'multipart/form-data', data: '', parameters: [], generateMode: 'Normal' }
  }
}

rmSync('docs/apifox/cases', { recursive: true, force: true })
mkdirSync('docs/apifox/cases', { recursive: true })
cases.forEach((item, index) => {
  const slug = `${String(index + 1).padStart(3, '0')}-${item.name.replace(/[^\p{L}\p{N}]+/gu, '-')}`
  writeFileSync(`docs/apifox/cases/${slug}.json`, `${JSON.stringify(item, null, 2)}\n`)
})
console.log(`wrote ${cases.length} cases`)

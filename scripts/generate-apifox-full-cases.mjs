import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const POSITIVE = 15146350
const NEGATIVE = 15146351
const BOUNDARY = 15146352
const SECURITY = 15146353
const ENDPOINTS = {
  login: 546620864,
  register: 546620865,
  reset: 546620866,
  me: 546620867,
  logout: 546620868,
  projects: 546620869,
  projectDetail: 546620870,
  publish: 546620871,
  resubmit: 546620872,
  myProjects: 546620873,
  sign: 546620874,
  contracts: 546620875,
  contractDetail: 546620876,
  stats: 546620877,
  upload: 546620878,
  workbench: 546620879,
  adminProjects: 546620880,
  adminDetail: 546620881,
  audit: 546620882,
  categories: 546620883,
  createCategory: 546620884,
  updateCategory: 546620885,
  deleteCategory: 546620886,
  adminStats: 546620887,
  logs: 546620888,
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
  success = true, emptyData = false, data = [], scripts = [],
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
  scripts.forEach((code) => {
    postProcessors.push({
      id: `postProcessors.${postProcessors.length}.customScript`,
      type: 'customScript',
      data: code,
      defaultEnable: true,
      enable: true,
    })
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
const everyRow = (condition, message) => `pm.test(${JSON.stringify(message)}, function () {
  var body = pm.response.json();
  pm.expect(body.data.list.every(function (x) { return ${condition}; })).to.be.true;
});`
const statsSum = `pm.test('分类项目数合计等于概览', function () {
  var body = pm.response.json();
  var sum = body.data.byCategory.reduce(function (n, x) { return n + x.projectCount; }, 0);
  pm.expect(sum).to.eql(body.data.overview.totalProjects);
});`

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
add({ name: '项目大厅默认列表', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', data: [['列表存在', 'exists', '', '$.data.list'], ['每页 12 条', 'equal', '12', '$.data.list.length']] })
add({ name: '项目大厅分类筛选', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['categoryId', 1, 'integer']], data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.categoryId === 1', '分类筛选每行 categoryId 为 1')] })
add({ name: '项目大厅关键词筛选', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['keyword', '青禾']], data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.title.indexOf("青禾") >= 0', '关键词筛选每行标题含青禾')] })
add({ name: '项目大厅金额区间', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['minAmount', 100000, 'number'], ['maxAmount', 200000, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.targetAmount >= 100000 && x.targetAmount <= 200000', '金额筛选每行目标金额在区间内')] })
add({ name: '项目大厅成功率区间', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['minSuccessRate', 80, 'number'], ['maxSuccessRate', 100, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.successRate >= 80 && x.successRate <= 100', '成功率筛选每行成功率在区间内')] })
add({ name: '项目大厅最近 30 天', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['createdWithinDays', 30, 'integer']], data: [['有结果', 'isAtLeast', '1', '$.data.total']] })
add({ name: '项目大厅按最新排序', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['sort', 'latest']], data: [['每页 12 条', 'equal', '12', '$.data.list.length']] })
add({ name: '项目大厅页码下界 0', endpoint: ENDPOINTS.projects, category: BOUNDARY, method: 'get', requestPath: '/api/projects', queryValues: [['pageNum', 0, 'integer'], ['pageSize', 4, 'integer']], data: [['每页 4 条', 'equal', '4', '$.data.list.length']] })
add({ name: '项目大厅页大小上界 101', endpoint: ENDPOINTS.projects, category: BOUNDARY, method: 'get', requestPath: '/api/projects', queryValues: [['pageSize', 101, 'integer']], data: [['回退为 12 条', 'equal', '12', '$.data.list.length']] })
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
add({ name: '我的项目：已登录', endpoint: ENDPOINTS.myProjects, category: POSITIVE, method: 'get', requestPath: '/api/my/projects', user, data: [['列表存在', 'exists', '', '$.data.list'], ['列表非空', 'isAtLeast', '1', '$.data.list.length']] })

// 合同
add({ name: '签署合同：未登录', endpoint: ENDPOINTS.sign, category: SECURITY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 1000 }, expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '签署合同：金额为 0', endpoint: ENDPOINTS.sign, category: BOUNDARY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 0 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '签署合同：超过单人限额', endpoint: ENDPOINTS.sign, category: BOUNDARY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 6000 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '签署合同：项目不存在', endpoint: ENDPOINTS.sign, category: NEGATIVE, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 9999, supportAmount: 1000 }, user, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '签署合同：项目非众筹中', endpoint: ENDPOINTS.sign, category: NEGATIVE, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 11, supportAmount: 1000 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '我的合同：未登录', endpoint: ENDPOINTS.contracts, category: SECURITY, method: 'get', requestPath: '/api/contracts', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '我的合同：已登录', endpoint: ENDPOINTS.contracts, category: POSITIVE, method: 'get', requestPath: '/api/contracts', user, data: [['每页 10 条', 'equal', '10', '$.data.list.length']], scripts: [everyRow('x.contractId > 0 && x.supportAmount > 0', '合同列表每行 ID 与金额有效')] })
add({ name: '合同详情：未登录', endpoint: ENDPOINTS.contractDetail, category: SECURITY, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 2]], expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '合同详情：已登录', endpoint: ENDPOINTS.contractDetail, category: POSITIVE, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 2]], user, data: [['合同编号', 'equal', 'CF-20261201-0001', '$.data.contractNo']] })
add({ name: '合同详情：合同不存在', endpoint: ENDPOINTS.contractDetail, category: NEGATIVE, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 9999]], user, expectedHttp: 404, expectedCode: 404, success: false })

// 统计与上传
add({ name: '融资统计默认', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', data: [['有项目', 'isAtLeast', '1', '$.data.overview.totalProjects']], scripts: [statsSum] })
add({ name: '融资统计分类筛选', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['categoryId', 1, 'integer']], data: [['有项目', 'isAtLeast', '1', '$.data.overview.totalProjects']], scripts: [statsSum] })
add({ name: '融资统计金额区间', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['minAmount', 100000, 'number'], ['maxAmount', 200000, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.overview.totalProjects']] })
add({ name: '融资统计成功率区间', endpoint: ENDPOINTS.stats, category: POSITIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['minSuccessRate', 80, 'number'], ['maxSuccessRate', 100, 'number']], data: [['有结果', 'isAtLeast', '1', '$.data.overview.totalProjects']] })
add({ name: '融资统计日期格式错误', endpoint: ENDPOINTS.stats, category: NEGATIVE, method: 'get', requestPath: '/api/stats/summary', queryValues: [['startTime', 'not-a-date']], expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '上传材料：缺少文件', endpoint: ENDPOINTS.upload, category: BOUNDARY, method: 'post', requestPath: '/api/uploads', body: null, expectedHttp: 400, expectedCode: 400, success: false, multipart: true })

// 管理端
add({ name: '工作台：未登录', endpoint: ENDPOINTS.workbench, category: SECURITY, method: 'get', requestPath: '/api/admin/workbench/overview', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '工作台：普通用户', endpoint: ENDPOINTS.workbench, category: SECURITY, method: 'get', requestPath: '/api/admin/workbench/overview', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '工作台：管理员', endpoint: ENDPOINTS.workbench, category: POSITIVE, method: 'get', requestPath: '/api/admin/workbench/overview', user: admin, data: [['待审数存在', 'exists', '', '$.data.kpi.pendingCount'], ['趋势存在', 'exists', '', '$.data.trend.7']] })
add({ name: '审核列表：未登录', endpoint: ENDPOINTS.adminProjects, category: SECURITY, method: 'get', requestPath: '/api/admin/projects', expectedHttp: 401, expectedCode: 401, success: false })
add({ name: '审核列表：普通用户', endpoint: ENDPOINTS.adminProjects, category: SECURITY, method: 'get', requestPath: '/api/admin/projects', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '审核列表：管理员全部', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', user: admin, data: [['每页 10 条', 'equal', '10', '$.data.list.length']] })
add({ name: '审核列表：待审核', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['status', 0, 'integer']], user: admin, data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.status === 0', '待审筛选每行 status 为 0')] })
add({ name: '审核列表：已驳回', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['status', 4, 'integer']], user: admin, data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.status === 4', '已驳回筛选每行 status 为 4')] })
add({ name: '审核列表：关键词', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['keyword', '青禾']], user: admin, data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.title.indexOf("青禾") >= 0', '关键词筛选每行标题含青禾')] })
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
add({ name: '分类列表：管理员', endpoint: ENDPOINTS.categories, category: POSITIVE, method: 'get', requestPath: '/api/admin/categories', user: admin, data: [['列表非空', 'isAtLeast', '1', '$.data.list.length']] })
add({ name: '分类列表：无引用', endpoint: ENDPOINTS.categories, category: BOUNDARY, method: 'get', requestPath: '/api/admin/categories', queryValues: [['usage', 'empty']], user: admin, data: [['列表存在', 'exists', '', '$.data.list']], scripts: [everyRow('x.projectCount === 0', '无引用筛选每行 projectCount 为 0')] })
add({ name: '分类列表：关键词', endpoint: ENDPOINTS.categories, category: POSITIVE, method: 'get', requestPath: '/api/admin/categories', queryValues: [['keyword', '科技']], user: admin, data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.categoryName.indexOf("科技") >= 0', '关键词筛选每行名称含科技')] })
add({ name: '新增分类：普通用户', endpoint: ENDPOINTS.createCategory, category: SECURITY, method: 'post', requestPath: '/api/admin/categories', body: { categoryName: '测试分类' }, user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '新增分类：名称为空', endpoint: ENDPOINTS.createCategory, category: BOUNDARY, method: 'post', requestPath: '/api/admin/categories', body: { categoryName: '' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '新增分类：名称重复', endpoint: ENDPOINTS.createCategory, category: NEGATIVE, method: 'post', requestPath: '/api/admin/categories', body: { categoryName: '科技' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '修改分类：不存在', endpoint: ENDPOINTS.updateCategory, category: NEGATIVE, method: 'put', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 9999]], body: { categoryName: '测试' }, user: admin, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '修改分类：有引用', endpoint: ENDPOINTS.updateCategory, category: NEGATIVE, method: 'put', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 1]], body: { categoryName: '数码' }, user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '删除分类：有引用', endpoint: ENDPOINTS.deleteCategory, category: NEGATIVE, method: 'delete', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 1]], user: admin, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '删除分类：不存在', endpoint: ENDPOINTS.deleteCategory, category: NEGATIVE, method: 'delete', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 9999]], user: admin, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '平台统计：普通用户', endpoint: ENDPOINTS.adminStats, category: SECURITY, method: 'get', requestPath: '/api/admin/stats/summary', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '平台统计：管理员', endpoint: ENDPOINTS.adminStats, category: POSITIVE, method: 'get', requestPath: '/api/admin/stats/summary', queryValues: [['range', 6, 'integer']], user: admin, data: [['有项目', 'isAtLeast', '1', '$.data.overview.totalProjects']] })
add({ name: '操作日志：普通用户', endpoint: ENDPOINTS.logs, category: SECURITY, method: 'get', requestPath: '/api/admin/logs', user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '操作日志：管理员', endpoint: ENDPOINTS.logs, category: POSITIVE, method: 'get', requestPath: '/api/admin/logs', user: admin, data: [['每页 10 条', 'equal', '10', '$.data.list.length']] })
add({ name: '操作日志：失败筛选', endpoint: ENDPOINTS.logs, category: POSITIVE, method: 'get', requestPath: '/api/admin/logs', queryValues: [['outcome', 'FAIL']], user: admin, data: [['有失败日志', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.outcome === "FAIL"', '失败筛选每行 outcome 为 FAIL')] })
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

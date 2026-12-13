import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

const POSITIVE = 15146350
const NEGATIVE = 15146351
const BOUNDARY = 15146352
const SECURITY = 15146353

const ENDPOINTS = {
  register: 546620865,
  reset: 546620866,
  reset: 546620866,
  publish: 546620871,
  resubmit: 546620872,
  sign: 546620874,
  contracts: 546620875,
  contractDetail: 546620876,
  projects: 546620869,
  adminProjects: 546620880,
  adminDetail: 546620881,
  audit: 546620882,
  updateCategory: 546620885,
  deleteCategory: 546620886,
  adminStats: 546620887,
  logs: 546620888,
  workbench: 546620879,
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
const path = (values) => ({
  ...emptyParams,
  path: values.map(([name, value]) => ({
    id: `${name}#0`, relatedName: name, name, value: String(value), type: 'integer',
    required: true, enable: true, description: '',
  })),
})
const query = (values) => ({
  ...emptyParams,
  query: values.map(([name, value, type = 'string']) => ({
    id: `${name}#0`, relatedName: name, name, value: String(value), type,
    required: false, enable: true, description: '',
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
    value: 'JSESSIONID={{session}}', type: 'string',
    required: false, enable: true, description: '',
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
    postProcessors.push({ id: `postProcessors.${postProcessors.length}.customScript`, type: 'customScript', data: code, defaultEnable: true, enable: true })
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
const everyRow = (condition, message) => `pm.test(${JSON.stringify(message)}, function () {
  var body = pm.response.json();
  pm.expect(body.data.list.every(function (x) { return ${condition}; })).to.be.true;
});`
const validPublish = {
  title: '接口测试项目-成功', categoryId: 1,
  description: '这是一段用于接口测试的有效项目介绍，长度超过二十个字符。',
  targetAmount: 100000, limitAmount: 2000,
  deadline: '2027-06-30 23:59:59', materialsUrl: 'IMG|/uploads/example.jpg',
}

/* 认证写流程 */
add({ name: '注册成功', endpoint: ENDPOINTS.register, category: POSITIVE, method: 'post', requestPath: '/api/auth/register', body: { username: '接口测试用户', email: 'apifox.reg@example.com', password: '123456', verifyCode: '123456' }, expectedHttp: 201, expectedCode: 201, data: [['普通用户角色', 'equal', '0', '$.data.role']] })
add({ name: '注册失败：邮箱已注册', endpoint: ENDPOINTS.register, category: NEGATIVE, method: 'post', requestPath: '/api/auth/register', body: { username: '接口测试用户', email: 'lin@backer.com', password: '123456', verifyCode: '123456' }, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '重置密码成功', endpoint: ENDPOINTS.reset, category: POSITIVE, method: 'post', requestPath: '/api/auth/password/reset', body: { email: user, password: '123456', verifyCode: '123456' }, emptyData: true })
add({ name: '重置密码失败：邮箱未注册', endpoint: ENDPOINTS.reset, category: NEGATIVE, method: 'post', requestPath: '/api/auth/password/reset', body: { email: 'nobody@example.com', password: '123456', verifyCode: '123456' }, expectedHttp: 404, expectedCode: 404, success: false })

/* 项目写流程 */
add({ name: '发布项目成功', endpoint: ENDPOINTS.publish, category: POSITIVE, method: 'post', requestPath: '/api/projects', body: validPublish, user, expectedHttp: 201, expectedCode: 201, data: [['进入待审核', 'equal', '0', '$.data.status']] })
add({ name: '发布项目失败：个人限额超过目标', endpoint: ENDPOINTS.publish, category: NEGATIVE, method: 'post', requestPath: '/api/projects', body: { ...validPublish, limitAmount: 200000 }, user, expectedHttp: 400, expectedCode: 400, success: false })
add({ name: '重新提交成功', endpoint: ENDPOINTS.resubmit, category: POSITIVE, method: 'post', requestPath: '/api/projects/{id}/resubmit', pathValues: [['id', 11]], body: { description: '已补充资金用途、材料与交付计划，符合不少于二十字符的要求。' }, user, data: [['回到待审核', 'equal', '0', '$.data.status']] })

/* 合同写流程 */
add({ name: '签署合同成功：等于单人限额', endpoint: ENDPOINTS.sign, category: BOUNDARY, method: 'post', requestPath: '/api/contracts/sign', body: { projectId: 1, supportAmount: 5000 }, user, expectedHttp: 201, expectedCode: 201, data: [['金额大写', 'equal', '伍仟元整', '$.data.amountUpper']] })
add({ name: '合同详情：非本人合同', endpoint: ENDPOINTS.contractDetail, category: SECURITY, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 10]], user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '合同详情：管理员查看他人合同', endpoint: ENDPOINTS.contractDetail, category: POSITIVE, method: 'get', requestPath: '/api/contracts/{id}', pathValues: [['id', 10]], user: admin, data: [['合同 ID 10', 'equal', '10', '$.data.contractId']] })

/* 分页与排序 */
add({ name: '项目大厅第二页', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['pageNum', 2, 'integer'], ['pageSize', 4, 'integer']], data: [['每页 4 条', 'equal', '4', '$.data.list.length']] })
add({ name: '项目大厅按成功率排序', endpoint: ENDPOINTS.projects, category: POSITIVE, method: 'get', requestPath: '/api/projects', queryValues: [['sort', 'rate']], data: [['有结果', 'isAtLeast', '1', '$.data.total']] })
add({ name: '我的合同第二页', endpoint: ENDPOINTS.contracts, category: BOUNDARY, method: 'get', requestPath: '/api/contracts', queryValues: [['pageNum', 2, 'integer'], ['pageSize', 10, 'integer']], user, data: [['第二页 10 条', 'equal', '10', '$.data.list.length']], scripts: [everyRow('x.contractId > 0 && x.supportAmount > 0', '合同列表每行 ID 与金额有效')] })

/* 管理端写流程与筛选 */
add({ name: '审核项目：通过', endpoint: ENDPOINTS.audit, category: POSITIVE, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 31]], body: { action: 'APPROVE', rejectReason: '' }, user: admin, data: [['转为众筹中', 'equal', '1', '$.data.status']] })
add({ name: '审核项目：驳回成功', endpoint: ENDPOINTS.audit, category: POSITIVE, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 33]], body: { action: 'REJECT', rejectReason: '材料不完整，请补充商业计划书与资金用途说明。' }, user: admin, data: [['转为已驳回', 'equal', '4', '$.data.status']] })
add({ name: '审核项目：项目不存在', endpoint: ENDPOINTS.audit, category: NEGATIVE, method: 'post', requestPath: '/api/admin/projects/{id}/audit', pathValues: [['id', 9999]], body: { action: 'APPROVE', rejectReason: '' }, user: admin, expectedHttp: 404, expectedCode: 404, success: false })
add({ name: '管理端项目详情：普通用户', endpoint: ENDPOINTS.adminDetail, category: SECURITY, method: 'get', requestPath: '/api/admin/projects/{id}', pathValues: [['id', 31]], user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '审核列表：分类筛选', endpoint: ENDPOINTS.adminProjects, category: POSITIVE, method: 'get', requestPath: '/api/admin/projects', queryValues: [['categoryId', 1, 'integer']], user: admin, data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.categoryId === 1', '分类筛选每行 categoryId 为 1')] })
add({ name: '修改分类：普通用户', endpoint: ENDPOINTS.updateCategory, category: SECURITY, method: 'put', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 1]], body: { categoryName: '数码' }, user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '删除分类：普通用户', endpoint: ENDPOINTS.deleteCategory, category: SECURITY, method: 'delete', requestPath: '/api/admin/categories/{id}', pathValues: [['id', 1]], user, expectedHttp: 403, expectedCode: 403, success: false })
add({ name: '平台统计：近 12 月', endpoint: ENDPOINTS.adminStats, category: POSITIVE, method: 'get', requestPath: '/api/admin/stats/summary', queryValues: [['range', 12, 'integer']], user: admin, data: [['区间为 12', 'equal', '12', '$.data.range']] })
add({ name: '操作日志：模块与类型筛选', endpoint: ENDPOINTS.logs, category: POSITIVE, method: 'get', requestPath: '/api/admin/logs', queryValues: [['module', '项目审核'], ['operationTypr', '审核通过']], user: admin, data: [['有结果', 'isAtLeast', '1', '$.data.total']], scripts: [everyRow('x.module === "项目审核" && x.operationTypr === "审核通过"', '日志筛选每行模块与类型匹配')] })
add({ name: '工作台：趋势键完整', endpoint: ENDPOINTS.workbench, category: POSITIVE, method: 'get', requestPath: '/api/admin/workbench/overview', user: admin, data: [['7 日趋势', 'exists', '', '$.data.trend.7'], ['30 日趋势', 'exists', '', '$.data.trend.30'], ['90 日趋势', 'exists', '', '$.data.trend.90']] })

rmSync('docs/apifox/write-cases', { recursive: true, force: true })
mkdirSync('docs/apifox/write-cases', { recursive: true })
cases.forEach((item, index) => {
  const slug = `W${String(index + 1).padStart(3, '0')}-${item.name.replace(/[^\p{L}\p{N}]+/gu, '-')}`
  writeFileSync(`docs/apifox/write-cases/${slug}.json`, `${JSON.stringify(item, null, 2)}\n`)
})
console.log(`wrote ${cases.length} write cases`)

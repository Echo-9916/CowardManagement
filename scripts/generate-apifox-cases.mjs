import { mkdirSync, writeFileSync } from 'node:fs'

const positive = 15131409
const negative = 15131410
const boundary = 15131411
const security = 15131412

const emptyParams = { path: [], query: [], header: [], cookie: [] }
const emptyCommon = { query: [], body: [], cookie: [], header: [] }
const noBody = { type: 'none', data: '', parameters: [], generateMode: 'Normal' }

function assertion(index, name, subject, comparison, value, path = '') {
  return {
    id: `postProcessors.${index}.assertion`,
    type: 'assertion',
    data: { name, subject, comparison, value, path },
    defaultEnable: true,
    enable: true,
  }
}

function queryParam(name, value, type = 'string') {
  return {
    id: `${name}#0`,
    relatedName: name,
    name,
    value: String(value),
    type,
    required: false,
    enable: true,
    description: '',
  }
}

function q(params = []) {
  return { ...emptyParams, query: params }
}

function jsonBody(data) {
  return {
    type: 'application/json',
    data: JSON.stringify(data, null, 2),
    parameters: [],
    generateMode: 'Normal',
  }
}

function testCase({ name, endpointId, method, path, categoryId, query = [], body = null, assertions }) {
  return {
    name,
    categoryId,
    apiDetailId: endpointId,
    method,
    path,
    parameters: q(query),
    commonParameters: emptyCommon,
    requestBody: body ? jsonBody(body) : noBody,
    preProcessors: [],
    postProcessors: assertions.map((item, index) => assertion(index, ...item)),
    inheritPreProcessors: {},
    inheritPostProcessors: {},
  }
}

const cases = [
  testCase({
    name: '登录成功',
    endpointId: 546286615,
    method: 'post',
    path: '/api/auth/login',
    categoryId: positive,
    body: { email: 'lin@backer.com', password: '123456' },
    assertions: [
      ['HTTP 200', 'httpCode', 'equal', '200'],
      ['返回用户名', 'responseJson', 'exists', '', '$.data.username'],
      ['返回普通用户角色', 'responseJson', 'equal', '0', '$.data.role'],
    ],
  }),
  testCase({
    name: '登录密码错误',
    endpointId: 546286615,
    method: 'post',
    path: '/api/auth/login',
    categoryId: negative,
    body: { email: 'lin@backer.com', password: 'wrong123' },
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
      ['业务码 401', 'responseJson', 'equal', '401', '$.code'],
    ],
  }),
  testCase({
    name: '登录邮箱格式错误',
    endpointId: 546286615,
    method: 'post',
    path: '/api/auth/login',
    categoryId: negative,
    body: { email: 'not-an-email', password: '123456' },
    assertions: [
      ['HTTP 400', 'httpCode', 'equal', '400'],
      ['业务码 400', 'responseJson', 'equal', '400', '$.code'],
    ],
  }),
  testCase({
    name: '管理员登录',
    endpointId: 546286615,
    method: 'post',
    path: '/api/auth/login',
    categoryId: positive,
    body: { email: 'zhoumin@admin.com', password: '123456' },
    assertions: [
      ['HTTP 200', 'httpCode', 'equal', '200'],
      ['管理员角色', 'responseJson', 'equal', '1', '$.data.role'],
    ],
  }),
  testCase({
    name: '未登录访问当前用户',
    endpointId: 546286618,
    method: 'get',
    path: '/api/auth/me',
    categoryId: security,
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
      ['业务码 401', 'responseJson', 'equal', '401', '$.code'],
    ],
  }),
  testCase({
    name: '项目大厅列表',
    endpointId: 546286620,
    method: 'get',
    path: '/api/projects',
    categoryId: positive,
    assertions: [
      ['HTTP 200', 'httpCode', 'equal', '200'],
      ['项目总数 28', 'responseJson', 'equal', '28', '$.data.total'],
      ['返回列表', 'responseJson', 'exists', '', '$.data.list'],
    ],
  }),
  testCase({
    name: '项目大厅分类筛选',
    endpointId: 546286620,
    method: 'get',
    path: '/api/projects',
    categoryId: positive,
    query: [queryParam('categoryId', 1, 'integer'), queryParam('pageSize', 4, 'integer')],
    assertions: [
      ['HTTP 200', 'httpCode', 'equal', '200'],
      ['科技项目总数 6', 'responseJson', 'equal', '6', '$.data.total'],
      ['分页返回 4 条', 'responseJson', 'equal', '4', '$.data.list.length'],
    ],
  }),
  testCase({
    name: '项目详情',
    endpointId: 546286621,
    method: 'get',
    path: '/api/projects/1',
    categoryId: positive,
    assertions: [
      ['HTTP 200', 'httpCode', 'equal', '200'],
      ['项目标题', 'responseJson', 'equal', '青禾智能温室控制终端', '$.data.title'],
    ],
  }),
  testCase({
    name: '项目详情不存在',
    endpointId: 546286621,
    method: 'get',
    path: '/api/projects/9999',
    categoryId: negative,
    assertions: [
      ['HTTP 404', 'httpCode', 'equal', '404'],
      ['业务码 404', 'responseJson', 'equal', '404', '$.code'],
    ],
  }),
  testCase({
    name: '融资统计',
    endpointId: 546286628,
    method: 'get',
    path: '/api/stats/summary',
    categoryId: positive,
    assertions: [
      ['HTTP 200', 'httpCode', 'equal', '200'],
      ['统计项目数 28', 'responseJson', 'equal', '28', '$.data.overview.totalProjects'],
      ['支持人次 2407', 'responseJson', 'equal', '2407', '$.data.overview.totalSupporters'],
    ],
  }),
  testCase({
    name: '未登录访问我的合同',
    endpointId: 546286626,
    method: 'get',
    path: '/api/contracts',
    categoryId: security,
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
  testCase({
    name: '未登录签署合同',
    endpointId: 546286625,
    method: 'post',
    path: '/api/contracts/sign',
    categoryId: security,
    body: { projectId: 1, supportAmount: 1000 },
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
  testCase({
    name: '未登录发布项目',
    endpointId: 546286622,
    method: 'post',
    path: '/api/projects',
    categoryId: security,
    body: {
      title: '未登录测试项目',
      categoryId: 1,
      description: '此请求用于验证未登录发布项目会被登录校验拦截，不应创建任何项目数据',
      targetAmount: 100000,
      limitAmount: 2000,
      deadline: '2027-06-30 23:59:59',
      materialsUrl: 'IMG|/uploads/example.jpg',
    },
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
  testCase({
    name: '未登录访问管理端',
    endpointId: 546286631,
    method: 'get',
    path: '/api/admin/projects',
    categoryId: security,
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
  testCase({
    name: '注册缺少验证码',
    endpointId: 546286616,
    method: 'post',
    path: '/api/auth/register',
    categoryId: negative,
    body: { username: '测试用户', email: 'newuser@example.com', password: '123456' },
    assertions: [
      ['HTTP 400', 'httpCode', 'equal', '400'],
      ['业务码 400', 'responseJson', 'equal', '400', '$.code'],
    ],
  }),
  testCase({
    name: '分类列表未登录',
    endpointId: 546286634,
    method: 'get',
    path: '/api/admin/categories',
    categoryId: security,
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
  testCase({
    name: '平台统计未登录',
    endpointId: 546286638,
    method: 'get',
    path: '/api/admin/stats/summary',
    categoryId: security,
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
  testCase({
    name: '操作日志未登录',
    endpointId: 546286639,
    method: 'get',
    path: '/api/admin/logs',
    categoryId: security,
    assertions: [
      ['HTTP 401', 'httpCode', 'equal', '401'],
    ],
  }),
]

mkdirSync('docs/apifox/cases', { recursive: true })
cases.forEach((item, index) => {
  const slug = `${String(index + 1).padStart(2, '0')}-${item.name.replace(/[^\p{L}\p{N}]+/gu, '-')}`
  writeFileSync(`docs/apifox/cases/${slug}.json`, `${JSON.stringify(item, null, 2)}\n`)
})
console.log(`wrote ${cases.length} test case files`)

import { mkdirSync, writeFileSync } from 'node:fs'

const empty = { path: [], query: [], header: [], cookie: [] }
const emptyCommon = { query: [], body: [], header: [], cookie: [] }
const noBody = { type: 'none', data: '', parameters: [], generateMode: 'normal' }
const json = (data) => ({ type: 'application/json', data: JSON.stringify(data, null, 2), parameters: [], generateMode: 'normal' })
const q = (params) => ({ ...empty, query: params.map(([name, value, type = 'string']) => ({ name, value: String(value), type, required: false, enable: true, description: '' })) })
const assertion = (i, name, subject, comparison, value, path = '') => ({
  id: `postProcessors.${i}.assertion`, type: 'assertion',
  data: { name, subject, comparison, value, path }, defaultEnable: true, enable: true,
})
const cases = []
const add = (name, apiDetailId, method, path, expectCode, { query = [], body = null, extra = null } = {}) => {
  cases.push({
    type: 'DEBUG_CASE', name, apiDetailId, method, path,
    parameters: q(query), commonParameters: emptyCommon,
    requestBody: body ? json(body) : extra || noBody,
    preProcessors: [], postProcessors: [assertion(0, `HTTP ${expectCode}`, 'httpCode', 'equal', String(expectCode))],
  })
}

const validPublish = { title: '接口测试项目', categoryId: 1, description: '这是一段用于接口测试的有效项目介绍，长度超过二十个字符。', targetAmount: 100000, limitAmount: 2000, deadline: '2027-06-30 23:59:59', materialsUrl: 'IMG|/uploads/example.jpg' }

add('登录失败：密码错误', 546286615, 'post', '/api/auth/login', 401, { body: { email: 'lin@backer.com', password: 'wrong123' } })
add('登录失败：邮箱格式错误', 546286615, 'post', '/api/auth/login', 400, { body: { email: 'not-an-email', password: '123456' } })
add('注册失败：缺少验证码', 546286616, 'post', '/api/auth/register', 400, { body: { username: '测试用户', email: 'newuser@example.com', password: '123456' } })
add('重置密码失败：验证码错误', 546286617, 'post', '/api/auth/password/reset', 400, { body: { email: 'lin@backer.com', password: '654321', verifyCode: '000000' } })
add('当前用户失败：未登录', 546286618, 'get', '/api/auth/me', 401)
add('项目大厅失败：金额参数类型错误', 546286620, 'get', '/api/projects', 400, { query: [['minAmount', 'abc']] })
add('项目详情失败：项目不存在', 546286621, 'get', '/api/projects/9999', 404)
add('发布项目失败：未登录', 546286622, 'post', '/api/projects', 401, { body: validPublish })
add('发布项目失败：缺少标题', 546286622, 'post', '/api/projects', 400, { body: { ...validPublish, title: '' } })
add('重新提交失败：未登录', 546286623, 'post', '/api/projects/11/resubmit', 401, { body: validPublish })
add('我的项目失败：未登录', 546286624, 'get', '/api/my/projects', 401)
add('签署合同失败：未登录', 546286625, 'post', '/api/contracts/sign', 401, { body: { projectId: 1, supportAmount: 1000 } })
add('我的合同失败：未登录', 546286626, 'get', '/api/contracts', 401)
add('合同详情失败：未登录', 546286627, 'get', '/api/contracts/2', 401)
add('融资统计失败：日期格式错误', 546286628, 'get', '/api/stats/summary', 400, { query: [['startTime', 'not-a-date']] })
add('上传失败：未登录', 546286629, 'post', '/api/uploads', 401, {
  extra: { type: 'multipart/form-data', data: '', parameters: [], generateMode: 'normal' },
})
add('工作台失败：未登录', 546286630, 'get', '/api/admin/workbench/overview', 401)
add('审核列表失败：未登录', 546286631, 'get', '/api/admin/projects', 401)
add('审核列表失败：状态参数类型错误', 546286631, 'get', '/api/admin/projects', 400, { query: [['status', 'abc']] })
add('管理端项目详情失败：未登录', 546286632, 'get', '/api/admin/projects/31', 401)
add('审核失败：未登录', 546286633, 'post', '/api/admin/projects/31/audit', 401, { body: { action: 'REJECT', rejectReason: '缺少材料' } })
add('分类列表失败：未登录', 546286634, 'get', '/api/admin/categories', 401)
add('新增分类失败：未登录', 546286635, 'post', '/api/admin/categories', 401, { body: { categoryName: '测试分类' } })
add('修改分类失败：未登录', 546286636, 'put', '/api/admin/categories/1', 401, { body: { categoryName: '测试分类' } })
add('删除分类失败：未登录', 546286637, 'delete', '/api/admin/categories/1', 401)
add('平台统计失败：未登录', 546286638, 'get', '/api/admin/stats/summary', 401)
add('操作日志失败：未登录', 546286639, 'get', '/api/admin/logs', 401)
add('操作日志失败：时间范围类型错误', 546286639, 'get', '/api/admin/logs', 400, { query: [['range', 'abc']] })

mkdirSync('docs/apifox/debug-cases', { recursive: true })
cases.forEach((item, index) => {
  const slug = `${String(index + 1).padStart(2, '0')}-${item.name.replace(/[^\p{L}\p{N}]+/gu, '-')}`
  writeFileSync(`docs/apifox/debug-cases/${slug}.json`, `${JSON.stringify(item, null, 2)}\n`)
})
console.log(`wrote ${cases.length} debug cases`)

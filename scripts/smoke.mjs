const BACKEND = process.env.BACKEND_URL ?? 'http://localhost:8080'
const FRONTEND = process.env.FRONTEND_URL ?? 'http://localhost:5173'
const TIMEOUT = 5000

let failed = 0

function pass(name, detail = '') {
  console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
}

function fail(name, detail) {
  failed += 1
  console.error(`FAIL  ${name} — ${detail}`)
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(TIMEOUT),
  })
  const text = await response.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {
    /* HTML or empty body */
  }
  return { status: response.status, json, text, headers: response.headers }
}

function checkHealth(name, result) {
  if (result.status !== 200) throw new Error(`HTTP ${result.status}`)
  if (result.json?.code !== 200) throw new Error(`code = ${result.json?.code}`)
  if (result.json.data?.db !== 'UP') throw new Error(`db = ${result.json.data?.db}`)
  if (result.json.data?.projectCount !== 34) {
    throw new Error(`projectCount = ${result.json.data?.projectCount}，期望 34`)
  }
  pass(name, `db=${result.json.data.db}, projectCount=${result.json.data.projectCount}`)
}

async function checkAuth() {
  const login = await request(`${FRONTEND}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'lin@backer.com', password: '123456' }),
  })
  if (login.status !== 200 || login.json?.code !== 200) {
    throw new Error(`登录失败：HTTP ${login.status}, code ${login.json?.code}`)
  }
  if (login.json.data?.username !== '林知远') {
    throw new Error(`登录用户 = ${login.json.data?.username}`)
  }

  const cookies = (login.headers.getSetCookie?.() ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
  if (!cookies) throw new Error('登录响应没有 Set-Cookie')

  const me = await request(`${FRONTEND}/api/auth/me`, {
    headers: { Cookie: cookies },
  })
  if (me.status !== 200 || me.json?.data?.email !== 'lin@backer.com') {
    throw new Error(`me 失败：HTTP ${me.status}, email ${me.json?.data?.email}`)
  }
  pass('认证 / 登录 + Session', `username=${login.json.data.username}`)

  const anon = await request(`${FRONTEND}/api/auth/me`)
  if (anon.status !== 401 || anon.json?.code !== 401) {
    throw new Error(`匿名访问 me 应返回 401，实际 HTTP ${anon.status}, code ${anon.json?.code}`)
  }
  pass('认证 / 未登录拦截', 'HTTP 401')

  const bad = await request(`${FRONTEND}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'lin@backer.com', password: 'wrong123' }),
  })
  if (bad.status !== 401 || bad.json?.code !== 401) {
    throw new Error(`错误密码应返回 401，实际 HTTP ${bad.status}, code ${bad.json?.code}`)
  }
  pass('认证 / 错误密码', 'HTTP 401')

  const logout = await request(`${FRONTEND}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookies },
  })
  if (logout.status !== 200 || logout.json?.code !== 200) {
    throw new Error(`退出登录失败：HTTP ${logout.status}, code ${logout.json?.code}`)
  }
  const afterLogout = await request(`${FRONTEND}/api/auth/me`, {
    headers: { Cookie: cookies },
  })
  if (afterLogout.status !== 401) {
    throw new Error(`退出后 me 应返回 401，实际 HTTP ${afterLogout.status}`)
  }
  pass('认证 / 退出登录', 'session invalidated')
}

try {
  checkHealth('后端直连 /api/health', await request(`${BACKEND}/api/health`))
} catch (error) {
  fail('后端直连 /api/health', error.message)
}

try {
  const page = await request(`${FRONTEND}/`)
  if (page.status !== 200) throw new Error(`HTTP ${page.status}`)
  if (!page.text.includes('id="app"')) throw new Error('HTML 中没有 id="app"')
  if (!page.text.includes('/src/main.js')) throw new Error('C 端入口未加载 Vue 入口 /src/main.js')
  pass('前端页面 /', `HTTP ${page.status}，Vue 入口 /src/main.js`)
} catch (error) {
  fail('前端页面 /', error.message)
}

try {
  checkHealth('Vite 代理 /api/health', await request(`${FRONTEND}/api/health`))
} catch (error) {
  fail('Vite 代理 /api/health', error.message)
}

async function checkProjects() {
  const list = await request(`${FRONTEND}/api/projects`)
  if (list.status !== 200 || list.json?.code !== 200) {
    throw new Error(`列表失败：HTTP ${list.status}, code ${list.json?.code}`)
  }
  if (list.json.data?.total !== 28 || list.json.data?.list?.length !== 12) {
    throw new Error(`列表数量异常：total ${list.json.data?.total}, length ${list.json.data?.list?.length}`)
  }
  if (typeof list.json.data.list[0].coverUrl !== 'string') {
    throw new Error('首条项目缺少 coverUrl')
  }
  pass('项目大厅 / 列表', `total=${list.json.data.total}`)

  const category = await request(`${FRONTEND}/api/projects?categoryId=1`)
  if (category.json?.data?.total !== 6) {
    throw new Error(`分类筛选 total = ${category.json?.data?.total}`)
  }
  pass('项目大厅 / 分类筛选', `categoryId=1 total=6`)

  const keyword = await request(`${FRONTEND}/api/projects?keyword=${encodeURIComponent('青禾')}`)
  if (keyword.json?.data?.total !== 1 || keyword.json.data.list[0].title !== '青禾智能温室控制终端') {
    throw new Error(`关键词筛选结果异常：total ${keyword.json?.data?.total}`)
  }
  pass('项目大厅 / 关键词', keyword.json.data.list[0].title)

  const page = await request(`${FRONTEND}/api/projects?pageNum=3&pageSize=4`)
  if (page.json?.data?.total !== 28 || page.json?.data?.list?.length !== 4) {
    throw new Error(`分页异常：total ${page.json?.data?.total}, length ${page.json?.data?.list?.length}`)
  }
  pass('项目大厅 / 分页', 'pageNum=3 pageSize=4 → 4 条')

  const cover = await request(`${FRONTEND}/assets/images/project-01.jpg`)
  if (cover.status !== 200 || !cover.headers.get('content-type')?.startsWith('image/')) {
    throw new Error(`封面资源异常：HTTP ${cover.status}, ${cover.headers.get('content-type')}`)
  }
  pass('项目大厅 / 封面资源', `HTTP ${cover.status}`)
}

try {
  await checkAuth()
} catch (error) {
  fail('认证链路', error.message)
}

try {
  await checkProjects()
} catch (error) {
  fail('项目大厅链路', error.message)
}

async function checkProjectDetail() {
  const detail = await request(`${FRONTEND}/api/projects/1`)
  if (detail.status !== 200 || detail.json?.code !== 200) {
    throw new Error(`详情失败：HTTP ${detail.status}, code ${detail.json?.code}`)
  }
  const data = detail.json.data
  if (data.title !== '青禾智能温室控制终端') {
    throw new Error(`详情标题异常：${data.title}`)
  }
  if (data.materials?.images?.length !== 3 || data.materials?.docs?.length !== 3) {
    throw new Error(`材料数量异常：images ${data.materials?.images?.length}, docs ${data.materials?.docs?.length}`)
  }
  pass('项目详情 / 数据', `${data.title}，${data.materials.images.length} 图 / ${data.materials.docs.length} 文档`)

  const missing = await request(`${FRONTEND}/api/projects/9999`)
  if (missing.status !== 404 || missing.json?.code !== 404) {
    throw new Error(`不存在项目应返回 404，实际 HTTP ${missing.status}, code ${missing.json?.code}`)
  }
  pass('项目详情 / 404', 'HTTP 404')

  const page = await request(`${FRONTEND}/project/1`)
  if (page.status !== 200 || !page.text.includes('id="app"')) {
    throw new Error(`详情路由异常：HTTP ${page.status}`)
  }
  pass('项目详情 / 页面路由', `HTTP ${page.status}`)
}

try {
  await checkProjectDetail()
} catch (error) {
  fail('项目详情链路', error.message)
}

async function loginCookie(email = 'lin@backer.com', password = '123456') {
  const login = await request(`${FRONTEND}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (login.status !== 200) {
    throw new Error(`登录失败：HTTP ${login.status}`)
  }
  const cookie = (login.headers.getSetCookie?.() ?? [])
    .map((item) => item.split(';')[0])
    .join('; ')
  if (!cookie) throw new Error('登录响应没有 Set-Cookie')
  return cookie
}

async function checkAccountData() {
  const cookie = await loginCookie()

  const contracts = await request(`${FRONTEND}/api/contracts?pageNum=1&pageSize=10`, {
    headers: { Cookie: cookie },
  })
  if (
    contracts.json?.data?.total !== 21 ||
    Number(contracts.json?.data?.summary?.totalAmount) !== 41204 ||
    contracts.json?.data?.list?.length !== 10
  ) {
    throw new Error(`合同列表异常：total ${contracts.json?.data?.total}`)
  }
  pass('个人中心 / 我认购的', '21 份合同，合计 ¥41,204')

  const detail = await request(`${FRONTEND}/api/contracts/2`, {
    headers: { Cookie: cookie },
  })
  if (
    detail.status !== 200 ||
    detail.json?.data?.contractNo !== 'CF-20261201-0001' ||
    detail.json?.data?.amountUpper !== '伍仟元整'
  ) {
    throw new Error('合同详情返回异常')
  }
  pass('合同详情 / 已签署合同', detail.json.data.contractNo)

  const mine = await request(`${FRONTEND}/api/my/projects`, {
    headers: { Cookie: cookie },
  })
  if (
    mine.json?.data?.total !== 5 ||
    mine.json?.data?.list?.[0]?.projectId !== 11 ||
    mine.json?.data?.list?.[0]?.status !== 4
  ) {
    throw new Error(`我发起的项目异常：total ${mine.json?.data?.total}`)
  }
  pass('个人中心 / 我发起的', '5 个项目（覆盖 5 种状态）')

  await request(`${FRONTEND}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  })
}

async function checkStats() {
  const stats = await request(`${FRONTEND}/api/stats/summary`)
  const data = stats.json?.data
  if (
    stats.status !== 200 ||
    data?.overview?.totalProjects !== 28 ||
    data?.byCategory?.length !== 6 ||
    data?.ranking?.length !== 5 ||
    data?.scatter?.length !== 28
  ) {
    throw new Error(`统计聚合异常：totalProjects ${data?.overview?.totalProjects}`)
  }
  pass('融资统计 / 聚合', '28 个项目，6 个分类，排行前 5')
}

async function checkClientRoutes() {
  for (const path of ['/profile', '/publish', '/stats', '/contract/1']) {
    const page = await request(`${FRONTEND}${path}`)
    if (page.status !== 200 || !page.text.includes('id="app"')) {
      throw new Error(`${path} 路由异常：HTTP ${page.status}`)
    }
  }
  pass('C 端路由', '/profile /publish /stats /contract/1')
}

try {
  await checkAccountData()
} catch (error) {
  fail('个人中心与合同链路', error.message)
}

try {
  await checkStats()
} catch (error) {
  fail('融资统计链路', error.message)
}

try {
  await checkClientRoutes()
} catch (error) {
  fail('C 端路由', error.message)
}

async function checkAdmin() {
  const admin = await loginCookie('zhoumin@admin.com', '123456')

  const workbench = await request(`${FRONTEND}/api/admin/workbench/overview`, {
    headers: { Cookie: admin },
  })
  if (
    workbench.status !== 200 ||
    workbench.json?.data?.kpi?.pendingCount !== 3 ||
    workbench.json?.data?.queue?.length !== 3 ||
    workbench.json?.data?.recentLogs?.length !== 5
  ) {
    throw new Error(`工作台异常：HTTP ${workbench.status}`)
  }
  pass('管理端 / 工作台', '3 个待审，5 条最近日志')

  const pending = await request(`${FRONTEND}/api/admin/projects?status=0&pageNum=1&pageSize=8`, {
    headers: { Cookie: admin },
  })
  if (pending.json?.data?.total !== 3) {
    throw new Error(`审核列表异常：total ${pending.json?.data?.total}`)
  }
  pass('管理端 / 项目审核', '3 个待审核项目')

  const categories = await request(`${FRONTEND}/api/admin/categories`, {
    headers: { Cookie: admin },
  })
  if (categories.json?.data?.total !== 6) {
    throw new Error(`分类列表异常：total ${categories.json?.data?.total}`)
  }
  pass('管理端 / 分类管理', '6 个分类')

  const stats = await request(`${FRONTEND}/api/admin/stats/summary?range=6`, {
    headers: { Cookie: admin },
  })
  if (
    stats.json?.data?.statusDistribution?.length !== 5 ||
    stats.json?.data?.byCategory?.length !== 6
  ) {
    throw new Error('平台统计结构异常')
  }
  pass('管理端 / 平台统计', `近 6 个月 ${stats.json.data.overview.totalProjects} 个项目`)

  const logs = await request(`${FRONTEND}/api/admin/logs`, {
    headers: { Cookie: admin },
  })
  if (logs.json?.data?.total !== 20) {
    throw new Error(`操作日志异常：total ${logs.json?.data?.total}`)
  }
  pass('管理端 / 操作日志', '20 条日志')

  const page = await request(`${FRONTEND}/admin.html`)
  if (
    page.status !== 200 ||
    !page.text.includes('id="admin-app"') ||
    !page.text.includes('/src/admin/main.js')
  ) {
    throw new Error(`管理端入口异常：HTTP ${page.status}`)
  }
  pass('管理端 / 页面入口', 'HTTP 200，Vue 入口 /src/admin/main.js')

  const normal = await loginCookie()
  const forbidden = await request(`${FRONTEND}/api/admin/projects`, {
    headers: { Cookie: normal },
  })
  if (forbidden.status !== 403) {
    throw new Error(`普通用户访问管理端应返回 403，实际 ${forbidden.status}`)
  }
  pass('管理端 / 权限拦截', '普通用户 HTTP 403')

  await request(`${FRONTEND}/api/auth/logout`, { method: 'POST', headers: { Cookie: admin } })
  await request(`${FRONTEND}/api/auth/logout`, { method: 'POST', headers: { Cookie: normal } })
}

try {
  await checkAdmin()
} catch (error) {
  fail('管理端链路', error.message)
}

if (failed > 0) {
  console.error(`\n${failed} 项失败`)
  process.exit(1)
}

console.log('\n全部通过')

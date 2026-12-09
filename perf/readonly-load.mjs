const BASE = process.env.BASE_URL ?? 'http://localhost:8080'
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 20)
const ITERATIONS = Number(process.env.ITERATIONS ?? 10)
const TIMEOUT = Number(process.env.TIMEOUT ?? 8000)

function now() {
  return Number(process.hrtime.bigint()) / 1e6
}

async function login(email, password) {
  const response = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    signal: AbortSignal.timeout(TIMEOUT),
  })
  const body = await response.json().catch(() => ({}))
  if (response.status !== 200 || body.code !== 200) {
    throw new Error(`login ${email} failed: HTTP ${response.status} code ${body.code}`)
  }
  const cookies = (response.headers.getSetCookie?.() ?? [])
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
  if (!cookies) throw new Error(`login ${email} did not return a session cookie`)
  return cookies
}

async function hit(path, cookie) {
  const started = now()
  const response = await fetch(`${BASE}${path}`, {
    headers: cookie ? { Cookie: cookie } : {},
    signal: AbortSignal.timeout(TIMEOUT),
  })
  const text = await response.text()
  const elapsed = now() - started
  let code = null
  try {
    code = JSON.parse(text)?.code ?? null
  } catch {
    /* non-JSON */
  }
  return { status: response.status, code, elapsed, bytes: Buffer.byteLength(text) }
}

async function warmup(path, cookie) {
  try {
    await hit(path, cookie)
  } catch {
    /* warmup failure is reported by the measured run */
  }
}

async function measure(name, path, cookie) {
  await warmup(path, cookie)
  const latencies = []
  const statuses = new Map()
  const started = now()
  let errors = 0
  let bytes = 0

  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let i = 0; i < ITERATIONS; i++) {
        try {
          const result = await hit(path, cookie)
          latencies.push(result.elapsed)
          bytes += result.bytes
          const key = `${result.status}/${result.code ?? '-'}`
          statuses.set(key, (statuses.get(key) ?? 0) + 1)
          if (result.status !== 200 || (result.code !== null && result.code !== 200)) errors++
        } catch {
          errors++
        }
      }
    }),
  )

  const elapsed = (now() - started) / 1000
  const sorted = latencies.sort((a, b) => a - b)
  const pick = (ratio) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] ?? 0
  const count = CONCURRENCY * ITERATIONS
  const summary = {
    endpoint: name,
    path,
    requests: count,
    errors,
    errorRate: count === 0 ? 0 : errors / count,
    rps: count / elapsed,
    avgMs: sorted.reduce((sum, value) => sum + value, 0) / Math.max(1, sorted.length),
    p50Ms: pick(0.5),
    p95Ms: pick(0.95),
    p99Ms: pick(0.99),
    minMs: sorted[0] ?? 0,
    maxMs: sorted[sorted.length - 1] ?? 0,
    statuses: Object.fromEntries(statuses),
    downloadedBytes: bytes,
  }
  return summary
}

const userCookie = await login('lin@backer.com', '123456')
const adminCookie = await login('zhoumin@admin.com', '123456')

const cases = [
  ['项目大厅', '/api/projects?pageNum=1&pageSize=12', null],
  ['项目详情', '/api/projects/1', null],
  ['融资统计', '/api/stats/summary', null],
  ['我的合同', '/api/contracts?pageNum=1&pageSize=10', userCookie],
  ['管理工作台', '/api/admin/workbench/overview', adminCookie],
  ['操作日志', '/api/admin/logs?pageNum=1&pageSize=10', adminCookie],
]

const results = []
for (const [name, path, cookie] of cases) {
  const result = await measure(name, path, cookie)
  results.push(result)
  console.log(
    `${name.padEnd(8)} ${String(result.requests).padStart(4)} req  ` +
      `avg ${result.avgMs.toFixed(1)}ms  p95 ${result.p95Ms.toFixed(1)}ms  ` +
      `p99 ${result.p99Ms.toFixed(1)}ms  ${result.rps.toFixed(1)} rps  errors ${result.errors}`,
  )
}

const report = {
  generatedAt: new Date().toISOString(),
  baseUrl: BASE,
  concurrency: CONCURRENCY,
  iterations: ITERATIONS,
  results,
}
const file = `perf/results/readonly-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
await import('node:fs/promises').then((fs) => fs.writeFile(file, `${JSON.stringify(report, null, 2)}\n`))
console.log(`\nreport: ${file}`)

const failed = results.filter((result) => result.errorRate > 0.01 || result.p95Ms > 500)
if (failed.length) {
  console.error(`\n性能阈值未通过：${failed.map((item) => item.endpoint).join('、')}（p95 ≤ 500ms，错误率 ≤ 1%）`)
  process.exitCode = 1
} else {
  console.log('\n性能阈值通过：p95 ≤ 500ms，错误率 ≤ 1%')
}

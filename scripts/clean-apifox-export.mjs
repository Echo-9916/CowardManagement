import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../docs/apifox/crowdfunding.apifox.json', import.meta.url)
const data = JSON.parse(readFileSync(file, 'utf8'))
const moduleId = 9026762

const dedupeByName = (items = []) => {
  const seen = new Set()
  return items.filter((item) => {
    const key = item.name ?? item.id
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// Keep only the real API module; the empty default module duplicates the root directory on import.
data.moduleSettings = (data.moduleSettings || []).filter((m) => String(m.id) === String(moduleId))
data.apiCollection = (data.apiCollection || []).filter((root) => String(root.moduleId) === String(moduleId))
for (const root of data.apiCollection) {
  root.items = dedupeByName(root.items)
}

// Deduplicate scenarios that were imported twice.
for (const root of data.apiTestCaseCollection || []) {
  root.items = dedupeByName(root.items)
}

// Remove the empty default response/security/schema roots and duplicate schemas.
data.responseCollection = (data.responseCollection || []).filter((root) => String(root.moduleId) === String(moduleId))
data.securitySchemeCollection = (data.securitySchemeCollection || []).filter((root) => String(root.moduleId) === String(moduleId))
for (const root of data.securitySchemeCollection) root.items = dedupeByName(root.items)

data.schemaCollection = (data.schemaCollection || []).filter((root) => String(root.moduleId) === String(moduleId))
for (const root of data.schemaCollection) root.items = dedupeByName(root.items)

// The native export currently omits single test-case definitions; keep the suite importable.
for (const root of data.testSuiteCollection || []) {
  for (const suite of root.items || []) {
    suite.items = (suite.items || []).filter((group) => group.type !== 'STATIC_TEST_CASE')
    for (const group of suite.items) {
      if (group.type === 'STATIC_TEST_SCENARIO') {
        group.testScenarios = (group.testScenarios || []).filter((item, index, all) => all.findIndex((x) => x.id === item.id) === index)
      }
    }
    suite.description = '只读场景回归；单接口用例见 docs/apifox/cases/。'
  }
}
writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
console.log('cleaned', {
  modules: data.moduleSettings.length,
  roots: data.apiCollection.length,
  folders: data.apiCollection.flatMap((r) => r.items.map((f) => f.name)),
  schemas: data.schemaCollection.flatMap((r) => r.items.length),
  scenarios: data.apiTestCaseCollection.flatMap((r) => r.items.map((i) => i.name)),
  suites: data.testSuiteCollection.flatMap((s) => s.items.map((i) => i.name)),
})

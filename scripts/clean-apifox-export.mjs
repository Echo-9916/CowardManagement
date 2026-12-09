import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../docs/apifox/crowdfunding.apifox.json', import.meta.url)
const data = JSON.parse(readFileSync(file, 'utf8'))

const dedupeByName = (items = []) => {
  const seen = new Set()
  return items.filter((item) => {
    const key = item.name ?? item.id
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// Keep one copy of each module/root/folder, whichever module ID the export currently uses.
data.moduleSettings = dedupeByName(data.moduleSettings || [])
data.apiCollection = dedupeByName((data.apiCollection || []).map((root) => ({
  ...root,
  name: root.name || `module-${root.moduleId}`,
})))
for (const root of data.apiCollection) {
  root.items = dedupeByName(root.items)
}

// Deduplicate scenarios that were imported twice.
for (const root of data.apiTestCaseCollection || []) {
  root.items = dedupeByName(root.items)
}

// Deduplicate response/security/schema roots and their items.
data.responseCollection = dedupeByName((data.responseCollection || []).map((root) => ({
  ...root,
  name: root.name || `module-${root.moduleId}`,
})))
data.securitySchemeCollection = dedupeByName((data.securitySchemeCollection || []).map((root) => ({
  ...root,
  name: root.name || `module-${root.moduleId}`,
})))
for (const root of data.securitySchemeCollection) root.items = dedupeByName(root.items)

data.schemaCollection = dedupeByName((data.schemaCollection || []).map((root) => ({
  ...root,
  name: root.name || `module-${root.moduleId}`,
})))
for (const root of data.schemaCollection) root.items = dedupeByName(root.items)

// Keep the suite groups; dedupe their references without dropping the single-case group.
for (const root of data.testSuiteCollection || []) {
  for (const suite of root.items || []) {
    for (const group of suite.items || []) {
      if (group.type === 'STATIC_TEST_CASE') {
        group.testCases = (group.testCases || []).filter((item, index, all) => all.findIndex((x) => x.id === item.id) === index)
      }
      if (group.type === 'STATIC_TEST_SCENARIO') {
        group.testScenarios = (group.testScenarios || []).filter((item, index, all) => all.findIndex((x) => x.id === item.id) === index)
      }
    }
    suite.description = '92 个单接口用例 + 2 条只读场景。'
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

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

// Native exports always contain one root per module; the default module's root is
// usually empty and shares the name "根目录", which makes imports look duplicated.
// Merge everything into the non-empty root instead.
const mergeRoots = (roots = [], name) => {
  const nonEmpty = roots.filter((root) => (root.items || []).length)
  if (!nonEmpty.length) return dedupeByName(roots)
  const merged = { ...nonEmpty[0], name: name || nonEmpty[0].name }
  merged.items = dedupeByName(nonEmpty.flatMap((root) => root.items || []))
  return [merged]
}

const dedupeTree = (items = []) =>
  dedupeByName(items).map((item) => (item.children ? { ...item, children: dedupeTree(item.children) } : item))

data.apiCollection = mergeRoots(data.apiCollection, '双创众筹管理系统 API')
data.moduleSettings = dedupeByName(data.moduleSettings || []).filter((m) =>
  data.apiCollection.some((root) => Number(root.moduleId) === Number(m.id)),
)
for (const root of data.apiCollection) root.items = dedupeByName(root.items)

data.apiTestCaseCollection = (data.apiTestCaseCollection || []).map((root) => ({
  ...root,
  items: dedupeByName(root.items),
  children: dedupeTree(root.children),
}))
for (const root of data.apiTestCaseCollection) root.items = dedupeByName(root.items)

for (const key of ['responseCollection', 'securitySchemeCollection', 'schemaCollection']) {
  data[key] = mergeRoots(data[key])
  for (const root of data[key]) root.items = dedupeByName(root.items)
}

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
  }
}
writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
console.log('cleaned', {
  modules: data.moduleSettings.length,
  roots: data.apiCollection.length,
  folders: data.apiCollection.flatMap((r) => r.items.map((f) => f.name)),
  schemas: data.schemaCollection.flatMap((r) => r.items.length),
  scenarios: data.apiTestCaseCollection.flatMap((r) => (r.children || []).flatMap((c) => (c.items || []).map((i) => i.name))),
  suites: data.testSuiteCollection.flatMap((s) => s.items.map((i) => i.name)),
})

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import * as echarts from 'echarts'
import api from '../../api'
import PageSkeleton from '../../components/client/PageSkeleton.vue'
import { assetUrl, categories, deadlineLabel, formatWan, statusMeta } from '../../content/home'

const PERIODS = [
  { key: 'all', label: '全部时间', days: 0 },
  { key: '30', label: '近 30 天', days: 30 },
  { key: '90', label: '近 90 天', days: 90 },
  { key: '180', label: '近半年', days: 180 },
]

const SCALES = [
  { key: 'all', label: '全部额度' },
  { key: 's', label: '10 万以内' },
  { key: 'm', label: '10–30 万' },
  { key: 'l', label: '30–50 万' },
  { key: 'xl', label: '50 万及以上' },
]

const RATES = [
  { key: 'all', label: '全部成功率' },
  { key: 'low', label: '未达 50%' },
  { key: 'mid', label: '50%–99%' },
  { key: 'done', label: '已达成' },
]

const FILTER_DEFS = [
  {
    key: 'category',
    label: '分类',
    options: ['全部', ...categories.map((item) => item.name)].map((name) => ({ value: name, label: name })),
  },
  { key: 'period', label: '时间段', options: PERIODS.map((item) => ({ value: item.key, label: item.label })) },
  { key: 'scale', label: '众筹额度', options: SCALES.map((item) => ({ value: item.key, label: item.label })) },
  { key: 'rate', label: '成功率', options: RATES.map((item) => ({ value: item.key, label: item.label })) },
]

const CATEGORY_COLORS = {
  科技: '#0b6be1',
  公益: '#4b9bf5',
  美食: '#e0a13a',
  家电: '#8a6ff0',
  文化: '#2fa59a',
  其他: '#6f7c8f',
}

const filters = reactive({ category: '全部', period: 'all', scale: 'all', rate: 'all' })
const openFilter = ref(null)
const sortMode = ref('amount')
const summary = ref({ overview: null, byCategory: [], ranking: [], scatter: [] })
const loading = ref(true)
const bubbleHost = ref(null)
const roseHost = ref(null)

let bubbleChart = null
let roseChart = null

const list = computed(() => summary.value.scatter || [])
const overview = computed(() => summary.value.overview || {
  totalProjects: 0,
  totalIntentAmount: 0,
  totalSupporters: 0,
  averageAmount: 0,
  overallSuccessRate: 0,
})

const kpis = computed(() => [
  { label: '累计意向认购', value: `¥${formatWan(overview.value.totalIntentAmount)}`, icon: 'ri-wallet-3-line' },
  { label: '参与支持人次', value: Number(overview.value.totalSupporters || 0).toLocaleString('zh-CN'), icon: 'ri-user-heart-line' },
  {
    label: '平均单笔支持',
    value: `¥${Number(overview.value.averageAmount || 0).toLocaleString('zh-CN')}`,
    icon: 'ri-hand-coin-line',
    hint: '累计金额 ÷ 支持人次',
  },
  {
    label: '项目成功率',
    value: `${Math.round(Number(overview.value.overallSuccessRate || 0))}%`,
    icon: 'ri-pie-chart-line',
    hint: '已结束项目中达标的比例',
  },
])

const rankingRows = computed(() => {
  let rows = [...list.value]
  if (sortMode.value === 'deadline') {
    rows = rows.filter((item) => item.status === 1 && Number(item.daysLeft) > 0)
    rows.sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)))
  } else if (sortMode.value === 'rate') {
    rows.sort((a, b) => Number(b.successRate) - Number(a.successRate))
  } else {
    rows.sort((a, b) => Number(b.intentAmount) - Number(a.intentAmount))
  }
  return rows.slice(0, 5)
})

const rankingHint = computed(() => {
  const base = list.value.length > 5
    ? `共 ${list.value.length} 个项目，按当前排序展示前 5 个`
    : `共 ${list.value.length} 个项目`
  return sortMode.value === 'deadline' ? `${base} · 仅含仍在募集且尚未截止的项目` : base
})

function selectedLabel(def) {
  return def.options.find((option) => option.value === filters[def.key])?.label || def.options[0].label
}

function startTimeFor(days) {
  if (!days) return undefined
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  start.setDate(start.getDate() - days)
  const year = start.getFullYear()
  const month = String(start.getMonth() + 1).padStart(2, '0')
  const day = String(start.getDate()).padStart(2, '0')
  return `${year}-${month}-${day} 00:00:00`
}

function buildParams() {
  const params = {}
  const category = categories.find((item) => item.name === filters.category)
  if (category) params.categoryId = category.id

  const period = PERIODS.find((item) => item.key === filters.period)
  if (period?.days) params.startTime = startTimeFor(period.days)

  if (filters.scale === 's') params.maxAmount = 100000
  if (filters.scale === 'm') {
    params.minAmount = 100000.01
    params.maxAmount = 300000
  }
  if (filters.scale === 'l') {
    params.minAmount = 300000.01
    params.maxAmount = 499999.99
  }
  if (filters.scale === 'xl') params.minAmount = 500000

  if (filters.rate === 'low') params.maxSuccessRate = 49.99
  if (filters.rate === 'mid') {
    params.minSuccessRate = 50
    params.maxSuccessRate = 99.99
  }
  if (filters.rate === 'done') params.minSuccessRate = 100

  return params
}

async function load() {
  loading.value = true
  disposeCharts()
  try {
    const { data } = await api.get('/stats/summary', { params: buildParams() })
    summary.value = data.data
    loading.value = false
    await nextTick()
    initCharts()
  } catch {
    summary.value = { overview: null, byCategory: [], ranking: [], scatter: [] }
    loading.value = false
  }
}

function selectFilter(key, value) {
  filters[key] = value
  openFilter.value = null
  load()
}

function resetFilters() {
  Object.assign(filters, { category: '全部', period: 'all', scale: 'all', rate: 'all' })
  openFilter.value = null
  load()
}

function setSort(mode) {
  sortMode.value = mode
}

function shortTitle(title) {
  return String(title || '').length > 9 ? `${String(title).slice(0, 9)}…` : String(title || '')
}

function initCharts() {
  if (!list.value.length || !bubbleHost.value || !roseHost.value) return

  bubbleChart = echarts.init(bubbleHost.value)
  bubbleChart.setOption({
    grid: { top: 32, left: 8, right: 56, bottom: 28, containLabel: true },
    tooltip: {
      trigger: 'item',
      formatter: (item) => {
        const project = item.data.project
        return `${project.title}<br/>目标 ¥${formatWan(project.targetAmount)} · 意向认购 ¥${formatWan(project.intentAmount)}<br/>完成率 ${Math.round(Number(project.successRate || 0))}% · ${project.categoryName}`
      },
    },
    xAxis: {
      type: 'value',
      name: '目标金额 / 万元',
      nameTextStyle: { color: '#8b8c94', fontSize: 12 },
      nameLocation: 'middle',
      nameGap: 30,
      min: 0,
      splitLine: { lineStyle: { color: '#f0f1f3' } },
      axisLabel: { color: '#8b8c94', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      name: '完成率',
      min: 0,
      max: (value) => Math.max(120, Math.ceil(value.max / 20) * 20),
      nameTextStyle: { color: '#8b8c94', fontSize: 12 },
      splitLine: { lineStyle: { color: '#f0f1f3' } },
      axisLabel: { color: '#8b8c94', fontSize: 12, formatter: '{value}%' },
    },
    series: [
      {
        type: 'scatter',
        emphasis: { scale: 1.12 },
        labelLayout: { hideOverlap: true },
        label: {
          show: true,
          position: 'top',
          distance: 10,
          formatter: (item) => shortTitle(item.data.project.title),
          color: '#2a2b31',
          fontSize: 12,
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          padding: [2, 6],
          borderRadius: 4,
        },
        data: list.value.map((project) => ({
          value: [
            Math.round(Number(project.targetAmount) / 10000),
            Math.round(Number(project.successRate || 0)),
          ],
          symbolSize: 16 + Math.sqrt(Number(project.intentAmount || 0) / 10000) * 7,
          itemStyle: {
            color: CATEGORY_COLORS[project.categoryName] || '#0b6be1',
            opacity: 0.78,
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          project,
        })),
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#b6b9c2', type: 'dashed', width: 1 },
          label: { formatter: '达成线 100%', color: '#8b8c94', fontSize: 12, position: 'insideStartTop' },
          data: [{ yAxis: 100 }],
        },
      },
    ],
  })

  const categoryData = summary.value.byCategory || []
  roseChart = echarts.init(roseHost.value)
  roseChart.setOption({
    color: categoryData.map((row) => CATEGORY_COLORS[row.categoryName] || '#0b6be1'),
    tooltip: {
      trigger: 'item',
      formatter: (item) => `${item.name}<br/>${item.value} 个项目（${item.percent}%）`,
    },
    legend: {
      bottom: 0,
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: '#55565e', fontSize: 12 },
    },
    series: [
      {
        type: 'pie',
        roseType: 'radius',
        radius: ['26%', '68%'],
        center: ['50%', '44%'],
        itemStyle: { borderRadius: 6, borderColor: '#ffffff', borderWidth: 2 },
        label: { formatter: '{b}\n{c} 个', color: '#1c1d22', fontSize: 12, lineHeight: 16 },
        labelLine: { length: 8, length2: 6 },
        data: categoryData.map((row) => ({ name: row.categoryName, value: row.projectCount })),
      },
    ],
  })
}

function disposeCharts() {
  if (bubbleChart) {
    bubbleChart.dispose()
    bubbleChart = null
  }
  if (roseChart) {
    roseChart.dispose()
    roseChart = null
  }
}

function resizeCharts() {
  bubbleChart?.resize()
  roseChart?.resize()
}

function onDocumentClick(event) {
  if (openFilter.value && !event.target.closest('[data-filter-container]')) {
    openFilter.value = null
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') openFilter.value = null
}

onMounted(() => {
  load()
  window.addEventListener('resize', resizeCharts)
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  disposeCharts()
  window.removeEventListener('resize', resizeCharts)
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="stats-body">
    <main class="st-page mx-auto max-w-[1440px] px-4 md:px-10">
      <header class="st-head">
        <h1 class="st-title">融资统计</h1>
        <p class="st-sub">按分类、时间段、众筹额度与成功率组合筛选，图表随结果联动。</p>
      </header>

      <div class="st-filters">
        <div
          v-for="def in FILTER_DEFS"
          :key="def.key"
          class="relative min-w-0"
          :data-filter-container="def.key"
        >
          <button
            type="button"
            aria-haspopup="listbox"
            :aria-expanded="openFilter === def.key"
            :data-filter-toggle="def.key"
            class="lg-lens flex w-full cursor-pointer items-center justify-between gap-2 rounded-pill px-4 py-2.5 text-left transition-colors duration-300"
            :class="openFilter === def.key ? 'border-primary-300 bg-background-50/85' : 'hover:bg-background-50/70'"
            @click.stop="openFilter = openFilter === def.key ? null : def.key"
          >
            <span class="flex min-w-0 items-baseline gap-1.5">
              <span class="whitespace-nowrap text-caption text-foreground-500">{{ def.label }}</span>
              <span class="truncate text-body font-medium text-foreground-950">{{ selectedLabel(def) }}</span>
            </span>
            <i class="ri-arrow-down-s-line shrink-0 text-body text-foreground-500 transition-transform duration-300" :class="{ 'rotate-180': openFilter === def.key }"></i>
          </button>
          <div
            v-if="openFilter === def.key"
            role="listbox"
            class="lg-glass-strong anim-drop absolute left-0 top-[calc(100%+6px)] z-40 w-max min-w-full overflow-hidden rounded-md p-1"
          >
            <button
              v-for="option in def.options"
              :key="option.value"
              type="button"
              role="option"
              :aria-selected="filters[def.key] === option.value"
              :data-filter-option="def.key"
              :data-filter-value="option.value"
              class="flex w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-sm px-3 py-2 text-body transition-colors duration-200"
              :class="filters[def.key] === option.value ? 'bg-background-200/70 font-medium text-foreground-950' : 'text-foreground-700 hover:bg-background-100/80'"
              @click.stop="selectFilter(def.key, option.value)"
            >
              {{ option.label }}
              <i class="ri-check-line text-body text-primary-500" :class="{ invisible: filters[def.key] !== option.value }"></i>
            </button>
          </div>
        </div>
        <button type="button" id="st-reset" class="st-reset" @click="resetFilters">重置筛选</button>
      </div>

      <PageSkeleton v-if="loading" variant="stats" />

      <div v-if="!loading" class="st-body">
        <div class="st-kpis">
          <div v-for="item in kpis" :key="item.label" class="st-kpi">
            <span class="st-kpi-icon"><i :class="item.icon"></i></span>
            <span class="st-kpi-value">{{ item.value }}</span>
            <span class="st-kpi-label">{{ item.label }}</span>
            <span v-if="item.hint" class="st-kpi-hint">{{ item.hint }}</span>
          </div>
        </div>

        <div class="st-grid">
          <section class="st-card">
            <div class="st-card-head">
              <div>
                <h2 class="st-card-title">规模 × 完成率</h2>
                <p class="st-card-sub">横轴目标金额（万）、纵轴完成率，气泡越大意向认购越多</p>
              </div>
              <span class="st-card-tag">共 {{ list.length }} 个项目</span>
            </div>
            <p v-if="!list.length" class="st-empty-block">当前条件下没有数据</p>
            <div v-else id="st-bubble" ref="bubbleHost" class="st-chart"></div>
          </section>

          <section class="st-card">
            <div class="st-card-head">
              <div>
                <h2 class="st-card-title">分类项目数</h2>
                <p class="st-card-sub">扇形越大，该分类的项目越多</p>
              </div>
            </div>
            <p v-if="!list.length" class="st-empty-block">当前条件下没有数据</p>
            <div v-else id="st-rose" ref="roseHost" class="st-chart"></div>
          </section>
        </div>

        <section class="st-card">
          <div class="st-card-head">
            <div>
              <h2 class="st-card-title">项目排行</h2>
              <p class="st-card-sub">{{ rankingHint }}</p>
            </div>
            <div class="st-sort" role="group" aria-label="排序方式">
              <button type="button" class="st-sort-btn" :class="{ 'is-active': sortMode === 'amount' }" @click="setSort('amount')">按意向认购金额</button>
              <button type="button" class="st-sort-btn" :class="{ 'is-active': sortMode === 'rate' }" @click="setSort('rate')">按完成率</button>
              <button type="button" class="st-sort-btn" :class="{ 'is-active': sortMode === 'deadline' }" @click="setSort('deadline')">即将截止</button>
            </div>
          </div>
          <table class="st-table">
            <thead>
              <tr>
                <th class="st-rank-index">#</th>
                <th>项目</th>
                <th class="st-num">意向认购 / 目标</th>
                <th>完成率</th>
                <th>剩余</th>
                <th class="st-num">单人限额</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!rankingRows.length">
                <td colspan="6" class="st-empty">{{ sortMode === 'deadline' ? '当前没有仍在募集且尚未截止的项目' : '当前筛选条件下没有项目，换个组合试试' }}</td>
              </tr>
              <tr v-for="(project, index) in rankingRows" :key="project.projectId">
                <td class="st-rank-index">{{ String(index + 1).padStart(2, '0') }}</td>
                <td class="st-rank-project">
                  <span class="st-rank-thumb"><img :src="assetUrl(project.coverUrl)" alt="" loading="lazy" /></span>
                  <span class="st-rank-text">
                    <router-link class="st-rank-title" :to="`/project/${project.projectId}`">{{ project.title }}</router-link>
                    <span class="st-rank-category">{{ project.categoryName }} · {{ statusMeta(project.status).label }}</span>
                  </span>
                </td>
                <td class="st-rank-num">¥ {{ Number(project.intentAmount || 0).toLocaleString('zh-CN') }}<em class="st-rank-goal">目标 ¥{{ formatWan(project.targetAmount) }}</em></td>
                <td class="st-rank-rate">
                  <span class="st-rank-rate-value">{{ Math.round(Number(project.successRate || 0)) }}%</span>
                  <span class="st-rank-rate-track"><em :style="{ width: `${Math.min(100, Number(project.successRate || 0))}%` }"></em></span>
                </td>
                <td class="st-rank-side">{{ deadlineLabel(project) }}</td>
                <td class="st-rank-side st-num">¥ {{ Number(project.limitAmount || 0).toLocaleString('zh-CN') }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </main>
  </div>
</template>

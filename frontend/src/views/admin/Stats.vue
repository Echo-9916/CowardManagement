<script setup>
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import * as echarts from 'echarts'
import AdminSkeleton from '../../components/admin/AdminSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'

const range = ref('6')
const summary = ref(null)
const loading = ref(true)

const trendHost = ref(null)
const statusHost = ref(null)
const categoryHost = ref(null)
const targetHost = ref(null)
const rateHost = ref(null)
let charts = []

const statusColors = { 0: '#c98a00', 1: '#005ce8', 2: '#0faf62', 3: '#959fa3', 4: '#e84646' }

async function load() {
  loading.value = true
  disposeCharts()
  try {
    const { data } = await api.get('/admin/stats/summary', { params: { range: Number(range.value) } })
    summary.value = data.data
    loading.value = false
    await nextTick()
    initCharts()
  } catch (err) {
    loading.value = false
    toast(err.response?.data?.message || '统计加载失败', 'danger')
  }
}

function disposeCharts() {
  charts.forEach((chart) => chart && !chart.isDisposed() && chart.dispose())
  charts = []
}

function mount(host, option) {
  if (!host) return
  const chart = echarts.init(host)
  chart.setOption({ animationDuration: 420, ...option })
  charts.push(chart)
}

function initCharts() {
  if (!summary.value) return
  const data = summary.value
  const byPeriod = data.byPeriod || []
  const byCategory = data.byCategory || []
  const status = data.statusDistribution || []
  const targetBuckets = data.targetBuckets || []
  const rateBuckets = data.rateBuckets || []

  mount(trendHost.value, {
    grid: { top: 24, left: 8, right: 20, bottom: 38, containLabel: true },
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: '#626c70', fontSize: 11 } },
    xAxis: {
      type: 'category',
      data: byPeriod.map((item) => item.periodLabel),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#e5e7e8' } },
      axisLabel: { color: '#626c70', fontSize: 11, hideOverlap: true },
    },
    yAxis: [
      { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f1f2f3' } }, axisLabel: { color: '#626c70', fontSize: 11 } },
      { type: 'value', splitLine: { show: false }, axisLabel: { color: '#626c70', fontSize: 11 } },
    ],
    series: [
      { name: '项目数', type: 'bar', barWidth: 18, itemStyle: { color: '#cfdff7', borderRadius: [3, 3, 0, 0] }, data: byPeriod.map((item) => item.projectCount) },
      { name: '意向认购（万）', type: 'line', yAxisIndex: 1, smooth: true, symbol: 'circle', symbolSize: 5, lineStyle: { color: '#0e5fd9', width: 2 }, itemStyle: { color: '#0e5fd9' }, data: byPeriod.map((item) => Number(item.intentAmount || 0) / 10000) },
    ],
  })

  mount(statusHost.value, {
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 个项目（{d}%）' },
    legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: '#626c70', fontSize: 11 } },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '42%'],
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { formatter: '{b}\n{c}', color: '#191b1c', fontSize: 10, lineHeight: 14 },
        data: status.map((item) => ({ name: item.statusText, value: item.count, itemStyle: { color: statusColors[item.status] } })),
      },
    ],
  })

  mount(categoryHost.value, {
    grid: { top: 20, left: 8, right: 24, bottom: 38, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: '#626c70', fontSize: 11 } },
    xAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f2f3' } }, axisLabel: { color: '#626c70', fontSize: 11 } },
    yAxis: { type: 'category', data: byCategory.map((item) => item.categoryName), axisTick: { show: false }, axisLine: { show: false }, axisLabel: { color: '#626c70', fontSize: 11 } },
    series: [
      { name: '目标金额（万）', type: 'bar', barWidth: 10, itemStyle: { color: '#cfdff7', borderRadius: [0, 3, 3, 0] }, data: byCategory.map((item) => Number(item.targetAmount || 0) / 10000) },
      { name: '意向认购（万）', type: 'bar', barWidth: 10, itemStyle: { color: '#005ce8', borderRadius: [0, 3, 3, 0] }, data: byCategory.map((item) => Number(item.intentAmount || 0) / 10000) },
    ],
  })

  mount(targetHost.value, {
    grid: { top: 16, left: 8, right: 12, bottom: 8, containLabel: true },
    tooltip: { trigger: 'axis', formatter: '{b}<br/>{c} 个项目' },
    xAxis: { type: 'category', data: targetBuckets.map((item) => item.label), axisTick: { show: false }, axisLine: { lineStyle: { color: '#e5e7e8' } }, axisLabel: { color: '#626c70', fontSize: 10, interval: 0 } },
    yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f1f2f3' } }, axisLabel: { color: '#626c70', fontSize: 11 } },
    series: [{ type: 'bar', barWidth: 20, itemStyle: { color: '#005ce8', borderRadius: [3, 3, 0, 0] }, data: targetBuckets.map((item) => item.projectCount) }],
  })

  mount(rateHost.value, {
    grid: { top: 16, left: 8, right: 16, bottom: 8, containLabel: true },
    tooltip: { trigger: 'axis', formatter: '{b}<br/>{c} 个项目' },
    xAxis: { type: 'category', data: rateBuckets.map((item) => item.label), axisTick: { show: false }, axisLine: { lineStyle: { color: '#e5e7e8' } }, axisLabel: { color: '#626c70', fontSize: 10, interval: 0 } },
    yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#f1f2f3' } }, axisLabel: { color: '#626c70', fontSize: 11 } },
    series: [{ type: 'bar', barWidth: 28, itemStyle: { color: '#005ce8', borderRadius: [3, 3, 0, 0] }, data: rateBuckets.map((item) => item.projectCount) }],
  })
}

function resize() {
  charts.forEach((chart) => chart && !chart.isDisposed() && chart.resize())
}

onMounted(() => {
  load()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  window.removeEventListener('resize', resize)
  disposeCharts()
})
</script>

<template>
  <main class="a-content">
    <div class="a-pagehead">
      <div>
        <h1 class="a-pagehead__title">平台统计</h1>
        <p class="a-pagehead__trail"><router-link to="/workbench">工作台</router-link> / 数据概览</p>
      </div>
      <div class="a-pagehead__actions">
        <div class="a-segmented" role="group" aria-label="统计范围">
          <button :class="{ 'is-active': range === '6' }" @click="range = '6'; load()">近 6 个月</button>
          <button :class="{ 'is-active': range === '12' }" @click="range = '12'; load()">近 12 个月</button>
        </div>
      </div>
    </div>

    <AdminSkeleton v-if="loading" variant="stats" />

    <template v-else-if="summary">
      <div class="a-grid">
        <article class="a-kpi a-col-3">
          <p class="a-kpi__label">项目总数<i class="ph ph-folder-open"></i></p>
          <p class="a-kpi__value">{{ summary.overview.totalProjects }}<small>个</small></p>
          <p class="a-kpi__note">统计范围内发布的项目</p>
        </article>
        <article class="a-kpi a-col-3">
          <p class="a-kpi__label">累计目标融资金额<i class="ph ph-target"></i></p>
          <p class="a-kpi__value">¥{{ (Number(summary.overview.totalTargetAmount || 0) / 10000).toFixed(1) }}<small>万</small></p>
          <p class="a-kpi__note">所有项目目标金额之和</p>
        </article>
        <article class="a-kpi a-col-3">
          <p class="a-kpi__label">累计意向认购金额<i class="ph ph-hand-coins"></i></p>
          <p class="a-kpi__value">¥{{ (Number(summary.overview.totalIntentAmount || 0) / 10000).toFixed(1) }}<small>万</small></p>
          <p class="a-kpi__note">线下交割，不代表实际到账</p>
        </article>
        <article class="a-kpi a-col-3">
          <p class="a-kpi__label">项目成功率<i class="ph ph-seal-check"></i></p>
          <p class="a-kpi__value">{{ Math.round(Number(summary.overview.successRate || 0)) }}<small>%</small></p>
          <p class="a-kpi__note">已结束 {{ summary.overview.endedCount }} 个：成功 {{ summary.overview.successCount }} · 失败 {{ summary.overview.failedCount }}</p>
        </article>
      </div>

      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8">
          <div class="a-card__head">
            <div>
              <h2 class="a-card__title">项目发布与意向认购趋势</h2>
              <p class="a-card__meta">按项目发布月份归集 · 近 {{ summary.range }} 个月</p>
            </div>
          </div>
          <div ref="trendHost" class="a-chart"></div>
        </section>
        <section class="a-card a-card--bordered a-col-4">
          <div class="a-card__head">
            <div>
              <h2 class="a-card__title">项目状态分布</h2>
              <p class="a-card__meta">共 {{ summary.overview.totalProjects }} 个项目</p>
            </div>
          </div>
          <div ref="statusHost" class="a-chart"></div>
        </section>
      </div>

      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8">
          <div class="a-card__head">
            <div>
              <h2 class="a-card__title">分类目标金额与意向认购对比</h2>
              <p class="a-card__meta">单位万元</p>
            </div>
          </div>
          <div ref="categoryHost" class="a-chart a-chart--tall"></div>
        </section>
        <section class="a-card a-card--bordered a-col-4">
          <div class="a-card__head">
            <div>
              <h2 class="a-card__title">目标金额区间</h2>
              <p class="a-card__meta">项目数分布</p>
            </div>
          </div>
          <div ref="targetHost" class="a-chart a-chart--tall"></div>
        </section>
      </div>

      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8">
          <div class="a-card__head">
            <div>
              <h2 class="a-card__title">筹款完成率分布</h2>
              <p class="a-card__meta">仅统计已进入募集的项目（众筹中与已结束）</p>
            </div>
          </div>
          <div ref="rateHost" class="a-chart"></div>
        </section>
        <section class="a-card a-card--bordered a-col-4">
          <div class="a-card__head"><h2 class="a-card__title">统计口径</h2></div>
          <div class="a-notes">
            <p class="a-notes__row"><i class="ph ph-info"></i><span>项目成功率 = 筹款成功项目数 ÷（筹款成功 + 筹款失败），审核中与众筹中的项目不计入分母。</span></p>
            <p class="a-notes__row"><i class="ph ph-info"></i><span>意向认购金额为支持者已签署认购协议的金额，系统采用线下资金交割，不代表实际到账。</span></p>
            <p class="a-notes__row"><i class="ph ph-info"></i><span>趋势图按项目发布月份归集，切换时间范围后上方指标同步刷新。</span></p>
          </div>
        </section>
      </div>
    </template>
  </main>
</template>

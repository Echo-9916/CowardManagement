<script setup>
import { computed, inject, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import AdminSkeleton from '../../components/admin/AdminSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { formatDateTime, formatWan } from '../../utils/admin'

const router = useRouter()
const refreshPending = inject('refreshPending')

const loading = ref(true)
const overview = ref(null)
const range = ref('30')
const sortDesc = ref(true)
const modal = ref(null)
const rejectReason = ref('')
const rejectError = ref('')
const chartHost = ref(null)
let chart = null

const queue = computed(() => {
  const rows = [...(overview.value?.queue || [])]
  rows.sort((a, b) =>
    sortDesc.value
      ? String(b.submitTime).localeCompare(String(a.submitTime))
      : String(a.submitTime).localeCompare(String(b.submitTime)),
  )
  return rows
})

const kpis = computed(() => {
  const kpi = overview.value?.kpi || {}
  const wait = Number(kpi.longestWaitHours || 0)
  return [
    {
      label: '待审核项目',
      value: String(kpi.pendingCount || 0),
      unit: '个',
      note: wait ? `最久等待 ${wait} 小时` : '队列已清空',
      icon: 'ph-seal-warning',
      warn: wait > 48,
    },
    {
      label: '今日新增认购',
      value: `¥${(Number(kpi.todayIntentAmount || 0) / 10000).toFixed(1)}`,
      unit: '万',
      note: '今日签署的意向认购合同',
      icon: 'ph-hand-coins',
    },
    {
      label: '众筹中项目',
      value: String(kpi.fundingCount || 0),
      unit: '个',
      note: '正在公开募集的项目',
      icon: 'ph-rocket',
    },
    {
      label: '近 7 日通过率',
      value: `${Math.round(Number(kpi.passRate7d || 0))}`,
      unit: '%',
      note: '近 7 日审核结论占比',
      icon: 'ph-check-square',
    },
  ]
})

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/admin/workbench/overview')
    overview.value = data.data
    loading.value = false
    await nextTick()
    renderChart()
  } catch (err) {
    loading.value = false
    toast(err.response?.data?.message || '工作台加载失败', 'danger')
  }
}

function renderChart() {
  if (!chartHost.value || !overview.value?.trend) return
  if (chart && !chart.isDisposed()) chart.dispose()
  chart = echarts.init(chartHost.value)
  const trend = overview.value.trend[range.value]
  const current = (trend?.current || []).map((value) => Number(value) / 10000)
  const previous = (trend?.previous || []).map((value) => Number(value) / 10000)
  chart.setOption({
    animationDuration: 420,
    grid: { top: 16, left: 4, right: 22, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#1f2530',
      borderWidth: 0,
      textStyle: { color: '#fff', fontSize: 12 },
    },
    xAxis: {
      type: 'category',
      data: trend?.labels || [],
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#e5e7e8' } },
      axisTick: { show: false },
      axisLabel: { color: '#959fa3', fontSize: 11, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f1f2f3' } },
      axisLabel: { color: '#959fa3', fontSize: 11 },
    },
    series: [
      {
        name: '上周期',
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: '#b0b7ba', width: 1.5, type: 'dashed' },
        data: previous,
      },
      {
        name: '本周期',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: range.value === '7',
        lineStyle: { color: '#0e5fd9', width: 2 },
        itemStyle: { color: '#0e5fd9' },
        areaStyle: { color: 'rgba(14, 95, 217, 0.10)' },
        data: current,
      },
    ],
  })
}

function setRange(value) {
  range.value = value
  nextTick(renderChart)
}

function toggleSort() {
  sortDesc.value = !sortDesc.value
}

function openApprove(item) {
  modal.value = { type: 'approve', item }
}

function openReject(item) {
  rejectReason.value = ''
  rejectError.value = ''
  modal.value = { type: 'reject', item }
}

async function confirmApprove() {
  const item = modal.value?.item
  if (!item) return
  try {
    await api.post(`/admin/projects/${item.projectId}/audit`, {
      action: 'APPROVE',
      rejectReason: '',
    })
    toast(`已通过：${item.title}`, 'success')
    modal.value = null
    await load()
    refreshPending?.()
  } catch (err) {
    toast(err.response?.data?.message || '审核失败', 'danger')
  }
}

async function confirmReject() {
  const item = modal.value?.item
  if (!item) return
  if (!rejectReason.value.trim()) {
    rejectError.value = '请填写驳回原因'
    return
  }
  try {
    await api.post(`/admin/projects/${item.projectId}/audit`, {
      action: 'REJECT',
      rejectReason: rejectReason.value.trim(),
    })
    toast(`已驳回：${item.title}`, 'danger')
    modal.value = null
    await load()
    refreshPending?.()
  } catch (err) {
    toast(err.response?.data?.message || '审核失败', 'danger')
  }
}

function openReview(item) {
  router.push(`/review/${item.projectId}`)
}

function resize() {
  chart?.resize()
}

onMounted(() => {
  load()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  window.removeEventListener('resize', resize)
  if (chart && !chart.isDisposed()) chart.dispose()
})
</script>

<template>
  <main class="a-content">
    <div class="a-pagehead">
      <div>
        <h1 class="a-pagehead__title">工作台</h1>
        <p class="a-pagehead__trail"><router-link to="/workbench">工作台</router-link> / 今日概览</p>
      </div>
    </div>

    <AdminSkeleton v-if="loading" variant="dashboard" />

    <template v-else>
      <div class="a-grid">
        <article v-for="item in kpis" :key="item.label" class="a-kpi a-col-3">
          <p class="a-kpi__label">{{ item.label }}<i class="ph" :class="item.icon"></i></p>
          <p class="a-kpi__value">{{ item.value }}<small>{{ item.unit }}</small></p>
          <p class="a-kpi__note" :class="{ 'is-warn': item.warn }">
            <i v-if="item.warn" class="ph ph-warning-circle"></i>{{ item.note }}
          </p>
        </article>

        <div class="a-stack a-col-8">
          <section class="a-card a-card--bordered a-queue">
            <div class="a-queue__bar">
              <div>
                <h2 class="a-card__title">待审核队列</h2>
                <p class="a-card__meta">{{ queue.length }} 个项目等待处理 · 超过 48 小时的标红</p>
              </div>
              <div class="a-queue__bar-right">
                <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="toggleSort">
                  <i class="ph" :class="sortDesc ? 'ph-sort-descending' : 'ph-sort-ascending'"></i>
                  按提交时间：{{ sortDesc ? '最新在前' : '最早在前' }}
                </button>
                <router-link class="a-btn a-btn--ghost a-btn--sm" to="/review">
                  进入审核列表<i class="ph ph-arrow-right"></i>
                </router-link>
              </div>
            </div>
            <div class="a-queue__scroll">
              <table class="a-table">
                <colgroup><col /><col style="width: 152px" /><col style="width: 108px" /><col style="width: 136px" /></colgroup>
                <thead>
                  <tr><th>项目</th><th>提交时间</th><th>等待时长</th><th>操作</th></tr>
                </thead>
                <tbody>
                  <tr v-if="!queue.length">
                    <td colspan="4">
                      <div class="a-empty">
                        <i class="ph ph-check-circle"></i>
                        <p class="a-empty__title">队列已清空</p>
                        <p class="a-empty__text">当前没有待审核项目。</p>
                      </div>
                    </td>
                  </tr>
                  <tr v-for="item in queue" :key="item.projectId" @click="openReview(item)">
                    <td>
                      <div class="a-subject">
                        <span>
                          <span class="a-subject__name">{{ item.title }}</span>
                          <span class="a-subject__meta">{{ item.categoryName }} · {{ item.creatorName }} · 目标 ¥{{ formatWan(item.targetAmount) }} 万</span>
                        </span>
                      </div>
                    </td>
                    <td class="is-muted is-nowrap">{{ formatDateTime(item.submitTime) }}</td>
                    <td class="is-nowrap">
                      <span class="a-wait" :class="{ 'is-late': item.overdue }">
                        <i class="ph" :class="item.overdue ? 'ph-warning-circle' : 'ph-hourglass-medium'"></i>{{ item.waitHours }} 小时
                      </span>
                    </td>
                    <td>
                      <div class="a-row-actions" @click.stop>
                        <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="openApprove(item)">通过</button>
                        <button type="button" class="a-btn a-btn--danger a-btn--sm" @click="openReject(item)">驳回</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head">
              <h2 class="a-card__title">最近审核记录</h2>
              <span class="a-card__meta">最近 5 条</span>
            </div>
            <div class="a-activity">
              <div v-for="log in overview?.recentLogs || []" :key="log.logId" class="a-activity__row">
                <span class="a-activity__dot" :class="log.operationResult.startsWith('成功') ? 'a-activity__dot--ok' : 'a-activity__dot--no'">
                  <i class="ph" :class="log.operationResult.startsWith('成功') ? 'ph-check' : 'ph-x'"></i>
                </span>
                <div class="a-activity__main">
                  <p class="a-activity__text"><b>{{ log.bearTitle || '—' }}</b> · {{ log.operationTypr }} · {{ log.operationResult }}</p>
                  <p class="a-activity__time">{{ formatDateTime(log.opertationTime) }}</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="a-stack a-col-4">
          <section class="a-card a-card--bordered a-trend">
            <div class="a-card__head">
              <div>
                <h2 class="a-card__title">新增认购额</h2>
                <p class="a-card__meta">单位：万元</p>
              </div>
              <div class="a-segmented" role="group" aria-label="时间范围">
                <button v-for="value in ['7', '30', '90']" :key="value" :class="{ 'is-active': range === value }" @click="setRange(value)">
                  {{ value }} 天
                </button>
              </div>
            </div>
            <div ref="chartHost" class="a-trend__chart"></div>
            <div class="a-trend__legend">
              <span><i class="a-trend__dot"></i>本周期</span>
              <span><i class="a-trend__dot a-trend__dot--ghost"></i>上周期</span>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head">
              <h2 class="a-card__title">需要关注</h2>
              <span class="a-card__meta">{{ overview?.attention?.length || 0 }} 项</span>
            </div>
            <div class="a-attention">
              <div v-for="item in overview?.attention || []" :key="item.type" class="a-attention__item is-warn">
                <span class="a-attention__icon"><i class="ph ph-clock-countdown"></i></span>
                <div class="a-attention__main">
                  <p class="a-attention__title">{{ item.count }} 个项目已超 48 小时未审</p>
                  <p class="a-attention__text">{{ item.note }}</p>
                  <router-link class="a-attention__link" to="/review">去审核<i class="ph ph-arrow-right"></i></router-link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </template>

    <Teleport to="body">
      <div v-if="modal" class="a-modal">
        <div class="a-modal__overlay" @click="modal = null"></div>
        <div class="a-modal__card" role="dialog" aria-modal="true">
          <template v-if="modal.type === 'approve'">
            <h2 class="a-modal__title">确认通过审核</h2>
            <p class="a-modal__text">《{{ modal.item.title }}》通过后立即进入众筹中，用户可在项目大厅看到并参与认购。</p>
            <div class="a-modal__actions">
              <button type="button" class="a-btn a-btn--ghost" @click="modal = null">取消</button>
              <button type="button" class="a-btn a-btn--primary" @click="confirmApprove">确认通过</button>
            </div>
          </template>
          <template v-else>
            <h2 class="a-modal__title">驳回项目</h2>
            <p class="a-modal__text">驳回后发起人会收到通知，可修改材料后重新提交。</p>
            <div class="a-field">
              <label class="a-field__label">驳回原因</label>
              <textarea v-model="rejectReason" class="a-textarea" placeholder="例如：缺少商业计划书，资金用途说明不清"></textarea>
              <span v-if="rejectError" class="a-field__hint" style="color: #b42318">{{ rejectError }}</span>
              <span class="a-field__hint">建议写明需要补充的材料，便于发起人一次改到位。</span>
            </div>
            <div class="a-modal__actions">
              <button type="button" class="a-btn a-btn--ghost" @click="modal = null">取消</button>
              <button type="button" class="a-btn a-btn--primary" @click="confirmReject">确认驳回</button>
            </div>
          </template>
        </div>
      </div>
    </Teleport>
  </main>
</template>

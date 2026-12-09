<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AdminSkeleton from '../../components/admin/AdminSkeleton.vue'
import AdminTableSkeleton from '../../components/admin/AdminTableSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { STATUS_META, formatDate, formatDateTime, formatWan } from '../../utils/admin'

const router = useRouter()
const PAGE_SIZE = 10
const state = reactive({
  status: 'all',
  categoryId: '',
  keyword: '',
  sort: 'createTime',
  page: 1,
})
const list = ref([])
const total = ref(0)
const categories = ref([])
const allProjects = ref([])
const loading = ref(true)
const kpiLoading = ref(true)
let keywordTimer = null

const pages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

const kpis = computed(() => {
  const all = allProjects.value
  const live = all.filter((item) => item.status === 1)
  const success = all.filter((item) => item.status === 2).length
  const failed = all.filter((item) => item.status === 3).length
  const ended = success + failed
  const soon = live.filter((item) => Number(item.daysLeft) > 0 && Number(item.daysLeft) <= 7).length
  return [
    { label: '全部项目', value: String(all.length), unit: '个', note: `众筹中 ${live.length} · 已结束 ${ended}` },
    {
      label: '众筹中意向认购',
      value: `¥${(live.reduce((sum, item) => sum + Number(item.intentAmount || 0), 0) / 10000).toFixed(1)}`,
      unit: '万',
      note: `覆盖 ${live.reduce((sum, item) => sum + Number(item.supporterCount || 0), 0)} 人次`,
    },
    {
      label: '筹款成功率',
      value: ended ? String(Math.round((success / ended) * 100)) : '—',
      unit: '%',
      note: `成功 ${success} · 失败 ${failed}`,
    },
    {
      label: '7 天内截止',
      value: String(soon),
      unit: '个',
      note: soon ? '需要提醒发起人跟进' : '暂无临近截止项目',
    },
  ]
})

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/admin/projects', {
      params: {
        status: state.status === 'all' ? undefined : state.status,
        categoryId: state.categoryId || undefined,
        keyword: state.keyword.trim() || undefined,
        sort: state.sort,
        pageNum: state.page,
        pageSize: PAGE_SIZE,
      },
    })
    list.value = data.data.list
    total.value = data.data.total
  } catch (err) {
    toast(err.response?.data?.message || '项目列表加载失败', 'danger')
  } finally {
    loading.value = false
  }
}

async function loadAll() {
  kpiLoading.value = true
  try {
    const { data } = await api.get('/admin/projects', { params: { pageNum: 1, pageSize: 100 } })
    allProjects.value = data.data.list || []
  } catch {
    allProjects.value = []
  } finally {
    kpiLoading.value = false
  }
}

async function loadCategories() {
  try {
    const { data } = await api.get('/admin/categories')
    categories.value = data.data.list || []
  } catch {
    categories.value = []
  }
}

function setStatus(value) {
  state.status = value
  state.page = 1
  load()
}

function onKeywordInput() {
  window.clearTimeout(keywordTimer)
  keywordTimer = window.setTimeout(() => {
    state.page = 1
    load()
  }, 250)
}

function reset() {
  Object.assign(state, { status: 'all', categoryId: '', keyword: '', sort: 'createTime', page: 1 })
  load()
}

function toggleSort() {
  state.sort = state.sort === 'createTime' ? 'deadline' : 'createTime'
  state.page = 1
  load()
}

function changePage(page) {
  if (page < 1 || page > pages.value) return
  state.page = page
  load()
}

function open(item) {
  router.push(`/projects/${item.projectId}`)
}

function rateWidth(item) {
  return Math.min(100, Math.max(0, Number(item.successRate || 0)))
}

function rateFill(item) {
  if (item.status === 2) return 'is-done'
  if (item.status === 3) return 'is-fail'
  return ''
}

function formatMinute(value) {
  const text = formatDateTime(value)
  return text === '—' ? text : text.slice(0, 16)
}

onMounted(() => {
  load()
  loadAll()
  loadCategories()
})
</script>

<template>
  <main class="a-content">
    <div class="a-pagehead">
      <div>
        <h1 class="a-pagehead__title">项目管理</h1>
        <p class="a-pagehead__trail"><router-link to="/workbench">工作台</router-link> / 全部项目</p>
      </div>
      <div class="a-pagehead__actions">
        <span class="a-count">全平台项目与融资进度</span>
      </div>
    </div>

    <AdminSkeleton v-if="kpiLoading" variant="kpis" />

    <div v-else class="a-grid">
      <article v-for="item in kpis" :key="item.label" class="a-kpi a-col-3">
        <p class="a-kpi__label">{{ item.label }}</p>
        <p class="a-kpi__value">{{ item.value }}<small>{{ item.unit }}</small></p>
        <p class="a-kpi__note">{{ item.note }}</p>
      </article>
    </div>

    <div class="a-filters a-section-gap">
      <div class="a-segmented" role="group" aria-label="项目状态">
        <button :class="{ 'is-active': state.status === 'all' }" @click="setStatus('all')">全部</button>
        <button v-for="(meta, value) in STATUS_META" :key="value" :class="{ 'is-active': state.status === Number(value) }" @click="setStatus(Number(value))">
          {{ meta.label }}
        </button>
      </div>
      <select v-model="state.categoryId" class="a-select" @change="state.page = 1; load()">
        <option value="">全部分类</option>
        <option v-for="item in categories" :key="item.categoryId" :value="item.categoryId">{{ item.categoryName }}</option>
      </select>
      <label class="a-searchbox">
        <i class="ph ph-magnifying-glass"></i>
        <input v-model="state.keyword" type="search" placeholder="搜索项目、发起人、编号" @input="onKeywordInput" />
      </label>
      <div class="a-filters__spacer"></div>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="reset">重置</button>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="toggleSort">
        <i class="ph" :class="state.sort === 'createTime' ? 'ph-sort-descending' : 'ph-sort-ascending'"></i>
        {{ state.sort === 'createTime' ? '提交时间：最新在前' : '截止时间：最近在前' }}
      </button>
    </div>

    <div class="a-section-gap">
      <section class="a-card a-card--bordered">
        <div class="a-queue__bar">
          <div>
            <h2 class="a-card__title">全部项目</h2>
            <p class="a-card__meta">共 {{ total }} 个项目 · 包含全部状态</p>
          </div>
        </div>

        <AdminTableSkeleton v-if="loading" :rows="8" :columns="5" actions />

        <table v-else class="a-table a-table--fixed">
          <colgroup>
            <col style="width: 206px" /><col style="width: 76px" /><col style="width: 88px" /><col style="width: 100px" /><col style="width: 88px" /><col style="width: 104px" /><col style="width: 150px" /><col style="width: 104px" /><col style="width: 88px" /><col style="width: 76px" />
          </colgroup>
          <thead>
            <tr><th>项目</th><th>分类</th><th>发起人</th><th style="text-align: right">意向认购</th><th style="text-align: right">目标金额</th><th>完成率</th><th>提交时间</th><th>截止时间</th><th>状态</th><th style="text-align: right">操作</th></tr>
          </thead>
          <tbody>
            <tr v-if="!list.length">
              <td colspan="10">
                <div class="a-empty">
                  <i class="ph ph-folder-open"></i>
                  <p class="a-empty__title">没有符合条件的项目</p>
                  <p class="a-empty__text">换个状态、分类或关键词试试。</p>
                </div>
              </td>
            </tr>
            <tr v-for="item in list" :key="item.projectId" @click="open(item)">
              <td>
                <div class="a-subject">
                  <span class="a-subject__name">{{ item.title }}</span>
                </div>
              </td>
              <td class="is-muted is-nowrap">{{ item.categoryName }}</td>
              <td class="is-muted is-nowrap">{{ item.creatorName }}</td>
              <td class="is-num">¥{{ formatWan(item.intentAmount) }} 万</td>
              <td class="is-num">¥{{ formatWan(item.targetAmount) }} 万</td>
              <td>
                <span
                  class="a-progress"
                  :title="`完成率 ${Math.round(rateWidth(item))}%`"
                  :aria-label="`完成率 ${Math.round(rateWidth(item))}%`"
                  role="img"
                ><span class="a-progress__fill" :class="rateFill(item)" :style="{ width: `${rateWidth(item)}%` }"></span></span>
              </td>
              <td class="is-muted is-nowrap">{{ formatMinute(item.projectCreateTime) }}</td>
              <td class="is-muted is-nowrap">{{ formatDate(item.deadline) }}</td>
              <td><span class="a-badge" :class="STATUS_META[item.status]?.badge">{{ item.statusText }}</span></td>
              <td>
                <div class="a-row-actions" @click.stop>
                  <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="open(item)">查看</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="total > 0" class="a-pagination">
          <span class="a-pagination__info">第 {{ state.page }} / {{ pages }} 页 · 共 {{ total }} 条</span>
          <button type="button" class="a-pagebtn" :disabled="state.page === 1" @click="changePage(state.page - 1)"><i class="ph ph-caret-left"></i></button>
          <button v-for="n in pages" :key="n" type="button" class="a-pagebtn" :class="{ 'is-active': n === state.page }" @click="changePage(n)">{{ n }}</button>
          <button type="button" class="a-pagebtn" :disabled="state.page === pages" @click="changePage(state.page + 1)"><i class="ph ph-caret-right"></i></button>
        </div>
      </section>
    </div>
  </main>
</template>

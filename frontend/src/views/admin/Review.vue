<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AdminTableSkeleton from '../../components/admin/AdminTableSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { REVIEW_META, formatDateTime, formatWan } from '../../utils/admin'

const router = useRouter()
const PAGE_SIZE = 8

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
const counts = reactive({ pending: 0, passed: 0, rejected: 0 })
const loading = ref(true)
let keywordTimer = null

const pages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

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
    toast(err.response?.data?.message || '审核列表加载失败', 'danger')
  } finally {
    loading.value = false
  }
}

async function loadCounts() {
  try {
    const [pending, passed, rejected] = await Promise.all([
      api.get('/admin/projects', { params: { status: 0, pageNum: 1, pageSize: 1 } }),
      api.get('/admin/projects', { params: { status: 1, pageNum: 1, pageSize: 1 } }),
      api.get('/admin/projects', { params: { status: 4, pageNum: 1, pageSize: 1 } }),
    ])
    counts.pending = pending.data.data.total
    counts.passed = passed.data.data.total
    counts.rejected = rejected.data.data.total
  } catch {
    /* keep zero counts */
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
  router.push(`/review/${item.projectId}`)
}

onMounted(() => {
  load()
  loadCounts()
  loadCategories()
})
</script>

<template>
  <main class="a-content">
    <div class="a-pagehead">
      <div>
        <h1 class="a-pagehead__title">项目审核</h1>
        <p class="a-pagehead__trail"><router-link to="/workbench">工作台</router-link> / 审核列表</p>
      </div>
      <div class="a-pagehead__actions">
        <span class="a-count">待审核 {{ counts.pending }} · 已通过 {{ counts.passed }} · 已驳回 {{ counts.rejected }}</span>
      </div>
    </div>

    <div class="a-filters">
      <div class="a-segmented" role="group" aria-label="审核状态">
        <button :class="{ 'is-active': state.status === 'all' }" @click="setStatus('all')">全部</button>
        <button :class="{ 'is-active': state.status === 0 }" @click="setStatus(0)">待审核</button>
        <button :class="{ 'is-active': state.status === 1 }" @click="setStatus(1)">已通过</button>
        <button :class="{ 'is-active': state.status === 4 }" @click="setStatus(4)">已驳回</button>
      </div>
      <select v-model="state.categoryId" class="a-select" @change="state.page = 1; load()">
        <option value="">全部分类</option>
        <option v-for="item in categories" :key="item.categoryId" :value="item.categoryId">{{ item.categoryName }}</option>
      </select>
      <label class="a-searchbox">
        <i class="ph ph-magnifying-glass"></i>
        <input v-model="state.keyword" type="search" placeholder="搜索项目、发起人" @input="onKeywordInput" />
      </label>
      <div class="a-filters__spacer"></div>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="reset">重置</button>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="toggleSort">
        <i class="ph" :class="state.sort === 'createTime' ? 'ph-sort-descending' : 'ph-sort-ascending'"></i>
        {{ state.sort === 'createTime' ? '提交时间' : '截止时间' }}
      </button>
    </div>

    <div class="a-section-gap">
      <section class="a-card a-card--bordered">
        <div class="a-queue__bar">
          <div>
            <h2 class="a-card__title">审核列表</h2>
            <p class="a-card__meta">按提交时间排列 · 待审核项目优先处理</p>
          </div>
          <span class="a-count">共 {{ total }} 条</span>
        </div>

        <AdminTableSkeleton v-if="loading" :rows="7" :columns="5" actions />

        <table v-else class="a-table">
          <colgroup>
            <col /><col style="width: 88px" /><col style="width: 120px" /><col style="width: 112px" /><col style="width: 160px" /><col style="width: 104px" /><col style="width: 104px" />
          </colgroup>
          <thead>
            <tr><th>项目</th><th>分类</th><th>发起人</th><th style="text-align: right">目标金额</th><th>提交时间</th><th>状态</th><th style="text-align: right">操作</th></tr>
          </thead>
          <tbody>
            <tr v-if="!list.length">
              <td colspan="7">
                <div class="a-empty">
                  <i class="ph ph-magnifying-glass"></i>
                  <p class="a-empty__title">没有符合条件的项目</p>
                  <p class="a-empty__text">换个状态或关键词试试，也可以重置筛选条件。</p>
                  <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="reset">重置筛选</button>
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
              <td class="is-num">¥{{ formatWan(item.targetAmount) }} 万</td>
              <td class="is-muted is-nowrap">{{ formatDateTime(item.projectCreateTime) }}</td>
              <td><span class="a-badge" :class="REVIEW_META[item.status]?.badge">{{ REVIEW_META[item.status]?.label || item.statusText }}</span></td>
              <td>
                <div class="a-row-actions" @click.stop>
                  <button type="button" class="a-btn a-btn--sm" :class="item.status === 0 ? 'a-btn--primary' : 'a-btn--ghost'" @click="open(item)">
                    {{ item.status === 0 ? '审核' : '查看' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-if="total > 0" class="a-pagination">
          <span class="a-pagination__info">第 {{ state.page }} / {{ pages }} 页 · 共 {{ total }} 条</span>
          <button type="button" class="a-pagebtn" :disabled="state.page === 1" @click="changePage(state.page - 1)"><i class="ph ph-caret-left"></i></button>
          <button
            v-for="n in pages"
            :key="n"
            type="button"
            class="a-pagebtn"
            :class="{ 'is-active': n === state.page }"
            @click="changePage(n)"
          >{{ n }}</button>
          <button type="button" class="a-pagebtn" :disabled="state.page === pages" @click="changePage(state.page + 1)"><i class="ph ph-caret-right"></i></button>
        </div>
      </section>
    </div>
  </main>
</template>

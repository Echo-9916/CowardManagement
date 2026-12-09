<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import api from '../../api'
import {
  assetUrl,
  categories,
  categoryNames,
  deadlineLabel,
  filterDefinitions,
  formatWan,
  statusMeta,
} from '../../content/home'

const PAGE_SIZE = 12
const PAGE_COLUMNS = 4
const MIN_SLOTS = PAGE_COLUMNS * 2

const state = reactive({
  category: '全部',
  time: 'all',
  amount: 'all',
  rate: 'all',
  keyword: '',
  page: 1,
})

const projects = ref([])
const total = ref(0)
const initialLoading = ref(true)
const refreshing = ref(false)
const hasLoadedOnce = ref(false)
const openFilter = ref(null)

let keywordTimer = null

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const fillers = computed(() =>
  total.value <= PAGE_COLUMNS ? Math.max(0, MIN_SLOTS - projects.value.length) : 0,
)

function selectedLabel(filter) {
  return filter.options.find((option) => option.value === state[filter.key])?.label ?? filter.options[0].label
}

function buildParams() {
  const params = {
    keyword: state.keyword.trim() || undefined,
    pageNum: state.page,
    pageSize: PAGE_SIZE,
  }

  const category = categories.find((item) => item.name === state.category)
  if (category) params.categoryId = category.id
  if (state.time !== 'all') params.createdWithinDays = Number(state.time)

  if (state.amount === 'lt10') {
    params.maxAmount = 99999.99
  } else if (state.amount === '10to30') {
    params.minAmount = 100000
    params.maxAmount = 300000
  } else if (state.amount === 'gt30') {
    params.minAmount = 300000.01
  }

  if (state.rate === 'lt50') {
    params.maxSuccessRate = 49.99
  } else if (state.rate === '50to100') {
    params.minSuccessRate = 50
    params.maxSuccessRate = 99.99
  } else if (state.rate === 'gte100') {
    params.minSuccessRate = 100
  }

  return params
}

async function loadProjects() {
  const first = !hasLoadedOnce.value
  if (first) initialLoading.value = true
  else refreshing.value = true

  const requestedPage = state.page

  try {
    const { data } = await api.get('/projects', { params: buildParams() })
    const payload = data.data
    const maxPage = Math.max(1, Math.ceil(payload.total / PAGE_SIZE))
    if (state.page > maxPage) {
      state.page = maxPage
      if (state.page !== requestedPage) {
        await loadProjects()
        return
      }
    }

    projects.value = payload.list
    total.value = payload.total
    hasLoadedOnce.value = true
  } catch {
    if (first) {
      projects.value = []
      total.value = 0
    }
  } finally {
    initialLoading.value = false
    refreshing.value = false
  }
}

function selectCategory(name) {
  state.category = name
  state.page = 1
  loadProjects()
}

function toggleFilter(key) {
  openFilter.value = openFilter.value === key ? null : key
}

function selectFilter(key, value) {
  state[key] = value
  state.page = 1
  openFilter.value = null
  loadProjects()
}

function onKeywordInput() {
  window.clearTimeout(keywordTimer)
  keywordTimer = window.setTimeout(() => {
    state.page = 1
    loadProjects()
  }, 250)
}

function searchNow() {
  window.clearTimeout(keywordTimer)
  state.page = 1
  loadProjects()
}

function resetFilters() {
  Object.assign(state, {
    category: '全部',
    time: 'all',
    amount: 'all',
    rate: 'all',
    keyword: '',
    page: 1,
  })
  openFilter.value = null
  loadProjects()
}

function changePage(delta) {
  const next = Math.min(Math.max(1, state.page + delta), totalPages.value)
  if (next === state.page) return
  state.page = next
  loadProjects()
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
  loadProjects()
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.clearTimeout(keywordTimer)
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <section id="hall" class="mx-auto max-w-[1440px] scroll-mt-24 px-4 py-14 md:px-10 md:py-20">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7">
      <div>
        <h2 class="text-section font-semibold leading-[1.1] tracking-tightest">项目大厅</h2>
        <p class="mt-2 text-body text-foreground-600">按分类、发布时间、众筹额度与成功率组合查询</p>
      </div>
      <span class="text-body text-foreground-500">共 <b id="project-count" class="text-foreground-950 font-semibold">{{ total }}</b> 个项目</span>
    </div>

    <div class="lg-glass lg-sheen relative rounded-lg p-4 md:p-6">
      <div id="category-filters" class="flex flex-wrap items-center gap-2">
        <button
          v-for="name in categoryNames"
          :key="name"
          type="button"
          :data-category="name"
          class="cursor-pointer whitespace-nowrap rounded-pill px-4 py-1.5 text-body transition-all duration-300"
          :class="name === state.category ? 'bg-primary-500 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]' : 'lg-lens text-foreground-700 hover:text-foreground-950'"
          @click="selectCategory(name)"
        >{{ name }}</button>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div class="relative min-w-0 lg:col-span-2">
          <i class="ri-search-line absolute left-4 top-1/2 -translate-y-1/2 text-body text-foreground-500"></i>
          <input
            id="project-search"
            v-model="state.keyword"
            autocomplete="off"
            placeholder="搜索项目名称"
            class="lg-lens w-full box-border rounded-pill py-2.5 pl-10 pr-4 text-body text-foreground-950 outline-none transition-colors placeholder:text-foreground-500 focus:border-primary-300 focus:bg-background-50/80"
            @input="onKeywordInput"
            @keyup.enter="searchNow"
          />
        </div>

        <div
          v-for="filter in filterDefinitions"
          :key="filter.key"
          class="relative min-w-0"
          :data-filter-container="filter.key"
        >
          <button
            type="button"
            aria-haspopup="listbox"
            :aria-expanded="openFilter === filter.key"
            :data-filter-toggle="filter.key"
            class="lg-lens flex w-full cursor-pointer items-center justify-between gap-2 rounded-pill px-4 py-2.5 text-left transition-colors duration-300"
            :class="openFilter === filter.key ? 'border-primary-300 bg-background-50/85' : 'hover:bg-background-50/70'"
            @click.stop="toggleFilter(filter.key)"
          >
            <span class="flex min-w-0 items-baseline gap-1.5">
              <span class="whitespace-nowrap text-caption text-foreground-500">{{ filter.label }}</span>
              <span class="truncate text-body font-medium text-foreground-950">{{ selectedLabel(filter) }}</span>
            </span>
            <i
              class="ri-arrow-down-s-line shrink-0 text-body text-foreground-500 transition-transform duration-300"
              :class="{ 'rotate-180': openFilter === filter.key }"
            ></i>
          </button>

          <div
            v-if="openFilter === filter.key"
            role="listbox"
            class="lg-glass-strong anim-drop absolute left-0 top-[calc(100%+6px)] z-40 w-max min-w-full overflow-hidden rounded-md p-1"
          >
            <button
              v-for="option in filter.options"
              :key="option.value"
              type="button"
              role="option"
              :aria-selected="state[filter.key] === option.value"
              :data-filter-option="option.value"
              class="flex w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-sm px-3 py-2 text-body transition-colors duration-200"
              :class="state[filter.key] === option.value ? 'bg-background-200/70 font-medium text-foreground-950' : 'text-foreground-700 hover:bg-background-100/80'"
              @click.stop="selectFilter(filter.key, option.value)"
            >
              {{ option.label }}
              <i class="ri-check-line text-body text-primary-500" :class="{ invisible: state[filter.key] !== option.value }"></i>
            </button>
          </div>
        </div>
      </div>

      <div class="mt-3 flex justify-end">
        <button id="reset-filters" type="button" class="flex cursor-pointer items-center gap-1 whitespace-nowrap text-caption text-foreground-500 transition-colors hover:text-primary-500" @click="resetFilters">
          <i class="ri-refresh-line"></i>重置筛选
        </button>
      </div>
    </div>

    <div id="query-progress" class="query-progress" :hidden="!refreshing" aria-hidden="true"><span></span></div>

    <div v-if="initialLoading" class="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true">
      <div v-for="n in 8" :key="n" class="sk-card" aria-hidden="true">
        <div class="sk-block sk-cover"></div>
        <div class="sk-body">
          <div class="sk-line" style="width:34%"></div>
          <div class="sk-line sk-line-lg" style="width:76%"></div>
          <div class="sk-line" style="width:94%"></div>
          <div class="sk-line" style="width:62%"></div>
          <div class="sk-bar"></div>
          <div class="sk-foot">
            <div class="sk-line" style="width:22%"></div>
            <div class="sk-line" style="width:30%"></div>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="projects.length === 0" class="mt-10 py-20 text-center text-body text-foreground-500">
      <i class="ri-search-eye-line text-heading text-foreground-400"></i>
      <p class="mt-3">没有符合条件的项目，试试调整筛选条件</p>
    </div>

    <div v-else id="project-grid" class="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="(project, index) in projects"
        :key="project.projectId"
        class="anim-fade-up"
        :style="{ animationDelay: `${index * 55}ms` }"
      >
        <router-link
          class="lg-sheen group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-lg border border-background-300 bg-background-50 transition-all duration-500 hover:-translate-y-1 hover:border-foreground-400"
          :to="`/project/${project.projectId}`"
        >
          <div class="w-full h-44 overflow-hidden relative bg-background-200">
            <img
              :alt="project.title"
              :title="project.title"
              class="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
              :src="assetUrl(project.coverUrl)"
            />
            <span class="absolute top-3 left-3 px-2.5 py-1 rounded-pill text-caption tracking-tight" :class="statusMeta(project.status).className">{{ statusMeta(project.status).label }}</span>
          </div>
          <div class="flex flex-col flex-1 p-6">
            <span class="text-caption tracking-tight text-foreground-500">{{ project.categoryName }}</span>
            <h3 class="mt-1.5 line-clamp-1 text-lead font-semibold leading-snug">{{ project.title }}</h3>
            <p class="project-card-summary mt-2 text-body leading-[1.47] text-foreground-600">{{ project.summary }}</p>
            <div class="project-card-bottom">
              <div class="project-card-progress overflow-hidden rounded-pill bg-background-200" data-card-progress>
                <div class="h-full rounded-pill bg-primary-500" :style="{ width: `${Math.min(100, Math.round(project.successRate || 0))}%` }"></div>
              </div>
              <div class="mt-3 flex items-end justify-between gap-3">
                <span class="text-subhead font-semibold leading-none text-foreground-950" data-card-rate>{{ Math.round(project.successRate || 0) }}%</span>
                <span class="whitespace-nowrap text-caption text-foreground-500" data-card-amount>¥ {{ formatWan(project.intentAmount) }} / {{ formatWan(project.targetAmount) }}</span>
              </div>
              <div class="mt-4 flex items-center justify-between gap-3 text-caption text-foreground-500">
                <span>{{ project.supporterCount }} 人已认购</span>
                <span>{{ deadlineLabel(project) }}</span>
              </div>
              <div class="mt-4 flex items-center justify-end" data-card-action>
                <span class="inline-flex items-center gap-1 text-body text-primary-500 group-hover:underline">查看项目 <i class="ri-arrow-right-s-line"></i></span>
              </div>
            </div>
          </div>
        </router-link>
      </div>

      <div
        v-for="n in fillers"
        :key="`placeholder-${n}`"
        class="anim-fade-up"
        :style="{ animationDelay: `${(projects.length + n - 1) * 55}ms` }"
      >
        <div class="placeholder-card flex h-full flex-col items-center justify-center gap-2 rounded-lg px-6 text-center">
          <i class="ri-seedling-line placeholder-card-icon text-heading"></i>
          <p class="text-body font-medium text-foreground-500">敬请期待</p>
          <p class="text-caption text-foreground-400">更多优质项目正在入驻</p>
        </div>
      </div>
    </div>

    <div v-if="!initialLoading && projects.length > 0" id="project-pagination" class="mt-8 flex flex-wrap items-center justify-end gap-3">
      <button type="button" class="page-btn" :disabled="state.page <= 1" @click="changePage(-1)">
        <i class="ri-arrow-left-s-line"></i>
        <span>上一页</span>
      </button>
      <span class="text-body whitespace-nowrap text-foreground-500">第 <b class="text-foreground-950">{{ state.page }}</b> / {{ totalPages }} 页</span>
      <button type="button" class="page-btn" :disabled="state.page >= totalPages" @click="changePage(1)">
        <span>下一页</span>
        <i class="ri-arrow-right-s-line"></i>
      </button>
    </div>
  </section>
</template>

<style scoped>
.project-card-summary {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>

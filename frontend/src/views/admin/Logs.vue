<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import AdminTableSkeleton from '../../components/admin/AdminTableSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { formatDateTime } from '../../utils/admin'

const PAGE_SIZE = 10
const state = reactive({
  module: '',
  operationTypr: '',
  outcome: '',
  range: '',
  keyword: '',
  page: 1,
})
const logs = ref([])
const total = ref(0)
const loading = ref(true)
let keywordTimer = null

const modules = ['项目审核', '项目管理', '分类管理', '用户管理']
const types = ['审核通过', '审核驳回', '状态变更', '新增分类', '修改分类', '删除分类']
const pages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/admin/logs', {
      params: {
        module: state.module || undefined,
        operationTypr: state.operationTypr || undefined,
        outcome: state.outcome || undefined,
        range: state.range || undefined,
        keyword: state.keyword.trim() || undefined,
        pageNum: state.page,
        pageSize: PAGE_SIZE,
      },
    })
    logs.value = data.data.list
    total.value = data.data.total
  } catch (err) {
    toast(err.response?.data?.message || '日志加载失败', 'danger')
  } finally {
    loading.value = false
  }
}

function onKeywordInput() {
  window.clearTimeout(keywordTimer)
  keywordTimer = window.setTimeout(() => {
    state.page = 1
    load()
  }, 250)
}

function reset() {
  Object.assign(state, { module: '', operationTypr: '', outcome: '', range: '', keyword: '', page: 1 })
  load()
}

function changePage(page) {
  if (page < 1 || page > pages.value) return
  state.page = page
  load()
}

onMounted(load)
</script>

<template>
  <main class="a-content">
    <div class="a-pagehead">
      <div>
        <h1 class="a-pagehead__title">操作日志</h1>
        <p class="a-pagehead__trail"><router-link to="/workbench">工作台</router-link> / 操作记录</p>
      </div>
      <div class="a-pagehead__actions">
        <span class="a-count">共 {{ total }} 条</span>
      </div>
    </div>

    <div class="a-filters">
      <select v-model="state.module" class="a-select" @change="state.page = 1; load()">
        <option value="">全部模块</option>
        <option v-for="item in modules" :key="item" :value="item">{{ item }}</option>
      </select>
      <select v-model="state.operationTypr" class="a-select" @change="state.page = 1; load()">
        <option value="">全部类型</option>
        <option v-for="item in types" :key="item" :value="item">{{ item }}</option>
      </select>
      <select v-model="state.outcome" class="a-select" @change="state.page = 1; load()">
        <option value="">全部结果</option>
        <option value="SUCCESS">成功</option>
        <option value="FAIL">失败</option>
      </select>
      <select v-model="state.range" class="a-select" @change="state.page = 1; load()">
        <option value="">全部时间</option>
        <option value="7">近 7 天</option>
        <option value="30">近 30 天</option>
        <option value="90">近 90 天</option>
      </select>
      <label class="a-searchbox">
        <i class="ph ph-magnifying-glass"></i>
        <input v-model="state.keyword" type="search" placeholder="搜索类型、结果、时间" @input="onKeywordInput" />
      </label>
      <div class="a-filters__spacer"></div>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="reset">重置</button>
    </div>

    <div class="a-section-gap">
      <section class="a-card a-card--bordered">
        <div class="a-queue__bar">
          <div>
            <h2 class="a-card__title">操作记录</h2>
            <p class="a-card__meta">默认按操作时间倒序，展示后台关键业务操作</p>
          </div>
        </div>

        <AdminTableSkeleton v-if="loading" :rows="8" :columns="5" />

        <table v-else class="a-table a-table--fixed a-table--left-last">
          <colgroup><col style="width: 180px" /><col style="width: 140px" /><col style="width: 180px" /><col style="width: 180px" /><col /></colgroup>
          <thead><tr><th>操作时间</th><th>所属模块</th><th>被操作者</th><th>操作类型</th><th>操作结果</th></tr></thead>
          <tbody>
            <tr v-if="!logs.length">
              <td colspan="5">
                <div class="a-empty">
                  <i class="ph ph-clock-counter-clockwise"></i>
                  <p class="a-empty__title">没有符合条件的操作记录</p>
                  <p class="a-empty__text">换一个模块、类型或时间范围试试。</p>
                </div>
              </td>
            </tr>
            <tr v-for="log in logs" :key="log.logId">
              <td class="is-muted is-nowrap">{{ formatDateTime(log.opertationTime) }}</td>
              <td class="is-nowrap">{{ log.module }}</td>
              <td class="is-nowrap">
                <span>{{ log.bearTitle || '—' }}</span>
                <span v-if="log.bearId" class="is-muted" style="margin-left: 8px">#{{ log.bearId }}</span>
              </td>
              <td class="is-nowrap">{{ log.operationTypr }}</td>
              <td>
                <span class="a-badge" :class="log.outcome === 'SUCCESS' ? 'a-badge--success' : 'a-badge--danger'">
                  {{ log.outcome === 'SUCCESS' ? '成功' : '失败' }}
                </span>
                <span class="a-log-detail">{{ log.detail }}</span>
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

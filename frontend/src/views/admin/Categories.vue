<script setup>
import { onMounted, reactive, ref } from 'vue'
import AdminTableSkeleton from '../../components/admin/AdminTableSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { formatDateTime } from '../../utils/admin'

const state = reactive({ usage: 'all', keyword: '', sort: 'countDesc' })
const categories = ref([])
const loading = ref(true)
const modal = ref(null)
const formName = ref('')
const formError = ref('')
const submitting = ref(false)
let keywordTimer = null

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/admin/categories', {
      params: {
        usage: state.usage,
        keyword: state.keyword.trim() || undefined,
        sort: state.sort,
      },
    })
    categories.value = data.data.list
  } catch (err) {
    toast(err.response?.data?.message || '分类加载失败', 'danger')
  } finally {
    loading.value = false
  }
}

function onKeywordInput() {
  window.clearTimeout(keywordTimer)
  keywordTimer = window.setTimeout(load, 250)
}

function reset() {
  Object.assign(state, { usage: 'all', keyword: '', sort: 'countDesc' })
  load()
}

function toggleSort() {
  state.sort = state.sort === 'countDesc' ? 'countAsc' : 'countDesc'
  load()
}

function openCreate() {
  formName.value = ''
  formError.value = ''
  modal.value = { type: 'form', mode: 'create' }
}

function openEdit(item) {
  if (!item.editable) {
    toast('该分类下还有关联项目，不能改名', 'info')
    return
  }
  formName.value = item.categoryName
  formError.value = ''
  modal.value = { type: 'form', mode: 'edit', item }
}

function openDelete(item) {
  if (!item.deletable) {
    toast('该分类下还有关联项目，无法删除', 'info')
    return
  }
  modal.value = { type: 'delete', item }
}

async function submitForm() {
  if (submitting.value) return
  const name = formName.value.trim()
  if (!name) {
    formError.value = '分类名称不能为空'
    return
  }
  submitting.value = true
  formError.value = ''
  try {
    if (modal.value.mode === 'create') {
      await api.post('/admin/categories', { categoryName: name })
      toast('分类已创建', 'success')
    } else {
      await api.put(`/admin/categories/${modal.value.item.categoryId}`, { categoryName: name })
      toast('分类已保存', 'success')
    }
    modal.value = null
    await load()
  } catch (err) {
    formError.value = err.response?.data?.message || '保存失败'
  } finally {
    submitting.value = false
  }
}

async function confirmDelete() {
  if (submitting.value) return
  submitting.value = true
  try {
    await api.delete(`/admin/categories/${modal.value.item.categoryId}`)
    toast('分类已删除', 'success')
    modal.value = null
    await load()
  } catch (err) {
    toast(err.response?.data?.message || '删除失败', 'danger')
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>

<template>
  <main class="a-content">
    <div class="a-pagehead">
      <div>
        <h1 class="a-pagehead__title">分类管理</h1>
        <p class="a-pagehead__trail"><router-link to="/workbench">工作台</router-link> / 项目分类</p>
      </div>
      <div class="a-pagehead__actions">
        <button type="button" class="a-btn a-btn--primary" @click="openCreate"><i class="ph ph-plus"></i>新增分类</button>
      </div>
    </div>

    <div class="a-filters">
      <select v-model="state.usage" class="a-select" @change="load()">
        <option value="all">全部引用情况</option>
        <option value="used">有引用项目</option>
        <option value="empty">暂无引用</option>
      </select>
      <label class="a-searchbox">
        <i class="ph ph-magnifying-glass"></i>
        <input v-model="state.keyword" type="search" placeholder="搜索分类名称" @input="onKeywordInput" />
      </label>
      <div class="a-filters__spacer"></div>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="reset">重置</button>
      <button type="button" class="a-btn a-btn--ghost a-btn--sm" @click="toggleSort">
        <i class="ph" :class="state.sort === 'countDesc' ? 'ph-sort-descending' : 'ph-sort-ascending'"></i>
        引用数：{{ state.sort === 'countDesc' ? '从多到少' : '从少到多' }}
      </button>
    </div>

    <div class="a-section-gap">
      <section class="a-card a-card--bordered">
        <div class="a-queue__bar">
          <div>
            <h2 class="a-card__title">项目分类</h2>
            <p class="a-card__meta">有关联项目的分类不能改名或删除，需先调整这些项目的分类</p>
          </div>
          <span class="a-count">共 {{ categories.length }} 个分类</span>
        </div>

        <AdminTableSkeleton v-if="loading" :rows="6" :columns="4" actions />

        <table v-else class="a-table a-table--fixed a-table--left-last">
          <colgroup>
            <col style="width: 280px" /><col style="width: 190px" /><col style="width: 200px" /><col style="width: 210px" /><col style="width: 200px" />
          </colgroup>
          <thead>
            <tr><th>分类名称</th><th>关联项目</th><th>创建时间</th><th>更新时间</th><th style="text-align: right">操作</th></tr>
          </thead>
          <tbody>
            <tr v-if="!categories.length">
              <td colspan="5">
                <div class="a-empty">
                  <i class="ph ph-tag"></i>
                  <p class="a-empty__title">没有符合条件的分类</p>
                  <p class="a-empty__text">换个关键词或引用情况试试。</p>
                </div>
              </td>
            </tr>
            <tr v-for="item in categories" :key="item.categoryId">
              <td><span class="a-cat-name">{{ item.categoryName }}</span></td>
              <td><span class="a-cat-count" :class="{ 'is-empty': !item.projectCount }">{{ item.projectCount }}</span></td>
              <td class="is-muted is-nowrap">{{ formatDateTime(item.createTime) }}</td>
              <td class="is-muted is-nowrap">{{ formatDateTime(item.updateTime) }}</td>
              <td>
                <div class="a-row-actions">
                  <button type="button" class="a-btn a-btn--ghost a-btn--sm" :disabled="!item.editable" @click="openEdit(item)">编辑</button>
                  <button type="button" class="a-btn a-btn--danger a-btn--sm" :disabled="!item.deletable" @click="openDelete(item)">删除</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>

    <Teleport to="body">
      <div v-if="modal" class="a-modal">
        <div class="a-modal__overlay" @click="modal = null"></div>
        <div class="a-modal__card" role="dialog" aria-modal="true">
          <template v-if="modal.type === 'form'">
            <h2 class="a-modal__title">{{ modal.mode === 'create' ? '新增分类' : '编辑分类' }}</h2>
            <p class="a-modal__text">分类名称不能为空，且不能与已有分类重名。</p>
            <div class="a-field">
              <label class="a-field__label">分类名称</label>
              <input v-model="formName" class="a-input" maxlength="25" placeholder="例如：教育" @keyup.enter="submitForm" />
              <span v-if="formError" class="a-field__hint" style="color: #b42318">{{ formError }}</span>
            </div>
            <div class="a-modal__actions">
              <button type="button" class="a-btn a-btn--ghost" @click="modal = null">取消</button>
              <button type="button" class="a-btn a-btn--primary" :disabled="submitting" @click="submitForm">
                {{ submitting ? '保存中…' : '确认保存' }}
              </button>
            </div>
          </template>
          <template v-else>
            <h2 class="a-modal__title">删除分类</h2>
            <p class="a-modal__text">确认删除「{{ modal.item.categoryName }}」？删除后不可恢复。</p>
            <div class="a-modal__actions">
              <button type="button" class="a-btn a-btn--ghost" @click="modal = null">取消</button>
              <button type="button" class="a-btn a-btn--danger" :disabled="submitting" @click="confirmDelete">确认删除</button>
            </div>
          </template>
        </div>
      </div>
    </Teleport>
  </main>
</template>

<script setup>
import { onMounted, provide, ref } from 'vue'
import api from './api'
import AdminShell from './components/admin/AdminShell.vue'
import ToastHost from './components/admin/ToastHost.vue'

const user = ref(null)
const loading = ref(true)
const pendingCount = ref(0)

async function loadMe() {
  try {
    const { data } = await api.get('/auth/me')
    if (data.data?.role === 1) {
      user.value = data.data
      loading.value = false
      refreshPending()
      return
    }
  } catch {
    /* 未登录或会话失效 */
  }
  window.location.replace('/')
}

async function refreshPending() {
  try {
    const { data } = await api.get('/admin/workbench/overview')
    pendingCount.value = data.data?.kpi?.pendingCount || 0
  } catch {
    pendingCount.value = 0
  }
}

async function logout() {
  try {
    await api.post('/auth/logout')
  } catch {
    /* 即使会话已失效也继续返回 C 端 */
  } finally {
    window.location.replace('/')
  }
}

provide('refreshPending', refreshPending)
provide('pendingCount', pendingCount)

onMounted(loadMe)
</script>

<template>
  <div v-if="loading" class="admin-loading">正在验证管理员身份…</div>
  <AdminShell v-else-if="user" :user="user" :pending-count="pendingCount" @logout="logout">
    <router-view />
  </AdminShell>
  <ToastHost />
</template>

<style scoped>
.admin-loading {
  min-height: 100vh;
  display: grid;
  place-items: center;
  color: #626c70;
  font-size: 14px;
}
</style>

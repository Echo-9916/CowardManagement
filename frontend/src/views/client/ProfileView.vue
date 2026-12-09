<script setup>
import { computed, inject, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api from '../../api'
import { assetUrl, deadlineLabel, formatWan, statusMeta } from '../../content/home'

const route = useRoute()
const user = inject('currentUser')
const openAccount = inject('openAccount')
const showToast = inject('showToast')

const activeTab = ref(['orders', 'projects', 'messages'].includes(route.query.tab) ? route.query.tab : 'orders')
const viewMode = ref('list')
const orders = ref([])
const ordersSummary = ref({ contractCount: 0, totalAmount: 0 })
const myProjects = ref([])
const loading = ref(true)

const totalAmount = computed(() => Number(ordersSummary.value.totalAmount || 0))
const joinedText = computed(() => {
  const raw = user?.value?.userCreateTime
  if (!raw) return ''
  const parts = dateTextParts(raw)
  return parts || raw.slice(0, 10)
})
const roleText = computed(() => (user?.value?.role === 1 ? '管理员' : '普通用户'))

const navItems = computed(() => [
  { key: 'orders', label: '我认购的', count: orders.value.length },
  { key: 'projects', label: '我发起的', count: myProjects.value.length },
  { key: 'messages', label: '消息', count: 0 },
])

const orderTotalText = computed(() => money(totalAmount.value))

const projectSummary = computed(() => {
  const live = myProjects.value.filter((item) => item.status === 1).length
  const pending = myProjects.value.filter((item) => item.status === 0).length
  const rejected = myProjects.value.filter((item) => item.status === 4).length
  const parts = [`共 ${myProjects.value.length} 个项目`]
  if (live) parts.push(`众筹中 ${live}`)
  if (pending) parts.push(`审核中 ${pending}`)
  if (rejected) parts.push(`已驳回 ${rejected}`)
  return parts.join(' · ')
})

function dateTextParts(value) {
  if (!value) return ''
  const date = new Date(String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

function money(value) {
  return `¥${Number(value || 0).toLocaleString('zh-CN')}`
}

function badgeClass(item) {
  if (item.status === 4) return 'is-rejected'
  if (item.status === 0) return 'is-pending'
  return 'is-live'
}

function myProjectMeta(item) {
  return `${item.categoryName} · 发起于 ${dateTextParts(item.projectCreateTime)}`
}

function myProjectSubText(item) {
  if (item.status === 0) return '材料已提交，等待管理员审核'
  if (item.status === 4) return '尚未开始募集'
  const rate = Math.min(100, Math.round(Number(item.successRate || 0)))
  return `已完成 ${rate}% · ${item.supporterCount} 人 · ${deadlineLabel(item)}`
}

function myProjectRate(item) {
  if (item.status === 0 || item.status === 4) return 0
  return Math.min(100, Math.round(Number(item.successRate || 0)))
}

async function load() {
  if (!user?.value) return
  loading.value = true
  try {
    const [contractResponse, projectResponse] = await Promise.all([
      api.get('/contracts', { params: { pageNum: 1, pageSize: 100 } }),
      api.get('/my/projects'),
    ])
    orders.value = contractResponse.data.data.list || []
    ordersSummary.value = contractResponse.data.data.summary || { contractCount: 0, totalAmount: 0 }
    myProjects.value = projectResponse.data.data.list || []
  } catch (err) {
    showToast?.(err.response?.data?.message || '个人中心加载失败')
  } finally {
    loading.value = false
  }
}

function setTab(key) {
  activeTab.value = key
}

function showAuthGate() {
  openAccount?.('login')
}

watch(
  () => user?.value,
  (next) => {
    if (next) load()
  },
  { immediate: true },
)

watch(
  () => route.query.tab,
  (tab) => {
    if (['orders', 'projects', 'messages'].includes(tab)) activeTab.value = tab
  },
)
</script>

<template>
  <div class="profile-body">
    <div v-if="!user" class="gate-page mx-auto max-w-[1440px] px-4 md:px-10">
      <div class="gate-card">
        <span class="gate-icon"><i class="ri-lock-2-line"></i></span>
        <h1 class="gate-title">登录后查看个人中心</h1>
        <p class="gate-copy">个人中心里是你签署的认购合同、发起与参与的项目，以及站内消息。</p>
        <p class="gate-note">游客可以浏览项目大厅、查看项目详情与融资统计。</p>
        <button type="button" class="gate-btn" @click="showAuthGate">登录 / 注册</button>
        <router-link class="gate-link" :to="{ path: '/', hash: '#hall' }">先去逛逛项目大厅</router-link>
      </div>
    </div>

    <main v-else class="profile-page mx-auto max-w-[1440px] px-4 md:px-10">
      <section class="profile-head">
        <div class="profile-id">
          <span class="profile-avatar">{{ user.username.slice(0, 1) }}</span>
          <div class="profile-id-text">
            <p class="profile-name">{{ user.username }}</p>
            <p class="profile-meta">{{ user.email }} · {{ roleText }} · 注册于 {{ joinedText }}</p>
          </div>
        </div>
        <div class="profile-stats">
          <div class="profile-stat">
            <span v-if="loading" class="sk-line" style="width: 48px; height: 28px"></span>
            <span v-else>{{ orders.length }}</span>
            <em>已认购合同</em>
          </div>
          <div class="profile-stat">
            <span v-if="loading" class="sk-line" style="width: 88px; height: 28px"></span>
            <span v-else>{{ orderTotalText }}</span>
            <em>累计认购</em>
          </div>
          <div class="profile-stat">
            <span v-if="loading" class="sk-line" style="width: 48px; height: 28px"></span>
            <span v-else>{{ orders.length }}</span>
            <em>参与项目</em>
          </div>
        </div>
      </section>

      <div class="profile-layout">
        <nav class="profile-nav" aria-label="个人中心导航">
          <button
            v-for="item in navItems"
            :key="item.key"
            type="button"
            class="profile-tab"
            :class="{ 'is-active': activeTab === item.key }"
            :data-tab="item.key"
            @click="setTab(item.key)"
          >
            <span>{{ item.label }}</span>
            <span v-if="item.count > 0" class="profile-tab-count">{{ item.count }}</span>
          </button>
        </nav>

        <div class="profile-panels">
          <div v-if="loading" class="profile-panel">
            <div class="panel-head">
              <div>
                <div class="sk-line sk-line-lg" style="width: 96px"></div>
                <div class="sk-line" style="width: 220px; margin-top: 10px"></div>
              </div>
            </div>
            <div class="order-list">
              <div v-for="n in 3" :key="n" class="sk-row" aria-hidden="true">
                <div class="sk-block sk-thumb"></div>
                <div class="sk-row-main">
                  <div class="sk-line sk-line-lg" style="width:46%"></div>
                  <div class="sk-line" style="width:32%"></div>
                </div>
                <div class="sk-line" style="width:64px"></div>
                <div class="sk-line" style="width:72px"></div>
                <div class="sk-line" style="width:96px"></div>
              </div>
            </div>
          </div>

          <div v-else-if="activeTab === 'orders'" class="profile-panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">我认购的</h2>
                <p class="panel-note">共 {{ orders.length }} 份合同 · 合计 {{ orderTotalText }}</p>
              </div>
              <div v-if="orders.length" class="view-toggle" role="group" aria-label="展示方式">
                <button type="button" class="view-toggle-btn" data-view="list" :aria-pressed="viewMode === 'list'" :class="{ 'is-active': viewMode === 'list' }" @click="viewMode = 'list'">
                  <i class="ri-list-check"></i><span>列表</span>
                </button>
                <button type="button" class="view-toggle-btn" data-view="grid" :aria-pressed="viewMode === 'grid'" :class="{ 'is-active': viewMode === 'grid' }" @click="viewMode = 'grid'">
                  <i class="ri-grid-line"></i><span>网格</span>
                </button>
              </div>
            </div>

            <div v-if="!orders.length" class="panel-empty">
              <i class="ri-file-list-3-line panel-empty-icon"></i>
              <p class="panel-empty-title">还没有认购记录</p>
              <p class="panel-empty-note">浏览项目并签署认购协议后，合同会出现在这里。</p>
              <router-link class="panel-empty-cta" :to="{ path: '/', hash: '#hall' }">去项目大厅</router-link>
            </div>

            <div v-else-if="viewMode === 'grid'" class="order-grid">
              <article v-for="order in orders" :key="order.contractId" class="order-card">
                <router-link class="order-card-cover" :to="`/project/${order.projectId}`">
                  <img :src="assetUrl(order.coverUrl)" :alt="order.projectTitle" loading="lazy" />
                </router-link>
                <div class="order-card-body">
                  <router-link class="order-card-title" :to="`/project/${order.projectId}`">{{ order.projectTitle }}</router-link>
                  <p class="order-card-meta">{{ order.contractNo }}</p>
                  <div class="order-card-facts">
                    <span class="order-amount">{{ money(order.supportAmount) }}</span>
                    <span class="order-time">{{ dateTextParts(order.signTime) }}</span>
                  </div>
                  <div class="order-card-actions">
                    <router-link class="order-contract-btn" :to="{ path: `/contract/${order.projectId}`, query: { contractId: order.contractId } }">查看合同</router-link>
                    <router-link class="order-project-link" :to="`/project/${order.projectId}`">项目详情<i class="ri-arrow-right-s-line"></i></router-link>
                  </div>
                </div>
              </article>
            </div>

            <div v-else class="order-list">
              <article v-for="order in orders" :key="order.contractId" class="order-row">
                <router-link class="order-thumb" :to="`/project/${order.projectId}`">
                  <img :src="assetUrl(order.coverUrl)" :alt="order.projectTitle" loading="lazy" />
                </router-link>
                <div class="order-main">
                  <router-link class="order-title" :to="`/project/${order.projectId}`">{{ order.projectTitle }}</router-link>
                  <span class="order-meta">
                    <span class="order-contract">{{ order.contractNo }}</span>
                    <router-link class="order-project-link" :to="`/project/${order.projectId}`">项目详情<i class="ri-arrow-right-s-line"></i></router-link>
                  </span>
                </div>
                <span class="order-amount">{{ money(order.supportAmount) }}</span>
                <router-link class="order-contract-btn" :to="{ path: `/contract/${order.projectId}`, query: { contractId: order.contractId } }">查看合同</router-link>
                <span class="order-time">{{ dateTextParts(order.signTime) }}</span>
              </article>
            </div>
          </div>

          <div v-else-if="activeTab === 'projects'" class="profile-panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">我发起的</h2>
                <p class="panel-note">{{ myProjects.length ? projectSummary : '作为项目发起人，这里会显示你发布的项目。' }}</p>
              </div>
              <router-link v-if="myProjects.length" class="panel-link" to="/publish">发起新项目</router-link>
            </div>

            <div v-if="!myProjects.length" class="panel-empty">
              <i class="ri-seedling-line panel-empty-icon"></i>
              <p class="panel-empty-title">还没有发起项目</p>
              <p class="panel-empty-note">发布第一个众筹项目，开始接受支持者的认购。</p>
              <router-link class="panel-empty-cta" to="/publish">发起我的项目</router-link>
            </div>

            <div v-else class="my-list">
              <article v-for="item in myProjects" :key="item.projectId" class="my-row">
                <span class="my-thumb"><img :src="assetUrl(item.coverUrl)" :alt="item.title" loading="lazy" /></span>
                <div class="my-main">
                  <div class="my-title-line">
                    <span class="my-title">{{ item.title }}</span>
                    <span class="my-badge" :class="badgeClass(item)">{{ statusMeta(item.status).label }}</span>
                  </div>
                  <p class="my-meta">{{ myProjectMeta(item) }}</p>
                  <p v-if="item.status === 4" class="my-reason">
                    <i class="ri-error-warning-line"></i>驳回原因：{{ item.rejectReason }}
                  </p>
                </div>
                <div class="my-facts">
                  <span class="my-amount">¥ {{ formatWan(item.intentAmount) }} <em>/ {{ formatWan(item.targetAmount) }}</em></span>
                  <span class="my-progress"><em :style="{ width: `${myProjectRate(item)}%` }"></em></span>
                  <span class="my-sub">{{ myProjectSubText(item) }}</span>
                </div>
                <router-link v-if="item.status === 4" class="my-action is-primary" :to="{ path: '/publish', query: { id: item.projectId, resubmit: 1 } }">重新提交</router-link>
                <span v-else-if="item.status === 0" class="my-action is-muted">审核中，暂不可编辑</span>
                <router-link v-else class="my-action" :to="`/project/${item.projectId}`">查看项目<i class="ri-arrow-right-s-line"></i></router-link>
              </article>
            </div>
          </div>

          <div v-else class="profile-panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">消息</h2>
                <p class="panel-note">消息功能暂未开放</p>
              </div>
            </div>
            <div class="panel-empty">
              <i class="ri-chat-3-line panel-empty-icon"></i>
              <p class="panel-empty-title">消息功能暂未开放</p>
              <p class="panel-empty-note">站内消息与点对点沟通将在后续版本开放。</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

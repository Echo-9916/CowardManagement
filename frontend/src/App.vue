<script setup>
import { computed, onMounted, provide, ref } from 'vue'
import { useRoute } from 'vue-router'
import api from './api'
import AccountModal from './components/client/AccountModal.vue'
import SiteFooter from './components/client/SiteFooter.vue'
import SiteHeader from './components/client/SiteHeader.vue'

const route = useRoute()
const user = ref(null)
const showFooter = computed(() => route.name !== 'contract')
const accountOpen = ref(false)
const accountMode = ref('login')
const accountEmail = ref('')
const toastMessage = ref('')

let toastTimer = null

async function loadMe() {
  try {
    const { data } = await api.get('/auth/me')
    user.value = data.data
  } catch {
    user.value = null
  }
}

function showToast(message) {
  toastMessage.value = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toastMessage.value = ''
  }, 2200)
}

function openAccount(mode = 'login', email = '') {
  accountMode.value = mode
  accountEmail.value = email
  accountOpen.value = true
}

function handleLoggedIn(nextUser) {
  user.value = nextUser
  accountOpen.value = false
}

async function logout() {
  try {
    await api.post('/auth/logout')
  } finally {
    user.value = null
    showToast('已退出登录')
  }
}

function demo(label) {
  showToast(`${label}将在后续模块接入`)
}

provide('currentUser', user)
provide('openAccount', openAccount)
provide('showToast', showToast)

onMounted(loadMe)
</script>

<template>
  <div id="top" class="relative min-h-screen">
    <div class="lg-ambient" aria-hidden="true"></div>

    <SiteHeader
      :user="user"
      @open-account="openAccount"
      @logout="logout"
      @demo="demo"
    />

    <router-view @demo="demo" />

    <SiteFooter v-if="showFooter" @demo="demo" />

    <AccountModal
      v-if="accountOpen"
      :mode="accountMode"
      :initial-email="accountEmail"
      @close="accountOpen = false"
      @logged-in="handleLoggedIn"
      @toast="showToast"
    />

    <div id="site-toast" class="site-toast" :class="{ 'is-visible': !!toastMessage }" role="status">{{ toastMessage }}</div>
  </div>
</template>

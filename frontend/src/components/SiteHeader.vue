<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'

const props = defineProps({
  user: { type: Object, default: null },
})

const route = useRoute()
const activeKey = computed(() => {
  if (route.name === 'publish') return 'publish'
  if (route.name === 'stats') return 'stats'
  if (route.name === 'profile') return 'me'
  return 'hall'
})

const emit = defineEmits(['open-account', 'logout', 'demo'])

const navState = ref('top')
const menuOpen = ref(false)
const accountRef = ref(null)

function syncNav() {
  navState.value = window.scrollY > 16 ? 'scrolled' : 'top'
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function openAccount() {
  menuOpen.value = false
  emit('open-account', 'login')
}

function demo(label) {
  menuOpen.value = false
  emit('demo', label)
}

function onDocumentClick(event) {
  if (accountRef.value && !accountRef.value.contains(event.target)) {
    menuOpen.value = false
  }
}

onMounted(() => {
  syncNav()
  window.addEventListener('scroll', syncNav, { passive: true })
  document.addEventListener('click', onDocumentClick)
})

onUnmounted(() => {
  window.removeEventListener('scroll', syncNav)
  document.removeEventListener('click', onDocumentClick)
})
</script>

<template>
  <header class="site-header fixed inset-x-0 top-0 z-40 w-full">
    <nav id="main-nav" :data-nav-state="navState" class="site-nav" aria-label="主导航">
      <router-link class="site-nav-logo flex cursor-pointer items-center gap-2" to="/" aria-label="双创众筹首页">
        <span class="site-nav-mark flex h-6 w-6 items-center justify-center text-lead"><i class="ri-seedling-line"></i></span>
        <span class="text-body font-semibold whitespace-nowrap">双创众筹</span>
      </router-link>

      <div class="site-nav-links">
        <router-link
          :aria-current="activeKey === 'hall' ? 'page' : 'false'"
          class="nav-link whitespace-nowrap"
          :class="{ 'is-active': activeKey === 'hall' }"
          :to="{ path: '/', hash: '#hall' }"
        >项目大厅</router-link>
        <router-link
          :aria-current="activeKey === 'publish' ? 'page' : 'false'"
          class="nav-link whitespace-nowrap"
          :class="{ 'is-active': activeKey === 'publish' }"
          to="/publish"
        >发布项目</router-link>
        <router-link
          :aria-current="activeKey === 'stats' ? 'page' : 'false'"
          class="nav-link whitespace-nowrap"
          :class="{ 'is-active': activeKey === 'stats' }"
          to="/stats"
        >融资统计</router-link>
        <router-link
          :aria-current="activeKey === 'me' ? 'page' : 'false'"
          class="nav-link whitespace-nowrap"
          :class="{ 'is-active': activeKey === 'me' }"
          to="/profile"
        >个人中心</router-link>
      </div>

      <div ref="accountRef" class="site-nav-actions">
        <button v-if="!props.user" type="button" class="site-nav-login" data-account-open aria-haspopup="dialog" @click="openAccount">
          <i class="ri-user-line"></i><span class="whitespace-nowrap">登录 / 注册</span>
        </button>

        <div v-else class="nav-account">
          <button
            type="button"
            class="site-nav-user"
            data-account-toggle
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            aria-label="账户菜单"
            @click.stop="toggleMenu"
          >
            <span class="site-nav-avatar">{{ props.user.username.slice(0, 1) }}</span>
            <span class="site-nav-name whitespace-nowrap">{{ props.user.username }}</span>
          </button>

          <div v-if="menuOpen" class="nav-account-menu">
            <router-link class="nav-account-item" to="/profile" @click="menuOpen = false">
              <i class="ri-user-3-line"></i>个人中心
            </router-link>
            <a v-if="props.user.role === 1" class="nav-account-item" href="/admin.html#/workbench">
              <i class="ri-dashboard-3-line"></i>进入工作台
            </a>
            <button type="button" class="nav-account-item is-danger" @click="$emit('logout')">
              <i class="ri-logout-box-r-line"></i>退出登录
            </button>
          </div>
        </div>
      </div>
    </nav>
  </header>
</template>

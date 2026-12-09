<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { toast } from '../../utils/adminToast'

const props = defineProps({
  user: { type: Object, required: true },
  pendingCount: { type: Number, default: 0 },
})
const emit = defineEmits(['logout'])

const route = useRoute()

const activeKey = computed(() => {
  if (route.name?.startsWith('review')) return 'review'
  if (route.name?.startsWith('project')) return 'projects'
  return route.name || 'workbench'
})

const navItems = [
  { key: 'workbench', label: '工作台', icon: 'ph-squares-four', to: '/workbench' },
  { key: 'review', label: '项目审核', icon: 'ph-seal-check', to: '/review', badge: true },
  { key: 'projects', label: '项目管理', icon: 'ph-folder-open', to: '/projects' },
  { key: 'categories', label: '分类管理', icon: 'ph-tag', to: '/categories' },
  { key: 'stats', label: '平台统计', icon: 'ph-chart-line-up', to: '/stats' },
  { key: 'logs', label: '操作日志', icon: 'ph-clock-counter-clockwise', to: '/logs' },
]

function help() {
  toast('操作手册将在演示版中提供', 'info')
}
function notice() {
  toast(`${props.pendingCount} 个项目等待审核`, 'info')
}
</script>

<template>
  <div class="a-shell">
    <aside class="a-sidebar">
      <div class="a-sidebar__brand">
        <span class="a-sidebar__mark"><i class="ri-seedling-line"></i></span>
        <div>
          <p class="a-sidebar__name">双创众筹</p>
          <p class="a-sidebar__sub">管理后台</p>
        </div>
      </div>

      <nav class="a-nav" aria-label="后台导航">
        <p class="a-nav__section">运营</p>
        <router-link
          v-for="item in navItems"
          :key="item.key"
          class="a-nav__item"
          :class="{ 'is-active': activeKey === item.key }"
          :to="item.to"
          :aria-current="activeKey === item.key ? 'page' : 'false'"
        >
          <i class="ph" :class="item.icon"></i>
          <span>{{ item.label }}</span>
          <span v-if="item.badge && pendingCount" class="a-nav__badge">{{ pendingCount }}</span>
        </router-link>
      </nav>

      <div class="a-sidebar__foot"><p>内部系统 · v0.1</p></div>
    </aside>

    <div class="a-main">
      <header class="a-topnav">
        <label class="a-search">
          <i class="ph ph-magnifying-glass"></i>
          <input type="search" placeholder="搜索项目、发起人或分类" />
        </label>
        <div class="a-topnav__spacer"></div>
        <button type="button" class="a-iconbtn" aria-label="帮助" @click="help">
          <i class="ph ph-question"></i>
        </button>
        <button type="button" class="a-iconbtn" aria-label="通知" @click="notice">
          <i class="ph ph-bell"></i>
          <span class="a-iconbtn__dot"></span>
        </button>
        <span class="a-user">
          <span class="a-user__avatar">{{ user.username.slice(0, 1) }}</span>
          <span class="a-user__name">{{ user.username }}</span>
        </span>
        <button type="button" class="a-iconbtn" aria-label="退出登录" title="退出登录" @click="$emit('logout')">
          <i class="ph ph-sign-out"></i>
        </button>
      </header>

      <slot />
    </div>
  </div>
</template>

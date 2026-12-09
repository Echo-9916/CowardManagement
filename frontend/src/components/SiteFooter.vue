<script setup>
const emit = defineEmits(['demo'])

function demo(label) {
  emit('demo', label)
}
</script>

<template>
  <footer id="site-footer" class="site-footer mt-0">
    <div class="footer-shell mx-auto max-w-[1440px]">
      <div class="footer-grid">
        <div class="footer-brand">
          <p class="footer-brand-title"><i class="ri-seedling-line"></i><span>双创众筹管理系统</span></p>
          <p class="footer-brand-copy">响应国家双创号召，为创业者提供项目展示、意向认购与电子契约存证服务。</p>
        </div>
        <div class="footer-column">
          <p class="footer-title">平台功能</p>
          <div class="footer-links">
            <router-link class="footer-link" :to="{ path: '/', hash: '#hall' }">项目大厅</router-link>
            <router-link class="footer-link" to="/publish">发布项目</router-link>
            <router-link class="footer-link" to="/stats">融资统计</router-link>
          </div>
        </div>
        <div class="footer-column">
          <p class="footer-title">账户</p>
          <div class="footer-links">
            <router-link class="footer-link" to="/profile">个人中心</router-link>
            <router-link class="footer-link" :to="{ path: '/profile', query: { tab: 'messages' } }">消息交流</router-link>
            <router-link class="footer-link" to="/publish">发起项目</router-link>
          </div>
        </div>
        <div class="footer-column footer-risk">
          <p class="footer-title">风险提示</p>
          <p class="footer-risk-copy">早期创业项目存在失败风险，平台仅提供信息撮合与电子契约存证，不对项目收益作任何担保。</p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 双创众筹管理系统</span>
      </div>
    </div>
  </footer>
</template>

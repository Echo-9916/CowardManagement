<script setup>
defineProps({
  variant: { type: String, default: 'detail' },
})
</script>

<template>
  <div v-if="variant === 'detail'" class="detail-page mx-auto max-w-[1440px] px-4 md:px-10" aria-busy="true" aria-hidden="true">
    <div class="detail-layout">
      <div class="detail-main">
        <div class="sk-line sk-detail-media"></div>
        <div class="sk-detail-copy">
          <div class="sk-line sk-line-lg" style="width:46%"></div>
          <div class="sk-line" style="width:62%"></div>
          <div class="sk-line" style="width:90%"></div>
          <div class="sk-line" style="width:76%"></div>
        </div>
        <div class="sk-card sk-detail-card">
          <div class="sk-line sk-line-lg" style="width:26%"></div>
          <div class="sk-line" style="width:100%"></div>
          <div class="sk-line" style="width:94%"></div>
          <div class="sk-line" style="width:82%"></div>
          <div class="sk-line" style="width:88%"></div>
        </div>
      </div>
      <aside class="detail-aside">
        <div class="sk-card sk-detail-side">
          <div class="sk-line sk-line-lg" style="width:42%"></div>
          <div class="sk-line" style="width:70%;height:28px"></div>
          <div class="sk-bar"></div>
          <div class="sk-line" style="width:100%"></div>
          <div class="sk-line" style="width:64%"></div>
          <div class="sk-line" style="width:100%;height:44px;border-radius:9999px"></div>
        </div>
      </aside>
    </div>
  </div>

  <div v-else-if="variant === 'contract'" class="detail-page mx-auto max-w-[1440px] px-4 md:px-10" aria-busy="true" aria-hidden="true">
    <div class="contract-layout">
      <div class="sk-line sk-contract-paper"></div>
      <aside class="sk-card sk-detail-side">
        <div class="sk-line sk-line-lg" style="width:44%"></div>
        <div class="sk-line" style="width:64%"></div>
        <div class="sk-line" style="width:100%;height:52px;border-radius:11px"></div>
        <div class="sk-line" style="width:100%;height:52px;border-radius:11px"></div>
        <div class="sk-line" style="width:100%;height:48px;border-radius:9999px"></div>
        <div class="sk-line" style="width:88%"></div>
      </aside>
    </div>
  </div>

  <div v-else-if="variant === 'publish'" class="pf-page mx-auto max-w-[1440px] px-4 md:px-10" aria-busy="true" aria-hidden="true">
    <div class="sk-publish-head">
      <div class="sk-line sk-line-lg" style="width:34%;height:40px"></div>
      <div class="sk-line" style="width:58%"></div>
    </div>
    <div class="pf-layout">
      <div class="sk-publish-form">
        <div v-for="n in 3" :key="n" class="sk-card sk-publish-card">
          <div class="sk-line sk-line-lg" style="width:24%"></div>
          <div class="sk-line" style="width:42%"></div>
          <div class="sk-line" style="width:100%;height:44px;border-radius:11px"></div>
          <div class="sk-line" style="width:100%;height:44px;border-radius:11px"></div>
        </div>
      </div>
      <aside class="pf-side">
        <div class="sk-card sk-publish-preview">
          <div class="sk-line sk-publish-cover"></div>
          <div class="sk-line" style="width:30%"></div>
          <div class="sk-line sk-line-lg" style="width:82%"></div>
          <div class="sk-line" style="width:70%"></div>
        </div>
        <div class="sk-card sk-publish-card">
          <div class="sk-line" style="width:40%"></div>
          <div class="sk-line" style="width:88%"></div>
          <div class="sk-line" style="width:76%"></div>
          <div class="sk-line" style="width:92%"></div>
        </div>
      </aside>
    </div>
  </div>

  <div v-else-if="variant === 'stats'" class="st-body" aria-busy="true" aria-hidden="true">
    <div class="st-kpis">
      <div v-for="n in 4" :key="n" class="st-kpi">
        <div class="sk-line" style="width:28px;height:28px;border-radius:8px"></div>
        <div class="sk-line sk-line-lg" style="width:62%;margin-top:12px"></div>
        <div class="sk-line" style="width:44%;margin-top:8px"></div>
      </div>
    </div>
    <div class="st-grid">
      <section class="st-card sk-stats-card">
        <div class="sk-line sk-line-lg" style="width:34%"></div>
        <div class="sk-line" style="width:54%"></div>
        <div class="sk-line sk-stats-chart"></div>
      </section>
      <section class="st-card sk-stats-card">
        <div class="sk-line sk-line-lg" style="width:34%"></div>
        <div class="sk-line" style="width:54%"></div>
        <div class="sk-line sk-stats-chart"></div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.sk-detail-media {
  height: 420px;
  border-radius: 18px;
}

.sk-detail-copy {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 28px;
}

.sk-detail-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 28px;
  padding: 24px;
}

.sk-detail-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
}

.sk-contract-paper {
  width: 100%;
  height: 760px;
  border-radius: 2px;
  background-color: #fff;
  box-shadow: 0 2px 16px rgba(20, 20, 24, 0.05);
}

.sk-publish-head {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 40px 0 32px;
}

.sk-publish-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.sk-publish-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 24px;
}

.sk-publish-preview {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px;
}

.sk-publish-cover {
  height: 176px;
  border-radius: 11px;
}

.sk-stats-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 24px 24px;
}

.sk-stats-chart {
  height: 250px;
  margin-top: 8px;
  border-radius: 8px;
}

@media (max-width: 1023px) {
  .sk-detail-media {
    height: 280px;
  }

  .sk-contract-paper {
    height: 520px;
  }
}
</style>

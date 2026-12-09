<script setup>
defineProps({
  variant: { type: String, default: 'list' },
})
</script>

<template>
  <div class="sk-page" aria-busy="true" aria-hidden="true">
    <div v-if="variant === 'detail'" class="a-pagehead">
      <div>
        <div class="a-skeleton" style="width: 220px; height: 28px"></div>
        <div class="a-skeleton" style="width: 300px; height: 12px; margin-top: 10px"></div>
      </div>
      <div class="a-pagehead__actions">
        <div class="a-skeleton" style="width: 96px; height: 36px"></div>
        <div class="a-skeleton" style="width: 76px; height: 24px"></div>
      </div>
    </div>

    <template v-if="variant === 'dashboard' || variant === 'projects' || variant === 'stats' || variant === 'kpis'">
      <div class="a-grid">
        <article v-for="n in 4" :key="n" class="a-kpi a-col-3">
          <div class="a-skeleton" style="width: 42%; height: 12px"></div>
          <div class="a-skeleton" style="width: 58%; height: 30px; margin-top: 12px"></div>
          <div class="a-skeleton" style="width: 72%; height: 12px; margin-top: 10px"></div>
        </article>
      </div>
    </template>

    <template v-if="variant === 'dashboard'">
      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8">
          <div class="a-card__head">
            <div class="a-skeleton" style="width: 120px; height: 18px"></div>
            <div class="a-skeleton" style="width: 220px; height: 12px; margin-top: 8px"></div>
          </div>
          <div class="sk-table">
            <div v-for="n in 5" :key="n" class="a-sk-row">
              <div class="a-skeleton" style="width: 34%; height: 14px"></div>
              <div class="a-skeleton" style="width: 16%; height: 12px"></div>
              <div class="a-skeleton" style="width: 12%; height: 12px"></div>
              <div class="a-sk-row__tail">
                <div class="a-skeleton" style="width: 52px; height: 28px"></div>
                <div class="a-skeleton" style="width: 52px; height: 28px"></div>
              </div>
            </div>
          </div>
        </section>
        <section class="a-card a-card--bordered a-col-4 sk-card-pad">
          <div class="a-skeleton" style="width: 48%; height: 18px"></div>
          <div class="a-skeleton" style="width: 34%; height: 12px; margin-top: 8px"></div>
          <div class="a-skeleton sk-chart-sm"></div>
        </section>
      </div>
      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8 sk-card-pad">
          <div class="a-skeleton" style="width: 34%; height: 18px"></div>
          <div v-for="n in 4" :key="n" class="sk-line-row">
            <div class="a-skeleton" style="width: 28px; height: 28px; border-radius: 9999px"></div>
            <div class="sk-line-stack">
              <div class="a-skeleton" style="width: 58%; height: 12px"></div>
              <div class="a-skeleton" style="width: 36%; height: 12px"></div>
            </div>
          </div>
        </section>
        <section class="a-card a-card--bordered a-col-4 sk-card-pad">
          <div class="a-skeleton" style="width: 44%; height: 18px"></div>
          <div class="a-skeleton sk-note-block"></div>
        </section>
      </div>
    </template>

    <template v-else-if="variant === 'stats'">
      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8 sk-card-pad">
          <div class="a-skeleton" style="width: 38%; height: 18px"></div>
          <div class="a-skeleton" style="width: 52%; height: 12px; margin-top: 8px"></div>
          <div class="a-skeleton sk-chart"></div>
        </section>
        <section class="a-card a-card--bordered a-col-4 sk-card-pad">
          <div class="a-skeleton" style="width: 46%; height: 18px"></div>
          <div class="a-skeleton sk-chart"></div>
        </section>
      </div>
      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8 sk-card-pad">
          <div class="a-skeleton" style="width: 44%; height: 18px"></div>
          <div class="a-skeleton sk-chart"></div>
        </section>
        <section class="a-card a-card--bordered a-col-4 sk-card-pad">
          <div class="a-skeleton" style="width: 40%; height: 18px"></div>
          <div class="a-skeleton sk-chart"></div>
        </section>
      </div>
      <div class="a-grid a-section-gap">
        <section class="a-card a-card--bordered a-col-8 sk-card-pad">
          <div class="a-skeleton" style="width: 34%; height: 18px"></div>
          <div class="a-skeleton sk-chart"></div>
        </section>
        <section class="a-card a-card--bordered a-col-4 sk-card-pad">
          <div class="a-skeleton" style="width: 38%; height: 18px"></div>
          <div class="a-skeleton sk-note-block"></div>
        </section>
      </div>
    </template>

    <template v-else-if="variant === 'detail'">
      <div class="a-grid a-section-gap">
        <div class="a-stack a-col-8">
          <section v-for="n in 3" :key="n" class="a-card a-card--bordered sk-card-pad">
            <div class="a-skeleton" style="width: 26%; height: 18px"></div>
            <div v-for="line in 4" :key="line" class="a-skeleton" :style="{ width: `${100 - line * 4}%`, height: '12px', marginTop: '12px' }"></div>
          </section>
        </div>
        <div class="a-stack a-col-4 a-rail">
          <section v-for="n in 2" :key="n" class="a-card a-card--bordered sk-card-pad">
            <div class="a-skeleton" style="width: 40%; height: 18px"></div>
            <div v-for="line in 4" :key="line" class="a-skeleton" :style="{ width: `${100 - line * 5}%`, height: '12px', marginTop: '12px' }"></div>
          </section>
        </div>
      </div>
    </template>

    <template v-else-if="variant !== 'kpis'">
      <section class="a-card a-card--bordered a-section-gap">
        <div class="a-queue__bar">
          <div>
            <div class="a-skeleton" style="width: 120px; height: 18px"></div>
            <div class="a-skeleton" style="width: 220px; height: 12px; margin-top: 8px"></div>
          </div>
          <div class="a-skeleton" style="width: 64px; height: 12px"></div>
        </div>
        <div class="sk-table">
          <div v-for="n in 7" :key="n" class="a-sk-row">
            <div class="a-skeleton" style="width: 30%; height: 14px"></div>
            <div class="a-skeleton" style="width: 12%; height: 12px"></div>
            <div class="a-skeleton" style="width: 10%; height: 12px"></div>
            <div class="a-skeleton" style="width: 14%; height: 12px"></div>
            <div class="a-sk-row__tail">
              <div class="a-skeleton" style="width: 56px; height: 28px"></div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.sk-page {
  width: 100%;
}

.sk-card-pad {
  padding: 0 24px 24px;
}

.sk-card-pad > .a-skeleton:first-child {
  margin-top: 20px;
}

.sk-chart,
.sk-chart-sm {
  margin-top: 18px;
  border-radius: 8px;
}

.sk-chart {
  height: 260px;
}

.sk-chart-sm {
  height: 220px;
}

.sk-table {
  padding: 0 24px 20px;
}

.sk-line-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid #e5e7e8;
}

.sk-line-row:last-child {
  border-bottom: 0;
}

.sk-line-stack {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
}

.sk-note-block {
  height: 104px;
  margin-top: 18px;
  border-radius: 8px;
}
</style>

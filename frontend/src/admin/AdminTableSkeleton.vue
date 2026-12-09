<script setup>
defineProps({
  rows: { type: Number, default: 7 },
  columns: { type: Number, default: 4 },
  actions: { type: Boolean, default: false },
})
</script>

<template>
  <div class="admin-table-skeleton" aria-busy="true" aria-hidden="true">
    <div v-for="row in rows" :key="row" class="a-sk-row">
      <div
        v-for="column in columns"
        :key="column"
        class="a-skeleton"
        :style="{ width: column === 1 ? '30%' : '12%', height: column === 1 ? '14px' : '12px' }"
      ></div>
      <div v-if="actions" class="a-sk-row__tail">
        <div class="a-skeleton" style="width: 56px; height: 28px"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-table-skeleton {
  padding: 0 24px 20px;
}
</style>

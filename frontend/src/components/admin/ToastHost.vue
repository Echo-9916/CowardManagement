<script setup>
import { toasts } from '../../utils/adminToast'
</script>

<template>
  <div class="a-toast-wrap">
    <div v-for="item in toasts" :key="item.id" class="a-toast" :class="`a-toast--${item.type}`">
      <i
        class="ph"
        :class="item.type === 'success' ? 'ph-check-circle' : item.type === 'danger' ? 'ph-x-circle' : 'ph-info'"
      ></i>
      <span>{{ item.message }}</span>
    </div>
  </div>
</template>

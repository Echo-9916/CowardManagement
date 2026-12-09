<script setup>
import { onMounted, ref } from 'vue'
import api from '../../api'
import FaqSection from '../../components/client/FaqSection.vue'
import HeroSection from '../../components/client/HeroSection.vue'
import HowItWorks from '../../components/client/HowItWorks.vue'
import ProjectHall from '../../components/client/ProjectHall.vue'
import Safeguards from '../../components/client/Safeguards.vue'

const emit = defineEmits(['demo'])

const stats = ref({ total: 0, supporters: 0, live: 0, rate: 0 })
const statsLoading = ref(true)

async function loadStats() {
  try {
    const { data } = await api.get('/projects', { params: { pageSize: 100 } })
    const list = data.data.list || []
    const total = list.reduce((sum, project) => sum + Number(project.intentAmount || 0), 0)
    const supporters = list.reduce((sum, project) => sum + Number(project.supporterCount || 0), 0)
    const live = list.filter((project) => project.status === 1).length
    const success = list.filter((project) => project.status === 2).length
    const failed = list.filter((project) => project.status === 3).length
    const finished = success + failed
    stats.value = {
      total,
      supporters,
      live,
      rate: finished > 0 ? Math.round((success / finished) * 100) : 0,
    }
  } catch {
    /* keep the default zero state */
  } finally {
    statsLoading.value = false
  }
}

onMounted(loadStats)
</script>

<template>
  <HeroSection :stats="stats" :loading="statsLoading" @demo="emit('demo', $event)" />
  <ProjectHall />
  <HowItWorks />
  <Safeguards />
  <FaqSection />
</template>

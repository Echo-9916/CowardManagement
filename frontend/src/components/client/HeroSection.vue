<script setup>
import { computed } from 'vue'
import { formatWan } from '../../content/home'

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({ total: 0, supporters: 0, live: 0, rate: 0 }),
  },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['demo'])

const items = computed(() => [
  { value: `¥${formatWan(props.stats.total)}`, label: '累计意向认购', extra: '' },
  {
    value: Number(props.stats.supporters).toLocaleString('zh-CN'),
    label: '参与支持人次',
    extra: 'border-l border-foreground-950/[0.06]',
  },
  {
    value: String(props.stats.live),
    label: '在筹项目',
    extra: 'border-t border-foreground-950/[0.06] md:border-t-0 md:border-l',
  },
  {
    value: `${props.stats.rate}%`,
    label: '历史成功率',
    extra:
      'border-l border-foreground-950/[0.06] border-t border-foreground-950/[0.06] md:border-t-0 md:border-l',
  },
])

function flash(event) {
  const link = event.currentTarget
  link.classList.remove('route-press')
  void link.offsetWidth
  link.classList.add('route-press')
  window.setTimeout(() => link.classList.remove('route-press'), 340)
}

function demo(event) {
  flash(event)
  emit('demo', '发起我的项目')
}
</script>

<template>
  <section id="hero" class="hero-section relative h-[560px] w-full overflow-hidden bg-black">
    <img
      alt="双创众筹"
      class="absolute inset-0 h-full w-full object-cover object-top opacity-90"
      fetchpriority="high"
      src="/assets/images/hero.jpg"
    />
    <div class="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/75"></div>
    <div class="relative mx-auto flex h-full w-full max-w-[980px] flex-col items-center justify-center px-4 pb-20 text-center md:pb-24">
      <span class="lg-glass-dark anim-fade-up flex items-center gap-2 rounded-pill px-4 py-1.5 text-caption uppercase tracking-[0.16em] text-white/70">
        <i class="ri-sparkling-line text-caption text-white/80"></i>National Innovation &amp; Entrepreneurship
      </span>
      <h1 class="anim-fade-up mt-6 text-hero font-semibold leading-[1.07] tracking-tightest text-white">让好想法，遇见同行者。</h1>
      <p class="anim-fade-up mt-4 max-w-xl text-lead leading-relaxed text-white/70 md:mt-5">发布创业项目、签署电子意向认购协议、实时追踪融资进度。</p>
      <div class="anim-fade-up mt-8 flex flex-col items-center gap-3 sm:flex-row">
        <a href="#hall" class="lg-sheen relative cursor-pointer overflow-hidden whitespace-nowrap rounded-pill bg-primary-500 px-6 py-2.5 text-body text-white transition-colors hover:bg-primary-600" @click="flash">浏览众筹项目</a>
        <a class="lg-glass-dark cursor-pointer whitespace-nowrap rounded-pill px-6 py-2.5 text-body text-white transition-colors hover:bg-white/10" href="#" data-demo-link @click.prevent="demo">发起我的项目 <i class="ri-arrow-right-s-line align-middle"></i></a>
      </div>
    </div>
  </section>

  <div class="relative z-10 mx-auto -mt-16 w-full max-w-[1200px] px-4 md:-top-[17px] md:-mt-20 md:px-10">
    <div class="lg-glass lg-sheen anim-fade-up grid grid-cols-2 overflow-hidden rounded-lg md:grid-cols-4">
      <div v-for="item in items" :key="item.label" class="px-4 py-7 text-center md:py-9" :class="item.extra">
        <template v-if="loading">
          <div class="sk-line mx-auto" style="width: 62%; height: 34px"></div>
          <div class="sk-line mx-auto" style="width: 46%; height: 12px; margin-top: 10px"></div>
        </template>
        <template v-else>
          <p class="text-stat font-semibold tracking-tight text-foreground-950">{{ item.value }}</p>
          <p class="mt-1.5 text-caption text-foreground-600">{{ item.label }}</p>
        </template>
      </div>
    </div>
  </div>
</template>

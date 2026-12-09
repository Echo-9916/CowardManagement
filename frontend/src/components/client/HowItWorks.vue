<script setup>
import { steps } from '../../content/home'
</script>

<template>
  <section class="bg-accent-500 text-white">
    <div class="max-w-[1440px] mx-auto px-4 md:px-10 py-20 md:py-24">
      <div class="text-center max-w-2xl mx-auto">
        <p class="text-caption tracking-[0.16em] text-white/55 uppercase">How it works</p>
        <h2 class="mt-3 text-section font-semibold leading-[1.1] tracking-tightest">众筹如何进行</h2>
        <p class="mt-3 text-lead text-white/55 leading-relaxed">四步完成从想法到资金意向的全过程</p>
      </div>
      <div class="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="(step, index) in steps" :key="step.title" class="lg-glass-dark lg-sheen relative overflow-hidden rounded-lg p-7 md:p-8">
          <div class="flex items-start justify-between">
            <span class="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/[0.06] text-lead text-white/85"><i :class="step.icon"></i></span>
            <span class="text-heading font-semibold text-white/10 leading-none">0{{ index + 1 }}</span>
          </div>
          <h3 class="mt-6 text-lead font-semibold">{{ step.title }}</h3>
          <p class="mt-2 text-body text-white/50 leading-relaxed">{{ step.description }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

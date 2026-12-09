<script setup>
import { ref } from 'vue'
import { faqs } from '../../content/home'

const openFaq = ref(4)

function toggle(index) {
  openFaq.value = openFaq.value === index ? -1 : index
}
</script>

<template>
  <section class="bg-foreground-950">
    <div class="mx-auto max-w-[1440px] px-4 py-16 md:px-10 md:py-24">
      <div class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-16">
        <div class="h-fit lg:sticky lg:top-28 lg:col-span-4">
          <p class="text-caption uppercase tracking-[0.18em] text-background-50/55">FAQ</p>
          <h2 class="mt-3 text-section font-semibold leading-[1.1] tracking-tightest text-background-50">常见问题</h2>
          <p class="mt-3 text-body leading-relaxed text-background-50/55">关于认购流程、电子协议效力与风险提示的说明。</p>
          <div class="mt-6 inline-flex items-center gap-2 rounded-pill border border-white/12 bg-white/[0.06] px-4 py-2 text-caption text-background-50/70 backdrop-blur-md">
            <i class="ri-customer-service-2-line text-body"></i>仍有疑问？可在项目详情页联系负责人
          </div>
        </div>

        <div class="lg:col-span-8">
          <div class="lg-glass-dark overflow-hidden rounded-lg">
            <div v-for="(item, index) in faqs" :key="item.question" :class="index === 0 ? '' : 'border-t border-white/10'">
              <button
                type="button"
                :aria-expanded="openFaq === index"
                class="flex w-full cursor-pointer items-center justify-between gap-6 px-5 py-5 text-left transition-colors duration-300 hover:bg-white/[0.03] md:px-7"
                @click="toggle(index)"
              >
                <span
                  class="text-body font-medium transition-colors duration-300"
                  :class="openFaq === index ? 'text-background-50' : 'text-background-50/65'"
                >{{ item.question }}</span>
                <span
                  class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-body transition-colors duration-300"
                  :class="openFaq === index ? 'border-background-50 bg-background-50 text-foreground-950' : 'border-white/15 text-background-50/70'"
                >
                  <i :class="openFaq === index ? 'ri-subtract-line' : 'ri-add-line'"></i>
                </span>
              </button>
              <div
                class="grid transition-all duration-500 ease-out"
                :class="openFaq === index ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
              >
                <div class="overflow-hidden">
                  <p class="faq-answer px-5 pb-6 pr-12 text-body leading-[1.85] text-background-50/55 md:px-7 md:pr-16">{{ item.answer }}</p>
                </div>
              </div>
            </div>
          </div>
          <p class="mt-4 flex items-start gap-1.5 text-caption leading-relaxed text-background-50/55">
            <i class="ri-information-line mt-0.5 shrink-0"></i>以上内容为平台规则摘要，具体权利义务以您签署的《众筹项目意向认购协议》正文为准。
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

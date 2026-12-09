<script setup>
import { safeguards } from '../../content/home'
</script>

<template>
  <section id="safeguards" class="safeguards-section">
    <div class="safeguards-shell mx-auto max-w-[1440px] px-4 md:px-10">
      <div class="safeguards-heading">
        <div class="safeguards-heading-copy">
          <p class="text-caption uppercase tracking-[0.18em] text-foreground-500">Trust &amp; Compliance</p>
          <h2 class="mt-3 text-section font-semibold leading-[1.1] tracking-tightest">平台保障机制</h2>
          <p class="mt-3 text-body leading-relaxed text-foreground-600">从提交、审核到签约与结算，每个环节都有明确的规则与留痕。</p>
        </div>
      </div>

      <div id="safeguards-grid" class="safeguards-grid mt-10 grid md:mt-12">
        <div v-for="(item, index) in safeguards" :key="item.category" class="safeguard-card" :data-accent="item.accent">
          <div class="safeguard-card-top">
            <span class="safeguard-kicker"><i></i>{{ item.category }}</span>
            <span class="safeguard-step">0{{ index + 1 }}</span>
          </div>
          <div class="safeguard-card-body">
            <div class="safeguard-copy">
              <div class="safeguard-title-row">
                <span class="safeguard-icon"><i :class="item.icon"></i></span>
                <h3>{{ item.title }}</h3>
              </div>
              <p class="safeguard-description">{{ item.description }}</p>
              <div class="safeguard-result"><i class="ri-checkbox-circle-fill"></i><span>{{ item.result }}</span></div>
              <div class="safeguard-tags"><span v-for="tag in item.tags" :key="tag">{{ tag }}</span></div>
            </div>

            <div class="safeguard-visual" :data-visual="item.visual" aria-hidden="true">
              <template v-if="item.visual === 'identity'">
                <span class="safeguard-visual-label">核验链路</span>
                <div class="safeguard-identity-flow">
                  <span class="safeguard-identity-node"><i class="ri-user-line"></i><b>实名主体</b></span>
                  <span class="safeguard-identity-line"><i></i></span>
                  <span class="safeguard-identity-node is-verified"><i class="ri-shield-check-line"></i><b>核验通过</b></span>
                </div>
                <div class="safeguard-visual-meta"><span>身份认证</span><span>企业资质</span></div>
              </template>

              <template v-else-if="item.visual === 'review'">
                <span class="safeguard-visual-label">材料清单</span>
                <div class="safeguard-review-list">
                  <div class="safeguard-review-row"><span>主体信息</span><em>核验项</em></div>
                  <div class="safeguard-review-row"><span>商业计划</span><em>审核项</em></div>
                  <div class="safeguard-review-row"><span>展示材料</span><em>复核项</em></div>
                </div>
                <div class="safeguard-review-track"><span></span></div>
              </template>

              <template v-else-if="item.visual === 'contract'">
                <span class="safeguard-visual-label">存证结构</span>
                <div class="safeguard-contract-sheet">
                  <span>CONTRACT ID</span>
                  <strong>SC / 2026 / ••••</strong>
                  <i></i>
                  <span>SIGNED AT</span>
                  <strong>精确到秒</strong>
                </div>
                <div class="safeguard-contract-hash"><i class="ri-lock-2-line"></i>全程留痕</div>
              </template>

              <template v-else-if="item.visual === 'funds'">
                <span class="safeguard-visual-label">资金进度</span>
                <div class="safeguard-funds-chart">
                  <span class="safeguard-funds-bar is-low"></span>
                  <span class="safeguard-funds-bar is-mid"></span>
                  <span class="safeguard-funds-bar is-high"></span>
                  <span class="safeguard-funds-bar is-full"></span>
                </div>
                <div class="safeguard-funds-meta"><span>意向认购金额</span><span>目标</span><span>支持人次</span></div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

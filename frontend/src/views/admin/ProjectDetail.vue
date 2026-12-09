<script setup>
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AdminSkeleton from '../../components/admin/AdminSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { STATUS_META, formatDateTime, formatWan } from '../../utils/admin'

const route = useRoute()
const item = ref(null)
const loading = ref(true)

function asset(url) {
  return url ? url.replace(/^\.\//, '/') : ''
}

async function load() {
  loading.value = true
  try {
    const { data } = await api.get(`/admin/projects/${route.params.id}`)
    item.value = data.data
  } catch (err) {
    toast(err.response?.data?.message || '项目加载失败', 'danger')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <main class="a-content">
    <AdminSkeleton v-if="loading" variant="detail" />

    <template v-else-if="item">
      <div class="a-pagehead">
        <div>
          <h1 class="a-pagehead__title">{{ item.title }}</h1>
          <p class="a-pagehead__trail">
            <router-link to="/workbench">工作台</router-link> /
            <router-link to="/projects">项目管理</router-link> / 项目详情
          </p>
        </div>
        <div class="a-pagehead__actions">
          <router-link class="a-btn a-btn--ghost" to="/projects"><i class="ph ph-arrow-left"></i>返回列表</router-link>
          <router-link v-if="item.status === 0" class="a-btn a-btn--primary" :to="`/review/${item.projectId}`">
            <i class="ph ph-seal-check"></i>去审核
          </router-link>
          <span v-else class="a-badge" :class="STATUS_META[item.status]?.badge">{{ item.statusText }}</span>
        </div>
      </div>

      <div class="a-grid a-section-gap">
        <div class="a-stack a-col-8">
          <section class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">项目信息</h2></div>
            <div class="a-def">
              <div class="a-def__item"><span class="a-def__label">项目编号</span><span class="a-def__value">#{{ item.projectId }}</span></div>
              <div class="a-def__item"><span class="a-def__label">项目分类</span><span class="a-def__value">{{ item.categoryName }}</span></div>
              <div class="a-def__item"><span class="a-def__label">发起人</span><span class="a-def__value">{{ item.creatorName }} · {{ item.creatorEmail }}</span></div>
              <div class="a-def__item"><span class="a-def__label">目标金额</span><span class="a-def__value is-num">¥{{ formatWan(item.targetAmount) }} 万</span></div>
              <div class="a-def__item"><span class="a-def__label">单人限额</span><span class="a-def__value is-num">¥{{ Number(item.limitAmount || 0).toLocaleString('zh-CN') }}</span></div>
              <div class="a-def__item"><span class="a-def__label">截止时间</span><span class="a-def__value">{{ formatDateTime(item.deadline) }}</span></div>
              <div class="a-def__item"><span class="a-def__label">提交时间</span><span class="a-def__value">{{ formatDateTime(item.projectCreateTime) }}</span></div>
              <div class="a-def__item"><span class="a-def__label">更新时间</span><span class="a-def__value">{{ formatDateTime(item.projectUpdateTime) }}</span></div>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">项目介绍</h2><span class="a-card__meta">{{ item.description?.length || 0 }} 字</span></div>
            <p class="a-prose">{{ item.description }}</p>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head">
              <h2 class="a-card__title">项目材料</h2>
              <span class="a-card__meta">
                共 {{ (item.materials?.images?.length || 0) + (item.materials?.videos?.length || 0) + (item.materials?.docs?.length || 0) }} 项
              </span>
            </div>
            <div class="a-media">
              <div v-for="video in item.materials?.videos || []" :key="video.url" class="a-media__item a-media__item--video">
                <video :src="asset(video.url)" preload="none" controls playsinline></video>
              </div>
              <div v-for="(image, index) in item.materials?.images || []" :key="image" class="a-media__item">
                <img :src="asset(image)" :alt="`项目图片 ${index + 1}`" loading="lazy" />
              </div>
            </div>
            <div class="a-docs">
              <div v-for="doc in item.materials?.docs || []" :key="doc.url" class="a-doc">
                <span class="a-doc__icon"><i class="ph" :class="doc.format === 'PDF' ? 'ph-file-pdf' : 'ph-file-ppt'"></i></span>
                <div class="a-doc__main">
                  <p class="a-doc__name">{{ doc.name }}</p>
                  <p class="a-doc__meta">{{ doc.format }} · {{ doc.size }}</p>
                </div>
                <a class="a-btn a-btn--ghost a-btn--sm a-doc__action" :href="asset(doc.url)" target="_blank" rel="noopener">
                  <i class="ph ph-download-simple"></i>查看
                </a>
              </div>
            </div>
          </section>
        </div>

        <div class="a-stack a-col-4 a-rail">
          <section class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">融资情况</h2></div>
            <div class="a-def">
              <div class="a-def__item"><span class="a-def__label">意向认购</span><span class="a-def__value is-num">¥{{ formatWan(item.intentAmount) }} 万</span></div>
              <div class="a-def__item"><span class="a-def__label">完成率</span><span class="a-def__value">{{ Math.round(Number(item.successRate || 0)) }}%</span></div>
              <div class="a-def__item"><span class="a-def__label">支持人次</span><span class="a-def__value">{{ item.supporterCount }} 人</span></div>
              <div class="a-def__item"><span class="a-def__label">剩余天数</span><span class="a-def__value">{{ item.daysLeft > 0 ? `${item.daysLeft} 天` : '已结束' }}</span></div>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">审核记录</h2></div>
            <div class="a-timeline">
              <div v-for="(row, index) in item.history || []" :key="`${row.action}-${index}`" class="a-timeline__row">
                <span class="a-timeline__dot"></span>
                <p class="a-timeline__title">{{ row.action }}</p>
                <p class="a-timeline__meta">{{ formatDateTime(row.time) }} · {{ row.note }}</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </template>
  </main>
</template>

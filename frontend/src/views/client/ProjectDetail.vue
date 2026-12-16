<script setup>
import { computed, inject, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api'
import PageSkeleton from '../../components/client/PageSkeleton.vue'
import { assetUrl, formatWan, statusMeta } from '../../content/home'

const emit = defineEmits(['demo'])
const route = useRoute()
const router = useRouter()
const user = inject('currentUser')
const openAccount = inject('openAccount')
const showToast = inject('showToast')

const loading = ref(true)
const error = ref('')
const project = ref(null)
const related = ref([])
const activeIndex = ref(0)
const playing = ref(false)
const isSigned = ref(false)
const lightbox = ref({ open: false, src: '', alt: '' })

const DEFAULT_TITLE = '双创众筹管理系统 - 创业项目发布与意向认购平台'

const MATERIAL_ICONS = {
  PDF: 'ri-file-text-line',
  PPTX: 'ri-file-ppt-2-line',
  WAV: 'ri-music-2-line',
  MP4: 'ri-movie-2-line',
}

const ACTION_META = {
  'new-tab': { label: '新标签查看', icon: 'ri-external-link-line' },
  download: { label: '下载', icon: 'ri-download-2-line' },
  stage: { label: '页面内查看', icon: 'ri-play-circle-line' },
}

const materials = computed(() => project.value?.materials || { images: [], videos: [], docs: [] })

const media = computed(() => {
  if (!project.value) return []
  const list = []
  const poster = assetUrl(materials.value.images?.[0])
  if (materials.value.videos?.length) {
    const video = materials.value.videos[0]
    list.push({
      type: 'video',
      src: assetUrl(video.url),
      poster,
      alt: `${project.value.title} 宣传片`,
    })
  }
  ;(materials.value.images || []).forEach((src, index) => {
    list.push({
      type: 'image',
      src: assetUrl(src),
      alt: `${project.value.title} 图片 ${index + 1}`,
    })
  })
  return list
})

const activeMedia = computed(() => media.value[activeIndex.value] || media.value[0] || null)

const closed = computed(() => project.value?.status === 2 || project.value?.status === 3)

const specRows = computed(() => {
  if (!project.value) return []
  return [
    { label: '资金目标', value: `¥${formatWan(project.value.targetAmount)}` },
    { label: '单人限额', value: `¥${Number(project.value.limitAmount || 0).toLocaleString('zh-CN')}` },
    { label: '支持人次', value: `${project.value.supporterCount} 人` },
    { label: '截止时间', value: project.value.deadline?.slice(0, 10) || '—' },
  ]
})

const materialRows = computed(() => {
  const rows = []
  for (const doc of materials.value.docs || []) {
    const action = doc.format === 'PDF' ? 'new-tab' : 'download'
    rows.push({
      key: `doc-${doc.name}`,
      name: doc.name,
      format: doc.format,
      size: doc.size,
      icon: MATERIAL_ICONS[doc.format] || 'ri-file-line',
      action,
      actionMeta: ACTION_META[action],
      href: assetUrl(doc.url),
    })
  }
  for (const video of materials.value.videos || []) {
    rows.push({
      key: `video-${video.name}`,
      name: video.name,
      format: 'MP4',
      size: video.size,
      icon: MATERIAL_ICONS.MP4,
      action: 'stage',
      actionMeta: ACTION_META.stage,
      href: assetUrl(video.url),
    })
  }
  const order = { stage: 0, 'new-tab': 1, download: 2 }
  return rows.sort((a, b) => order[a.action] - order[b.action])
})

function readSignedRecord(id) {
  try {
    return JSON.parse(window.localStorage.getItem(`crowd:signed:${id}`) || 'null')
  } catch {
    return null
  }
}

function refreshSigned() {
  const record = project.value ? readSignedRecord(project.value.projectId) : null
  isSigned.value = Boolean(
    user?.value &&
      record &&
      record.investorEmail &&
      record.investorEmail === user.value.email,
  )
}

const supportRate = computed(() => Math.round(Number(project.value?.successRate || 0)))
const supportBarWidth = computed(() => Math.min(100, Number(project.value?.successRate || 0)))

function ringFilled(item) {
  return 91.106 * (Math.min(100, Number(item.successRate || 0)) / 100)
}

async function loadRelated(item) {
  try {
    const { data } = await api.get('/projects', {
      params: { categoryId: item.categoryId, pageSize: 8 },
    })
    related.value = (data.data.list || [])
      .filter((other) => other.projectId !== item.projectId)
      .slice(0, 2)
  } catch {
    related.value = []
  }
}

async function load() {
  const id = Number(route.params.id)
  if (!id) {
    loading.value = false
    error.value = '项目不存在'
    return
  }

  loading.value = true
  error.value = ''
  project.value = null
  related.value = []

  try {
    const { data } = await api.get(`/projects/${id}`)
    project.value = data.data
    activeIndex.value = 0
    playing.value = false
    refreshSigned()
    document.title = `${project.value.title} · 双创众筹管理系统`
    await loadRelated(project.value)
  } catch (err) {
    error.value = err.response?.status === 404 ? '项目不存在或未公开' : '项目加载失败'
  } finally {
    loading.value = false
  }
}

function selectMedia(index) {
  activeIndex.value = index
  playing.value = false
}

function jumpToStage() {
  activeIndex.value = 0
  playing.value = true
  document.querySelector('#detail-stage')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function openLightbox(src, alt) {
  lightbox.value = { open: true, src, alt }
}

function closeLightbox() {
  lightbox.value = { open: false, src: '', alt: '' }
}

function signedRecord() {
  return readSignedRecord(project.value.projectId) || {}
}

function support() {
  if (isSigned.value) {
    const record = signedRecord()
    if (record.contractId) {
      router.push({
        path: `/contract/${project.value.projectId}`,
        query: { contractId: record.contractId },
      })
    } else {
      showToast?.('合同详情不存在，请重新签署')
    }
    return
  }
  if (!user?.value) {
    showToast?.('登录后才能参与支持')
    openAccount?.('login')
    return
  }
  router.push(`/contract/${project.value.projectId}`)
}

function signedDetail() {
  support()
}

function onKeydown(event) {
  if (event.key === 'Escape' && lightbox.value.open) closeLightbox()
}

watch(() => route.params.id, load, { immediate: true })
watch(() => user?.value, refreshSigned)

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKeydown)
  document.title = DEFAULT_TITLE
})
</script>

<template>
  <div class="detail-body">
    <PageSkeleton v-if="loading" variant="detail" />

    <div v-else-if="!project" class="detail-page mx-auto max-w-[1440px] px-4 md:px-10">
      <p class="pt-10 text-body text-foreground-600">{{ error }}</p>
      <router-link class="detail-more mt-2" :to="{ path: '/', hash: '#hall' }">返回项目大厅<i class="ri-arrow-right-s-line"></i></router-link>
    </div>

    <template v-else>
      <div class="detail-crumb">
        <nav class="detail-crumb-inner mx-auto max-w-[1440px] px-4 md:px-10" aria-label="面包屑">
          <router-link class="crumb-link" :to="{ path: '/', hash: '#hall' }">项目大厅</router-link>
          <i class="ri-arrow-right-s-line crumb-sep"></i>
          <span class="crumb-item">项目详情</span>
          <i class="ri-arrow-right-s-line crumb-sep"></i>
          <span class="crumb-current" aria-current="page">{{ project.title }}</span>
        </nav>
      </div>

      <main class="detail-page mx-auto max-w-[1440px] px-4 md:px-10">
        <div class="detail-layout">
          <div class="detail-main">
            <figure class="detail-media" :data-media-type="activeMedia?.type" :data-playing="playing ? 'true' : undefined">
              <div id="detail-stage" class="detail-stage">
                <template v-if="activeMedia">
                  <video
                    v-if="activeMedia.type === 'video' && playing"
                    class="detail-media-el"
                    controls
                    autoplay
                    playsinline
                    :poster="activeMedia.poster"
                  >
                    <source :src="activeMedia.src" type="video/mp4" />
                  </video>
                  <template v-else-if="activeMedia.type === 'video'">
                    <img class="detail-media-el" :src="activeMedia.poster" :alt="activeMedia.alt" />
                    <button type="button" class="detail-play" :aria-label="`播放${activeMedia.alt}`" @click="playing = true">
                      <i class="ri-play-fill"></i>
                    </button>
                  </template>
                  <img
                    v-else
                    class="detail-media-el"
                    data-zoom
                    :src="activeMedia.src"
                    :alt="activeMedia.alt"
                    @click="openLightbox(activeMedia.src, activeMedia.alt)"
                  />
                </template>
              </div>

              <div v-if="media.length > 1" class="detail-thumbs" role="group" aria-label="项目图片与视频">
                <button
                  v-for="(item, index) in media"
                  :key="index"
                  type="button"
                  class="detail-thumb"
                  :class="{ 'is-active': index === activeIndex }"
                  :data-media-index="index"
                  :aria-label="item.alt"
                  :aria-pressed="index === activeIndex"
                  @click="selectMedia(index)"
                >
                  <img :src="item.type === 'video' ? item.poster : item.src" alt="" loading="lazy" />
                  <span v-if="item.type === 'video'" class="detail-thumb-play"><i class="ri-play-fill"></i></span>
                </button>
              </div>
            </figure>

            <div class="detail-tags">
              <span class="detail-chip">{{ project.categoryName }}</span>
              <span class="detail-status" :data-tone="statusMeta(project.status).tone">{{ statusMeta(project.status).label }}</span>
            </div>

            <h1 class="detail-title text-section">{{ project.title }}</h1>
            <p class="detail-desc">{{ project.description }}</p>

            <dl class="detail-spec">
              <div v-for="row in specRows" :key="row.label" class="detail-spec-item">
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </div>
            </dl>

            <section class="detail-section" aria-labelledby="materials-title">
              <div class="detail-section-head">
                <h2 id="materials-title" class="text-subhead font-semibold">项目材料</h2>
              </div>
              <ul class="material-list">
                <li v-for="row in materialRows" :key="row.key" class="material-row">
                  <span class="material-icon"><i :class="row.icon"></i></span>
                  <span class="material-main">
                    <span class="material-name">{{ row.name }}</span>
                    <span class="material-meta">{{ row.format }} · {{ row.size }}</span>
                  </span>
                  <button v-if="row.action === 'stage'" type="button" class="material-action" data-stage-jump @click="jumpToStage">
                    <i :class="row.actionMeta.icon"></i><span>{{ row.actionMeta.label }}</span>
                  </button>
                  <a v-else-if="row.action === 'new-tab'" class="material-action" :href="row.href" target="_blank" rel="noopener">
                    <i :class="row.actionMeta.icon"></i><span>{{ row.actionMeta.label }}</span>
                  </a>
                  <a v-else class="material-action" :href="row.href" download>
                    <i :class="row.actionMeta.icon"></i><span>{{ row.actionMeta.label }}</span>
                  </a>
                </li>
              </ul>
            </section>

            <section class="detail-section" aria-labelledby="related-title">
              <div class="detail-section-head">
                <h2 id="related-title" class="text-subhead font-semibold">相关推荐</h2>
                <router-link class="detail-more" :to="{ path: '/', hash: '#hall' }">更多<i class="ri-arrow-right-s-line"></i></router-link>
              </div>
              <div v-if="related.length" class="related-list">
                <router-link
                  v-for="item in related"
                  :key="item.projectId"
                  class="related-card"
                  :to="`/project/${item.projectId}`"
                >
                  <span class="related-thumb">
                    <img :src="assetUrl(item.coverUrl)" :alt="item.title" loading="lazy" />
                  </span>
                  <span class="related-body">
                    <span class="related-title">{{ item.title }}</span>
                    <span class="related-summary">{{ item.summary }}</span>
                    <span class="related-meta">
                      <svg class="ring" width="32" height="32" viewBox="0 0 32 32" role="img" :aria-label="`筹款进度 ${Math.round(item.successRate || 0)}%`">
                        <circle class="ring-track" cx="16" cy="16" r="14.5" fill="none" stroke-width="3" />
                        <circle
                          class="ring-value"
                          cx="16"
                          cy="16"
                          r="14.5"
                          fill="none"
                          stroke-width="3"
                          stroke-linecap="round"
                          :stroke-dasharray="`${ringFilled(item)} ${(91.106 - ringFilled(item)).toFixed(3)}`"
                          transform="rotate(-90 16 16)"
                        />
                      </svg>
                      <span class="related-amount">¥{{ formatWan(item.intentAmount) }} / {{ formatWan(item.targetAmount) }}</span>
                      <span class="related-link">查看项目</span>
                    </span>
                  </span>
                </router-link>
              </div>
              <p v-else class="related-empty"><i class="ri-seedling-line"></i><span>该分类下暂无其它项目</span></p>
            </section>
          </div>

          <aside class="detail-aside">
            <div class="support-card">
              <p class="support-eyebrow">项目进度</p>
              <div class="support-head">
                <div>
                  <p class="support-label">意向认购金额</p>
                  <p class="support-amount">¥{{ formatWan(project.intentAmount) }}</p>
                </div>
                <p class="support-target">目标 ¥{{ formatWan(project.targetAmount) }}</p>
              </div>
              <div class="support-progress"><span :style="{ width: `${supportBarWidth}%` }"></span></div>
              <p class="support-rate">已完成 {{ supportRate }}%</p>
              <div class="support-facts">
                <div><span>{{ project.supporterCount }}</span><em>支持人次</em></div>
                <div><span>{{ closed ? '已结束' : project.daysLeft }}</span><em>{{ closed ? '众筹状态' : '剩余天数' }}</em></div>
              </div>
              <button id="support-button" type="button" class="support-cta" :class="{ 'is-signed': isSigned }" @click="support">
                <i :class="isSigned ? 'ri-check-double-line' : 'ri-hand-heart-line'"></i>
                <span>{{ isSigned ? '已支持' : '参与支持' }}</span>
              </button>
              <p v-if="isSigned" class="support-note">
                <a class="support-note-link" href="#" @click.prevent="signedDetail">查看已签署的《众筹项目意向认购协议》</a>
              </p>
              <p v-else class="support-note">点击后进入合同签署页，确认认购金额并签署《众筹项目意向认购协议》。</p>
            </div>
          </aside>
        </div>
      </main>
    </template>

    <Teleport to="body">
      <div v-if="lightbox.open" class="lightbox" @click.self="closeLightbox">
        <button type="button" class="lightbox-close" aria-label="关闭" @click="closeLightbox"><i class="ri-close-line"></i></button>
        <figure class="lightbox-figure">
          <img class="lightbox-image" :src="lightbox.src" :alt="lightbox.alt" />
          <figcaption class="lightbox-caption">{{ lightbox.alt }}</figcaption>
        </figure>
      </div>
    </Teleport>
  </div>
</template>

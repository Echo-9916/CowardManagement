<script setup>
import { computed, inject, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api'
import PageSkeleton from '../../components/client/PageSkeleton.vue'
import { assetUrl, categories } from '../../content/home'
import { DECLARATION } from '../../content/declaration'

const route = useRoute()
const router = useRouter()
const user = inject('currentUser')
const openAccount = inject('openAccount')
const showToast = inject('showToast')

const form = reactive({
  title: '',
  category: '',
  description: '',
  target: 0,
  limit: 0,
  deadline: '',
  images: [],
  docs: [],
})

const targetText = ref('')
const limitText = ref('')
const uploading = ref(false)
const submitting = ref(false)
const loading = ref(false)
const declOpen = ref(false)
const declAgree = ref(false)
const dialogOpen = ref(false)
const countdown = ref(5)
const resubmitProject = ref(null)

let countdownTimer = null
let loadedFor = -1

const resubmitId = computed(() => Number(route.query.id) || 0)
const isResubmit = computed(() => route.query.resubmit === '1' && resubmitId.value > 0)

const today = new Date()
const deadlineMin = (() => {
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  date.setDate(date.getDate() + 1)
  return isoDate(date)
})()

function isoDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value) {
  if (!value) return '未选择'
  const [year, month, day] = value.split('-')
  return `${year}年${Number(month)}月${Number(day)}日`
}

function money(value) {
  return Number(value || 0).toLocaleString('zh-CN')
}

function parseMoney(text) {
  return Number(String(text || '').replace(/[^\d]/g, '')) || 0
}

const checks = computed(() => {
  const title = form.title.trim()
  const description = form.description.trim()
  return [
    { key: 'title', label: '项目标题', done: title.length >= 2 },
    { key: 'category', label: '项目分类', done: Boolean(form.category) },
    { key: 'description', label: '项目介绍（不少于 20 字）', done: description.length >= 20 },
    {
      key: 'amount',
      label: '目标金额与个人限额',
      done: form.target > 0 && form.limit > 0 && form.limit <= form.target,
    },
    {
      key: 'deadline',
      label: '截止日期（最早为明天）',
      done: Boolean(form.deadline) && form.deadline >= deadlineMin,
    },
    { key: 'materials', label: '项目图片与材料', done: form.images.length > 0 },
  ]
})

const pendingCount = computed(() => checks.value.filter((item) => !item.done).length)
const submitHint = computed(() => (pendingCount.value > 0 ? `还需完成 ${pendingCount.value} 项` : ''))
const limitError = computed(() => form.limit > 0 && form.target > 0 && form.limit > form.target)
const deadlineError = computed(() => Boolean(form.deadline) && form.deadline < deadlineMin)
const previewCover = computed(() => (form.images.length ? assetUrl(form.images[0].url) : ''))

function categoryIdOf(name) {
  return categories.find((item) => item.name === name)?.id
}

function onTitleInput(event) {
  form.title = event.target.value
}

function onDescriptionInput(event) {
  form.description = event.target.value
}

function onMoneyInput(field, event) {
  const value = parseMoney(event.target.value)
  form[field] = value
  event.target.value = value ? money(value) : ''
  if (field === 'target') targetText.value = event.target.value
  else limitText.value = event.target.value
}

function onImagesChange(event) {
  const files = Array.from(event.target.files || []).filter((file) => file.type.startsWith('image/'))
  event.target.value = ''
  if (!files.length) return
  uploadFiles(files, 'image')
}

function onDocsChange(event) {
  const files = Array.from(event.target.files || [])
  event.target.value = ''
  if (!files.length) return
  uploadFiles(files, 'doc')
}

async function uploadFiles(files, kind) {
  uploading.value = true
  try {
    for (const file of files) {
      if (kind === 'image' && file.size > 5 * 1024 * 1024) {
        showToast?.(`${file.name} 超过 5 MB，已跳过`)
        continue
      }
      const formData = new FormData()
      formData.append('file', file)
      const { data } = await api.post('/uploads', formData)
      const uploaded = data.data
      if (kind === 'image') {
        form.images.push({ name: uploaded.name, size: uploaded.size, url: uploaded.url })
      } else {
        const ext = uploaded.name.split('.').pop().toUpperCase()
        const isVideo = ['MP4', 'MOV'].includes(ext)
        form.docs.push({
          name: uploaded.name,
          size: uploaded.size,
          url: uploaded.url,
          format: isVideo ? 'MP4' : ext,
          kind: isVideo ? 'video' : 'doc',
        })
      }
    }
  } catch (err) {
    showToast?.(err.response?.data?.message || '文件上传失败')
  } finally {
    uploading.value = false
  }
}

function removeImage(index) {
  form.images.splice(index, 1)
}

function removeDoc(index) {
  form.docs.splice(index, 1)
}

function materialsUrl() {
  const lines = form.images.map((image) => `IMG|${image.url}`)
  form.docs.forEach((doc) => {
    if (doc.kind === 'video') {
      lines.push(`VID|${doc.url}|${doc.name}|${doc.size}`)
    } else {
      lines.push(`DOC|${doc.format}|${doc.name}|${doc.size}|${doc.url}`)
    }
  })
  return lines.join('\n')
}

function parseMaterials(raw) {
  const images = []
  const docs = []
  String(raw || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const parts = line.split('|')
      if (parts[0] === 'IMG' && parts[1]) {
        images.push({ name: '项目图片', size: '', url: parts[1] })
      } else if (parts[0] === 'VID') {
        docs.push({
          name: parts[2] || '视频',
          size: parts[3] || '',
          url: parts[1],
          format: 'MP4',
          kind: 'video',
        })
      } else if (parts[0] === 'DOC') {
        docs.push({
          name: parts[2] || '材料',
          size: parts[3] || '',
          url: parts[4] || '',
          format: parts[1] || 'PDF',
          kind: 'doc',
        })
      }
    })
  return { images, docs }
}

async function loadResubmit() {
  if (!user?.value || !isResubmit.value) return
  if (loadedFor === resubmitId.value) return
  loadedFor = resubmitId.value
  loading.value = true
  try {
    const { data } = await api.get('/my/projects')
    const project = (data.data.list || []).find((item) => item.projectId === resubmitId.value)
    if (!project) {
      showToast?.('未找到要重新提交的项目')
      return
    }
    resubmitProject.value = project
    const parsed = parseMaterials(project.materialsUrl)
    Object.assign(form, {
      title: project.title,
      category: project.categoryName,
      description: project.description,
      target: Number(project.targetAmount || 0),
      limit: Number(project.limitAmount || 0),
      deadline: String(project.deadline || '').slice(0, 10),
      images: parsed.images,
      docs: parsed.docs,
    })
    targetText.value = form.target ? money(form.target) : ''
    limitText.value = form.limit ? money(form.limit) : ''
  } catch (err) {
    showToast?.(err.response?.data?.message || '项目加载失败')
  } finally {
    loading.value = false
  }
}

function openDeclaration() {
  if (pendingCount.value > 0 || uploading.value) return
  declAgree.value = false
  declOpen.value = true
}

async function confirmSubmit() {
  if (!declAgree.value || submitting.value) return
  submitting.value = true
  try {
    const payload = {
      title: form.title.trim(),
      categoryId: categoryIdOf(form.category),
      description: form.description.trim(),
      targetAmount: form.target,
      limitAmount: form.limit,
      deadline: `${form.deadline} 23:59:59`,
      materialsUrl: materialsUrl(),
    }
    if (isResubmit.value) {
      await api.post(`/projects/${resubmitId.value}/resubmit`, payload)
    } else {
      await api.post('/projects', payload)
    }
    declOpen.value = false
    dialogOpen.value = true
    startCountdown()
  } catch (err) {
    showToast?.(err.response?.data?.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

function goHall() {
  window.clearInterval(countdownTimer)
  router.push({ path: '/', hash: '#hall' })
}

function startCountdown() {
  countdown.value = 5
  window.clearInterval(countdownTimer)
  countdownTimer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      window.clearInterval(countdownTimer)
      goHall()
    }
  }, 1000)
}

function stay() {
  window.clearInterval(countdownTimer)
  dialogOpen.value = false
}

function resetForm() {
  window.clearInterval(countdownTimer)
  dialogOpen.value = false
  if (isResubmit.value) {
    router.replace('/publish')
  }
  resubmitProject.value = null
  loadedFor = -1
  Object.assign(form, {
    title: '',
    category: '',
    description: '',
    target: 0,
    limit: 0,
    deadline: '',
    images: [],
    docs: [],
  })
  targetText.value = ''
  limitText.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function showAuthGate() {
  openAccount?.('login')
}

watch(
  () => user?.value,
  (next) => {
    if (next) loadResubmit()
  },
  { immediate: true },
)

watch(
  () => route.query,
  () => {
    if (user?.value) loadResubmit()
  },
)

onUnmounted(() => {
  window.clearInterval(countdownTimer)
})
</script>

<template>
  <div class="publish-body">
    <div v-if="!user" class="gate-page mx-auto max-w-[1440px] px-4 md:px-10">
      <div class="gate-card">
        <span class="gate-icon"><i class="ri-lock-2-line"></i></span>
        <h1 class="gate-title">登录后发布项目</h1>
        <p class="gate-copy">发布项目需要登录后填写项目信息、上传材料并签署合规承诺声明。</p>
        <p class="gate-note">游客可以浏览项目大厅、查看项目详情与融资统计。</p>
        <button type="button" class="gate-btn" @click="showAuthGate">登录 / 注册</button>
        <router-link class="gate-link" :to="{ path: '/', hash: '#hall' }">先去逛逛项目大厅</router-link>
      </div>
    </div>

    <PageSkeleton v-else-if="loading" variant="publish" />

    <template v-else>
      <div class="detail-crumb">
        <nav class="detail-crumb-inner mx-auto max-w-[1440px] px-4 md:px-10" aria-label="面包屑">
          <router-link class="crumb-link" :to="{ path: '/', hash: '#hall' }">项目大厅</router-link>
          <i class="ri-arrow-right-s-line crumb-sep"></i>
          <span class="crumb-item">项目发布</span>
        </nav>
      </div>

      <main class="pf-page mx-auto max-w-[1440px] px-4 md:px-10">
        <header class="pf-head">
          <h1 class="pf-title">{{ isResubmit ? '修改并重新提交' : '发起一个众筹项目' }}</h1>
          <p class="pf-sub">{{ isResubmit ? '请根据驳回原因补充或修改材料，提交后将重新进入审核。' : '填写项目信息并上传材料，提交后进入审核；审核通过后会在项目大厅展示。' }}</p>
        </header>

        <div v-if="resubmitProject" class="pf-resubmit">
          <span class="pf-resubmit-icon"><i class="ri-error-warning-line"></i></span>
          <div>
            <p class="pf-resubmit-title">正在重新提交：{{ resubmitProject.title }}</p>
            <p class="pf-resubmit-reason">上次驳回原因：{{ resubmitProject.rejectReason }}</p>
          </div>
        </div>

        <div class="pf-layout">
          <form class="pf-form" novalidate @submit.prevent="openDeclaration">
            <section class="pf-card">
              <div class="pf-card-head">
                <span class="pf-step">01</span>
                <div class="pf-card-title">
                  <h2>基本信息</h2>
                  <p>标题与分类决定项目在大厅里的第一印象。</p>
                </div>
              </div>
              <div class="pf-field">
                <label class="pf-label" for="pf-title">项目标题</label>
                <input
                  id="pf-title"
                  class="pf-input"
                  type="text"
                  maxlength="100"
                  autocomplete="off"
                  placeholder="例如：青禾智能温室控制终端"
                  :value="form.title"
                  @input="onTitleInput"
                />
                <span class="pf-counter"><em>{{ form.title.length }}</em>/100</span>
              </div>
              <div class="pf-field">
                <span class="pf-label">项目分类</span>
                <div class="pf-chips">
                  <button
                    v-for="name in categories.map((item) => item.name)"
                    :key="name"
                    type="button"
                    class="pf-chip"
                    :data-category="name"
                    :class="{ 'is-active': form.category === name }"
                    @click="form.category = name"
                  >{{ name }}</button>
                </div>
              </div>
            </section>

            <section class="pf-card">
              <div class="pf-card-head">
                <span class="pf-step">02</span>
                <div class="pf-card-title">
                  <h2>项目介绍</h2>
                  <p>说明你要做什么、为什么值得支持，这段文字会出现在详情页正文。</p>
                </div>
              </div>
              <div class="pf-field">
                <label class="pf-label" for="pf-description">详细介绍</label>
                <textarea
                  id="pf-description"
                  class="pf-input pf-textarea"
                  rows="6"
                  maxlength="2000"
                  placeholder="从问题、方案、进展和资金用途四个方面展开，不少于 20 个字。"
                  :value="form.description"
                  @input="onDescriptionInput"
                ></textarea>
                <span class="pf-counter"><em>{{ form.description.length }}</em>/2000</span>
              </div>
            </section>

            <section class="pf-card">
              <div class="pf-card-head">
                <span class="pf-step">03</span>
                <div class="pf-card-title">
                  <h2>众筹设置</h2>
                  <p>目标金额是项目的募集上限，个人限额是单笔认购的上限。</p>
                </div>
              </div>
              <div class="pf-grid-2">
                <div class="pf-field">
                  <label class="pf-label" for="pf-target">目标金额</label>
                  <div class="pf-money">
                    <span>¥</span>
                    <input
                      id="pf-target"
                      class="pf-input"
                      type="text"
                      inputmode="numeric"
                      placeholder="300,000"
                      :value="targetText"
                      @input="onMoneyInput('target', $event)"
                    />
                  </div>
                </div>
                <div class="pf-field">
                  <label class="pf-label" for="pf-limit">个人限额</label>
                  <div class="pf-money">
                    <span>¥</span>
                    <input
                      id="pf-limit"
                      class="pf-input"
                      :class="{ 'is-invalid': limitError }"
                      type="text"
                      inputmode="numeric"
                      placeholder="5,000"
                      :value="limitText"
                      @input="onMoneyInput('limit', $event)"
                    />
                  </div>
                  <span v-if="limitError" class="pf-error">个人限额不能超过目标金额</span>
                </div>
              </div>
              <div class="pf-field">
                <label class="pf-label" for="pf-deadline">截止日期</label>
                <input
                  id="pf-deadline"
                  v-model="form.deadline"
                  class="pf-input pf-date"
                  :class="{ 'is-invalid': deadlineError }"
                  type="date"
                  :min="deadlineMin"
                />
                <span v-if="deadlineError" class="pf-error">截止日期最早为 {{ formatDate(deadlineMin) }}</span>
                <span class="pf-hint">到期未达标即视为筹款失败。</span>
              </div>
            </section>

            <section class="pf-card">
              <div class="pf-card-head">
                <span class="pf-step">04</span>
                <div class="pf-card-title">
                  <h2>项目图片与材料</h2>
                  <p>第一张图片作为大厅封面，其余会出现在详情页图集里；材料供支持者下载查看。</p>
                </div>
              </div>
              <div class="pf-field">
                <span class="pf-label">项目图片</span>
                <ul class="pf-thumbs">
                  <li v-for="(image, index) in form.images" :key="`${image.url}-${index}`" class="pf-thumb">
                    <img :src="assetUrl(image.url)" :alt="image.name" />
                    <span v-if="index === 0" class="pf-thumb-cover">封面</span>
                    <button type="button" class="pf-thumb-remove" :aria-label="`移除 ${image.name}`" @click="removeImage(index)">
                      <i class="ri-close-line"></i>
                    </button>
                  </li>
                  <li class="pf-thumb pf-thumb-add">
                    <label class="pf-thumb-label" for="pf-images">
                      <i class="ri-add-line"></i>
                      <span>{{ form.images.length ? '继续添加' : '上传图片' }}</span>
                    </label>
                  </li>
                </ul>
                <input id="pf-images" type="file" accept="image/*" multiple hidden @change="onImagesChange" />
                <span class="pf-hint">支持一次选择多张，JPG / PNG，单张不超过 5 MB；已添加 {{ form.images.length }} 张。</span>
              </div>
              <div class="pf-field">
                <span class="pf-label">补充材料</span>
                <div class="pf-docs">
                  <ul class="pf-doc-list">
                    <li v-if="!form.docs.length" class="pf-docs-empty">还没有添加材料</li>
                    <li v-for="(doc, index) in form.docs" :key="`${doc.url}-${index}`" class="pf-doc">
                      <span class="pf-doc-name"><i class="ri-file-3-line"></i>{{ doc.name }}</span>
                      <span class="pf-doc-size">{{ doc.size }}</span>
                      <button type="button" class="pf-doc-remove" :aria-label="`移除 ${doc.name}`" @click="removeDoc(index)">
                        <i class="ri-close-line"></i>
                      </button>
                    </li>
                  </ul>
                  <label class="pf-doc-add" for="pf-docs">
                    <i class="ri-add-line"></i>添加文件（PDF / PPTX / 视频）
                    <input id="pf-docs" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.mp4,.mov" multiple hidden @change="onDocsChange" />
                  </label>
                </div>
              </div>
            </section>

            <div class="pf-actions">
              <router-link class="pf-cancel" :to="{ path: '/', hash: '#hall' }">取消</router-link>
              <button class="pf-submit" type="submit" :disabled="pendingCount > 0 || uploading || submitting">
                <span>{{ submitting ? '提交中…' : '提交审核' }}</span>
                <em v-if="submitHint">{{ submitHint }}</em>
                <em v-else-if="uploading">文件上传中…</em>
              </button>
            </div>
          </form>

          <aside class="pf-side">
            <div class="pf-preview">
              <div class="pf-preview-media">
                <img v-if="previewCover" :src="previewCover" alt="封面预览" />
                <span v-else class="pf-preview-empty"><i class="ri-image-line"></i><em>封面待上传</em></span>
              </div>
              <div class="pf-preview-body">
                <span class="pf-preview-category">{{ form.category || '未选择分类' }}</span>
                <p class="pf-preview-title">{{ form.title.trim() || '项目标题会显示在这里' }}</p>
                <dl class="pf-preview-facts">
                  <div><dt>目标金额</dt><dd>¥ {{ money(form.target) }}</dd></div>
                  <div><dt>个人限额</dt><dd>¥ {{ money(form.limit) }}</dd></div>
                  <div><dt>截止日期</dt><dd>{{ formatDate(form.deadline) }}</dd></div>
                </dl>
              </div>
            </div>

            <div class="pf-side-card">
              <h3 class="pf-side-title">完成情况</h3>
              <ul class="pf-checklist">
                <li v-for="item in checks" :key="item.key" class="pf-check" :class="{ 'is-done': item.done }">
                  <span class="pf-check-icon"><i :class="item.done ? 'ri-check-line' : 'ri-subtract-line'"></i></span>
                  <span>{{ item.label }}</span>
                </li>
              </ul>
              <p class="pf-side-note"><i class="ri-information-line"></i>提交后进入审核，审核结果会通过站内消息通知。</p>
            </div>
          </aside>
        </div>
      </main>
    </template>

    <Teleport to="body">
      <div v-if="declOpen" class="decl-dialog">
        <div class="decl-overlay" @click="declOpen = false"></div>
        <div class="decl-card" role="dialog" aria-modal="true" aria-labelledby="decl-title">
          <header class="decl-head">
            <p class="decl-eyebrow">发布项目 · 提交前确认</p>
            <h2 class="decl-title" id="decl-title">众筹项目发起人合规承诺与责任声明</h2>
          </header>
          <div class="decl-body">
            <p class="contract-preamble">{{ DECLARATION.intro }}</p>
            <template v-for="clause in DECLARATION.clauses" :key="clause.title">
              <h3 class="clause-title">{{ clause.title }}</h3>
              <p v-for="text in clause.items" :key="text" class="clause-text">{{ text }}</p>
            </template>
          </div>
          <footer class="decl-foot">
            <label class="decl-check" for="decl-agree">
              <input id="decl-agree" v-model="declAgree" type="checkbox" />
              <span>我已阅读并确认遵守《众筹项目发起人合规承诺与责任声明》</span>
            </label>
            <div class="decl-actions">
              <button type="button" class="decl-btn is-ghost" @click="declOpen = false">取消</button>
              <button type="button" class="decl-btn is-primary" :disabled="!declAgree || submitting" @click="confirmSubmit">
                {{ submitting ? '提交中…' : '确认提交' }}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div v-if="dialogOpen" class="sign-dialog">
        <div class="sign-dialog-card" role="dialog" aria-modal="true" aria-labelledby="pf-dialog-title">
          <span class="sign-dialog-icon"><i class="ri-file-list-3-line"></i></span>
          <h2 class="sign-dialog-title" id="pf-dialog-title">{{ isResubmit ? '已重新提交，等待审核' : '已提交，等待审核' }}</h2>
          <p class="sign-dialog-copy"><span>{{ Math.max(countdown, 0) }}</span> 秒后返回项目大厅</p>
          <div class="sign-dialog-actions">
            <button type="button" class="sign-dialog-btn is-ghost" @click="resetForm">再发布一个</button>
            <button type="button" class="sign-dialog-btn is-primary" @click="goHall">返回项目大厅</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

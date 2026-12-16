<script setup>
import {
  computed,
  inject,
  nextTick,
  onUnmounted,
  reactive,
  ref,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../../api'
import PageSkeleton from '../../components/client/PageSkeleton.vue'
import { amountText, toChineseAmount } from '../../content/amount'
import { buildContractBlocks } from '../../content/contractContent'

const route = useRoute()
const router = useRouter()
const user = inject('currentUser')
const openAccount = inject('openAccount')
const showToast = inject('showToast')

const loading = ref(true)
const error = ref('')
const submitting = ref(false)
const signed = ref(false)
const agree = ref(false)
const amount = ref('')
const dialogOpen = ref(false)
const countdown = ref(5)
const pagesHost = ref(null)

let countdownTimer = null

const view = reactive({
  projectId: 0,
  projectTitle: '',
  creatorName: '',
  creatorEmail: '',
  investorName: '',
  investorEmail: '',
  targetAmount: 0,
  limitAmount: 0,
  projectCreateTime: '',
  contractNo: '',
  signTime: '',
  amount: 0,
  amountUpper: '',
})

const amountValue = computed(() => Number(amount.value) || 0)
const overLimit = computed(
  () => !signed.value && amountValue.value > Number(view.limitAmount || 0),
)
const signUpper = computed(() => toChineseAmount(amountValue.value))
const canSign = computed(
  () =>
    !signed.value &&
    amountValue.value > 0 &&
    amountValue.value <= Number(view.limitAmount || 0) &&
    agree.value,
)

function pad(value) {
  return String(value).padStart(2, '0')
}

function dateParts(value) {
  if (!value) return null
  const date = new Date(String(value).replace(' ', 'T'))
  if (Number.isNaN(date.getTime())) return null
  return {
    dateText: `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`,
    timeText: `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
  }
}

function provisionalContractNo() {
  const now = new Date()
  return `CF-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-0001`
}

function syncAmounts() {
  if (!pagesHost.value) return
  const lower = pagesHost.value.querySelector('#contract-amount-lower')
  const upper = pagesHost.value.querySelector('#contract-amount-upper')
  const hasAmount = signed.value ? Number(view.amount) > 0 : amountValue.value > 0
  const value = signed.value ? Number(view.amount) : amountValue.value
  if (lower) lower.textContent = hasAmount ? amountText(value) : '——'
  if (upper) upper.textContent = hasAmount ? toChineseAmount(value) : '待填写'
}

function syncSignFields() {
  if (!pagesHost.value) return
  const dateNode = pagesHost.value.querySelector('[data-sign-date]')
  const timeNode = pagesHost.value.querySelector('[data-sign-time]')
  const parts = signed.value ? dateParts(view.signTime) : null
  if (dateNode) dateNode.textContent = parts ? parts.dateText : '——'
  if (timeNode) {
    timeNode.textContent = `签署时间：${parts ? parts.timeText : '——'}`
    timeNode.hidden = !parts
  }
}

function applyStamp() {
  if (!pagesHost.value) return
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<circle cx="50" cy="50" r="47" fill="none" stroke="#b4362e" stroke-width="2.4"/>
<circle cx="50" cy="50" r="40.5" fill="none" stroke="#b4362e" stroke-width="0.7"/>
<text x="50" y="45" text-anchor="middle" font-family="SimSun, serif" font-size="12" fill="#b4362e">${view.creatorName}</text>
<text x="50" y="64" text-anchor="middle" font-family="SimSun, serif" font-size="9" letter-spacing="1.4" fill="#b4362e">电子确认</text>
<text x="50" y="78" text-anchor="middle" font-family="SimSun, serif" font-size="5.4" letter-spacing="1" fill="#b4362e">DIGITAL SEAL</text>
</svg>`
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  pagesHost.value.querySelectorAll('[data-seal]').forEach((node) => {
    node.style.backgroundImage = url
  })
}

function createPage() {
  const page = document.createElement('article')
  page.className = 'contract-page'
  page.innerHTML = `
    <div class="page-body"></div>
    <footer class="page-foot">
      <span>合同编号：${view.contractNo}</span>
      <span class="page-no"></span>
    </footer>`
  pagesHost.value.appendChild(page)
  return page
}

function paginate() {
  const blocks = buildContractBlocks({
    contractNo: view.contractNo,
    projectTitle: view.projectTitle,
    creatorName: view.creatorName,
    creatorEmail: view.creatorEmail,
    investorName: view.investorName,
    investorEmail: view.investorEmail,
    publishDateText: dateParts(view.projectCreateTime)?.dateText || '',
    signedDateText: dateParts(view.signTime)?.dateText || '',
    signedTimeText: dateParts(view.signTime)?.timeText || '',
    signed: signed.value,
  })

  let page = createPage()
  let body = page.querySelector('.page-body')

  blocks.forEach((block) => {
    const node = document.createElement('div')
    node.className = `contract-block${block.cls ? ` ${block.cls}` : ''}`
    node.innerHTML = block.html
    body.appendChild(node)

    const overflow = body.scrollHeight > body.clientHeight + 1
    if (overflow && body.children.length > 1) {
      body.removeChild(node)
      page = createPage()
      body = page.querySelector('.page-body')
      body.appendChild(node)
    }
  })

  const pages = Array.from(pagesHost.value.querySelectorAll('.contract-page'))
  const capacity = pages[0]?.querySelector('.page-body').clientHeight || 0
  const filledHeight = (host) => {
    const kids = host.children
    if (!kids.length) return 0
    const top = host.getBoundingClientRect().top
    const bottom = kids[kids.length - 1].getBoundingClientRect().bottom
    return bottom - top
  }

  if (pages.length > 1) {
    const lastBody = pages[pages.length - 1].querySelector('.page-body')
    const prevBody = pages[pages.length - 2].querySelector('.page-body')
    while (filledHeight(lastBody) < capacity * 0.3 && prevBody.children.length > 2) {
      const moved = prevBody.lastElementChild
      prevBody.removeChild(moved)
      lastBody.insertBefore(moved, lastBody.firstChild)
    }
  }

  pages.forEach((item, index) => {
    item.querySelector('.page-no').textContent = `第 ${index + 1} 页 / 共 ${pages.length} 页`
  })
}

function renderPages() {
  if (!pagesHost.value) return
  pagesHost.value.innerHTML = ''
  paginate()
  applyStamp()
  syncAmounts()
  syncSignFields()
}

function onAmountInput(event) {
  let raw = event.target.value
  const dot = raw.indexOf('.')
  if (dot !== -1 && raw.length - dot - 1 > 2) {
    raw = raw.slice(0, dot + 3)
    event.target.value = raw
  }
  amount.value = raw
  syncAmounts()
}

async function load() {
  if (!user?.value) return
  const projectId = Number(route.params.id)
  if (!projectId) {
    loading.value = false
    error.value = '项目不存在'
    return
  }

  loading.value = true
  error.value = ''
  signed.value = false
  agree.value = false
  dialogOpen.value = false

  try {
    if (route.query.contractId) {
      const { data } = await api.get(`/contracts/${route.query.contractId}`)
      const contract = data.data
      Object.assign(view, {
        projectId: contract.projectId,
        projectTitle: contract.projectTitle,
        creatorName: contract.creatorName,
        creatorEmail: contract.creatorEmail,
        investorName: contract.investorName,
        investorEmail: contract.investorEmail,
        targetAmount: contract.targetAmount,
        limitAmount: contract.targetAmount,
        projectCreateTime: contract.projectCreateTime,
        contractNo: contract.contractNo,
        signTime: contract.signTime,
        amount: contract.supportAmount,
        amountUpper: contract.amountUpper,
      })
      signed.value = true
      agree.value = true
      amount.value = String(contract.supportAmount)
      try {
        const projectResponse = await api.get(`/projects/${contract.projectId}`)
        view.limitAmount = projectResponse.data.data.limitAmount
      } catch {
        /* keep target amount as a fallback */
      }
    } else {
      const { data } = await api.get(`/projects/${projectId}`)
      const project = data.data
      const record = window.localStorage.getItem(`crowd:signed:${projectId}`)
      const stored = record ? JSON.parse(record) : null
      const ownedStored =
        stored &&
        user.value &&
        stored.investorEmail &&
        stored.investorEmail === user.value.email
          ? stored
          : null

      Object.assign(view, {
        projectId: project.projectId,
        projectTitle: project.title,
        creatorName: project.creatorName,
        creatorEmail: project.creatorEmail,
        investorName: user.value.username,
        investorEmail: user.value.email,
        targetAmount: project.targetAmount,
        limitAmount: project.limitAmount,
        projectCreateTime: project.projectCreateTime,
        contractNo: ownedStored?.contractNo || provisionalContractNo(),
        signTime: ownedStored?.signTime || ownedStored?.timeText || '',
        amount: ownedStored?.amount || 0,
        amountUpper: ownedStored?.amount ? toChineseAmount(ownedStored.amount) : '',
      })

      if (ownedStored) {
        signed.value = true
        agree.value = true
        amount.value = String(ownedStored.amount)
      } else {
        amount.value = ''
        agree.value = false
      }
    }

    document.title = `合同签署 · ${view.projectTitle} · 双创众筹管理系统`
    loading.value = false
    await nextTick()
    renderPages()
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (pagesHost.value) renderPages()
      })
    }
  } catch (err) {
    error.value = err.response?.status === 404 ? '项目或合同不存在' : '合同加载失败'
    loading.value = false
  }
}

async function sign() {
  if (!canSign.value || submitting.value) return
  submitting.value = true
  try {
    const { data } = await api.post('/contracts/sign', {
      projectId: view.projectId,
      supportAmount: amountValue.value,
    })
    const contract = data.data
    Object.assign(view, {
      contractNo: contract.contractNo,
      signTime: contract.signTime,
      amount: contract.supportAmount,
      amountUpper: contract.amountUpper,
      creatorName: contract.creatorName,
      creatorEmail: contract.creatorEmail,
      investorName: contract.investorName,
      investorEmail: contract.investorEmail,
    })
    signed.value = true
    agree.value = true

    const parts = dateParts(contract.signTime)
    window.localStorage.setItem(
      `crowd:signed:${view.projectId}`,
      JSON.stringify({
        contractId: contract.contractId,
        contractNo: contract.contractNo,
        amount: Number(contract.supportAmount),
        signTime: contract.signTime,
        investorEmail: contract.investorEmail,
        dateText: parts?.dateText,
        timeText: parts?.timeText,
        signedAt: new Date().toISOString(),
      }),
    )

    await nextTick()
    renderPages()
    dialogOpen.value = true
    startCountdown()
    showToast?.('签署成功')
  } catch (err) {
    showToast?.(err.response?.data?.message || '签署失败')
  } finally {
    submitting.value = false
  }
}

function goProject() {
  window.clearInterval(countdownTimer)
  router.push({ path: `/project/${view.projectId}`, query: { signed: '1' } })
}

function startCountdown() {
  countdown.value = 5
  window.clearInterval(countdownTimer)
  countdownTimer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      window.clearInterval(countdownTimer)
      goProject()
    }
  }, 1000)
}

function stay() {
  window.clearInterval(countdownTimer)
  dialogOpen.value = false
}

watch(
  () => user?.value,
  (next) => {
    if (next) load()
  },
  { immediate: true },
)

watch(
  () => route.params.id,
  () => {
    if (user?.value) load()
  },
)

onUnmounted(() => {
  window.clearInterval(countdownTimer)
  document.title = '双创众筹管理系统 - 创业项目发布与意向认购平台'
})
</script>

<template>
  <div class="contract-body">
    <div v-if="!user" class="gate-page mx-auto max-w-[1440px] px-4 md:px-10">
      <div class="gate-card">
        <span class="gate-icon"><i class="ri-lock-2-line"></i></span>
        <h1 class="gate-title">登录后签署认购协议</h1>
        <p class="gate-copy">签署《众筹项目意向认购协议》需要使用你的账号信息，并与项目发起方一一对应。</p>
        <button type="button" class="gate-btn" @click="openAccount?.('login')">登录 / 注册</button>
        <router-link class="gate-link" :to="{ path: '/', hash: '#hall' }">先去逛逛项目大厅</router-link>
      </div>
    </div>

    <PageSkeleton v-else-if="loading" variant="contract" />

    <div v-else-if="error" class="detail-page mx-auto max-w-[1440px] px-4 md:px-10">
      <p class="pt-10 text-body text-foreground-600">{{ error }}</p>
      <router-link class="detail-more mt-2" :to="{ path: '/', hash: '#hall' }">返回项目大厅<i class="ri-arrow-right-s-line"></i></router-link>
    </div>

    <template v-else>
      <div class="detail-crumb">
        <nav class="detail-crumb-inner mx-auto max-w-[1440px] px-4 md:px-10" aria-label="面包屑">
          <router-link class="crumb-link" :to="{ path: '/', hash: '#hall' }">项目大厅</router-link>
          <i class="ri-arrow-right-s-line crumb-sep"></i>
          <router-link class="crumb-link" :to="`/project/${view.projectId}`">项目详情</router-link>
          <i class="ri-arrow-right-s-line crumb-sep"></i>
          <router-link class="crumb-link crumb-title" :to="`/project/${view.projectId}`">{{ view.projectTitle }}</router-link>
          <i class="ri-arrow-right-s-line crumb-sep"></i>
          <span class="crumb-current" aria-current="page">合同签署</span>
        </nav>
      </div>

      <main class="detail-page mx-auto max-w-[1440px] px-4 md:px-10">
        <div class="contract-layout">
          <div id="contract-pages" ref="pagesHost" class="contract-pages"></div>

          <aside class="sign-panel">
            <p class="sign-eyebrow">合同信息</p>
            <h2 class="sign-title">认购金额</h2>
            <div class="sign-input">
              <span>￥</span>
              <input
                id="sign-amount"
                v-model="amount"
                type="number"
                inputmode="decimal"
                min="0"
                step="0.01"
                :max="view.limitAmount"
                placeholder="0.00"
                :disabled="signed"
                @input="onAmountInput"
              />
            </div>
            <p class="sign-hint">单人限额 ¥{{ Number(view.limitAmount || 0).toLocaleString('zh-CN') }}</p>
            <p v-if="overLimit" class="sign-error">超出单人限额 ¥{{ Number(view.limitAmount || 0).toLocaleString('zh-CN') }}，请调整认购金额。</p>
            <div class="sign-upper">
              <span>人民币（大写）</span>
              <b>{{ signed ? view.amountUpper : (signUpper || '待填写') }}</b>
            </div>
            <label class="sign-agree">
              <input v-model="agree" type="checkbox" :disabled="signed" />
              <span>我已阅读并同意《众筹项目意向认购协议》</span>
            </label>
            <button
              type="button"
              class="sign-submit"
              :disabled="signed || !canSign || submitting"
              @click="sign"
            >{{ signed ? '已签署' : submitting ? '签署中…' : '确认并签署' }}</button>
          </aside>
        </div>
      </main>

      <Teleport to="body">
        <div v-if="dialogOpen" class="sign-dialog">
          <div class="sign-dialog-card" role="dialog" aria-modal="true" aria-labelledby="sign-dialog-title">
            <span class="sign-dialog-icon"><i class="ri-checkbox-circle-fill"></i></span>
            <h2 class="sign-dialog-title" id="sign-dialog-title">签署成功</h2>
            <p class="sign-dialog-copy"><span>{{ Math.max(countdown, 0) }}</span> 秒后返回项目详情页</p>
            <div class="sign-dialog-actions">
              <button type="button" class="sign-dialog-btn is-ghost" @click="stay">再看看</button>
              <button type="button" class="sign-dialog-btn is-primary" @click="goProject">返回项目详情</button>
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>

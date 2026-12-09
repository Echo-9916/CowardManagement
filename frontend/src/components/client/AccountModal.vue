<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import api from '../../api'

const props = defineProps({
  mode: { type: String, default: 'login' },
  initialEmail: { type: String, default: '' },
})

const emit = defineEmits(['close', 'logged-in', 'toast'])

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const INVISIBLE_EMAIL_CHARS = /[​-‍﻿]/g
const DEMO_CODE = '123456'

const activeMode = ref(props.mode || 'login')
const email = ref(props.initialEmail || '')
const password = ref('')
const username = ref('')
const code = ref('')
const showPassword = ref(false)
const error = ref('')
const submitting = ref(false)
const codeSeconds = ref(0)
const emailInput = ref(null)

let codeTimer = null

const heading = computed(() => {
  if (activeMode.value === 'reset') return '找回密码'
  return activeMode.value === 'login' ? '欢迎回来' : '创建账号'
})

const copy = computed(() => {
  if (activeMode.value === 'reset') return '验证注册邮箱后设置新密码。'
  return activeMode.value === 'login'
    ? '登录后可发布项目、参与认购并查看合同。'
    : '注册成功后即可发起项目或参与认购。'
})

const submitLabel = computed(() => {
  if (activeMode.value === 'reset') return '重置密码'
  return activeMode.value === 'login' ? '登录' : '注册并登录'
})

function close() {
  emit('close')
}

function switchMode(mode) {
  activeMode.value = mode
  error.value = ''
  password.value = ''
  code.value = ''
  if (mode !== 'register') username.value = ''
}

function togglePassword() {
  showPassword.value = !showPassword.value
}

function sendCode() {
  if (codeSeconds.value > 0) return
  codeSeconds.value = 60
  emit('toast', '验证码已发送，请查收邮箱')
  codeTimer = window.setInterval(() => {
    codeSeconds.value -= 1
    if (codeSeconds.value <= 0) {
      window.clearInterval(codeTimer)
      codeTimer = null
      codeSeconds.value = 0
    }
  }, 1000)
}

function normalizeEmail() {
  return email.value.replace(INVISIBLE_EMAIL_CHARS, '').trim()
}

function validate() {
  if (!EMAIL_PATTERN.test(normalizeEmail())) {
    error.value = '请输入正确的电子邮箱'
    return false
  }
  if (activeMode.value !== 'login' && code.value.trim() !== DEMO_CODE) {
    error.value = '验证码不正确，请重新输入'
    return false
  }
  if (activeMode.value === 'register' && username.value.trim().length < 2) {
    error.value = '用户名至少 2 个字'
    return false
  }
  if (password.value.length < 6) {
    error.value = activeMode.value === 'reset' ? '新密码至少 6 位' : '密码至少 6 位'
    return false
  }
  return true
}

async function submit() {
  if (submitting.value || !validate()) return

  submitting.value = true
  error.value = ''
  email.value = normalizeEmail()
  const payload = {
    email: email.value,
    password: password.value,
  }

  try {
    if (activeMode.value === 'login') {
      const { data } = await api.post('/auth/login', payload)
      emit('logged-in', data.data)
      emit('toast', `已登录：${data.data.username}`)
      return
    }

    if (activeMode.value === 'register') {
      await api.post('/auth/register', {
        ...payload,
        username: username.value.trim(),
        verifyCode: code.value.trim(),
      })
      const { data } = await api.post('/auth/login', payload)
      emit('logged-in', data.data)
      emit('toast', `注册成功，已自动登录：${data.data.username}`)
      return
    }

    await api.post('/auth/password/reset', {
      ...payload,
      verifyCode: code.value.trim(),
    })
    switchMode('login')
    emit('toast', '密码已重置，请用新密码登录')
  } catch (err) {
    error.value = err.response?.data?.message || '操作失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}

onMounted(async () => {
  document.body.classList.add('acct-lock')
  document.addEventListener('keydown', onKeydown)
  await nextTick()
  emailInput.value?.focus()
})

onUnmounted(() => {
  document.body.classList.remove('acct-lock')
  document.removeEventListener('keydown', onKeydown)
  if (codeTimer) window.clearInterval(codeTimer)
})
</script>

<template>
  <Teleport to="body">
    <div class="acct-dialog">
      <div class="acct-overlay" data-account-close @click="close"></div>
      <div class="acct-card" role="dialog" aria-modal="true" aria-labelledby="acct-title">
        <button type="button" class="acct-close" aria-label="关闭" @click="close"><i class="ri-close-line"></i></button>

        <button v-if="activeMode === 'reset'" type="button" class="acct-back" @click="switchMode('login')">
          <i class="ri-arrow-left-s-line"></i>返回登录
        </button>
        <div v-else class="acct-tabs" role="tablist">
          <button
            type="button"
            class="acct-tab"
            :class="{ 'is-active': activeMode === 'login' }"
            role="tab"
            :aria-selected="activeMode === 'login'"
            @click="switchMode('login')"
          >登录</button>
          <button
            type="button"
            class="acct-tab"
            :class="{ 'is-active': activeMode === 'register' }"
            role="tab"
            :aria-selected="activeMode === 'register'"
            @click="switchMode('register')"
          >注册</button>
        </div>

        <h2 class="acct-title" id="acct-title">{{ heading }}</h2>
        <p class="acct-sub">{{ copy }}</p>

        <form class="acct-form" novalidate @submit.prevent="submit">
          <label class="acct-field">
            <span class="acct-label">电子邮箱</span>
            <input
              ref="emailInput"
              v-model="email"
              class="acct-input"
              type="email"
              placeholder="you@example.com"
              autocomplete="email"
            />
          </label>

          <div v-if="activeMode !== 'login'" class="acct-field">
            <span class="acct-label">邮箱验证码</span>
            <span class="acct-code">
              <input
                v-model="code"
                class="acct-input"
                type="text"
                inputmode="numeric"
                maxlength="6"
                placeholder="6 位数字"
              />
              <button
                type="button"
                class="acct-code-btn"
                :disabled="codeSeconds > 0"
                @click="sendCode"
              >{{ codeSeconds > 0 ? `${codeSeconds}s 后重发` : '获取验证码' }}</button>
            </span>
          </div>

          <label v-if="activeMode === 'register'" class="acct-field">
            <span class="acct-label">用户名</span>
            <input
              v-model="username"
              class="acct-input"
              type="text"
              maxlength="50"
              placeholder="展示在顶栏与合同里"
            />
          </label>

          <div class="acct-field">
            <div class="acct-label-row">
              <label class="acct-label" for="acct-password">{{ activeMode === 'reset' ? '新密码' : '密码' }}</label>
              <button v-if="activeMode === 'login'" type="button" class="acct-forgot" @click="switchMode('reset')">忘记密码？</button>
            </div>
            <span class="acct-pass">
              <input
                id="acct-password"
                v-model="password"
                class="acct-input"
                :type="showPassword ? 'text' : 'password'"
                placeholder="至少 6 位"
                autocomplete="current-password"
              />
              <button
                type="button"
                class="acct-eye"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                @click="togglePassword"
              ><i :class="showPassword ? 'ri-eye-line' : 'ri-eye-off-line'"></i></button>
            </span>
          </div>

          <p v-if="error" class="acct-error">{{ error }}</p>

          <button class="acct-submit" type="submit" :disabled="submitting">
            {{ submitting ? '处理中…' : submitLabel }}
          </button>
        </form>
      </div>
    </div>
  </Teleport>
</template>

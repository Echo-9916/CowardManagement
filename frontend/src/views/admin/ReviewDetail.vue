<script setup>
import { inject, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AdminSkeleton from '../../components/admin/AdminSkeleton.vue'
import api from '../../api'
import { toast } from '../../utils/adminToast'
import { REVIEW_META, STATUS_META, formatDateTime, formatWan } from '../../utils/admin'

const route = useRoute()
const refreshPending = inject('refreshPending')

const item = ref(null)
const loading = ref(true)
const modal = ref(null)
const rejectReason = ref('')
const rejectError = ref('')

function asset(url) {
  return url ? url.replace(/^\.\//, '/') : ''
}

function meta(status) {
  return REVIEW_META[status] || STATUS_META[status] || { label: '未知', badge: 'a-badge--neutral' }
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

function openApprove() {
  modal.value = 'approve'
}

function openReject() {
  rejectReason.value = ''
  rejectError.value = ''
  modal.value = 'reject'
}

async function confirmApprove() {
  try {
    await api.post(`/admin/projects/${route.params.id}/audit`, {
      action: 'APPROVE',
      rejectReason: '',
    })
    toast('已通过审核，项目进入众筹中', 'success')
    modal.value = null
    await load()
    refreshPending?.()
  } catch (err) {
    toast(err.response?.data?.message || '审核失败', 'danger')
  }
}

async function confirmReject() {
  if (!rejectReason.value.trim()) {
    rejectError.value = '请填写驳回原因'
    return
  }
  try {
    await api.post(`/admin/projects/${route.params.id}/audit`, {
      action: 'REJECT',
      rejectReason: rejectReason.value.trim(),
    })
    toast('已驳回项目', 'danger')
    modal.value = null
    await load()
    refreshPending?.()
  } catch (err) {
    toast(err.response?.data?.message || '审核失败', 'danger')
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
          <h1 class="a-pagehead__title">项目审核</h1>
          <p class="a-pagehead__trail">
            <router-link to="/workbench">工作台</router-link> /
            <router-link to="/review">项目审核</router-link> / {{ item.title }}
          </p>
        </div>
        <div class="a-pagehead__actions">
          <router-link class="a-btn a-btn--ghost" to="/review"><i class="ph ph-arrow-left"></i>返回列表</router-link>
          <span class="a-badge" :class="meta(item.status).badge">{{ meta(item.status).label }}</span>
        </div>
      </div>

      <div class="a-grid a-section-gap">
        <div class="a-stack a-col-8">
          <section class="a-card a-card--bordered">
            <div class="a-card__head">
              <h2 class="a-card__title">基本信息</h2>
              <span class="a-card__meta">来自发起人提交</span>
            </div>
            <div class="a-def">
              <div class="a-def__item"><span class="a-def__label">项目编号</span><span class="a-def__value">#{{ item.projectId }}</span></div>
              <div class="a-def__item"><span class="a-def__label">项目分类</span><span class="a-def__value">{{ item.categoryName }}</span></div>
              <div class="a-def__item"><span class="a-def__label">目标金额</span><span class="a-def__value is-num">¥{{ formatWan(item.targetAmount) }} 万</span></div>
              <div class="a-def__item"><span class="a-def__label">单人限额</span><span class="a-def__value is-num">¥{{ Number(item.limitAmount || 0).toLocaleString('zh-CN') }}</span></div>
              <div class="a-def__item"><span class="a-def__label">截止日期</span><span class="a-def__value">{{ formatDateTime(item.deadline) }}</span></div>
              <div class="a-def__item"><span class="a-def__label">提交时间</span><span class="a-def__value">{{ formatDateTime(item.projectCreateTime) }}</span></div>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head">
              <h2 class="a-card__title">项目介绍</h2>
              <span class="a-card__meta">{{ item.description?.length || 0 }} 字</span>
            </div>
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
              <div v-if="!(item.materials?.docs?.length)" class="a-doc">
                <span class="a-doc__icon"><i class="ph ph-file-dashed"></i></span>
                <div class="a-doc__main">
                  <p class="a-doc__name">未上传文档</p>
                  <p class="a-doc__meta">缺少商业计划书会影响审核通过</p>
                </div>
              </div>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">审核记录</h2></div>
            <div class="a-timeline">
              <div
                v-for="(row, index) in item.history || []"
                :key="`${row.action}-${index}`"
                class="a-timeline__row"
                :class="{ 'is-active': index === (item.history?.length || 0) - 1 && item.status === 0 }"
              >
                <span class="a-timeline__dot"></span>
                <p class="a-timeline__title">{{ row.action }}</p>
                <p class="a-timeline__meta">{{ formatDateTime(row.time) }} · {{ row.note }}</p>
              </div>
            </div>
          </section>
        </div>

        <div class="a-stack a-col-4 a-rail">
          <section class="a-card a-card--bordered">
            <div class="a-card__head">
              <h2 class="a-card__title">审核要点</h2>
              <span class="a-card__meta">{{ (item.checks || []).filter((check) => check.pass).length }}/{{ item.checks?.length || 0 }} 项通过</span>
            </div>
            <div class="a-checks">
              <div v-for="check in item.checks || []" :key="check.key" class="a-checkrow" :class="check.pass ? 'is-ok' : 'is-bad'">
                <span class="a-checkrow__icon"><i class="ph" :class="check.pass ? 'ph-check-circle' : 'ph-warning-circle'"></i></span>
                <div>
                  <p class="a-checkrow__label">{{ check.label }}</p>
                  <p class="a-checkrow__note">{{ check.note }}</p>
                </div>
              </div>
            </div>
          </section>

          <section class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">发起人</h2></div>
            <div class="a-owner">
              <span class="a-owner__avatar">{{ item.creatorName?.slice(0, 1) }}</span>
              <div>
                <p class="a-owner__name">{{ item.creatorName }}</p>
                <p class="a-owner__mail">{{ item.creatorEmail }}</p>
              </div>
            </div>
          </section>

          <section v-if="item.status === 0" class="a-card a-card--bordered a-sticky">
            <div class="a-card__head"><h2 class="a-card__title">审核操作</h2></div>
            <div class="a-actioncard">
              <p class="a-actioncard__note">通过后项目立即进入众筹中；驳回需要填写原因，发起人可修改后重新提交。</p>
              <button type="button" class="a-btn a-btn--primary a-btn--block" @click="openApprove">
                <i class="ph ph-check"></i>通过审核
              </button>
              <button type="button" class="a-btn a-btn--danger a-btn--block" @click="openReject">
                <i class="ph ph-x"></i>驳回项目
              </button>
            </div>
          </section>

          <section v-else class="a-card a-card--bordered">
            <div class="a-card__head"><h2 class="a-card__title">审核结果</h2></div>
            <div class="a-actioncard">
              <span class="a-badge" :class="meta(item.status).badge">{{ meta(item.status).label }}</span>
              <p class="a-actioncard__note">
                {{ item.status === 4 ? '该项目已被驳回，发起人修改材料后可重新提交。' : '该项目已通过审核，已进入众筹中并通知发起人。' }}
              </p>
              <router-link class="a-btn a-btn--ghost" to="/review">返回审核列表</router-link>
            </div>
          </section>
        </div>
      </div>
    </template>

    <Teleport to="body">
      <div v-if="modal" class="a-modal">
        <div class="a-modal__overlay" @click="modal = null"></div>
        <div class="a-modal__card" role="dialog" aria-modal="true">
          <template v-if="modal === 'approve'">
            <h2 class="a-modal__title">确认通过审核</h2>
            <p class="a-modal__text">《{{ item?.title }}》通过后将进入众筹中，用户在项目大厅即可看到并参与认购。</p>
            <div class="a-modal__actions">
              <button type="button" class="a-btn a-btn--ghost" @click="modal = null">取消</button>
              <button type="button" class="a-btn a-btn--primary" @click="confirmApprove">确认通过</button>
            </div>
          </template>
          <template v-else>
            <h2 class="a-modal__title">驳回项目</h2>
            <p class="a-modal__text">驳回后发起人会收到通知，可修改材料后重新提交。</p>
            <div class="a-field">
              <label class="a-field__label">驳回原因</label>
              <textarea v-model="rejectReason" class="a-textarea" placeholder="写明需要补充或修改的内容，便于发起人一次改到位"></textarea>
              <span v-if="rejectError" class="a-field__hint" style="color: #b42318">{{ rejectError }}</span>
            </div>
            <div class="a-modal__actions">
              <button type="button" class="a-btn a-btn--ghost" @click="modal = null">取消</button>
              <button type="button" class="a-btn a-btn--primary" @click="confirmReject">确认驳回</button>
            </div>
          </template>
        </div>
      </div>
    </Teleport>
  </main>
</template>

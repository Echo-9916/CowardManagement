export const STATUS_META = {
  0: { label: '审核中', badge: 'a-badge--warning' },
  1: { label: '众筹中', badge: 'a-badge--primary' },
  2: { label: '筹款成功', badge: 'a-badge--success' },
  3: { label: '筹款失败', badge: 'a-badge--neutral' },
  4: { label: '已驳回', badge: 'a-badge--danger' },
}

export const REVIEW_META = {
  0: { label: '待审核', badge: 'a-badge--warning' },
  1: { label: '已通过', badge: 'a-badge--success' },
  4: { label: '已驳回', badge: 'a-badge--danger' },
}

export function formatWan(value) {
  const amount = Number(value || 0) / 10000
  return amount.toFixed(1).replace(/\.0$/, '')
}

export function formatDate(value, withTime = false) {
  if (!value) return '—'
  const text = String(value).replace('T', ' ')
  return withTime ? text.slice(0, 19) : text.slice(0, 10)
}

export function formatDateTime(value) {
  return formatDate(value, true)
}

export function formatAmount(value) {
  return Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

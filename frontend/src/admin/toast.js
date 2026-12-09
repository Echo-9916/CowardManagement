import { reactive } from 'vue'

export const toasts = reactive([])
let nextId = 0

export function toast(message, type = 'success') {
  const item = { id: ++nextId, message, type }
  toasts.push(item)
  window.setTimeout(() => {
    const index = toasts.findIndex((entry) => entry.id === item.id)
    if (index >= 0) toasts.splice(index, 1)
  }, 2400)
}

const DIGITS = '零壹贰叁肆伍陆柒捌玖'
const UNITS = ['', '拾', '佰', '仟']
const BIG = ['', '万', '亿', '万亿']

export function toChineseAmount(value) {
  const num = Math.round(Number(value) * 100) / 100
  if (!Number.isFinite(num) || num <= 0) return ''

  const yuan = Math.floor(num)
  const rest = Math.round((num - yuan) * 100)
  const jiao = Math.floor(rest / 10)
  const fen = rest % 10

  let out = ''

  if (yuan > 0) {
    const groups = []
    let remaining = yuan
    do {
      groups.unshift(remaining % 10000)
      remaining = Math.floor(remaining / 10000)
    } while (remaining > 0)

    groups.forEach((group, index) => {
      const bigIndex = groups.length - 1 - index
      if (group === 0) {
        const hasLater = groups.slice(index + 1).some((g) => g > 0)
        if (out && hasLater && !out.endsWith('零')) out += '零'
        return
      }

      const str = String(group).padStart(4, '0')
      let segment = ''
      let pendingZero = false

      for (let i = 0; i < 4; i += 1) {
        const digit = Number(str[i])
        const unitIndex = 3 - i
        if (digit === 0) {
          pendingZero = true
          continue
        }
        if (pendingZero && segment) segment += '零'
        pendingZero = false
        segment += DIGITS[digit] + UNITS[unitIndex]
      }

      if (str[0] === '0' && out && !out.endsWith('零')) out += '零'
      out += segment + BIG[bigIndex]
    })

    out += '元'
  } else {
    out = '零元'
  }

  if (jiao === 0 && fen === 0) return `${out}整`
  if (fen === 0) return `${out}${DIGITS[jiao]}角整`
  if (jiao === 0) return `${out}零${DIGITS[fen]}分`
  return `${out}${DIGITS[jiao]}角${DIGITS[fen]}分`
}

export function amountText(value) {
  return Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

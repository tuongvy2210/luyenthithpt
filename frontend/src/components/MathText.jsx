import React, { useMemo } from 'react'
import katex from 'katex'

/**
 * Regular Expression nhan dien cac dinh dang cong thuc toan LaTeX:
 * 1. $$ ... $$ (display/block mode)
 * 2. \[ ... \] (display/block mode)
 * 3. $ ... $   (inline mode, khong vuot qua dong moi)
 * 4. \( ... \) (inline mode)
 */
const MATH_REGEX = /(?:\$\$([\s\S]+?)\$\$)|(?:\\\[([\s\S]+?)\\\])|(?:\$([^\$\r\n]+?)\$)|(?:\\\(([\s\S]+?)\\\))/g

/** Escape HTML cho phần văn bản thuần ngoài công thức LaTeX để chống Stored XSS */
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}

/**
 * Chuyen doi chuoi van ban co chua bieu thuc LaTeX sang chuoi HTML da duoc KaTeX bien dich
 * và escape an toàn toàn bộ phần văn bản ngoài công thức toán.
 */
export function renderLatexToHtml(text) {
  if (!text || typeof text !== 'string') return ''

  // Neu khong chua ky tu dac biet cua cong thuc toan, escape va tra ve an toan
  if (!text.includes('$') && !text.includes('\\')) {
    return escapeHtml(text)
  }

  try {
    let result = ''
    let lastIndex = 0
    let afterBlock = false
    MATH_REGEX.lastIndex = 0

    // Cong thuc dang khoi tu chiem rieng mot dong, nen bo ky tu xuong dong sat no de khong bi thua dong trong
    const plainText = (str, beforeBlock) => {
      let s = str
      if (afterBlock) s = s.replace(/^[ \t]*\r?\n/, '')
      if (beforeBlock) s = s.replace(/\r?\n[ \t]*$/, '')
      return escapeHtml(s)
    }
    let match

    while ((match = MATH_REGEX.exec(text)) !== null) {
      const [full, b1, b2, i1, i2] = match
      const math = b1 || b2 || i1 || i2
      const isBlock = Boolean(b1 || b2)

      if (match.index > lastIndex) {
        result += plainText(text.slice(lastIndex, match.index), isBlock)
      }

      if (!math || !math.trim()) {
        result += escapeHtml(full)
      } else {
        try {
          result += katex.renderToString(math.trim(), {
            throwOnError: false,
            displayMode: isBlock,
            output: 'htmlAndMathml',
          })
        } catch (err) {
          result += `<span class="katex-error" title="${escapeHtml(err)}">${escapeHtml(full)}</span>`
        }
      }

      lastIndex = match.index + full.length
      afterBlock = isBlock
    }

    if (lastIndex < text.length) {
      result += plainText(text.slice(lastIndex), false)
    }

    return result
  } catch {
    return escapeHtml(text)
  }
}

/**
 * Component hien thi text co chua bieu thuc toan LaTeX
 */
export default React.memo(function MathText({
  text,
  className = '',
  as: Component = 'span',
  ...props
}) {
  const str = text === null || text === undefined ? null : String(text)
  const hasLatex = str !== null && (str.includes('$') || str.includes('\\'))
  // Hook phai goi o moi lan render, truoc moi lenh return, de React giu dung thu tu hook
  const html = useMemo(() => (hasLatex ? renderLatexToHtml(str) : ''), [str, hasLatex])

  if (str === null) return null

  if (!hasLatex) {
    return <Component className={`math-text ${className}`.trim()} {...props}>{str}</Component>
  }

  return (
    <Component
      className={`math-text math-rendered ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
      {...props}
    />
  )
})

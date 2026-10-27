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

/**
 * Chuyen doi chuoi van ban co chua bieu thuc LaTeX sang chuoi HTML da duoc KaTeX bien dich
 */
export function renderLatexToHtml(text) {
  if (!text || typeof text !== 'string') return ''

  // Neu khong chua ky tu dac biet cua cong thuc toan, tra ve van ban an toan
  if (!text.includes('$') && !text.includes('\\')) {
    return text
  }

  try {
    return text.replace(MATH_REGEX, (match, b1, b2, i1, i2) => {
      const math = b1 || b2 || i1 || i2
      const isBlock = Boolean(b1 || b2)
      if (!math || !math.trim()) return match

      try {
        return katex.renderToString(math.trim(), {
          throwOnError: false,
          displayMode: isBlock,
          output: 'htmlAndMathml',
        })
      } catch (err) {
        return `<span class="katex-error" title="${err}">${match}</span>`
      }
    })
  } catch (e) {
    return text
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
  if (text === null || text === undefined) return null

  const str = String(text)
  const hasLatex = str.includes('$') || str.includes('\\')

  if (!hasLatex) {
    return <Component className={className} {...props}>{str}</Component>
  }

  const html = useMemo(() => renderLatexToHtml(str), [str])

  return (
    <Component
      className={`math-rendered ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
      {...props}
    />
  )
})

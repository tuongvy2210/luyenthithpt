import MathText from '../MathText'
import { MATH_EXAMPLES } from '../../utils/examExcel'

/** Huong dan ngan cach viet cong thuc toan (LaTeX) khi nhap cau hoi bang Excel; mac dinh thu gon */
export default function MathSyntaxHint() {
  return (
    <details className="math-hint">
      <summary>Cách viết công thức toán trong file Excel</summary>
      <p>
        Đặt công thức giữa hai dấu <code>$ ... $</code> (cùng dòng với chữ) hoặc <code>$$ ... $$</code> (một dòng riêng).
        Phần ngoài dấu <code>$</code> là chữ thường. Số mũ, chỉ số nhiều ký tự phải bọc trong <code>{'{ }'}</code>:
        viết <code>{'$e^{g(t)}$'}</code>, không viết <code>$e^g(t)$</code>. File mẫu có sẵn sheet hướng dẫn này.
      </p>
      <table className="math-hint__table">
        <thead>
          <tr><th>Gõ trong ô Excel</th><th>Hiển thị</th><th>Ý nghĩa</th></tr>
        </thead>
        <tbody>
          {MATH_EXAMPLES.map(([code, meaning]) => (
            <tr key={code}>
              <td><code>{code}</code></td>
              <td><MathText text={code} /></td>
              <td>{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MapPin, Clock, Send } from 'lucide-react'

// Thong tin lien he hien thi tren trang "Lien he": sua tai day khi co thong tin that
const CONTACT = {
  email: 'hotro@onthithpt.edu.vn',
  address: 'Trường Đại học Sư phạm Kỹ thuật TP.HCM, Võ Văn Ngân, TP. Thủ Đức, TP.HCM',
  hours: 'Thứ Hai – Thứ Sáu, 8:00 – 17:00',
}
const UPDATED = '10/2026'

function InfoLayout({ title, subtitle, children }) {
  useEffect(() => { window.scrollTo(0, 0) }, [title])
  return (
    <div className="container info-page">
      <div className="page-banner">
        <h1 className="page-banner__title">{title}</h1>
        <p className="page-banner__desc">{subtitle}</p>
      </div>
      <div className="info-card card">{children}</div>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="info-section">
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export function AboutPage() {
  return (
    <InfoLayout title="Giới thiệu" subtitle="Ôn Thi THPT – nền tảng luyện thi tốt nghiệp THPT, hoàn toàn miễn phí.">
      <Section title="Chúng tôi là ai?">
        <p>
          Ôn Thi THPT là nền tảng luyện thi trực tuyến dành cho học sinh lớp 10, 11, 12, được xây dựng trong khuôn khổ
          đề tài tiểu luận chuyên ngành. Mục tiêu của dự án là giúp học sinh ôn tập có hệ thống, biết mình đang yếu ở đâu
          và nên ôn gì trước, thay vì học dàn trải.
        </p>
      </Section>
      <Section title="Bạn có thể làm gì ở đây?">
        <ul>
          <li><strong>Kho đề thi phong phú:</strong> lọc theo môn học hoặc tìm theo tên đề, gồm đề thi thử và đề chính thức.</li>
          <li><strong>Thi thử đúng cấu trúc:</strong> đủ ba dạng câu hỏi trắc nghiệm, đúng/sai và trả lời ngắn, có đồng hồ đếm ngược.</li>
          <li><strong>Chấm điểm tức thì:</strong> xem điểm, đáp án đúng và kết quả đúng/sai từng câu ngay sau khi nộp bài.</li>
          <li><strong>Phân tích học tập:</strong> thống kê tỉ lệ làm đúng theo từng chủ đề và gợi ý chủ đề nên ôn tập trước.</li>
          <li><strong>Quản lý luyện tập:</strong> lưu lại lịch sử làm bài, điểm trung bình và tiến bộ của bạn.</li>
        </ul>
      </Section>
      <Section title="Công nghệ">
        <p>
          Hệ thống gồm giao diện web xây dựng bằng React và máy chủ Node.js/TypeScript với cơ sở dữ liệu MySQL.
          Phần phân tích học tập dùng mô hình BKT (Bayesian Knowledge Tracing) để ước lượng mức nắm vững từng chủ đề
          từ lịch sử làm bài thật của bạn, rồi xếp hạng chủ đề nên ôn trước. Lộ trình ôn tập theo ngày được mô hình
          ngôn ngữ lớn (LLM) sắp xếp dựa trên kết quả đó và được hệ thống kiểm tra lại trước khi hiển thị; khi AI
          không phản hồi, hệ thống tự dùng lộ trình mẫu. Thông tin cá nhân như họ tên, email, số điện thoại không
          được gửi cho AI.
        </p>
      </Section>
      <p className="info-cta">
        <Link to="/exams" className="btn btn--primary">Bắt đầu luyện đề</Link>
      </p>
    </InfoLayout>
  )
}

export function PrivacyPage() {
  return (
    <InfoLayout title="Chính sách bảo mật" subtitle={`Cách Ôn Thi THPT thu thập, sử dụng và bảo vệ thông tin của bạn. Cập nhật lần cuối: ${UPDATED}.`}>
      <Section title="1. Thông tin chúng tôi thu thập">
        <ul>
          <li>Thông tin tài khoản: họ tên, email, số điện thoại, lớp, giới tính, kỳ thi mục tiêu và ảnh đại diện (nếu bạn cung cấp).</li>
          <li>Khi đăng nhập bằng Google: tên, email và ảnh đại diện từ tài khoản Google của bạn. Chúng tôi không nhận được mật khẩu Google.</li>
          <li>Dữ liệu học tập: các bài đã làm, câu trả lời, điểm số và thời gian làm bài.</li>
        </ul>
      </Section>
      <Section title="2. Mục đích sử dụng">
        <ul>
          <li>Tạo và quản lý tài khoản, xác thực đăng nhập, gửi mã OTP và email đặt lại mật khẩu.</li>
          <li>Chấm điểm, lưu lịch sử và phân tích mức độ thành thạo để gợi ý nội dung ôn tập.</li>
          <li>Cải thiện chất lượng đề thi và trải nghiệm sử dụng.</li>
        </ul>
      </Section>
      <Section title="3. Lưu trữ và bảo vệ">
        <p>
          Mật khẩu được mã hoá một chiều trước khi lưu, không ai (kể cả quản trị viên) xem được mật khẩu gốc.
          Phiên đăng nhập dùng mã truy cập có thời hạn và có thể thu hồi khi đăng xuất. Chúng tôi áp dụng giới hạn số lần
          đăng nhập sai để hạn chế dò mật khẩu.
        </p>
      </Section>
      <Section title="4. Chia sẻ thông tin">
        <p>
          Chúng tôi không bán hay trao đổi thông tin cá nhân của bạn cho bên thứ ba. Thông tin chỉ được dùng nội bộ
          trong hệ thống hoặc khi pháp luật yêu cầu.
        </p>
      </Section>
      <Section title="5. Quyền của bạn">
        <p>
          Bạn có thể xem và chỉnh sửa thông tin cá nhân, đổi mật khẩu trong trang Hồ sơ bất kỳ lúc nào. Nếu muốn xoá tài khoản
          và dữ liệu liên quan, vui lòng liên hệ với chúng tôi qua trang <Link to="/contact">Liên hệ</Link>.
        </p>
      </Section>
      <Section title="6. Thay đổi chính sách">
        <p>Chính sách có thể được cập nhật; phiên bản mới nhất luôn hiển thị tại trang này cùng ngày cập nhật.</p>
      </Section>
    </InfoLayout>
  )
}

export function TermsPage() {
  return (
    <InfoLayout title="Điều khoản sử dụng" subtitle={`Vui lòng đọc kỹ trước khi sử dụng Ôn Thi THPT. Cập nhật lần cuối: ${UPDATED}.`}>
      <Section title="1. Chấp nhận điều khoản">
        <p>Khi tạo tài khoản hoặc sử dụng dịch vụ, bạn đồng ý tuân thủ các điều khoản dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng.</p>
      </Section>
      <Section title="2. Tài khoản người dùng">
        <ul>
          <li>Bạn cần cung cấp thông tin chính xác và chịu trách nhiệm bảo mật tài khoản, mật khẩu của mình.</li>
          <li>Không chia sẻ tài khoản cho người khác hoặc dùng tài khoản của người khác khi chưa được phép.</li>
          <li>Chúng tôi có quyền khoá tài khoản vi phạm điều khoản hoặc có dấu hiệu lạm dụng.</li>
        </ul>
      </Section>
      <Section title="3. Quy tắc sử dụng">
        <ul>
          <li>Không can thiệp, tấn công, dò quét hoặc làm gián đoạn hệ thống.</li>
          <li>Không sao chép hàng loạt đề thi, đáp án để phân phối lại hoặc sử dụng vào mục đích thương mại.</li>
          <li>Không đăng tải nội dung vi phạm pháp luật hoặc xâm phạm quyền của người khác.</li>
        </ul>
      </Section>
      <Section title="4. Nội dung học tập">
        <p>
          Đề thi và đáp án được cung cấp nhằm mục đích ôn tập, tham khảo. Chúng tôi cố gắng đảm bảo tính chính xác nhưng
          không cam kết nội dung luôn hoàn toàn không có sai sót, và kết quả trên hệ thống không thay thế kết quả thi chính thức.
          Gợi ý phân tích học tập mang tính tham khảo.
        </p>
      </Section>
      <Section title="5. Sở hữu trí tuệ">
        <p>Giao diện, mã nguồn và cách tổ chức nội dung thuộc về nhóm phát triển Ôn Thi THPT. Các đề thi có nguồn gốc từ Bộ Giáo dục và Đào tạo hoặc các tác giả khác thuộc quyền của chủ sở hữu tương ứng.</p>
      </Section>
      <Section title="6. Giới hạn trách nhiệm">
        <p>Dịch vụ được cung cấp "nguyên trạng", miễn phí. Chúng tôi không chịu trách nhiệm đối với thiệt hại phát sinh do gián đoạn dịch vụ hoặc việc sử dụng kết quả luyện tập.</p>
      </Section>
      <Section title="7. Thay đổi điều khoản">
        <p>Điều khoản có thể được điều chỉnh. Việc tiếp tục sử dụng sau khi thay đổi được hiểu là bạn đã chấp nhận phiên bản mới.</p>
      </Section>
      <p className="info-note">Xem thêm <Link to="/privacy">Chính sách bảo mật</Link> để biết cách chúng tôi xử lý dữ liệu của bạn.</p>
    </InfoLayout>
  )
}

export function ContactPage() {
  return (
    <InfoLayout title="Liên hệ" subtitle="Bạn có câu hỏi, góp ý hoặc phát hiện lỗi đề thi? Hãy cho chúng tôi biết.">
      <div className="contact-grid">
        <div className="contact-item">
          <span className="contact-item__icon"><Mail size={22} /></span>
          <div><strong>Email</strong><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></div>
        </div>
        <div className="contact-item">
          <span className="contact-item__icon"><MapPin size={22} /></span>
          <div><strong>Địa chỉ</strong><span>{CONTACT.address}</span></div>
        </div>
        <div className="contact-item">
          <span className="contact-item__icon"><Clock size={22} /></span>
          <div><strong>Thời gian hỗ trợ</strong><span>{CONTACT.hours}</span></div>
        </div>
      </div>
      <Section title="Khi liên hệ, bạn nên cung cấp">
        <ul>
          <li>Email tài khoản đang dùng (nếu liên quan đến tài khoản).</li>
          <li>Tên đề thi và số câu nếu bạn báo lỗi nội dung đề.</li>
          <li>Mô tả ngắn gọn, kèm ảnh chụp màn hình nếu có.</li>
        </ul>
      </Section>
      <p className="info-cta">
        <a href={`mailto:${CONTACT.email}?subject=Liên hệ Ôn Thi THPT`} className="btn btn--primary">
          <Send size={16} className="ico" /> Gửi email cho chúng tôi
        </a>
      </p>
    </InfoLayout>
  )
}

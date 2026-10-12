/**
 * Chuẩn hóa số điện thoại:
 * - Loại bỏ các ký tự phân cách như khoảng trắng, dấu gạch ngang, dấu chấm, dấu ngoặc.
 * - Chuẩn hóa đầu số quốc tế Việt Nam (+84 hoặc 84) về đầu 0.
 */
export function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone || typeof phone !== 'string') return null;
  let cleaned = phone.replace(/[\s().-]/g, '').trim();
  if (!cleaned) return null;
  if (cleaned.startsWith('+84')) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.startsWith('84') && cleaned.length >= 11) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
}

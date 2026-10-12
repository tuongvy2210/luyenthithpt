import crypto from 'crypto';

/**
 * Băm chuỗi (mã OTP, token xác thực...) bằng SHA-256
 */
export function hashSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

/**
 * So sánh an toàn chống tấn công Timing (Timing Attack) bằng crypto.timingSafeEqual.
 * Hỗ trợ so sánh trực tiếp hai chuỗi hash SHA-256 hoặc tự động băm input thô nếu cần.
 */
export function timingSafeCompare(storedHash: string, inputRawOrHash: string): boolean {
  if (!storedHash || !inputRawOrHash) return false;

  // Nếu input đã là mã băm SHA-256 (64 ký tự hex) thì so sánh trực tiếp, ngược lại tự động băm SHA-256
  const candidateHash =
    inputRawOrHash.length === 64 && /^[0-9a-f]{64}$/i.test(inputRawOrHash)
      ? inputRawOrHash
      : hashSecret(inputRawOrHash);

  const bufA = Buffer.from(storedHash, 'utf8');
  const bufB = Buffer.from(candidateHash, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_CALLBACK_URL'];
const missing = required.filter((k) => process.env[k] === undefined || process.env[k] === null);
if (missing.length) {
  console.error(`✖ Thiếu biến môi trường trong file .env: ${missing.join(', ')}`);
  process.exit(1);
}

function parseDurationToSeconds(duration: string | undefined, defaultSeconds: number): number {
  if (!duration) return defaultSeconds;
  const match = duration.trim().match(/^(\d+)([smhd])?$/i);
  if (!match) return defaultSeconds;
  const val = parseInt(match[1], 10);
  const unit = (match[2] || 's').toLowerCase();
  switch (unit) {
    case 's': return val;
    case 'm': return val * 60;
    case 'h': return val * 3600;
    case 'd': return val * 86400;
    default: return defaultSeconds;
  }
}

const rawAccessExpires = process.env.JWT_ACCESS_EXPIRES || '15m';
const parsedAccessSeconds = process.env.JWT_ACCESS_EXPIRES_IN_SECONDS
  ? Number(process.env.JWT_ACCESS_EXPIRES_IN_SECONDS)
  : parseDurationToSeconds(rawAccessExpires, 900); // Mặc định 15 phút (900 giây)

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 8080,
  // Số proxy đứng trước app (vd 1 khi chạy sau nginx) để lấy đúng IP client cho rate limit.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  db: {
    host: process.env.DB_HOST as string,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER as string,
    password: process.env.DB_PASSWORD as string,
    database: process.env.DB_NAME as string,
    ssl: String(process.env.DB_SSL).toLowerCase() === 'true',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET as string,
    refreshSecret: process.env.JWT_REFRESH_SECRET as string,
    accessExpires: rawAccessExpires,
    accessExpiresInSeconds: parsedAccessSeconds,
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  },
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 10,
  admin: {
    name: process.env.ADMIN_NAME || 'Quan tri vien',
    email: (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase(),
    // Khong dat mat khau mac dinh trong ma nguon: bat buoc khai bao ADMIN_PASSWORD trong .env (BUG-10)
    password: process.env.ADMIN_PASSWORD || '',
  },
  mail: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID as string,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    callbackUrl: process.env.GOOGLE_CALLBACK_URL as string,
  },
  // LLM (OpenAI) sắp xếp lộ trình ôn tập (tùy chọn). Không có OPENAI_API_KEY thì dùng lộ trình rule-based.
  llm: {
    apiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.LLM_MODEL || 'gpt-5-mini',
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS) || 30_000,
    cacheTtlMinutes: Number(process.env.LLM_PLAN_CACHE_MINUTES) || 360,
    // Giá (USD / 1 triệu token) để ước tính chi phí trong nhật ký; để trống thì dùng giá tham khảo trong ai/llmPlanner.ts
    prices: {
      input: Number(process.env.LLM_PRICE_INPUT_PER_1M) || 0,
      cachedInput: Number(process.env.LLM_PRICE_CACHED_INPUT_PER_1M) || 0,
      output: Number(process.env.LLM_PRICE_OUTPUT_PER_1M) || 0,
    },
  },
};

export type EnvConfig = typeof env;
export default env;

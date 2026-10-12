import app from './app';
import env from './config/env';
import { pool, testConnection } from './config/db';
import { startCleanupCron, runCleanupJob } from './jobs/cleanup.job';

async function start(): Promise<void> {
  try {
    await testConnection();
    console.log(`✔ Đã kết nối MySQL: ${env.db.host}:${env.db.port}/${env.db.database}`);
  } catch (err) {
    const error = err as { code?: string; message: string };
    console.error(`✖ Không kết nối được MySQL (${error.code || 'ERR'}): ${error.message}`);
    if (error.code === 'ER_BAD_DB_ERROR') console.error('  → Database chưa tồn tại. Chạy:  npm run db:init');
    process.exit(1);
  }

  // Chạy dọn dẹp một lần khi khởi động và lên lịch cron định kỳ mỗi 1 giờ
  runCleanupJob().catch(() => {});
  const cleanupTimer = startCleanupCron(60 * 60 * 1000);

  const server = app.listen(env.port, () => {
    console.log(`✔ Server chạy tại http://localhost:${env.port}  (health: /api/health)`);
  });

  const shutdown = (): void => {
    clearInterval(cleanupTimer);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();

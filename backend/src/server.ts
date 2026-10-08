import app from './app';
import env from './config/env';
import { pool, testConnection } from './config/db';
import { cleanExpired as cleanPendingUsers } from './models/pendingUser.model';
import { cleanExpired as cleanPasswordResets } from './models/passwordReset.model';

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

  // Periodic cleanup job running every 1 hour for expired pending OTPs and password resets
  const cleanupTimer = setInterval(() => {
    Promise.all([cleanPendingUsers(), cleanPasswordResets()])
      .then(([pendingCount, resetCount]) => {
        if (pendingCount > 0 || resetCount > 0) {
          console.log(`[Cron Job] Cleaned up ${pendingCount} expired pending registrations and ${resetCount} expired password resets.`);
        }
      })
      .catch((err: Error) => {
        console.error('[Cron Job Error] Failed to clean expired records:', err.message);
      });
  }, 60 * 60 * 1000);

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

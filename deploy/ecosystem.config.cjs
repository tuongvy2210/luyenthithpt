// Cấu hình PM2 chạy backend Node ở chế độ production.
// Dùng:  pm2 start deploy/ecosystem.config.cjs   (chạy từ thư mục gốc dự án)
// Biến môi trường còn lại (DB, JWT, SMTP, Google...) đọc từ backend/.env
module.exports = {
  apps: [
    {
      name: 'dolthpt-backend',
      cwd: __dirname + '/../backend',
      script: 'dist/server.js',
      // 1 instance: job dọn dẹp + cache lộ trình LLM đang nằm trong bộ nhớ tiến trình
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production',
      },
      time: true,
    },
  ],
};

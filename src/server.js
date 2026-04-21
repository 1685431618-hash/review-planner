const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { initDatabase, insertSampleResources } = require('./utils/database');
const authRoutes = require('./routes/auth');
const planRoutes = require('./routes/plans');
const taskRoutes = require('./routes/tasks');
const checkinRoutes = require('./routes/checkins');
const examRoutes = require('./routes/exams');
const resourceRoutes = require('./routes/resources');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务
app.use(express.static(path.join(__dirname, '../public')));

// API 路由
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/plans', planRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/checkins', checkinRoutes);
app.use('/api/v1/exams', examRoutes);
app.use('/api/v1/resources', resourceRoutes);
app.use('/api/v1/ai', aiRoutes);

// 首页
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 全局错误处理
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: {
      code: 'SERVER_ERROR',
      message: '服务器内部错误',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    }
  });
});

// 启动服务器
async function startServer() {
  try {
    console.log('╔═══════════════════════════════════════════════════════════╗');
    console.log('║   复习计划定制网站 - 比赛版                              ║');
    console.log('║   OpenClaw 养虾挑战赛参赛作品                            ║');
    console.log('╚═══════════════════════════════════════════════════════════╝');
    console.log('');
    
    // 初始化数据库
    console.log('📦 初始化数据库...');
    await initDatabase();
    insertSampleResources();
    
    // 启动 HTTP 服务
    app.listen(PORT, () => {
      console.log('');
      console.log('✅ 服务器启动成功！');
      console.log(`🌐 访问地址：http://localhost:${PORT}`);
      console.log(`📡 API 地址：http://localhost:${PORT}/api/v1`);
      console.log('');
      console.log('📋 功能模块:');
      console.log('  - 用户注册/登录');
      console.log('  - 智能复习计划生成');
      console.log('  - 学习打卡追踪');
      console.log('  - 智能模考评测');
      console.log('  - 学习资源管理');
      console.log('');
      console.log('💡 提示：按 Ctrl+C 停止服务器');
    });
  } catch (error) {
    console.error('❌ 启动失败:', error);
    process.exit(1);
  }
}

startServer();

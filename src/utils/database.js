const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../data/review-planner.db');

// 确保 data 目录存在
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 创建数据库连接
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ 数据库连接失败:', err.message);
  } else {
    console.log('✅ 数据库连接成功:', dbPath);
  }
});

// 启用外键
db.run('PRAGMA foreign_keys = ON');

// 初始化数据库表
function initDatabase() {
  return new Promise((resolve, reject) => {
    db.exec(`
      -- 用户表
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(100),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME
      );

      -- 学习计划表
      CREATE TABLE IF NOT EXISTS study_plans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        stage VARCHAR(20) NOT NULL,
        subjects TEXT NOT NULL,
        textbook_version VARCHAR(100),
        total_days INTEGER NOT NULL,
        daily_hours INTEGER NOT NULL,
        exam_date DATE,
        target_score INTEGER,
        plan_data TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'active',
        progress INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      -- 每日任务表
      CREATE TABLE IF NOT EXISTS daily_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        plan_id INTEGER NOT NULL,
        day_number INTEGER NOT NULL,
        date DATE NOT NULL,
        subject VARCHAR(50) NOT NULL,
        content TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        completed INTEGER DEFAULT 0,
        FOREIGN KEY (plan_id) REFERENCES study_plans(id)
      );

      -- 打卡记录表
      CREATE TABLE IF NOT EXISTS checkins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        plan_id INTEGER NOT NULL,
        date DATE NOT NULL,
        tasks_completed INTEGER DEFAULT 0,
        study_hours REAL DEFAULT 0,
        note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (plan_id) REFERENCES study_plans(id),
        UNIQUE(user_id, plan_id, date)
      );

      -- 模考记录表
      CREATE TABLE IF NOT EXISTS mock_exams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        plan_id INTEGER NOT NULL,
        subject VARCHAR(50) NOT NULL,
        exam_type VARCHAR(20) NOT NULL,
        questions TEXT NOT NULL,
        answers TEXT,
        score INTEGER,
        total_score INTEGER,
        analysis TEXT,
        weak_points TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (plan_id) REFERENCES study_plans(id)
      );

      -- 学习资源表
      CREATE TABLE IF NOT EXISTS resources (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stage VARCHAR(20) NOT NULL,
        subject VARCHAR(50) NOT NULL,
        title VARCHAR(200) NOT NULL,
        type VARCHAR(20) NOT NULL,
        url VARCHAR(500),
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- 创建索引
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
      CREATE INDEX IF NOT EXISTS idx_study_plans_user_id ON study_plans(user_id);
      CREATE INDEX IF NOT EXISTS idx_daily_tasks_plan_id ON daily_tasks(plan_id);
      CREATE INDEX IF NOT EXISTS idx_checkins_user_id ON checkins(user_id);
      CREATE INDEX IF NOT EXISTS idx_checkins_date ON checkins(date);
      CREATE INDEX IF NOT EXISTS idx_mock_exams_user_id ON mock_exams(user_id);
      CREATE INDEX IF NOT EXISTS idx_resources_stage_subject ON resources(stage, subject);
    `, (err) => {
      if (err) {
        reject(err);
      } else {
        console.log('✅ 数据表创建完成');
        resolve();
      }
    });
  });
}

// 插入示例学习资源
function insertSampleResources() {
  const sampleResources = [
    { stage: 'kaoyan', subject: '政治', title: '考研政治核心考点', type: 'document', description: '马克思主义基本原理概论重点整理' },
    { stage: 'kaoyan', subject: '英语', title: '考研高频词汇', type: 'document', description: '5500 个考研核心词汇' },
    { stage: 'kaoyan', subject: '数学', title: '高等数学基础讲解', type: 'video', description: '微积分、线性代数基础视频课程' },
    { stage: 'kaogong', subject: '行政职业能力测验', title: '行测解题技巧', type: 'document', description: '言语理解、数量关系、判断推理技巧' },
    { stage: 'kaogong', subject: '申论', title: '申论范文精选', type: 'document', description: '历年真题范文及解析' },
    { stage: 'undergraduate', subject: '高等数学', title: '高数期末复习要点', type: 'document', description: '上册 + 下册核心考点总结' },
    { stage: 'undergraduate', subject: '线性代数', title: '线代公式大全', type: 'document', description: '矩阵、行列式、向量核心公式' },
    { stage: 'undergraduate', subject: '大学英语', title: '四级高频词汇', type: 'document', description: 'CET-4 核心词汇表' }
  ];

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO resources (stage, subject, title, type, url, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  sampleResources.forEach(resource => {
    stmt.run(resource.stage, resource.subject, resource.title, resource.type, '#', resource.description);
  });

  console.log('📚 已插入示例学习资源');
}

// 辅助函数：运行查询
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

// 辅助函数：获取单行
function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

// 辅助函数：获取所有行
function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

module.exports = {
  db,
  initDatabase,
  insertSampleResources,
  run,
  get,
  all
};

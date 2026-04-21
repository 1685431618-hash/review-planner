# 📚 智能复习计划定制系统

> 阿里云 OpenClaw 养虾挑战赛参赛作品

基于阿里云百炼大模型 + OpenClaw Agent，为考研、考公、大学本科期末复习提供个性化学习计划生成、打卡追踪、模考评测的一站式智能学习平台。

![技术栈](https://img.shields.io/badge/Node.js-Express-green)
![数据库](https://img.shields.io/badge/Database-SQLite-blue)
![AI](https://img.shields.io/badge/AI-阿里云百炼-purple)

---

## 🎯 项目简介

本系统解决学生在备考过程中面临的三大核心痛点：
1. **不会规划** - 不知道如何科学分配复习时间
2. **难以坚持** - 缺乏有效的监督和激励机制
3. **无法评估** - 不清楚自己的学习效果

通过 AI 智能生成个性化复习计划，配合打卡追踪和模考评测，帮助用户高效备考。

---

## ✨ 核心功能

### 1. 智能计划生成
- 支持三种学习阶段：考研 / 考公 / 大学本科期末
- 多科目并行规划，科学分配时间
- 基于阿里云百炼 Qwen 大模型智能分析
- 自动生成三阶段复习方案（基础→强化→冲刺）

### 2. 学习打卡系统
- 每日任务完成打卡
- 学习时长统计
- 连续打卡激励
- 进度可视化展示

### 3. 智能模考评测
- AI 生成模拟试题
- 自动评分与解析
- 薄弱环节分析
- 错题记录追踪

### 4. 学习资源管理
- 各科目核心资料整合
- 知识点分类检索
- 视频/文档/习题推荐

---

## 🏗️ 技术架构

```
┌─────────────────────────────────────────────────────────┐
│                      前端层                              │
│         HTML + CSS + JavaScript (响应式设计)              │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                      API 网关层                           │
│              Express.js + JWT 认证                        │
└─────────────────────────────────────────────────────────┘
                            │
            ┌───────────────┼───────────────┐
            ▼               ▼               ▼
    ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
    │   认证模块    │ │   计划模块    │ │   模考模块    │
    │   auth.js    │ │   plans.js   │ │   exams.js   │
    └──────────────┘ └──────────────┘ └──────────────┘
            │               │               │
            └───────────────┼───────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│                    数据持久层                            │
│         SQLite 数据库 + AI 服务集成                        │
└─────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│                   AI 服务层                              │
│         阿里云百炼 Qwen API (dashscope)                  │
└─────────────────────────────────────────────────────────┘
```

### 技术栈详情

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端 | HTML5 + CSS3 + ES6 | 响应式设计，无需构建工具 |
| 后端 | Node.js 18+ + Express 4.x | RESTful API |
| 数据库 | SQLite 3.x | 轻量级嵌入式数据库 |
| 认证 | JWT (jsonwebtoken) | 无状态身份验证 |
| AI | 阿里云百炼 Qwen | 计划生成 + 试题生成 |
| 部署 | 阿里云轻量应用服务器 | CentOS + Nginx |

---

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- 阿里云百炼 API Key（可选，有降级方案）

### 安装步骤

```bash
# 1. 克隆项目
git clone https://github.com/YOUR_USERNAME/review-planner.git
cd review-planner

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入阿里云 API Key（可选）

# 4. 初始化数据库
npm run init-db

# 5. 启动服务器
npm start

# 6. 访问系统
# 浏览器打开 http://localhost:3000
```

### 环境变量配置

```bash
# .env 文件配置
PORT=3000
NODE_ENV=production

# JWT 配置
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# 阿里云百炼 API 配置
ALIYUN_API_KEY=your-api-key-here
ALIYUN_MODEL=qwen-plus
ALIYUN_BASE_URL=https://dashscope.aliyuncs.com/api/v1

# 数据库配置
DATABASE_PATH=./data/review-planner.db
```

---

## 📡 API 接口文档

### 认证接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/auth/register` | POST | 用户注册 |
| `/api/v1/auth/login` | POST | 用户登录 |
| `/api/v1/auth/me` | GET | 获取当前用户信息 |

### 计划接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/plans` | POST | 创建复习计划 |
| `/api/v1/plans` | GET | 获取用户所有计划 |
| `/api/v1/plans/:id` | GET | 获取计划详情 |
| `/api/v1/plans/:id` | DELETE | 删除计划 |

### 打卡接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/checkins` | POST | 创建打卡记录 |
| `/api/v1/checkins/stats` | GET | 获取打卡统计 |
| `/api/v1/checkins` | GET | 获取打卡历史 |

### 模考接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/exams/generate` | POST | 生成试卷 |
| `/api/v1/exams/:id/submit` | POST | 提交试卷 |
| `/api/v1/exams` | GET | 获取模考历史 |

---

## 📸 功能截图

### 首页
![首页](./docs/screenshots/home.png)

### 创建计划
![创建计划](./docs/screenshots/create-plan.png)

### 打卡系统
![打卡系统](./docs/screenshots/checkin.png)

### 模考评测
![模考评测](./docs/screenshots/exam.png)

---

## 🎬 演示视频

[点击观看演示视频](./docs/video/demo.mp4)（3 分 30 秒）

视频内容：
1. 用户注册与登录（0:00-0:30）
2. 创建个性化复习计划（0:30-1:30）
3. 每日打卡与进度追踪（1:30-2:15）
4. 智能模考与评测（2:15-3:30）

---

## 🏆 比赛亮点

### 1. AI 深度集成
- 利用阿里云百炼 Qwen 大模型生成个性化学习计划
- 智能分析用户输入，动态调整复习方案
- AI 生成模拟试题，覆盖核心考点

### 2. 完整学习闭环
```
计划制定 → 每日执行 → 打卡追踪 → 模考评测 → 薄弱分析 → 计划优化
```

### 3. 用户体验优先
- 响应式设计，支持 PC/移动端
- 简洁直观的界面
- 即时反馈与激励

### 4. 技术实现亮点
- JWT 无状态认证，安全可靠
- SQLite 轻量数据库，部署简单
- 降级方案完善，无 API Key 也可运行

---

## 📂 项目结构

```
review-planner/
├── public/                 # 静态资源
│   ├── index.html         # 主页面
│   ├── css/
│   │   └── style.css      # 样式文件
│   └── js/
│       └── app.js         # 前端逻辑
├── src/
│   ├── server.js          # 服务器入口
│   ├── routes/            # API 路由
│   │   ├── auth.js        # 认证路由
│   │   ├── plans.js       # 计划路由
│   │   ├── checkins.js    # 打卡路由
│   │   ├── exams.js       # 模考路由
│   │   ├── tasks.js       # 任务路由
│   │   ├── resources.js   # 资源路由
│   │   └── ai.js          # AI 路由
│   ├── utils/             # 工具模块
│   │   ├── database.js    # 数据库封装
│   │   ├── planGenerator.js  # 计划生成器
│   │   ├── examGenerator.js  # 试卷生成器
│   │   └── init-db.js     # 数据库初始化
│   └── middleware/        # 中间件
│       └── auth.js        # 认证中间件
├── data/                  # 数据库文件
│   └── review-planner.db
├── docs/                  # 文档
│   ├── screenshots/       # 截图
│   └── video/             # 演示视频
├── .env.example           # 环境变量模板
├── package.json           # 项目配置
└── README.md              # 项目说明
```

---

## 🔧 开发说明

### 本地开发

```bash
# 开发模式（支持热重载）
npm run dev
```

### 生产部署

```bash
# 1. 安装 PM2
npm install -g pm2

# 2. 启动服务
pm2 start npm --name "review-planner" -- start

# 3. 设置开机自启
pm2 startup
pm2 save
```

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 👥 团队信息

- **参赛队伍**: [你的队伍名称]
- **参赛作品**: 智能复习计划定制系统
- **比赛名称**: 阿里云 OpenClaw 养虾挑战赛

---

## 📄 许可证

MIT License

---

## 🙏 致谢

- 阿里云百炼提供 AI 能力支持
- OpenClaw 框架提供开发环境
- 感谢评委老师的审阅

---

**📮 联系方式**

如有问题或建议，欢迎通过以下方式联系：
- 邮箱：your-email@example.com
- GitHub Issues: [提交 Issue](https://github.com/YOUR_USERNAME/review-planner/issues)

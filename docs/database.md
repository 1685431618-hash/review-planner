# 数据库设计文档

## 概述

本系统使用 SQLite 数据库，存储用户信息、复习计划、打卡记录和模考成绩。

## 数据表结构

### 1. users（用户表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INTEGER PRIMARY KEY | 用户 ID |
| username | VARCHAR(50) UNIQUE | 用户名 |
| password_hash | VARCHAR(255) | 密码哈希 |
| email | VARCHAR(100) | 邮箱 |
| created_at | DATETIME | 创建时间 |
| last_login | DATETIME | 最后登录时间 |

### 2. study_plans（学习计划表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INTEGER PRIMARY KEY | 计划 ID |
| user_id | INTEGER | 用户 ID（外键） |
| stage | VARCHAR(20) | 学习阶段：kaoyan/kaogong/undergraduate |
| subjects | TEXT | 科目列表（JSON 数组） |
| textbook_version | VARCHAR(100) | 教材版本 |
| total_days | INTEGER | 总复习天数 |
| daily_hours | INTEGER | 每日学习小时数 |
| exam_date | DATE | 考试日期 |
| target_score | INTEGER | 目标分数 |
| plan_data | TEXT | 详细计划内容（JSON） |
| status | VARCHAR(20) | 状态：active/completed/archived |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### 3. daily_tasks（每日任务表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INTEGER PRIMARY KEY | 任务 ID |
| plan_id | INTEGER | 计划 ID（外键） |
| day_number | INTEGER | 第几天 |
| date | DATE | 日期 |
| tasks | TEXT | 任务列表（JSON） |
| status | VARCHAR(20) | 状态：pending/completed/skipped |

### 4. checkins（打卡记录表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INTEGER PRIMARY KEY | 打卡 ID |
| user_id | INTEGER | 用户 ID |
| plan_id | INTEGER | 计划 ID |
| date | DATE | 打卡日期 |
| tasks_completed | INTEGER | 完成任务数 |
| study_hours | REAL | 学习时长（小时） |
| note | TEXT | 备注/心得 |
| created_at | DATETIME | 创建时间 |

### 5. mock_exams（模考记录表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INTEGER PRIMARY KEY | 模考 ID |
| user_id | INTEGER | 用户 ID |
| plan_id | INTEGER | 计划 ID |
| subject | VARCHAR(50) | 科目 |
| exam_type | VARCHAR(20) | 模考类型：chapter/full/mock |
| questions | TEXT | 题目列表（JSON） |
| answers | TEXT | 用户答案（JSON） |
| score | INTEGER | 得分 |
| analysis | TEXT | 解析报告 |
| weak_points | TEXT | 薄弱点分析（JSON） |
| created_at | DATETIME | 创建时间 |

### 6. resources（学习资源表）

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INTEGER PRIMARY KEY | 资源 ID |
| stage | VARCHAR(20) | 适用阶段 |
| subject | VARCHAR(50) | 科目 |
| title | VARCHAR(200) | 资源标题 |
| type | VARCHAR(20) | 类型：video/document/exercise |
| url | VARCHAR(500) | 资源链接 |
| description | TEXT | 描述 |
| created_at | DATETIME | 创建时间 |

## 索引设计

```sql
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_study_plans_user_id ON study_plans(user_id);
CREATE INDEX idx_daily_tasks_plan_id ON daily_tasks(plan_id);
CREATE INDEX idx_checkins_user_id ON checkins(user_id);
CREATE INDEX idx_checkins_date ON checkins(date);
CREATE INDEX idx_mock_exams_user_id ON mock_exams(user_id);
CREATE INDEX idx_resources_stage_subject ON resources(stage, subject);
```

## 初始化数据

### 学习阶段配置
```json
{
  "kaoyan": {
    "name": "考研",
    "subjects": ["政治", "英语", "数学", "专业课"]
  },
  "kaogong": {
    "name": "考公",
    "subjects": ["行政职业能力测验", "申论"]
  },
  "undergraduate": {
    "name": "大学本科期末",
    "subjects": ["高等数学", "线性代数", "概率论", "大学英语", "专业课程"]
  }
}
```

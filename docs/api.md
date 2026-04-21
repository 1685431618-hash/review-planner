# API 接口设计文档

## 基础信息

- **Base URL:** `/api/v1`
- **认证方式:** JWT Token
- **数据格式:** JSON

## 接口列表

### 1. 用户认证

#### 1.1 用户注册
```
POST /api/v1/auth/register
```
**请求体:**
```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

#### 1.2 用户登录
```
POST /api/v1/auth/login
```
**请求体:**
```json
{
  "username": "string",
  "password": "string"
}
```
**响应:**
```json
{
  "token": "jwt_token",
  "user": {
    "id": 1,
    "username": "string",
    "email": "string"
  }
}
```

### 2. 学习计划

#### 2.1 创建学习计划（核心接口）
```
POST /api/v1/plans
```
**请求体:**
```json
{
  "stage": "kaoyan|kaogong|undergraduate",
  "subjects": ["政治", "英语", "数学"],
  "textbookVersion": "人教版",
  "totalDays": 30,
  "dailyHours": 6,
  "examDate": "2026-12-20",
  "targetScore": 350
}
```
**响应:**
```json
{
  "id": 1,
  "planData": {
    "overview": {...},
    "dailySchedule": [...],
    "milestones": [...]
  }
}
```

#### 2.2 获取计划列表
```
GET /api/v1/plans
```

#### 2.3 获取计划详情
```
GET /api/v1/plans/:id
```

#### 2.4 更新计划
```
PUT /api/v1/plans/:id
```

#### 2.5 删除计划
```
DELETE /api/v1/plans/:id
```

### 3. 每日任务

#### 3.1 获取今日任务
```
GET /api/v1/tasks/today
```

#### 3.2 获取指定日期任务
```
GET /api/v1/tasks?date=2026-04-14
```

#### 3.3 更新任务状态
```
PUT /api/v1/tasks/:id
```
**请求体:**
```json
{
  "status": "completed",
  "completedTasks": [1, 2, 3]
}
```

### 4. 打卡系统

#### 4.1 提交打卡
```
POST /api/v1/checkins
```
**请求体:**
```json
{
  "planId": 1,
  "tasksCompleted": 5,
  "studyHours": 6.5,
  "note": "今天状态不错"
}
```

#### 4.2 获取打卡记录
```
GET /api/v1/checkins?planId=1&startDate=2026-04-01&endDate=2026-04-30
```

#### 4.3 获取打卡统计
```
GET /api/v1/checkins/stats?planId=1
```
**响应:**
```json
{
  "totalDays": 30,
  "checkedInDays": 25,
  "continuesDays": 10,
  "totalStudyHours": 150,
  "completionRate": 0.83
}
```

### 5. 模考系统

#### 5.1 生成模考
```
POST /api/v1/exams/generate
```
**请求体:**
```json
{
  "planId": 1,
  "subject": "数学",
  "examType": "chapter|full|mock",
  "chapterId": 3,
  "questionCount": 20
}
```
**响应:**
```json
{
  "examId": 1,
  "questions": [...]
}
```

#### 5.2 提交模考
```
POST /api/v1/exams/:id/submit
```
**请求体:**
```json
{
  "answers": {"1": "A", "2": "B", ...}
}
```
**响应:**
```json
{
  "score": 85,
  "analysis": "分析报告...",
  "weakPoints": ["微积分", "线性代数"]
}
```

#### 5.3 获取模考历史
```
GET /api/v1/exams/history?planId=1
```

### 6. 学习资源

#### 6.1 获取资源列表
```
GET /api/v1/resources?stage=kaoyan&subject=数学
```

#### 6.2 搜索资源
```
GET /api/v1/resources/search?keyword=微积分
```

### 7. AI 接口（调用阿里云百炼）

#### 7.1 生成复习计划
```
POST /api/v1/ai/generate-plan
```
**请求体:**
```json
{
  "stage": "kaoyan",
  "subjects": ["政治", "英语", "数学"],
  "totalDays": 30,
  "dailyHours": 6,
  "userLevel": "beginner|intermediate|advanced"
}
```

#### 7.2 生成模考试题
```
POST /api/v1/ai/generate-exam
```
**请求体:**
```json
{
  "subject": "数学",
  "topic": "微积分",
  "difficulty": "easy|medium|hard",
  "questionCount": 10
}
```

#### 7.3 学情分析
```
POST /api/v1/ai/analyze-progress
```
**请求体:**
```json
{
  "planId": 1,
  "checkinData": [...],
  "examResults": [...]
}
```

## 错误响应格式

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "错误描述",
    "details": {}
  }
}
```

## 常见错误码

| 错误码 | 说明 |
|--------|------|
| AUTH_REQUIRED | 需要认证 |
| AUTH_INVALID | 认证失败 |
| PLAN_NOT_FOUND | 计划不存在 |
| INVALID_PARAMS | 参数错误 |
| SERVER_ERROR | 服务器错误 |

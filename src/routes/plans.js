const express = require('express');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { run, all, get } = require('../utils/database');
const { generatePlan } = require('../utils/planGenerator');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// 验证中间件
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.json({ success: false, message: '未授权' });
  }

  try {
    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.json({ success: false, message: '验证失败' });
  }
}

// 创建计划
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { stage, subjects, textbookVersion, totalDays, dailyHours, examDate, targetScore } = req.body;

    if (!stage || !subjects || !totalDays || !dailyHours) {
      return res.json({ success: false, message: '请填写必填项' });
    }

    // 调用 AI 生成计划
    const planData = await generatePlan({
      stage,
      subjects,
      textbookVersion,
      totalDays,
      dailyHours,
      examDate,
      targetScore
    });

    // 保存计划
    const planResult = await run(
      `INSERT INTO study_plans (user_id, stage, subjects, textbook_version, total_days, daily_hours, exam_date, target_score, plan_data)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.userId,
        stage,
        JSON.stringify(subjects),
        textbookVersion || null,
        totalDays,
        dailyHours,
        examDate || null,
        targetScore || null,
        JSON.stringify(planData)
      ]
    );

    // 创建每日任务
    const tasks = planData.tasks || [];
    for (const task of tasks) {
      await run(
        `INSERT INTO daily_tasks (plan_id, day_number, date, subject, content)
         VALUES (?, ?, ?, ?, ?)`,
        [
          planResult.lastID,
          task.day,
          task.date || new Date().toISOString().split('T')[0],
          task.subject,
          task.content
        ]
      );
    }

    res.json({
      success: true,
      message: '计划生成成功',
      plan: {
        id: planResult.lastID,
        stage,
        subjects,
        totalDays,
        dailyHours,
        examDate,
        targetScore,
        tasks: tasks.slice(0, 7) // 返回前 7 天任务预览
      }
    });
  } catch (error) {
    console.error('Create plan error:', error);
    res.json({ success: false, message: '生成计划失败：' + error.message });
  }
});

// 获取用户的所有计划
router.get('/', authMiddleware, async (req, res) => {
  try {
    const plans = await all(
      'SELECT * FROM study_plans WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );

    const plansWithProgress = await Promise.all(plans.map(async plan => {
      // 计算进度
      const totalTasks = await get(
        'SELECT COUNT(*) as count FROM daily_tasks WHERE plan_id = ?',
        [plan.id]
      );
      const completedTasks = await get(
        'SELECT COUNT(*) as count FROM daily_tasks WHERE plan_id = ? AND completed = 1',
        [plan.id]
      );

      const progress = totalTasks.count > 0 
        ? Math.round((completedTasks.count / totalTasks.count) * 100) 
        : 0;

      return {
        ...plan,
        subjects: JSON.parse(plan.subjects),
        progress
      };
    }));

    res.json({
      success: true,
      plans: plansWithProgress
    });
  } catch (error) {
    console.error('Get plans error:', error);
    res.json({ success: false, message: '获取计划失败：' + error.message });
  }
});

// 获取单个计划详情
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const plan = await get(
      'SELECT * FROM study_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );

    if (!plan) {
      return res.json({ success: false, message: '计划不存在' });
    }

    const tasks = await all(
      'SELECT * FROM daily_tasks WHERE plan_id = ? ORDER BY day_number',
      [plan.id]
    );

    res.json({
      success: true,
      plan: {
        ...plan,
        subjects: JSON.parse(plan.subjects),
        planData: JSON.parse(plan.plan_data),
        tasks
      }
    });
  } catch (error) {
    console.error('Get plan error:', error);
    res.json({ success: false, message: '获取计划失败：' + error.message });
  }
});

// 删除计划
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const plan = await get(
      'SELECT id FROM study_plans WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );

    if (!plan) {
      return res.json({ success: false, message: '计划不存在' });
    }

    // 删除相关任务
    await run('DELETE FROM daily_tasks WHERE plan_id = ?', [req.params.id]);
    // 删除计划
    await run('DELETE FROM study_plans WHERE id = ?', [req.params.id]);

    res.json({
      success: true,
      message: '计划已删除'
    });
  } catch (error) {
    console.error('Delete plan error:', error);
    res.json({ success: false, message: '删除失败：' + error.message });
  }
});

module.exports = router;

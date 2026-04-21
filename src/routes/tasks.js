const express = require('express');
const jwt = require('jsonwebtoken');
const { run, all, get } = require('../utils/database');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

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

// 获取计划的任务列表
router.get('/plan/:planId', authMiddleware, async (req, res) => {
  try {
    const plan = await get(
      'SELECT id FROM study_plans WHERE id = ? AND user_id = ?',
      [req.params.planId, req.userId]
    );

    if (!plan) {
      return res.json({ success: false, message: '计划不存在' });
    }

    const tasks = await all(
      'SELECT * FROM daily_tasks WHERE plan_id = ? ORDER BY day_number',
      [req.params.planId]
    );

    res.json({
      success: true,
      tasks
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.json({ success: false, message: '获取任务失败：' + error.message });
  }
});

// 完成任务
router.put('/:id/complete', authMiddleware, async (req, res) => {
  try {
    const taskId = req.params.id;
    
    // 验证任务属于用户
    const task = await get(`
      SELECT dt.id FROM daily_tasks dt
      JOIN study_plans sp ON dt.plan_id = sp.id
      WHERE dt.id = ? AND sp.user_id = ?
    `, [taskId, req.userId]);

    if (!task) {
      return res.json({ success: false, message: '任务不存在' });
    }

    await run('UPDATE daily_tasks SET completed = 1, status = "completed" WHERE id = ?', [taskId]);

    res.json({
      success: true,
      message: '任务已完成'
    });
  } catch (error) {
    console.error('Complete task error:', error);
    res.json({ success: false, message: '完成任务失败：' + error.message });
  }
});

module.exports = router;

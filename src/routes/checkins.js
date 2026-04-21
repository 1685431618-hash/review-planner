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

// 创建打卡
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { planId, tasksCompleted, studyHours, note } = req.body;

    if (!planId) {
      return res.json({ success: false, message: '请选择计划' });
    }

    const today = new Date().toISOString().split('T')[0];

    // 检查是否已打卡
    const existing = await get(
      'SELECT id FROM checkins WHERE user_id = ? AND plan_id = ? AND date = ?',
      [req.userId, planId, today]
    );

    if (existing) {
      return res.json({ success: false, message: '今天已经打过卡了' });
    }

    // 创建打卡记录
    await run(
      `INSERT INTO checkins (user_id, plan_id, date, tasks_completed, study_hours, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.userId, planId, today, tasksCompleted || 0, studyHours || 0, note || '']
    );

    // 更新任务完成状态
    await run(
      `UPDATE daily_tasks SET completed = 1 
       WHERE plan_id = ? AND date = ?`,
      [planId, today]
    );

    res.json({
      success: true,
      message: '打卡成功'
    });
  } catch (error) {
    console.error('Checkin error:', error);
    res.json({ success: false, message: '打卡失败：' + error.message });
  }
});

// 获取打卡统计
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    // 总打卡天数
    const totalDaysResult = await get(
      'SELECT COUNT(DISTINCT date) as count FROM checkins WHERE user_id = ?',
      [req.userId]
    );

    // 总学习时长
    const totalHoursResult = await get(
      'SELECT COALESCE(SUM(study_hours), 0) as total FROM checkins WHERE user_id = ?',
      [req.userId]
    );

    // 连续打卡天数
    const checkins = await all(
      'SELECT date FROM checkins WHERE user_id = ? ORDER BY date DESC',
      [req.userId]
    );

    let continuousDays = 0;
    const today = new Date().toISOString().split('T')[0];
    let expectedDate = today;

    for (const checkin of checkins) {
      if (checkin.date === expectedDate) {
        continuousDays++;
        const date = new Date(expectedDate);
        date.setDate(date.getDate() - 1);
        expectedDate = date.toISOString().split('T')[0];
      } else {
        break;
      }
    }

    // 计算完成率（基于任务）
    const taskStats = await get(
      `SELECT 
         COUNT(*) as total,
         SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed
       FROM daily_tasks dt
       JOIN study_plans sp ON dt.plan_id = sp.id
       WHERE sp.user_id = ?`,
      [req.userId]
    );

    const completionRate = taskStats.total > 0
      ? Math.round((taskStats.completed / taskStats.total) * 100)
      : 0;

    res.json({
      success: true,
      stats: {
        totalDays: totalDaysResult.count || 0,
        continuousDays,
        totalHours: totalHoursResult.total || 0,
        completionRate
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.json({ success: false, message: '获取统计失败：' + error.message });
  }
});

// 获取用户的打卡记录
router.get('/', authMiddleware, async (req, res) => {
  try {
    const checkins = await all(
      'SELECT * FROM checkins WHERE user_id = ? ORDER BY date DESC LIMIT 30',
      [req.userId]
    );

    res.json({
      success: true,
      checkins
    });
  } catch (error) {
    console.error('Get checkins error:', error);
    res.json({ success: false, message: '获取打卡记录失败：' + error.message });
  }
});

module.exports = router;

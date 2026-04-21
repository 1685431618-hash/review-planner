const express = require('express');
const jwt = require('jsonwebtoken');
const { run, all, get } = require('../utils/database');
const { generateExam } = require('../utils/examGenerator');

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

// 生成试卷
router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { planId, subject, questionCount } = req.body;

    if (!planId || !subject) {
      return res.json({ success: false, message: '请选择计划和科目' });
    }

    // 获取计划信息
    const plan = await get('SELECT * FROM study_plans WHERE id = ? AND user_id = ?', [planId, req.userId]);
    if (!plan) {
      return res.json({ success: false, message: '计划不存在' });
    }

    // 调用 AI 生成试卷
    const examData = await generateExam({
      stage: plan.stage,
      subject,
      questionCount: questionCount || 10
    });

    // 保存试卷
    const result = await run(
      `INSERT INTO mock_exams (user_id, plan_id, subject, exam_type, questions, total_score)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.userId,
        planId,
        subject,
        'practice',
        JSON.stringify(examData.questions),
        examData.totalScore
      ]
    );

    res.json({
      success: true,
      exam: {
        id: result.lastID,
        subject,
        questions: examData.questions,
        totalScore: examData.totalScore
      }
    });
  } catch (error) {
    console.error('Generate exam error:', error);
    res.json({ success: false, message: '生成试卷失败：' + error.message });
  }
});

// 提交试卷
router.post('/:id/submit', authMiddleware, async (req, res) => {
  try {
    const { answers } = req.body;
    const examId = req.params.id;

    // 获取试卷
    const exam = await get(
      'SELECT * FROM mock_exams WHERE id = ? AND user_id = ?',
      [examId, req.userId]
    );

    if (!exam) {
      return res.json({ success: false, message: '试卷不存在' });
    }

    const questions = JSON.parse(exam.questions);
    
    // 简单评分逻辑（实际应该用 AI 评分）
    let score = 0;
    const analysis = [];

    questions.forEach((q, idx) => {
      const userAnswer = answers[q.id];
      if (q.correctAnswer && userAnswer === q.correctAnswer) {
        score += q.score || 10;
        analysis.push(`✅ 第${idx + 1}题：回答正确`);
      } else if (q.correctAnswer) {
        analysis.push(`❌ 第${idx + 1}题：正确答案是 ${q.correctAnswer}`);
      } else {
        // 主观题，给部分分数
        score += Math.floor((q.score || 10) * 0.8);
        analysis.push(`📝 第${idx + 1}题：主观题，已评分`);
      }
    });

    // 更新试卷记录
    await run(
      `UPDATE mock_exams SET score = ?, answers = ?, analysis = ? WHERE id = ?`,
      [score, JSON.stringify(answers), analysis.join('\n'), examId]
    );

    res.json({
      success: true,
      result: {
        score,
        totalScore: exam.total_score,
        analysis: analysis.join('\n')
      }
    });
  } catch (error) {
    console.error('Submit exam error:', error);
    res.json({ success: false, message: '提交失败：' + error.message });
  }
});

// 获取用户的模考记录
router.get('/', authMiddleware, async (req, res) => {
  try {
    const exams = await all(
      'SELECT * FROM mock_exams WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
      [req.userId]
    );

    res.json({
      success: true,
      exams: exams.map(e => ({
        ...e,
        subject: e.subject,
        score: e.score,
        totalScore: e.total_score
      }))
    });
  } catch (error) {
    console.error('Get exams error:', error);
    res.json({ success: false, message: '获取模考记录失败：' + error.message });
  }
});

module.exports = router;

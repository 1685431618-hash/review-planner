const express = require('express');
const { all, get } = require('../utils/database');

const router = express.Router();

// 获取学习资源
router.get('/', async (req, res) => {
  try {
    const { stage, subject } = req.query;

    let sql = 'SELECT * FROM resources WHERE 1=1';
    const params = [];

    if (stage) {
      sql += ' AND stage = ?';
      params.push(stage);
    }

    if (subject) {
      sql += ' AND subject = ?';
      params.push(subject);
    }

    sql += ' ORDER BY created_at DESC';

    const resources = await all(sql, params);

    res.json({
      success: true,
      resources
    });
  } catch (error) {
    console.error('Get resources error:', error);
    res.json({ success: false, message: '获取资源失败：' + error.message });
  }
});

// 获取资源详情
router.get('/:id', async (req, res) => {
  try {
    const resource = await get('SELECT * FROM resources WHERE id = ?', [req.params.id]);

    if (!resource) {
      return res.json({ success: false, message: '资源不存在' });
    }

    res.json({
      success: true,
      resource
    });
  } catch (error) {
    console.error('Get resource error:', error);
    res.json({ success: false, message: '获取资源失败：' + error.message });
  }
});

module.exports = router;

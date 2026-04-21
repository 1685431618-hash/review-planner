const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { run, all, get } = require('../utils/database');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// 注册
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !password) {
      return res.json({ success: false, message: '用户名和密码不能为空' });
    }

    // 检查用户是否已存在
    const existing = await get('SELECT id FROM users WHERE username = ?', [username]);
    if (existing) {
      return res.json({ success: false, message: '用户名已存在' });
    }

    // 加密密码
    const passwordHash = await bcrypt.hash(password, 10);

    // 创建用户
    const result = await run(
      'INSERT INTO users (username, password_hash, email) VALUES (?, ?, ?)',
      [username, passwordHash, email || null]
    );

    res.json({
      success: true,
      message: '注册成功',
      userId: result.lastID
    });
  } catch (error) {
    console.error('Register error:', error);
    res.json({ success: false, message: '注册失败：' + error.message });
  }
});

// 登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.json({ success: false, message: '用户名和密码不能为空' });
    }

    // 查找用户
    const user = await get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      return res.json({ success: false, message: '用户名或密码错误' });
    }

    // 验证密码
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.json({ success: false, message: '用户名或密码错误' });
    }

    // 更新最后登录时间
    await run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

    // 生成 JWT
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.json({ success: false, message: '登录失败：' + error.message });
  }
});

// 获取当前用户信息
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.json({ success: false, message: '未授权' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const user = await get('SELECT id, username, email FROM users WHERE id = ?', [decoded.userId]);
    if (!user) {
      return res.json({ success: false, message: '用户不存在' });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    res.json({ success: false, message: '验证失败：' + error.message });
  }
});

module.exports = router;

const express = require('express');
const axios = require('axios');

const router = express.Router();

const ALIYUN_API_KEY = process.env.ALIYUN_API_KEY;
const ALIYUN_MODEL = process.env.ALIYUN_MODEL || 'qwen-plus';
const ALIYUN_BASE_URL = process.env.ALIYUN_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1';

// 调用阿里云百炼 API
async function callAliyunAI(messages) {
  if (!ALIYUN_API_KEY) {
    throw new Error('未配置阿里云 API Key');
  }

  const response = await axios.post(
    `${ALIYUN_BASE_URL}/chat/completions`,
    {
      model: ALIYUN_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 2000
    },
    {
      headers: {
        'Authorization': `Bearer ${ALIYUN_API_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  return response.data.choices[0].message.content;
}

// AI 对话接口
router.post('/chat', async (req, res) => {
  try {
    const { message, context } = req.body;

    const messages = [
      { role: 'system', content: '你是一位专业的学习规划师，擅长为学生制定科学合理的复习计划，解答学习相关问题。' },
      ...(context || []),
      { role: 'user', content: message }
    ];

    const reply = await callAliyunAI(messages);

    res.json({
      success: true,
      reply
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.json({
      success: false,
      message: 'AI 服务暂时不可用：' + (error.message || '未知错误')
    });
  }
});

module.exports = router;

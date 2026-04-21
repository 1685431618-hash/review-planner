const axios = require('axios');

const ALIYUN_API_KEY = process.env.ALIYUN_API_KEY;
const ALIYUN_MODEL = process.env.ALIYUN_MODEL || 'qwen-plus';
const ALIYUN_BASE_URL = process.env.ALIYUN_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1';

/**
 * 使用阿里云百炼 Qwen 模型生成模拟试题
 */
async function generateExam(params) {
  const { stage, subject, questionCount } = params;

  const stageNames = {
    kaoyan: '考研',
    kaogong: '考公',
    undergraduate: '大学本科期末'
  };

  const prompt = `你是一位专业的命题老师，请为${stageNames[stage] || stage}的${subject}科目生成${questionCount}道模拟试题。

【要求】
1. 题型包括：单选题、多选题（如有）、主观题
2. 难度适中，覆盖核心考点
3. 每道题标注分值（单选题 5 分，主观题 10-15 分）
4. 提供正确答案和简要解析

请以 JSON 格式返回，格式如下：
{
  "questions": [
    {
      "id": "q1",
      "type": "single",
      "text": "题目内容",
      "options": [
        {"value": "A", "text": "选项 A"},
        {"value": "B", "text": "选项 B"},
        {"value": "C", "text": "选项 C"},
        {"value": "D", "text": "选项 D"}
      ],
      "correctAnswer": "A",
      "score": 5,
      "analysis": "答案解析"
    },
    {
      "id": "q2",
      "type": "subjective",
      "text": "主观题题目",
      "score": 15,
      "analysis": "参考答案要点"
    }
  ],
  "totalScore": 100
}

只返回 JSON，不要其他文字。`;

  try {
    let examData;

    if (ALIYUN_API_KEY) {
      const response = await axios.post(
        `${ALIYUN_BASE_URL}/chat/completions`,
        {
          model: ALIYUN_MODEL,
          messages: [
            { role: 'system', content: '你是一位专业的命题老师，擅长为各类考试生成高质量的模拟试题。返回纯 JSON 格式。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 4000
        },
        {
          headers: {
            'Authorization': `Bearer ${ALIYUN_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const content = response.data.choices[0].message.content;
      const jsonStr = content.replace(/```json\s*|\s*```/g, '').trim();
      examData = JSON.parse(jsonStr);
    } else {
      examData = generateTemplateExam(params);
    }

    return examData;
  } catch (error) {
    console.error('Generate exam error:', error);
    return generateTemplateExam(params);
  }
}

/**
 * 模板生成（降级方案）
 */
function generateTemplateExam(params) {
  const { subject, questionCount } = params;
  
  const questions = [];
  
  for (let i = 0; i < questionCount; i++) {
    const isSubjective = i >= questionCount - 2; // 最后 2 题为主观题
    
    if (isSubjective) {
      questions.push({
        id: `q${i + 1}`,
        type: 'subjective',
        text: `请简述${subject}中关于"核心概念${i + 1}"的理解，并举例说明其应用。`,
        score: 15,
        analysis: '参考答案：应包含概念定义、核心要点、实际应用案例。'
      });
    } else {
      questions.push({
        id: `q${i + 1}`,
        type: 'single',
        text: `关于${subject}，下列说法正确的是？（第${i + 1}题）`,
        options: [
          { value: 'A', text: '选项 A - 正确表述' },
          { value: 'B', text: '选项 B - 部分正确' },
          { value: 'C', text: '选项 C - 错误表述' },
          { value: 'D', text: '选项 D - 无关内容' }
        ],
        correctAnswer: 'A',
        score: 5,
        analysis: '解析：选项 A 准确描述了相关概念。'
      });
    }
  }

  const totalScore = questions.reduce((sum, q) => sum + q.score, 0);

  return {
    questions,
    totalScore
  };
}

module.exports = { generateExam };

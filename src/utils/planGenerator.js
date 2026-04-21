const axios = require('axios');

const ALIYUN_API_KEY = process.env.ALIYUN_API_KEY;
const ALIYUN_MODEL = process.env.ALIYUN_MODEL || 'qwen-plus';
const ALIYUN_BASE_URL = process.env.ALIYUN_BASE_URL || 'https://dashscope.aliyuncs.com/api/v1';

/**
 * 使用阿里云百炼 Qwen 模型智能生成个性化复习计划
 */
async function generatePlan(params) {
  const { stage, subjects, textbookVersion, totalDays, dailyHours, examDate, targetScore } = params;

  const stageNames = {
    kaoyan: '考研',
    kaogong: '考公',
    undergraduate: '大学本科期末'
  };

  const prompt = `你是一位专业的学习规划师，擅长为学生制定科学合理的复习计划。

请根据以下信息生成详细的每日复习计划：

【学生信息】
- 学习阶段：${stageNames[stage] || stage}
- 复习科目：${subjects.join('、')}
- 教材版本：${textbookVersion || '通用'}
- 复习总天数：${totalDays}天
- 每日学习时长：${dailyHours}小时
- 考试日期：${examDate || '未定'}
- 目标分数：${targetScore || '未设定'}

【要求】
1. 将 ${totalDays}天划分为基础阶段、强化阶段、冲刺阶段
2. 为每天分配具体的复习科目和内容
3. 合理分配各科目的时间比例
4. 每周安排一次复习总结
5. 最后 7 天安排全真模拟

请以 JSON 格式返回，格式如下：
{
  "phases": [
    {"name": "阶段名", "days": "第 X-X 天", "focus": "阶段重点"}
  ],
  "tasks": [
    {"day": 1, "date": "YYYY-MM-DD", "subject": "科目", "content": "具体复习内容"},
    ...
  ],
  "tips": ["复习建议 1", "复习建议 2"]
}

只返回 JSON，不要其他文字。`;

  try {
    let planData;

    if (ALIYUN_API_KEY) {
      // 调用阿里云百炼 API
      const response = await axios.post(
        `${ALIYUN_BASE_URL}/chat/completions`,
        {
          model: ALIYUN_MODEL,
          messages: [
            { role: 'system', content: '你是一位专业的学习规划师，擅长为学生制定科学合理的复习计划。请根据用户提供的信息，生成详细的每日复习计划。返回纯 JSON 格式。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 3000
        },
        {
          headers: {
            'Authorization': `Bearer ${ALIYUN_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const content = response.data.choices[0].message.content;
      // 清理可能的 markdown 标记
      const jsonStr = content.replace(/```json\s*|\s*```/g, '').trim();
      planData = JSON.parse(jsonStr);
    } else {
      // 无 API Key 时使用模板生成
      planData = generateTemplatePlan(params);
    }

    return planData;
  } catch (error) {
    console.error('Generate plan error:', error);
    // 降级使用模板
    return generateTemplatePlan(params);
  }
}

/**
 * 模板生成（降级方案）
 */
function generateTemplatePlan(params) {
  const { stage, subjects, totalDays, dailyHours } = params;
  
  const tasks = [];
  const startDate = new Date();
  
  // 简单分配：循环安排科目
  for (let day = 1; day <= totalDays; day++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + day - 1);
    const dateStr = date.toISOString().split('T')[0];
    
    // 每天安排 1-2 个科目
    const subjectIndex = (day - 1) % subjects.length;
    const subject = subjects[subjectIndex];
    
    tasks.push({
      day,
      date: dateStr,
      subject,
      content: `学习${subject} - 第${Math.ceil(day / 7)}周内容`
    });

    // 每 3 天增加一个复习任务
    if (day % 3 === 0 && subjects.length > 1) {
      const reviewSubject = subjects[(subjectIndex + 1) % subjects.length];
      tasks.push({
        day,
        date: dateStr,
        subject: reviewSubject,
        content: `复习${reviewSubject} - 巩固练习`
      });
    }
  }

  return {
    phases: [
      { name: '基础阶段', days: `第 1-${Math.floor(totalDays * 0.5)}天`, focus: '全面复习基础知识' },
      { name: '强化阶段', days: `第${Math.floor(totalDays * 0.5) + 1}-${Math.floor(totalDays * 0.8)}天`, focus: '重点突破难点' },
      { name: '冲刺阶段', days: `第${Math.floor(totalDays * 0.8) + 1}-${totalDays}天`, focus: '模拟考试 + 查漏补缺' }
    ],
    tasks,
    tips: [
      '每天保证充足睡眠，劳逸结合',
      '定期回顾错题，避免重复犯错',
      '保持良好心态，不要过度焦虑'
    ]
  };
}

module.exports = { generatePlan };

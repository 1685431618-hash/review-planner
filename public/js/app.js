// 智能复习计划定制网站 - 前端主逻辑
// OpenClaw 养虾挑战赛参赛作品

// ==================== 全局状态 ====================
const API_BASE = '/api/v1';
let currentUser = null;
let currentPlans = [];

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initForms();
  checkAuth();
  loadPlans();
});

// ==================== 导航逻辑 ====================
function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href.startsWith('#')) {
        e.preventDefault();
        showSection(href.substring(1));
      }
    });
  });

  // 默认显示首页
  showSection('home');
}

function showSection(sectionId) {
  // 隐藏所有 section
  document.querySelectorAll('.section').forEach(section => {
    section.classList.remove('active');
  });
  
  // 显示目标 section
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add('active');
  }
  
  // 更新导航激活状态
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${sectionId}`) {
      link.classList.add('active');
    }
  });
  
  // 根据 section 加载数据
  if (sectionId === 'my-plans') {
    loadPlans();
  } else if (sectionId === 'checkin' || sectionId === 'exam') {
    loadPlansForDropdown();
  }
}

// ==================== 表单初始化 ====================
function initForms() {
  // 计划生成表单
  const planForm = document.getElementById('planForm');
  if (planForm) {
    planForm.addEventListener('submit', handlePlanSubmit);
  }
  
  // 登录表单
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
  
  // 注册表单
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }
  
  // 打卡表单
  const checkinForm = document.getElementById('checkinForm');
  if (checkinForm) {
    checkinForm.addEventListener('submit', handleCheckin);
  }
  
  // 模考表单
  const examForm = document.getElementById('examForm');
  if (examForm) {
    examForm.addEventListener('submit', handleExamSubmit);
  }
}

// ==================== 认证相关 ====================
function checkAuth() {
  const token = localStorage.getItem('token');
  if (token) {
    currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    updateAuthUI();
  }
}

function updateAuthUI() {
  const loginBtn = document.getElementById('loginBtn');
  if (currentUser) {
    loginBtn.textContent = currentUser.username || '退出';
    loginBtn.onclick = handleLogout;
  } else {
    loginBtn.textContent = '登录';
    loginBtn.onclick = () => showSection('login');
  }
}

function handleLogin(e) {
  e.preventDefault();
  
  const username = document.getElementById('loginUsername').value;
  const password = document.getElementById('loginPassword').value;
  
  fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success && data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      currentUser = data.user;
      updateAuthUI();
      alert('登录成功！');
      showSection('home');
    } else {
      alert(data.message || '登录失败');
    }
  })
  .catch(err => {
    console.error('Login error:', err);
    alert('登录失败，请重试');
  });
}

function handleRegister(e) {
  e.preventDefault();
  
  const username = document.getElementById('registerUsername').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;
  
  fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert('注册成功！请登录');
      showLogin();
    } else {
      alert(data.message || '注册失败');
    }
  })
  .catch(err => {
    console.error('Register error:', err);
    alert('注册失败，请重试');
  });
}

function handleLogout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser = null;
  updateAuthUI();
  alert('已退出登录');
  showSection('home');
}

function showLogin() {
  document.getElementById('loginForm').style.display = 'block';
  document.getElementById('registerForm').style.display = 'none';
}

function showRegister() {
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('registerForm').style.display = 'block';
}

// ==================== 计划管理 ====================
function handlePlanSubmit(e) {
  e.preventDefault();
  
  if (!currentUser) {
    alert('请先登录');
    showSection('login');
    return;
  }
  
  const stage = document.getElementById('stage').value;
  const subjects = Array.from(document.querySelectorAll('input[name="subjects"]:checked'))
    .map(cb => cb.value);
  const textbookVersion = document.getElementById('textbookVersion').value;
  const totalDays = parseInt(document.getElementById('totalDays').value);
  const dailyHours = parseInt(document.getElementById('dailyHours').value);
  const examDate = document.getElementById('examDate').value;
  const targetScore = document.getElementById('targetScore').value;
  
  fetch(`${API_BASE}/plans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({
      stage,
      subjects,
      textbookVersion,
      totalDays,
      dailyHours,
      examDate,
      targetScore: targetScore ? parseInt(targetScore) : null
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showPlanResult(data.plan);
    } else {
      alert(data.message || '生成计划失败');
    }
  })
  .catch(err => {
    console.error('Plan error:', err);
    alert('生成计划失败，请重试');
  });
}

function showPlanResult(plan) {
  const resultDiv = document.getElementById('planResult');
  const contentDiv = document.getElementById('planContent');
  
  contentDiv.innerHTML = `
    <div class="plan-detail">
      <h4>📋 ${getStageName(plan.stage)}复习计划</h4>
      <p><strong>科目：</strong>${plan.subjects.join(', ')}</p>
      <p><strong>复习天数：</strong>${plan.totalDays}天</p>
      <p><strong>每日学习：</strong>${plan.dailyHours}小时</p>
      ${plan.examDate ? `<p><strong>考试日期：</strong>${plan.examDate}</p>` : ''}
      ${plan.targetScore ? `<p><strong>目标分数：</strong>${plan.targetScore}分</p>` : ''}
      
      <div class="plan-tasks">
        <h5>📅 每日任务预览</h5>
        <ul>
          ${plan.tasks ? plan.tasks.slice(0, 5).map(task => `
            <li>第${task.day}天：${task.subject} - ${task.content}</li>
          `).join('') : '<li>任务加载中...</li>'}
        </ul>
      </div>
      
      <button class="btn-primary" onclick="showSection('my-plans')">查看完整计划</button>
    </div>
  `;
  
  resultDiv.style.display = 'block';
  resultDiv.scrollIntoView({ behavior: 'smooth' });
}

function getStageName(stage) {
  const names = {
    kaoyan: '考研',
    kaogong: '考公',
    undergraduate: '本科期末'
  };
  return names[stage] || stage;
}

function loadPlans() {
  if (!currentUser) {
    return;
  }
  
  fetch(`${API_BASE}/plans`, {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      currentPlans = data.plans;
      renderPlansList(data.plans);
    }
  })
  .catch(err => console.error('Load plans error:', err));
}

function renderPlansList(plans) {
  const container = document.getElementById('plansList');
  if (!container) return;
  
  if (!plans || plans.length === 0) {
    container.innerHTML = '<p class="empty-tip">暂无计划，快去创建一个吧！</p>';
    return;
  }
  
  container.innerHTML = `
    <div class="plans-grid">
      ${plans.map(plan => `
        <div class="plan-card">
          <h4>📚 ${getStageName(plan.stage)}复习计划</h4>
          <p class="plan-subjects">${plan.subjects.join(', ')}</p>
          <div class="plan-meta">
            <span>📅 ${plan.totalDays}天</span>
            <span>⏰ ${plan.dailyHours}h/天</span>
          </div>
          <div class="plan-progress">
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${plan.progress || 0}%"></div>
            </div>
            <span class="progress-text">${plan.progress || 0}%</span>
          </div>
          <div class="plan-actions">
            <button class="btn-sm" onclick="viewPlan(${plan.id})">查看详情</button>
            <button class="btn-sm btn-secondary" onclick="deletePlan(${plan.id})">删除</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function loadPlansForDropdown() {
  fetch(`${API_BASE}/plans`, {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      const checkinSelect = document.getElementById('checkinPlan');
      const examSelect = document.getElementById('examPlan');
      
      const options = '<option value="">请选择计划</option>' + 
        data.plans.map(p => `<option value="${p.id}">${getStageName(p.stage)} - ${p.subjects.join(', ')}</option>`).join('');
      
      if (checkinSelect) checkinSelect.innerHTML = options;
      if (examSelect) examSelect.innerHTML = options;
    }
  })
  .catch(err => console.error('Load plans error:', err));
}

function viewPlan(planId) {
  alert('查看计划详情功能开发中...');
}

function deletePlan(planId) {
  if (!confirm('确定要删除这个计划吗？')) return;
  
  fetch(`${API_BASE}/plans/${planId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert('计划已删除');
      loadPlans();
    } else {
      alert(data.message || '删除失败');
    }
  })
  .catch(err => {
    console.error('Delete error:', err);
    alert('删除失败，请重试');
  });
}

// ==================== 打卡功能 ====================
function handleCheckin(e) {
  e.preventDefault();
  
  if (!currentUser) {
    alert('请先登录');
    showSection('login');
    return;
  }
  
  const planId = document.getElementById('checkinPlan').value;
  const tasksCompleted = parseInt(document.getElementById('tasksCompleted').value);
  const studyHours = parseFloat(document.getElementById('studyHours').value);
  const note = document.getElementById('checkinNote').value;
  
  if (!planId) {
    alert('请选择计划');
    return;
  }
  
  fetch(`${API_BASE}/checkins`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({
      planId,
      tasksCompleted,
      studyHours,
      note
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert('✅ 打卡成功！继续加油！');
      loadCheckinStats();
      document.getElementById('checkinForm').reset();
    } else {
      alert(data.message || '打卡失败');
    }
  })
  .catch(err => {
    console.error('Checkin error:', err);
    alert('打卡失败，请重试');
  });
}

function loadCheckinStats() {
  fetch(`${API_BASE}/checkins/stats`, {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      document.getElementById('statTotalDays').textContent = data.stats.totalDays || 0;
      document.getElementById('statContinuesDays').textContent = data.stats.continuousDays || 0;
      document.getElementById('statTotalHours').textContent = (data.stats.totalHours || 0).toFixed(1);
      document.getElementById('statCompletionRate').textContent = (data.stats.completionRate || 0) + '%';
    }
  })
  .catch(err => console.error('Load stats error:', err));
}

// ==================== 模考功能 ====================
function handleExamSubmit(e) {
  e.preventDefault();
  
  if (!currentUser) {
    alert('请先登录');
    showSection('login');
    return;
  }
  
  const planId = document.getElementById('examPlan').value;
  const subject = document.getElementById('examSubject').value;
  const questionCount = parseInt(document.getElementById('questionCount').value);
  
  if (!planId || !subject) {
    alert('请选择计划和科目');
    return;
  }
  
  fetch(`${API_BASE}/exams/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({
      planId,
      subject,
      questionCount
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showExam(data.exam);
    } else {
      alert(data.message || '生成试卷失败');
    }
  })
  .catch(err => {
    console.error('Exam error:', err);
    alert('生成试卷失败，请重试');
  });
}

function showExam(exam) {
  const resultDiv = document.getElementById('examResult');
  const container = document.getElementById('questionsContainer');
  
  container.innerHTML = `
    <div class="exam-info">
      <p><strong>科目：</strong>${exam.subject}</p>
      <p><strong>题目数量：</strong>${exam.questions.length}题</p>
    </div>
    <div class="questions-list">
      ${exam.questions.map((q, idx) => `
        <div class="question-item" data-question-id="${q.id}">
          <div class="question-text">
            <strong>${idx + 1}.</strong> ${q.text}
          </div>
          <div class="question-options">
            ${q.options ? q.options.map(opt => `
              <label class="option-label">
                <input type="radio" name="q${q.id}" value="${opt.value}">
                ${opt.text}
              </label>
            `).join('') : ''}
          </div>
          ${q.isSubjective ? '<textarea class="subjective-answer" placeholder="请输入你的答案..."></textarea>' : ''}
        </div>
      `).join('')}
    </div>
  `;
  
  resultDiv.style.display = 'block';
  
  const submitBtn = document.getElementById('submitExam');
  submitBtn.onclick = () => submitExam(exam.id);
  submitBtn.style.display = 'block';
  
  resultDiv.scrollIntoView({ behavior: 'smooth' });
}

function submitExam(examId) {
  const answers = {};
  document.querySelectorAll('.question-item').forEach(item => {
    const questionId = item.dataset.questionId;
    const selected = item.querySelector('input[type="radio"]:checked');
    const textarea = item.querySelector('.subjective-answer');
    
    if (selected) {
      answers[questionId] = selected.value;
    } else if (textarea) {
      answers[questionId] = textarea.value;
    }
  });
  
  fetch(`${API_BASE}/exams/${examId}/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    },
    body: JSON.stringify({ answers })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      showExamResult(data.result);
    } else {
      alert(data.message || '提交失败');
    }
  })
  .catch(err => {
    console.error('Submit exam error:', err);
    alert('提交失败，请重试');
  });
}

function showExamResult(result) {
  const scoreDiv = document.getElementById('examScore');
  scoreDiv.innerHTML = `
    <h4>📊 考试成绩</h4>
    <div class="score-display">
      <span class="score-value">${result.score}</span>
      <span class="score-total">/ ${result.totalScore}分</span>
    </div>
    <div class="answer-analysis">
      <h5>答案解析</h5>
      ${result.analysis ? result.analysis : '暂无解析'}
    </div>
  `;
  scoreDiv.style.display = 'block';
  
  document.getElementById('submitExam').style.display = 'none';
}

// ==================== 工具函数 ====================
function getAuthHeaders() {
  return {
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  };
}

// 页面可见性变化时刷新数据
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    checkAuth();
  }
});

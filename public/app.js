let isRegisterMode = false;

const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const nameGroup = document.getElementById('name-group');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const submitBtn = document.getElementById('submit-btn');
const authForm = document.getElementById('auth-form');
const authMessage = document.getElementById('auth-message');

const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const welcomeText = document.getElementById('welcome-text');
const userEmail = document.getElementById('user-email');
const tokenDisplay = document.getElementById('token-display');
const verifyBtn = document.getElementById('verify-btn');
const verifyStatus = document.getElementById('verify-status');
const logoutBtn = document.getElementById('logout-btn');
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');

function getAuthHeaders() {
  const token = localStorage.getItem('jwt_token');
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}

tabLogin.addEventListener('click', () => {
  isRegisterMode = false;
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  nameGroup.classList.add('hidden');
  nameInput.required = false;
  submitBtn.textContent = 'Sign In';
  authMessage.textContent = '';
});

tabRegister.addEventListener('click', () => {
  isRegisterMode = true;
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  nameGroup.classList.remove('hidden');
  nameInput.required = true;
  submitBtn.textContent = 'Create Account';
  authMessage.textContent = '';
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authMessage.textContent = '';
  authMessage.className = 'message';

  const endpoint = isRegisterMode ? '/api/auth/register' : '/api/auth/login';
  const payload = {
    email: emailInput.value,
    password: passwordInput.value
  };
  if (isRegisterMode) payload.name = nameInput.value;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
      authMessage.textContent = data.error || 'Authentication failed.';
      authMessage.classList.add('error');
      return;
    }

    localStorage.setItem('jwt_token', data.token);
    showDashboard(data.user, data.token);
  } catch {
    authMessage.textContent = 'Network error.';
    authMessage.classList.add('error');
  }
});

function showDashboard(user, token) {
  authSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  welcomeText.textContent = `Welcome, ${user.name}`;
  userEmail.textContent = user.email;
  tokenDisplay.textContent = token || 'Stored in HTTP-only cookie';
  verifyStatus.textContent = '';
  loadTasks();
}

verifyBtn.addEventListener('click', async () => {
  verifyStatus.textContent = 'Verifying JWT...';
  verifyStatus.className = 'message';
  const res = await fetch('/api/tasks/profile', { headers: getAuthHeaders() });
  const data = await res.json();
  if (res.ok) {
    verifyStatus.textContent = `Verified: ID #${data.user.id} (${data.user.email})`;
    verifyStatus.classList.add('success');
  } else {
    verifyStatus.textContent = data.error;
    verifyStatus.classList.add('error');
  }
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  localStorage.removeItem('jwt_token');
  dashboardSection.classList.add('hidden');
  authSection.classList.remove('hidden');
  authForm.reset();
});

async function loadTasks() {
  const res = await fetch('/api/tasks', { headers: getAuthHeaders() });
  if (!res.ok) return;
  const { tasks } = await res.json();
  taskList.innerHTML = '';

  tasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'done' : ''}`;

    const span = document.createElement('span');
    span.textContent = task.title;

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'btn-small';
    toggleBtn.textContent = task.completed ? 'Undo' : 'Done';
    toggleBtn.onclick = async () => {
      await fetch(`/api/tasks/${task.id}`, { method: 'PATCH', headers: getAuthHeaders() });
      loadTasks();
    };

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-small';
    delBtn.textContent = 'Delete';
    delBtn.onclick = async () => {
      await fetch(`/api/tasks/${task.id}`, { method: 'DELETE', headers: getAuthHeaders() });
      loadTasks();
    };

    actions.append(toggleBtn, delBtn);
    li.append(span, actions);
    taskList.appendChild(li);
  });
}

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;

  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ title })
  });

  if (res.ok) {
    taskInput.value = '';
    loadTasks();
  }
});

(async function initSession() {
  const res = await fetch('/api/tasks/profile', { headers: getAuthHeaders() });
  if (res.ok) {
    const data = await res.json();
    showDashboard(data.user, localStorage.getItem('jwt_token'));
  }
})();

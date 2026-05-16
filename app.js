const dateEl = document.getElementById('currentDate');
const completedEl = document.getElementById('completed');
const totalEl = document.getElementById('total');
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const themeToggle = document.getElementById('themeToggle');

// creating of streak


const today = new Date();
dateEl.textContent = today.toLocaleDateString('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit'
});
// formating and inserting of date

let data = JSON.parse(localStorage.getItem('dailyTracker')) || {};
if (data.date !== today) {
  data = { date: today, tasks: [] };
}
// it checks if it is a newday and reset the task if it is

const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
  document.body.classList.add('dark');
  themeToggle.textContent = 'Light';
} else {
  document.body.classList.remove('dark');
  themeToggle.textContent = 'Dark';
}

renderTasks();
updateCounts();

addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTask();
});

themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  themeToggle.textContent = isDark ? 'Light' : 'Dark';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  data.tasks.push({ text, done: false });
  taskInput.value = '';
  saveAndRender();
}

function toggleTask(index) {
  data.tasks[index].done = !data.tasks[index].done;
  saveAndRender();
}

function deleteTask(index) {
  data.tasks.splice(index, 1);
  saveAndRender();
}

function renderTasks() {
  if (data.tasks.length === 0) {
    taskList.innerHTML = '<div class="empty">No tasks yet. Add one above!</div>';
    return;
  }

  taskList.innerHTML = data.tasks.map((task, i) => `
    <li class="task ${task.done ? 'completed' : ''}">
      <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${i})">
      <span>${task.text}</span>
      <button class="delete-btn" onclick="deleteTask(${i})">Delete</button>
    </li>
  `).join('');
}

function updateCounts() {
  const completed = data.tasks.filter(t => t.done).length;
  const total = data.tasks.length;
  completedEl.textContent = completed;
  totalEl.textContent = total;
}

function saveAndRender() {
  data.date = today;
  localStorage.setItem('dailyTracker', JSON.stringify(data));
  renderTasks();
  updateCounts();
}

window.toggleTask = toggleTask;
window.deleteTask = deleteTask;
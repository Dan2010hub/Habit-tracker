const dateEl = document.getElementById('currentDate');
const completedEl = document.getElementById('completed');
const totalEl = document.getElementById('total');
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const themeToggle = document.getElementById('themeToggle');

// formating and inserting of date
const today = new Date();
dateEl.textContent = today.toLocaleDateString('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit'
});

// it checks if it is a newday and reset the task if it is
let data = JSON.parse(localStorage.getItem('dailyTracker')) || {};
if (data.date !== today) {
  data = { date: today, tasks: [] };
}

// manages dark and light mode 
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') {
  document.body.classList.add('dark');
  themeToggle.textContent = 'Light';
} else {
  document.body.classList.remove('dark');
  themeToggle.textContent = 'Dark';
}
// Shows all saved tasks on the page
//  by generating their HTML elements and inserting them into the screen
renderTasks();
// Updates the task counters by calculating total, 
// completed and remaining tasks and reflecting them in the screem
updateCounts();

// functionality of the enter key
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTask();
});

// toggles light/dark theme and save in local storage 
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  themeToggle.textContent = isDark ? 'Light' : 'Dark';
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// Adds a new task to the list, clears input, and updates and saves the task data
function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  data.tasks.push({ text, done: false });
  taskInput.value = '';
  saveAndRender();
}
// add a new task and refresh
function toggleTask(index) {
  data.tasks[index].done = !data.tasks[index].done;
  saveAndRender();
}

// Deletes a task by index and updates the saved task list 
function deleteTask(index) {
  data.tasks.splice(index, 1);
  saveAndRender();
}

// Displays all tasks on the screen or shows an empty state message if no tasks exist
function renderTasks() {
  if (data.tasks.length === 0) {
    taskList.innerHTML = '<div class="empty">No tasks yet. Add one above!</div>';
    return;
  }

// Renders all tasks into the UI as HTML list items with checkbox, text, and delete button
  taskList.innerHTML = data.tasks.map((task, i) => `
    <li class="task ${task.done ? 'completed' : ''}">
      <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${i})">
      <span>${task.text}</span>
      <button class="delete-btn" onclick="deleteTask(${i})">Delete</button>
    </li>
  `).join('');
}

// Calculates completed and total tasks, then updates the counters in the UI
function updateCounts() {
  const completed = data.tasks.filter(t => t.done).length;
  const total = data.tasks.length;
  completedEl.textContent = completed;
  totalEl.textContent = total;
}

// Saves task data to localStorage, then refreshes the UI and updates task counts
function saveAndRender() {
  data.date = today;
  localStorage.setItem('dailyTracker', JSON.stringify(data));
  renderTasks();
  updateCounts();
}

// Makes functions accessible globally so they can be called from HTML elements
window.toggleTask = toggleTask;
window.deleteTask = deleteTask;
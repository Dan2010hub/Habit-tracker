const dateEl = document.getElementById('currentDate');
const completedEl = document.getElementById('completed');
const totalEl = document.getElementById('total');
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const themeToggle = document.getElementById('themeToggle');

// formatting and inserting of date
const today = new Date();

dateEl.textContent = today.toLocaleDateString('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit'
});

// checks if it is a new day and resets tasks
let data = JSON.parse(localStorage.getItem('dailyTracker')) || {};

if (data.date !== today.toDateString()) {
  data = {
    date: today.toDateString(),
    tasks: []
  };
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

// Timer storage - holds interval IDs for active timers
const activeTimers = {};

// render saved tasks
renderTasks();
updateCounts();

// add task button
addBtn.addEventListener('click', addTask);

// enter key functionality
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTask();
});

// theme toggle
themeToggle.addEventListener('click', () => {

  document.body.classList.toggle('dark');

  const isDark = document.body.classList.contains('dark');

  themeToggle.textContent = isDark ? 'Light' : 'Dark';

  localStorage.setItem('theme', isDark ? 'dark' : 'light');

});

// add task
function addTask() {

  const text = taskInput.value.trim();

  if (!text) return;

  data.tasks.push({
    text,
    done: false,
    note: '',
    seconds: 0
  });

  taskInput.value = '';

  saveAndRender();

}

// toggle task
function toggleTask(index) {

  data.tasks[index].done = !data.tasks[index].done;

  saveAndRender();

}

// delete task - ensure timer is stopped when deleting
function deleteTask(index) {
  // Stop timer if it's running
  if (activeTimers[index]) {
    clearInterval(activeTimers[index]);
    delete activeTimers[index];
  }
  
  data.tasks.splice(index, 1);
  
  // Re-index any active timers that were shifted
  const newActiveTimers = {};
  for (const [oldIndex, timerId] of Object.entries(activeTimers)) {
    const oldIdx = parseInt(oldIndex);
    if (oldIdx > index) {
      newActiveTimers[oldIdx - 1] = timerId;
    } else if (oldIdx < index) {
      newActiveTimers[oldIdx] = timerId;
    }
  }
  Object.assign(activeTimers, newActiveTimers);
  // Clean up any references to the deleted index
  delete activeTimers[index];

  saveAndRender();
}

// save note
function saveNote(index, value) {
  if (!data.tasks[index]) return;
  data.tasks[index].note = value;
  localStorage.setItem('dailyTracker', JSON.stringify(data));
}

// render tasks
function renderTasks() {

  if (data.tasks.length === 0) {
    taskList.innerHTML = `
      <div class="empty">
        No tasks yet. Add one above!
      </div>
    `;
    return;
  }

  taskList.innerHTML = data.tasks.map((task, i) => `
    <li class="task-card" data-task-index="${i}">
      <!-- TASK HEADER -->
      <div class="task-header">
        <input 
          type="checkbox"
          ${task.done ? 'checked' : ''}
          onchange="window.toggleTask(${i})"
        >
        <span class="${task.done ? 'completed-text' : ''}">
          ${escapeHtml(task.text)}
        </span>
        <button 
          class="delete-btn"
          onclick="window.deleteTask(${i})">
          Delete
        </button>
      </div>

      <!-- TIMER -->
      <div class="task-timer">
        <span class="time" id="time-${i}">
          ${formatTime(task.seconds)}
        </span>
        <button onclick="window.startTimer(${i})">
          Start
        </button>
        <button onclick="window.stopTimer(${i})">
          Stop
        </button>
        <button onclick="window.resetTimer(${i})">
          Reset
        </button>
      </div>

      <!-- LEARNING NOTE -->
      <textarea
        class="task-note"
        placeholder="What did you learn from this task?"
        oninput="window.saveNote(${i}, this.value)"
      >${escapeHtml(task.note)}</textarea>
    </li>
  `).join('');
  
  // After rendering, make sure the UI reflects current timer states
  for (const [index, timerId] of Object.entries(activeTimers)) {
    const idx = parseInt(index);
    if (data.tasks[idx] && data.tasks[idx].seconds !== undefined) {
      const timeEl = document.getElementById(`time-${idx}`);
      if (timeEl) {
        timeEl.textContent = formatTime(data.tasks[idx].seconds);
      }
    }
  }
}

// Helper function to escape HTML
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Ask notification permission
if ("Notification" in window) {
  Notification.requestPermission();
}

// START TIMER 
function startTimer(index) {
  // Check if task exists
  if (!data.tasks[index]) {
    console.error(`Task at index ${index} does not exist`);
    return;
  }

  // prevent multiple timers for the same task
  if (activeTimers[index]) {
    // Timer already running, maybe we can restart? Or just ignore.
    // We'll ignore to prevent duplicates.
    return;
  }

  // Store the interval ID
  activeTimers[index] = setInterval(() => {
    // Make sure task still exists
    if (!data.tasks[index]) {
      // Task was deleted, stop the timer
      if (activeTimers[index]) {
        clearInterval(activeTimers[index]);
        delete activeTimers[index];
      }
      return;
    }
    
    // increase seconds
    data.tasks[index].seconds++;
    
    // update UI - find the time element
    const timeEl = document.getElementById(`time-${index}`);
    if (timeEl) {
      timeEl.textContent = formatTime(data.tasks[index].seconds);
    }
    
    // save continuously
    localStorage.setItem('dailyTracker', JSON.stringify(data));
    
    // NOTIFICATION EVERY 30 MINUTES
    if (data.tasks[index].seconds % 1800 === 0 && data.tasks[index].seconds > 0) {
      if (Notification.permission === "granted") {
        new Notification("⏰ Task Reminder", {
          body: `You have spent ${formatTime(data.tasks[index].seconds)} on "${data.tasks[index].text}"`
        });
      }
    }
  }, 1000);
}

// STOP TIMER 
function stopTimer(index) {
  if (activeTimers[index]) {
    clearInterval(activeTimers[index]);
    delete activeTimers[index];
  }
}

// RESET TIMER 
function resetTimer(index) {
  // Stop the timer if it's running
  if (activeTimers[index]) {
    clearInterval(activeTimers[index]);
    delete activeTimers[index];
  }
  
  // Make sure task exists
  if (data.tasks[index]) {
    data.tasks[index].seconds = 0;
    
    // Update UI
    const timeEl = document.getElementById(`time-${index}`);
    if (timeEl) {
      timeEl.textContent = formatTime(0);
    }
    
    // Save to localStorage
    localStorage.setItem('dailyTracker', JSON.stringify(data));
  }
}

// FORMAT TIME (MM:SS or HH:MM:SS)
function formatTime(seconds) {
  if (isNaN(seconds)) seconds = 0;
  
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}

// update task counts
function updateCounts() {
  const completed = data.tasks.filter(t => t.done).length;
  const total = data.tasks.length;
  completedEl.textContent = completed;
  totalEl.textContent = total;
}

// save and rerender
function saveAndRender() {
  data.date = today.toDateString();
  localStorage.setItem('dailyTracker', JSON.stringify(data));
  renderTasks();
  updateCounts();
}

// global access for inline event handlers
window.toggleTask = toggleTask;
window.deleteTask = deleteTask;
window.startTimer = startTimer;
window.stopTimer = stopTimer;
window.resetTimer = resetTimer;
window.saveNote = saveNote;
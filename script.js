/* ------------------------------
   RUYA EDIT - JAVASCRIPT
------------------------------ */

/* STORAGE HELPERS */

function loadData(key, fallback) {
  try {
    const saved = localStorage.getItem("ruya_" + key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveData(key, value) {
  localStorage.setItem("ruya_" + key, JSON.stringify(value));
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* MAIN DATA */

let calendarEntries = loadData("calendarEntries", []);
let taskLists = loadData("taskLists", {});
let listNames = ["planner", "shopping", "groceries", "remember", "fitness", "school"];
let goals = loadData("goals", []);
let transactions = loadData("transactions", []);
let visionItems = loadData("visionItems", []);

let currentTheme = loadData("theme", "rose");
let editingEventId = null;

listNames.forEach(name => {
  if (!Array.isArray(taskLists[name])) {
    taskLists[name] = [];
  }
});

/* DATE HELPERS */

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  const date = new Date(dateString + "T12:00:00");

  return date.toLocaleDateString("en-IE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatTime(time) {
  if (!time) return "";

  const [hours, minutes] = time.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IE", {
    hour: "numeric",
    minute: "2-digit"
  });
}

function displayEventTime(event) {
  if (!event.startTime && !event.endTime) {
    return "Time not set";
  }

  if (event.startTime && event.endTime) {
    return `${formatTime(event.startTime)} – ${formatTime(event.endTime)}`;
  }

  if (event.startTime) {
    return formatTime(event.startTime);
  }

  return `Until ${formatTime(event.endTime)}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => {
    const replacements = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return replacements[character];
  });
}

/* PAGE NAVIGATION */

function showPage(pageName) {
  const page = document.getElementById(pageName);

  if (!page) return;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.remove("active");
  });

  page.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageName
    );
  });

  if (pageName === "calendar") {
    renderCalendar();
  }

  if (pageName === "home") {
    updateDashboard();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

/* DATE DISPLAY */

function updateDateDisplay() {
  const today = new Date();

  const todayText = document.getElementById("todayText");
  const homeDate = document.getElementById("homeDate");
  const homeDay = document.getElementById("homeDay");

  todayText.textContent = today.toLocaleDateString("en-IE", {
    day: "numeric",
    month: "short"
  });

  homeDate.textContent = today.toLocaleDateString("en-IE", {
    day: "numeric",
    month: "long"
  });

  homeDay.textContent = today.toLocaleDateString("en-IE", {
    weekday: "long",
    year: "numeric"
  });
}

/* ------------------------------
   CALENDAR
------------------------------ */

const today = new Date();

let displayedMonth = new Date(
  today.getFullYear(),
  today.getMonth(),
  1
);

let selectedDate = dateKey(today);

const calendarGrid = document.getElementById("calendarGrid");
const monthLabel = document.getElementById("monthLabel");
const selectedDateLabel = document.getElementById("selectedDateLabel");
const dayEntries = document.getElementById("dayEntries");

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();

  monthLabel.textContent = displayedMonth.toLocaleDateString("en-IE", {
    month: "long",
    year: "numeric"
  });

  calendarGrid.innerHTML = "";

  // Monday is the first day of the week.
  const firstDay = new Date(year, month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  const startDate = new Date(year, month, 1 - mondayOffset);

  // Six rows keep the calendar grid consistent.
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(startDate);
    cellDate.setDate(startDate.getDate() + i);

    const key = dateKey(cellDate);
    const dayEvents = calendarEntries.filter(event => event.date === key);

    const dayButton = document.createElement("button");
    dayButton.type = "button";
    dayButton.className = "calendar-day";

    if (cellDate.getMonth() !== month) {
      dayButton.classList.add("outside-month");
    }

    if (key === dateKey(today)) {
      dayButton.classList.add("today");
    }

    if (key === selectedDate) {
      dayButton.classList.add("selected");
    }

    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = cellDate.getDate();

    dayButton.appendChild(number);

    // Display up to three events inside each calendar date.
    dayEvents.slice(0, 3).forEach(event => {
      const eventLabel = document.createElement("span");

      eventLabel.className = `calendar-event ${event.category}`;
      eventLabel.textContent = event.title;
      eventLabel.title = event.title;

      dayButton.appendChild(eventLabel);
    });

    if (dayEvents.length > 3) {
      const more = document.createElement("span");
      more.className = "more-events";
      more.textContent = `+${dayEvents.length - 3} more`;

      dayButton.appendChild(more);
    }

    dayButton.addEventListener("click", () => {
      selectedDate = key;

      // If a date from another month is clicked,
      // move the calendar to that month.
      displayedMonth = new Date(
        cellDate.getFullYear(),
        cellDate.getMonth(),
        1
      );

      clearEventForm();
      renderCalendar();
    });

    calendarGrid.appendChild(dayButton);
  }

  renderSelectedDay();
  renderHomeEvents();
}

function renderSelectedDay() {
  selectedDateLabel.textContent = formatDate(selectedDate);

  const entries = calendarEntries
    .filter(event => event.date === selectedDate)
    .sort((a, b) => {
      return (a.startTime || "").localeCompare(b.startTime || "");
    });

  dayEntries.innerHTML = "";

  if (entries.length === 0) {
    dayEntries.innerHTML =
      '<p class="empty-message">Nothing planned for this day yet. Add an event using the form.</p>';
    return;
  }

  entries.forEach(event => {
    const item = document.createElement("div");
    item.className = "entry-item";

    item.innerHTML = `
      <div class="entry-main">
        <strong>${escapeHTML(event.title)}</strong>
        <small>${escapeHTML(displayEventTime(event))}</small>
        <br>
        <span class="entry-category ${event.category}">
          ${escapeHTML(event.category)}
        </span>
      </div>

      <div class="entry-actions">
        <button class="small-action" data-edit="${event.id}">Edit</button>
        <button class="small-action" data-delete="${event.id}">Delete</button>
      </div>
    `;

    dayEntries.appendChild(item);
  });

  dayEntries.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      editEvent(button.dataset.edit);
    });
  });

  dayEntries.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      deleteEvent(button.dataset.delete);
    });
  });
}

/* ADD AND EDIT EVENTS */

const eventForm = document.getElementById("eventForm");
const eventTitle = document.getElementById("eventTitle");
const eventStartTime = document.getElementById("eventStartTime");
const eventEndTime = document.getElementById("eventEndTime");
const eventCategory = document.getElementById("eventCategory");
const eventSubmitButton = document.getElementById("eventSubmitButton");
const eventFormHeading = document.getElementById("eventFormHeading");
const cancelEventEdit = document.getElementById("cancelEventEdit");

eventForm.addEventListener("submit", event => {
  event.preventDefault();

  const title = eventTitle.value.trim();
  const startTime = eventStartTime.value;
  const endTime = eventEndTime.value;
  const category = eventCategory.value;

  if (!title) return;

  if (startTime && endTime && endTime <= startTime) {
    alert("Please choose an end time that is later than the start time.");
    return;
  }

  if (editingEventId) {
    const existingEvent = calendarEntries.find(
      item => item.id === editingEventId
    );

    if (existingEvent) {
      existingEvent.title = title;
      existingEvent.startTime = startTime;
      existingEvent.endTime = endTime;
      existingEvent.category = category;
      existingEvent.date = selectedDate;
    }
  } else {
    calendarEntries.push({
      id: createId(),
      date: selectedDate,
      title,
      startTime,
      endTime,
      category
    });
  }

  saveData("calendarEntries", calendarEntries);

  clearEventForm();
  renderCalendar();
  updateDashboard();
});

function editEvent(id) {
  const event = calendarEntries.find(item => item.id === id);

  if (!event) return;

  editingEventId = id;

  eventTitle.value = event.title;
  eventStartTime.value = event.startTime || "";
  eventEndTime.value = event.endTime || "";
  eventCategory.value = event.category;

  selectedDate = event.date;
  displayedMonth = new Date(
    Number(event.date.slice(0, 4)),
    Number(event.date.slice(5, 7)) - 1,
    1
  );

  eventFormHeading.textContent = "Edit event";
  eventSubmitButton.textContent = "Save changes";
  cancelEventEdit.classList.remove("hidden");

  renderCalendar();

  document.querySelector(".event-form-panel").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function deleteEvent(id) {
  const confirmed = confirm("Delete this calendar event?");

  if (!confirmed) return;

  calendarEntries = calendarEntries.filter(
    event => event.id !== id
  );

  saveData("calendarEntries", calendarEntries);

  clearEventForm();
  renderCalendar();
  updateDashboard();
}

function clearEventForm() {
  editingEventId = null;

  eventForm.reset();

  eventFormHeading.textContent = "Add an event";
  eventSubmitButton.textContent = "Add event";

  cancelEventEdit.classList.add("hidden");
}

cancelEventEdit.addEventListener("click", clearEventForm);

/* CALENDAR MONTH BUTTONS */

document.getElementById("prevMonth").addEventListener("click", () => {
  displayedMonth.setMonth(displayedMonth.getMonth() - 1);
  renderCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
  displayedMonth.setMonth(displayedMonth.getMonth() + 1);
  renderCalendar();
});

document.getElementById("todayButton").addEventListener("click", () => {
  displayedMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  selectedDate = dateKey(today);

  clearEventForm();
  renderCalendar();
});

/* ------------------------------
   TASK LISTS
------------------------------ */

function renderTaskList(listName) {
  const container = document.getElementById(listName + "List");

  if (!container) return;

  container.innerHTML = "";

  const items = taskLists[listName] || [];

  if (items.length === 0) {
    container.innerHTML =
      '<p class="empty-message">Nothing here yet. Add something above.</p>';
    return;
  }

  items.forEach(item => {
    const row = document.createElement("div");

    row.className = "task-item";
    if (item.completed) {
      row.classList.add("completed");
    }

    row.innerHTML = `
      <input type="checkbox" ${item.completed ? "checked" : ""}
        aria-label="Mark ${escapeHTML(item.text)} as complete">

      <span>${escapeHTML(item.text)}</span>

      <button class="delete-button" type="button" aria-label="Delete task">×</button>
    `;

    const checkbox = row.querySelector('input[type="checkbox"]');

    checkbox.addEventListener("change", () => {
      item.completed = checkbox.checked;

      saveData("taskLists", taskLists);
      renderTaskList(listName);
      updateDashboard();
    });

    row.querySelector(".delete-button").addEventListener("click", () => {
      taskLists[listName] = taskLists[listName].filter(
        task => task.id !== item.id
      );

      saveData("taskLists", taskLists);
      renderTaskList(listName);
      updateDashboard();
    });

    container.appendChild(row);
  });
}

/* ADD TASKS TO DIFFERENT LISTS */

document.querySelectorAll("[data-list-form]").forEach(form => {
  form.addEventListener("submit", event => {
    event.preventDefault();

    const listName = form.dataset.listForm;
    const input = form.querySelector("input");
    const text = input.value.trim();

    if (!text) return;

    if (!taskLists[listName]) {
      taskLists[listName] = [];
    }

    taskLists[listName].push({
      id: createId(),
      text,
      completed: false
    });

    saveData("taskLists", taskLists);

    input.value = "";

    renderTaskList(listName);
    updateDashboard();
  });
});

/* ------------------------------
   NOTES
------------------------------ */

const noteFields = [
  {
    field: "plannerNotes",
    button: "savePlannerNotes",
    status: "plannerNoteStatus",
    key: "plannerNotes"
  },
  {
    field: "lifeNotes",
    button: "saveLifeNotes",
    status: "lifeNoteStatus",
    key: "lifeNotes"
  },
  {
    field: "fitnessNotes",
    button: "saveFitnessNotes",
    status: "fitnessNoteStatus",
    key: "fitnessNotes"
  },
  {
    field: "schoolNotes",
    button: "saveSchoolNotes",
    status: "schoolNoteStatus",
    key: "schoolNotes"
  }
];

noteFields.forEach(note => {
  const field = document.getElementById(note.field);
  const button = document.getElementById(note.button);
  const status = document.getElementById(note.status);

  field.value = loadData(note.key, "");

  button.addEventListener("click", () => {
    saveData(note.key, field.value);
    status.textContent = "Your notes have been saved in this browser.";
  });
});

/* ------------------------------
   VOICE TO TEXT
------------------------------ */

let activeRecognition = null;
let activeVoiceButton = null;
let activeVoiceField = null;

function stopListening() {
  if (activeRecognition) {
    activeRecognition.stop();
  }

  activeRecognition = null;

  if (activeVoiceButton) {
    activeVoiceButton.textContent = "🎙 Start listening";
    activeVoiceButton.classList.remove("listening");
  }

  activeVoiceButton = null;
  activeVoiceField = null;
}

function startListening(button, field) {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice typing is not supported in this browser. Try using Chrome or Edge.");
    return;
  }

  if (activeRecognition) {
    stopListening();
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-IE";
  recognition.continuous = true;
  recognition.interimResults = true;

  activeRecognition = recognition;
  activeVoiceButton = button;
  activeVoiceField = field;

  button.textContent = "■ Stop listening";
  button.classList.add("listening");

  let finalText = "";

  recognition.onresult = event => {
    let temporaryText = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const spokenText = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalText += spokenText + " ";
      } else {
        temporaryText += spokenText;
      }
    }

    field.value = (field.value.replace(/\s+$/, "") + " " +
      finalText + temporaryText).trimStart();
  };

  recognition.onerror = event => {
    if (event.error === "not-allowed") {
      alert("Microphone permission was blocked. Allow microphone access in your browser settings.");
    } else if (event.error !== "no-speech" && event.error !== "aborted") {
      alert("There was a problem with voice typing. Please try again.");
    }

    stopListening();
  };

  recognition.onend = () => {
    if (activeRecognition === recognition) {
      activeRecognition = null;
    }

    if (activeVoiceButton === button) {
      button.textContent = "🎙 Start listening";
      button.classList.remove("listening");
      activeVoiceButton = null;
      activeVoiceField = null;
    }
  };

  try {
    recognition.start();
  } catch (error) {
    stopListening();
    alert("Voice typing could not start. Please try again.");
  }
}

document.getElementById("plannerSpeak").addEventListener("click", function () {
  startListening(this, document.getElementById("plannerNotes"));
});

/* ------------------------------
   FINANCE TRACKER
------------------------------ */

const financeForm = document.getElementById("financeForm");

financeForm.addEventListener("submit", event => {
  event.preventDefault();

  const description = document.getElementById("financeDescription").value.trim();
  const amount = Number(document.getElementById("financeAmount").value);
  const type = document.getElementById("financeType").value;

  if (!description || !Number.isFinite(amount) || amount <= 0) {
    alert("Please enter a description and a valid amount.");
    return;
  }

  transactions.push({
    id: createId(),
    description,
    amount,
    type
  });

  saveData("transactions", transactions);

  financeForm.reset();

  renderFinance();
});

function renderFinance() {
  const income = transactions
    .filter(item => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);

  const expenses = transactions
    .filter(item => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  document.getElementById("totalIncome").textContent =
    `€${income.toFixed(2)}`;

  document.getElementById("totalExpenses").textContent =
    `€${expenses.toFixed(2)}`;

  document.getElementById("moneyRemaining").textContent =
    `€${(income - expenses).toFixed(2)}`;

  const financeList = document.getElementById("financeList");

  financeList.innerHTML = "";

  if (transactions.length === 0) {
    financeList.innerHTML =
      '<p class="empty-message">No transactions added yet.</p>';
    return;
  }

  [...transactions].reverse().forEach(item => {
    const row = document.createElement("div");
    row.className = "entry-item";

    const sign = item.type === "income" ? "+" : "−";
    const typeClass = item.type === "income"
      ? "transaction-income"
      : "transaction-expense";

    row.innerHTML = `
      <div class="entry-main">
        <strong>${escapeHTML(item.description)}</strong>
        <small>${item.type === "income" ? "Income" : "Expense"}</small>
      </div>
      <strong class="${typeClass}">${sign}€${item.amount.toFixed(2)}</strong>
      <button class="delete-button" type="button" aria-label="Delete transaction">×</button>
    `;

    row.querySelector(".delete-button").addEventListener("click", () => {
      transactions = transactions.filter(
        transaction => transaction.id !== item.id
      );

      saveData("transactions", transactions);
      renderFinance();
    });

    financeList.appendChild(row);
  });
}

/* ------------------------------
   GOALS
------------------------------ */

function renderGoals() {
  const goalList = document.getElementById("goalList");

  goalList.innerHTML = "";

  document.getElementById("goalCount").textContent = goals.length;

  if (goals.length === 0) {
    goalList.innerHTML =
      '<p class="empty-message">No goals added yet. Start with one small goal.</p>';
    return;
  }

  goals.forEach(goal => {
    const row = document.createElement("div");
    row.className = "task-item";

    row.innerHTML = `
      <input type="checkbox" ${goal.completed ? "checked" : ""}
        aria-label="Mark goal as complete">

      <span>${escapeHTML(goal.text)}</span>

      <button class="delete-button" type="button" aria-label="Delete goal">×</button>
    `;

    row.querySelector("input").addEventListener("change", event => {
      goal.completed = event.target.checked;

      saveData("goals", goals);
      renderGoals();
      updateDashboard();
    });

    row.querySelector(".delete-button").addEventListener("click", () => {
      goals = goals.filter(item => item.id !== goal.id);

      saveData("goals", goals);
      renderGoals();
      updateDashboard();
    });

    if (goal.completed) {
      row.classList.add("completed");
    }

    goalList.appendChild(row);
  });
}

document.getElementById("goalForm").addEventListener("submit", event => {
  event.preventDefault();

  const input = document.getElementById("goalInput");
  const text = input.value.trim();

  if (!text) return;

  goals.push({
    id: createId(),
    text,
    completed: false
  });

  saveData("goals", goals);

  input.value = "";

  renderGoals();
  updateDashboard();
});

/* ------------------------------
   VISION BOARD
------------------------------ */

function renderVisionBoard() {
  const grid = document.getElementById("visionGrid");

  grid.innerHTML = "";

  if (visionItems.length === 0) {
    grid.innerHTML =
      '<p class="empty-message">Your vision board is empty. Add your first idea above.</p>';
    return;
  }

  visionItems.forEach(item => {
    const card = document.createElement("article");
    card.className = "vision-card";

    let imageHTML = "";

    if (item.image && /^https?:\/\//i.test(item.image)) {
      imageHTML = `
        <img src="${escapeHTML(item.image)}"
          alt="${escapeHTML(item.title)}"
          onerror="this.style.display='none'">
      `;
    }

    card.innerHTML = `
      ${imageHTML}
      <div class="vision-card-content">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description || "")}</p>
        <button class="text-button" type="button" data-remove-vision="${item.id}">
          Remove
        </button>
      </div>
    `;

    card.querySelector("[data-remove-vision]").addEventListener("click", () => {
      visionItems = visionItems.filter(
        vision => vision.id !== item.id
      );

      saveData("visionItems", visionItems);
      renderVisionBoard();
    });

    grid.appendChild(card);
  });
}

document.getElementById("visionForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = document.getElementById("visionTitle").value.trim();
  const image = document.getElementById("visionImage").value.trim();
  const description = document.getElementById("visionDescription").value.trim();

  if (!title) return;

  visionItems.push({
    id: createId(),
    title,
    image,
    description
  });

  saveData("visionItems", visionItems);

  event.target.reset();

  renderVisionBoard();
});

/* ------------------------------
   THEMES
------------------------------ */

function applyTheme(theme) {
  const allowedThemes = [
    "rose",
    "cream",
    "lavender",
    "midnight",
    "burgundy",
    "gold",
    "emerald",
    "chocolate"
  ];

  if (!allowedThemes.includes(theme)) {
    theme = "rose";
  }

  currentTheme = theme;

  document.body.dataset.theme = theme;

  saveData("theme", theme);

  document.querySelectorAll(".theme-choice").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.theme === theme
    );
  });
}

document.querySelectorAll(".theme-choice").forEach(button => {
  button.addEventListener("click", () => {
    applyTheme(button.dataset.theme);
  });
});

// The theme icon opens the appearance settings page.
document.getElementById("themeButton").addEventListener("click", () => {
  showPage("settings");
});

// Apply the saved theme when the website opens.
applyTheme(currentTheme);

/* ------------------------------
   HOME DASHBOARD
------------------------------ */

function renderHomeEvents() {
  const container = document.getElementById("homeEvents");
  const todayKey = dateKey(new Date());

  const events = calendarEntries
    .filter(event => event.date === todayKey)
    .sort((a, b) => {
      return (a.startTime || "").localeCompare(b.startTime || "");
    });

  container.innerHTML = "";

  if (events.length === 0) {
    container.textContent = "No events planned for today yet.";
    container.className = "empty-message";
    return;
  }

  container.className = "entry-list";

  events.forEach(event => {
    const item = document.createElement("div");
    item.className = "entry-item";

    item.innerHTML = `
      <div class="entry-main">
        <strong>${escapeHTML(event.title)}</strong>
        <small>${escapeHTML(displayEventTime(event))}</small>
        <br>
        <span class="entry-category ${event.category}">
          ${escapeHTML(event.category)}
        </span>
      </div>
    `;

    container.appendChild(item);
  });
}

function renderHomeTasks() {
  const container = document.getElementById("homeTasks");
  const tasks = taskLists.planner || [];

  container.innerHTML = "";

  if (tasks.length === 0) {
    container.textContent = "No tasks added yet.";
    container.className = "empty-message";
    return;
  }

  container.className = "task-list";

  tasks.forEach(task => {
    const item = document.createElement("div");
    item.className = "task-item";

    if (task.completed) {
      item.classList.add("completed");
    }

    item.innerHTML = `
      <input type="checkbox" ${task.completed ? "checked" : ""}
        aria-label="Mark task complete">
      <span>${escapeHTML(task.text)}</span>
    `;

    item.querySelector("input").addEventListener("change", event => {
      task.completed = event.target.checked;

      saveData("taskLists", taskLists);
      renderTaskList("planner");
      renderHomeTasks();
      updateDashboard();
    });

    container.appendChild(item);
  });
}

function updateDashboard() {
  const plannerTasks = taskLists.planner || [];

  const completed = plannerTasks.filter(task => task.completed).length;

  document.getElementById("completedCount").textContent = completed;
  document.getElementById("taskCountText").textContent =
    `${plannerTasks.length} tasks in total`;

  const todayKey = dateKey(new Date());

  const upcomingEvents = calendarEntries.filter(event => {
    return event.date >= todayKey;
  }).length;

  document.getElementById("eventCount").textContent = upcomingEvents;

  document.getElementById("goalCount").textContent = goals.length;

  renderHomeEvents();
  renderHomeTasks();
}

/* ------------------------------
   INITIAL PAGE LOAD
------------------------------ */

function initialiseWebsite() {
  updateDateDisplay();

  listNames.forEach(name => {
    renderTaskList(name);
  });

  renderCalendar();
  renderFinance();
  renderGoals();
  renderVisionBoard();
  updateDashboard();
}

initialiseWebsite();
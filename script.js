
// STORAGE HELPERS

function getData(key, fallback = []) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}


// PAGE NAVIGATION

const pages = document.querySelectorAll(".page");
const navLinks = document.querySelectorAll(".nav-link");

function showPage(pageName) {
    pages.forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageName);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageName
        );
    });

    window.scrollTo(0, 0);
    updateStats();
}

navLinks.forEach(link => {
    link.addEventListener("click", () => {
        showPage(link.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.go);
    });
});


// DATE

const today = new Date();

document.getElementById("todayDate").textContent =
    today.toLocaleDateString("en-IE", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });


// CALENDAR

let calendarDate = new Date();

function createCalendar() {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const monthName = calendarDate.toLocaleDateString("en-IE", {
        month: "long",
        year: "numeric"
    });

    document.getElementById("calendarMonth").textContent = monthName;

    const calendar = document.getElementById("calendarDays");
    calendar.innerHTML = "";

    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    dayNames.forEach(day => {
        const cell = document.createElement("div");
        cell.className = "calendar-cell day-name";
        cell.textContent = day;
        calendar.appendChild(cell);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Convert Sunday-first to Monday-first
    const emptySpaces = (firstDay + 6) % 7;

    for (let i = 0; i < emptySpaces; i++) {
        calendar.appendChild(document.createElement("div"));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const cell = document.createElement("div");
        cell.className = "calendar-cell";
        cell.textContent = day;

        if (
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear()
        ) {
            cell.classList.add("today");
        }

        calendar.appendChild(cell);
    }
}

document.getElementById("prevMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    createCalendar();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    createCalendar();
});

createCalendar();


// TASK LISTS

function renderTasks(key, listElement) {
    const tasks = getData(key);
    listElement.innerHTML = "";

    if (tasks.length === 0) {
        const message = document.createElement("li");
        message.className = "empty-message";
        message.textContent = "Nothing here yet. Add something above ♡";
        listElement.appendChild(message);
        return;
    }

    tasks.forEach((task, index) => {
        const item = document.createElement("li");

        if (task.done) {
            item.classList.add("done");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.done;
        checkbox.setAttribute("aria-label", "Mark task complete");

        checkbox.addEventListener("change", () => {
            const updated = getData(key);
            updated[index].done = checkbox.checked;
            saveData(key, updated);
            renderTasks(key, listElement);
            updateStats();
        });

        const text = document.createElement("span");
        text.className = "task-text";
        text.textContent = task.text;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-task";
        deleteButton.textContent = "✕";
        deleteButton.setAttribute("aria-label", "Delete task");

        deleteButton.addEventListener("click", () => {
            const updated = getData(key);
            updated.splice(index, 1);
            saveData(key, updated);
            renderTasks(key, listElement);
            updateStats();
        });

        item.append(checkbox, text, deleteButton);
        listElement.appendChild(item);
    });
}

function addTask(key, input, listElement) {
    const text = input.value.trim();

    if (!text) return;

    const tasks = getData(key);
    tasks.push({ text: text, done: false });

    saveData(key, tasks);
    input.value = "";

    renderTasks(key, listElement);
    updateStats();
}


// HOME TASKS

const homeTaskList = document.getElementById("homeTaskList");

document.getElementById("homeTaskForm").addEventListener("submit", event => {
    event.preventDefault();

    addTask(
        "homeTasks",
        document.getElementById("homeTaskInput"),
        homeTaskList
    );
});


// PLANNER TASKS

const plannerTaskList = document.getElementById("plannerTaskList");

document.getElementById("plannerTaskForm").addEventListener("submit", event => {
    event.preventDefault();

    addTask(
        "plannerTasks",
        document.getElementById("plannerTaskInput"),
        plannerTaskList
    );
});


// FOLDERS

let currentFolder = "Personal Growth";

const folderNotes = document.getElementById("folderNotes");
const folderTaskList = document.getElementById("folderTaskList");

function folderKey(type) {
    return currentFolder.replaceAll(" ", "_") + "_" + type;
}

function openFolder(name) {
    currentFolder = name;

    document.getElementById("folderTitle").textContent = name + " ♡";

    folderNotes.value = getData(folderKey("notes"), "");

    renderTasks(folderKey("tasks"), folderTaskList);

    showPage("folder");
}

document.querySelectorAll("[data-folder]").forEach(button => {
    button.addEventListener("click", () => {
        openFolder(button.dataset.folder);
    });
});

document.getElementById("folderTaskForm").addEventListener("submit", event => {
    event.preventDefault();

    addTask(
        folderKey("tasks"),
        document.getElementById("folderTaskInput"),
        folderTaskList
    );
});

document.getElementById("saveFolderNotes").addEventListener("click", () => {
    saveData(folderKey("notes"), folderNotes.value);
    alert("Your notes have been saved!");
});


// GOALS

const goalList = document.getElementById("goalList");

function renderGoals() {
    renderTasks("goals", goalList);
}

document.getElementById("goalForm").addEventListener("submit", event => {
    event.preventDefault();

    addTask(
        "goals",
        document.getElementById("goalInput"),
        goalList
    );
});


// HABITS

const habitList = document.getElementById("habitList");

function renderHabits() {
    const habits = getData("habits");
    habitList.innerHTML = "";

    if (habits.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "Add your first habit below ♡";
        habitList.appendChild(message);
    }

    habits.forEach((habit, index) => {
        const item = document.createElement("label");
        item.className = "habit-item";

        if (habit.done) item.classList.add("done");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = habit.done;

        checkbox.addEventListener("change", () => {
            const updated = getData("habits");
            updated[index].done = checkbox.checked;
            saveData("habits", updated);
            renderHabits();
            updateStats();
        });

        const text = document.createElement("span");
        text.textContent = habit.text;

        item.append(checkbox, text);
        habitList.appendChild(item);
    });
}

document.getElementById("habitForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = document.getElementById("habitInput");
    const text = input.value.trim();

    if (!text) return;

    const habits = getData("habits");
    habits.push({ text: text, done: false });

    saveData("habits", habits);
    input.value = "";

    renderHabits();
    updateStats();
});


// NOTES AND VOICE INPUT

document.querySelectorAll("textarea[data-key]").forEach(area => {
    area.value = getData(area.dataset.key, "");
});

document.querySelectorAll("[data-save]").forEach(button => {
    button.addEventListener("click", () => {
        const key = button.dataset.save;
        const area = document.querySelector(
            `textarea[data-key="${key}"]`
        );

        saveData(key, area.value);
        alert("Your notes have been saved!");
    });
});


// SAVE FOLDER NOTES WHEN CHANGING FOLDERS
folderNotes.addEventListener("input", () => {
    saveData(folderKey("notes"), folderNotes.value);
});


// VOICE-TO-TEXT

document.querySelectorAll("[data-mic]").forEach(button => {
    button.addEventListener("click", () => {
        const targetId = button.dataset.mic;
        const target = document.getElementById(targetId) ||
            document.querySelector(`textarea[data-key="${targetId}"]`);

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert("Voice typing is not supported in this browser. Try the latest version of Chrome or Edge.");
            return;
        }

        const recognition = new SpeechRecognition();

        recognition.lang = "en-IE";
        recognition.continuous = true;
        recognition.interimResults = false;

        button.textContent = "🎙 Listening...";

        recognition.onresult = event => {
            let transcript = "";

            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    transcript += event.results[i][0].transcript + " ";
                }
            }

            target.value += transcript;

            target.dispatchEvent(new Event("input", { bubbles: true }));

            if (target.dataset.key) {
                saveData(target.dataset.key, target.value);
            }
        };

        recognition.onerror = event => {
            if (event.error === "not-allowed") {
                alert("Please allow microphone access in your browser settings.");
            } else {
                alert("Voice typing stopped: " + event.error);
            }
        };

        recognition.onend = () => {
            button.textContent = "🎙 Speak instead";
        };

        recognition.start();
    });
});


// THEME CHANGER

const themes = {
    pink: {
        primary: "#d98eae",
        light: "#f9e6ef"
    },
    lavender: {
        primary: "#a18acb",
        light: "#eee8fa"
    },
    sage: {
        primary: "#83a98b",
        light: "#e6f1e7"
    },
    peach: {
        primary: "#d99372",
        light: "#faeadd"
    }
};

document.querySelectorAll("[data-theme]").forEach(button => {
    button.addEventListener("click", () => {
        const theme = themes[button.dataset.theme];

        document.documentElement.style.setProperty(
            "--primary",
            theme.primary
        );

        document.documentElement.style.setProperty(
            "--primary-light",
            theme.light
        );

        saveData("selectedTheme", button.dataset.theme);
    });
});

const savedTheme = getData("selectedTheme", "");

if (savedTheme && themes[savedTheme]) {
    document.documentElement.style.setProperty(
        "--primary",
        themes[savedTheme].primary
    );

    document.documentElement.style.setProperty(
        "--primary-light",
        themes[savedTheme].light
    );
}


// DASHBOARD STATISTICS

function updateStats() {
    const homeTasks = getData("homeTasks");
    const plannerTasks = getData("plannerTasks");

    const allTasks = [...homeTasks, ...plannerTasks];

    const completed = allTasks.filter(task => task.done).length;
    const remaining = allTasks.length - completed;

    const goals = getData("goals");
    const habits = getData("habits");
    const completedHabits = habits.filter(habit => habit.done).length;

    document.getElementById("completedCount").textContent = completed;
    document.getElementById("remainingCount").textContent = remaining;
    document.getElementById("goalCount").textContent = goals.length;
    document.getElementById("habitCount").textContent = completedHabits;

    document.getElementById("progressCompleted").textContent = completed;
    document.getElementById("progressGoals").textContent = goals.length;
    document.getElementById("progressHabits").textContent = completedHabits;
}


// CLEAR SAVED DATA

document.getElementById("clearData").addEventListener("click", () => {
    const confirmed = confirm(
        "Are you sure? This will remove all your saved notes and lists."
    );

    if (confirmed) {
        localStorage.clear();
        location.reload();
    }
});


// INITIAL DISPLAY

renderTasks("homeTasks", homeTaskList);
renderTasks("plannerTasks", plannerTaskList);
renderGoals();
renderHabits();
updateStats();

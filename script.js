// ----- Data -----
const courses = [
    {
        id: "html-basics",
        title: "HTML Basics",
        description: "Learn the building blocks of the web: tags, structure, and semantics.",
        durationMinutes: 90,
        lessons: [
            { id: "h1", title: "Introduction to HTML", durationMinutes: 12 },
            { id: "h2", title: "Common Tags and Structure", durationMinutes: 24 },
            { id: "h3", title: "Links, Images, and Media", durationMinutes: 18 },
            { id: "h4", title: "Semantic HTML", durationMinutes: 20 },
            { id: "h5", title: "Project: Simple Web Page", durationMinutes: 16 }
        ]
    },
    {
        id: "css-foundations",
        title: "CSS Foundations",
        description: "Style pages with layout, typography, color, and responsive design.",
        durationMinutes: 120,
        lessons: [
            { id: "c1", title: "Selectors & Specificity", durationMinutes: 20 },
            { id: "c2", title: "The Box Model", durationMinutes: 18 },
            { id: "c3", title: "Flexbox Essentials", durationMinutes: 28 },
            { id: "c4", title: "Grid Layout Basics", durationMinutes: 26 },
            { id: "c5", title: "Responsive Techniques", durationMinutes: 28 }
        ]
    },
    {
        id: "js-essentials",
        title: "JavaScript Essentials",
        description: "Get started with variables, functions, DOM, and events.",
        durationMinutes: 150,
        lessons: [
            { id: "j1", title: "Language Basics", durationMinutes: 24 },
            { id: "j2", title: "Functions & Scope", durationMinutes: 26 },
            { id: "j3", title: "Arrays & Objects", durationMinutes: 30 },
            { id: "j4", title: "DOM Manipulation", durationMinutes: 34 },
            { id: "j5", title: "Events & Interactions", durationMinutes: 36 }
        ]
    }
];

// ----- Persistence (localStorage) -----
const STORAGE_KEY = "mini-elearn-progress";

function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function saveProgress(progress) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

// Progress model:
// {
//   [courseId]: {
//     completedLessons: { [lessonId]: true },
//     courseCompleted: boolean
//   }
// }

// ----- Utilities -----
function getCourseById(courseId) {
    return courses.find(c => c.id === courseId);
}

function getProgressForCourse(progress, courseId) {
    const base = progress[courseId] || { completedLessons: {}, courseCompleted: false };
    return { completedLessons: base.completedLessons || {}, courseCompleted: !!base.courseCompleted };
}

function computePercent(course, completedLessons) {
    if (!course || course.lessons.length === 0) return 0;
    const done = course.lessons.filter(l => completedLessons[l.id]).length;
    return Math.round((done / course.lessons.length) * 100);
}

function totalMinutes(lessons) {
    return lessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
}

// ----- Rendering -----
const app = document.getElementById("app");

function renderHome() {
    const progress = loadProgress();

    if (courses.length === 0) {
        app.innerHTML = `
      <div class="empty">
        <h3>No courses yet</h3>
        <p>Please add some courses to get started.</p>
      </div>
    `;
        return;
    }

    const cards = courses.map(course => {
        const { completedLessons, courseCompleted } = getProgressForCourse(progress, course.id);
        const percent = computePercent(course, completedLessons);
        const mins = course.durationMinutes ?? totalMinutes(course.lessons);

        return `
      <article class="card">
        <h3 class="card-title">${escapeHtml(course.title)}</h3>
        <p class="card-desc">${escapeHtml(course.description)}</p>

        <div class="meta-row">
          <span class="badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M8 7h11M8 12h11M8 17h11M5 7h.01M5 12h.01M5 17h.01" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
            </svg>
            ${course.lessons.length} lessons
          </span>
          <span class="badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 8v5l3 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/>
            </svg>
            ${mins} min
          </span>
          ${courseCompleted ? `<span class="badge" style="color:${getCssVar('--success')}">Completed</span>` : ""}
        </div>

        <div class="progress" aria-label="Course progress">
          <div class="progress-bar" style="width:${percent}%" title="${percent}%"></div>
        </div>

        <div class="btn-row">
          <a class="btn btn-primary" href="#/course/${encodeURIComponent(course.id)}">View course</a>
          ${courseCompleted ? `<button class="btn btn-outline" data-action="reset" data-id="${course.id}">Reset progress</button>` : `<button class="btn btn-success" data-action="complete" data-id="${course.id}">Mark as completed</button>`}
        </div>
      </article>
    `;
    }).join("");

    app.innerHTML = `<section class="grid">${cards}</section>`;

    // Button actions
    app.querySelectorAll('button[data-action="complete"]').forEach(btn => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-id");
            markCourseCompleted(id);
            renderHome();
        });
    });

    app.querySelectorAll('button[data-action="reset"]').forEach(btn => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-id");
            resetCourseProgress(id);
            renderHome();
        });
    });
}

function renderCourseDetail(courseId) {
    const course = getCourseById(courseId);
    if (!course) {
        app.innerHTML = `
      <div class="empty">
        <h3>Course not found</h3>
        <p><a class="nav-link" href="#/">Return to Home</a></p>
      </div>
    `;
        return;
    }

    const progress = loadProgress();
    const { completedLessons, courseCompleted } = getProgressForCourse(progress, course.id);
    const percent = computePercent(course, completedLessons);

    const lessonsHtml = course.lessons.map(lesson => {
        const checked = !!completedLessons[lesson.id];
        return `
      <li class="lesson-item" data-lesson="${lesson.id}">
        <span class="checkbox ${checked ? "checked" : ""}" role="checkbox" aria-checked="${checked}" tabindex="0">
          <span class="dot"></span>
        </span>
        <div>
          <div class="lesson-title">${escapeHtml(lesson.title)}</div>
          <div class="lesson-duration">${lesson.durationMinutes} min</div>
        </div>
        <button class="btn btn-outline" data-toggle="${lesson.id}">
          ${checked ? "Unmark" : "Mark done"}
        </button>
      </li>
    `;
    }).join("");

    app.innerHTML = `
    <section class="page">
      <div class="page-header">
        <div>
          <h2 class="page-title">${escapeHtml(course.title)}</h2>
          <p class="page-sub">${escapeHtml(course.description)}</p>
        </div>
        <div class="btn-row">
          <a class="btn" href="#/">Back</a>
          ${courseCompleted ? `
            <button class="btn" data-action="reset" data-id="${course.id}">Reset</button>
          ` : `
            <button class="btn btn-success" data-action="complete" data-id="${course.id}">Mark course completed</button>
          `}
        </div>
      </div>

      <div class="progress" aria-label="Course progress">
        <div class="progress-bar" style="width:${percent}%"></div>
      </div>
      <div class="meta-row">
        <span class="badge">${percent}% complete</span>
        <span class="badge">${course.lessons.length} lessons</span>
        <span class="badge">${course.durationMinutes ?? totalMinutes(course.lessons)} min</span>
      </div>

      <ul class="lesson-list">
        ${lessonsHtml}
      </ul>
    </section>
  `;

    // Lesson toggle handlers
    app.querySelectorAll('button[data-toggle]').forEach(btn => {
        btn.addEventListener("click", () => {
            const lid = btn.getAttribute("data-toggle");
            toggleLesson(course.id, lid);
            renderCourseDetail(course.id);
        });
    });
    app.querySelectorAll('.checkbox').forEach(box => {
        box.addEventListener("click", () => {
            const li = box.closest(".lesson-item");
            const lid = li.getAttribute("data-lesson");
            toggleLesson(course.id, lid);
            renderCourseDetail(course.id);
        });
        box.addEventListener("keypress", (e) => {
            if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                const li = box.closest(".lesson-item");
                const lid = li.getAttribute("data-lesson");
                toggleLesson(course.id, lid);
                renderCourseDetail(course.id);
            }
        });
    });

    // Course-level buttons
    const completeBtn = app.querySelector('button[data-action="complete"]');
    const resetBtn = app.querySelector('button[data-action="reset"]');
    if (completeBtn) {
        completeBtn.addEventListener("click", () => {
            markCourseCompleted(course.id);
            renderCourseDetail(course.id);
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            resetCourseProgress(course.id);
            renderCourseDetail(course.id);
        });
    }
}

// ----- Actions -----
function toggleLesson(courseId, lessonId) {
    const progress = loadProgress();
    const current = getProgressForCourse(progress, courseId);
    const next = { ...current, completedLessons: { ...current.completedLessons } };
    if (next.completedLessons[lessonId]) {
        delete next.completedLessons[lessonId];
        next.courseCompleted = false; // un-complete course if unchecking a lesson
    } else {
        next.completedLessons[lessonId] = true;
    }
    progress[courseId] = next;
    saveProgress(progress);
}

function markCourseCompleted(courseId) {
    const course = getCourseById(courseId);
    if (!course) return;
    const progress = loadProgress();
    const completeAll = {};
    course.lessons.forEach(l => { completeAll[l.id] = true; });
    progress[courseId] = { completedLessons: completeAll, courseCompleted: true };
    saveProgress(progress);
}

function resetCourseProgress(courseId) {
    const progress = loadProgress();
    progress[courseId] = { completedLessons: {}, courseCompleted: false };
    saveProgress(progress);
}

// ----- Router -----
function router() {
    const hash = location.hash || "#/";
    const parts = hash.slice(2).split("/"); // after "#/"
    if (parts[0] === "" || parts[0] === "home") {
        renderHome();
    } else if (parts[0] === "course" && parts[1]) {
        renderCourseDetail(decodeURIComponent(parts[1]));
    } else {
        renderHome();
    }
}

window.addEventListener("hashchange", router);
window.addEventListener("DOMContentLoaded", () => {
    document.getElementById("year").textContent = String(new Date().getFullYear());
    router();
});

// ----- Helpers -----
function escapeHtml(str) {
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function getCssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
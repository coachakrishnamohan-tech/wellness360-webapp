(function() {
// UI Compiler, Routing Manager, and Translation Renderer
const api = window.api;
const translations = window.translations;
const renderDietPage = window.renderDietPage;
const renderWorkoutPage = window.renderWorkoutPage;
const renderMeetingsPage = window.renderMeetingsPage;
const renderProgressPage = window.renderProgressPage;
const renderAdminPage = window.renderAdminPage;
const getLocalDateString = window.getLocalDateString;

// Setup global notification count helper
let activeNotificationInterval = null;

// Renders the Motivational Card on Dashboard
const MOTIVATIONAL_QUOTES = {
  en: [
    { quote: "Your health is an investment, not an expense.", author: "Jim Rohn" },
    { quote: "It's not about being the best. It's about being better than you were yesterday.", author: "Herbalife Coach" },
    { quote: "Take care of your body. It's the only place you have to live in.", author: "Jim Rohn" },
    { quote: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" }
  ],
  te: [
    { quote: "మీ ఆరోగ్యం ఒక పెట్టుబడి, ఖర్చు కాదు.", author: "జిమ్ రోన్" },
    { quote: "ఉత్తమంగా ఉండడం ముఖ్యం కాదు. నిన్నటి కంటే ఈరోజు మెరుగ్గా ఉండడమే ముఖ్యం.", author: "వెల్‌నెస్ కోచ్" },
    { quote: "మీ శరీరాన్ని జాగ్రత్తగా చూసుకోండి. మీరు నివసించవలసిన ఏకైక ప్రదేశం అది.", author: "జిమ్ రోన్" },
    { quote: "విజయం అనేది ప్రతిరోజూ చేసే చిన్న చిన్న ప్రయత్నాల మొత్తం.", author: "రాబర్ట్ కోలియర్" }
  ],
  hi: [
    { quote: "आपका स्वास्थ्य एक निवेश है, कोई खर्च नहीं।", author: "जिम रोन" },
    { quote: "सर्वश्रेष्ठ होने के बारे में नहीं है। यह कल की तुलना में बेहतर होने के बारे में है।", author: "वेलनेस कोच" },
    { quote: "अपने शरीर का ख्याल रखें। यह एकमात्र ऐसी जगह है जहाँ आपको रहना है।", author: "जिम रोन" },
    { quote: "सफलता हर दिन किए जाने वाले छोटे-छोटे प्रयासों का योग है।", author: "रॉबर्ट कोलियर" }
  ]
};

// MULTILINGUAL RENDER ENGINE
function translateDOM(lang = 'en') {
  if (window.i18next) {
    window.i18next.changeLanguage(lang, (err, t) => {
      if (err) {
        console.error("i18next changeLanguage error", err);
        return;
      }
      document.querySelectorAll('[data-t]').forEach(el => {
        const key = el.getAttribute('data-t');
        const val = t(key);
        if (val && val !== key) {
          if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'password' || el.type === 'email')) {
            el.placeholder = val;
          } else {
            el.textContent = val;
          }
        }
      });
    });
  } else {
    document.querySelectorAll('[data-t]').forEach(el => {
      const key = el.getAttribute('data-t');
      const langDict = translations[lang] || translations['en'];
      if (langDict[key]) {
        if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'password' || el.type === 'email')) {
          el.placeholder = langDict[key];
        } else {
          el.textContent = langDict[key];
        }
      }
    });
  }
  window.currentLanguage = lang;
}

// Update Top Navigation Bar user profile widgets
function updateShellUI(user) {
  if (!user) return;
  
  // Update Initials Avatar
  const initials = user.full_name ? user.full_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
  document.getElementById('user-avatar-initials').textContent = initials;
  document.getElementById('user-display-name').textContent = user.full_name;
  
  // Format role
  const roleLabel = user.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1)) : 'Customer';
  document.getElementById('user-display-role').textContent = roleLabel;

  // Toggle Admin Tab
  const adminWrapper = document.getElementById('nav-admin-wrapper');
  if (user.role === 'admin' || user.role === 'associate') {
    adminWrapper.classList.remove('hidden');
  } else {
    adminWrapper.classList.add('hidden');
  }

  // Trigger Notifications update loop
  refreshNotificationsDrawer(user.id);
  if (activeNotificationInterval) clearInterval(activeNotificationInterval);
  activeNotificationInterval = setInterval(() => refreshNotificationsDrawer(user.id), 25000);
}

// NOTIFICATIONS DRAWER COMPILER
async function refreshNotificationsDrawer(userId) {
  const countBadge = document.getElementById('notification-count');
  const listContainer = document.getElementById('notification-list');

  try {
    const list = await api.getNotifications(userId);
    const unread = list.filter(n => !n.read);
    
    if (unread.length > 0) {
      countBadge.textContent = unread.length;
      countBadge.classList.remove('hidden');
    } else {
      countBadge.classList.add('hidden');
    }

    if (list.length === 0) {
      listContainer.innerHTML = `
        <div class="text-center text-muted" style="padding: 24px;" data-t="no_notifications">
          No notifications yet
        </div>
      `;
      return;
    }

    let html = "";
    list.forEach(n => {
      const timeStr = new Date(n.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      html += `
        <div class="notification-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
          <div class="notification-item-title">${n.title}</div>
          <div class="notification-item-desc">${n.message}</div>
          <div class="notification-item-time">${timeStr}</div>
        </div>
      `;
    });
    listContainer.innerHTML = html;
  } catch (e) {
    console.warn("Failed to update notifications panel", e);
  }
}

// -------------------------------------------------------------
// CORE PAGE COMPILERS
// -------------------------------------------------------------

// Dashboard compiler
// Dashboard compiler
async function renderDashboardPage(container, user) {
  container.innerHTML = `
    <div class="dashboard-grid">
      <!-- Top Section: Welcome Card & Motivation Card -->
      <div class="card col-6 welcome-card" id="dashboard-welcome-card">
        <div class="welcome-card-content">
          <div class="welcome-avatar-badge">👋</div>
          <div class="welcome-message-body">
            <h2><span data-t="welcome_back">Welcome back</span>, ${user.full_name.split(' ')[0]}!</h2>
            <p>Let's make today a healthy and energetic day!</p>
          </div>
        </div>
        <div class="welcome-stats-row">
          <div class="welcome-stat-item">
            <span class="stat-num" id="stat-meals-done">0/0</span>
            <span class="stat-lbl" data-t="today_diet_plan">Today's Diet</span>
          </div>
          <div class="welcome-stat-item">
            <span class="stat-num" id="stat-water-done">0.0 L</span>
            <span class="stat-lbl" data-t="water_intake">Water Intake</span>
          </div>
        </div>
      </div>

      <div class="card col-6 motivation-card" id="dashboard-motivation-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
          <h2 data-t="motivation_title">Today's Motivation</h2>
          <svg style="width:32px; height:32px; opacity:0.3; fill:white;" viewBox="0 0 24 24"><path d="M13 14.725c0-5.141 3.892-10.519 10-11.725l.984 2.126c-2.215.835-4.161 2.51-4.805 4.599 1.637.251 3.191 1.2 3.821 2.838.723 1.88-.073 4.148-1.916 4.973-1.844.825-4.084-.067-4.084-2.811zm-12 0c0-5.141 3.892-10.519 10-11.725l.984 2.126c-2.215.835-4.161 2.51-4.805 4.599 1.637.251 3.191 1.2 3.821 2.838.723 1.88-.073 4.148-1.916 4.973-1.844.825-4.084-.067-4.084-2.811z"/></svg>
        </div>
        <p class="motivation-quote" id="motivation-text">"..."</p>
        <span class="motivation-author" id="motivation-author">-</span>
      </div>

      <!-- Middle Section: Today Diet, Workout Today, Water Intake -->
      <!-- Today's Diet Preview -->
      <div class="card col-4">
        <div class="card-title-group" style="border:none; margin-bottom:12px; padding:0;">
          <h3>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            <span data-t="today_diet_plan">Today's Diet</span>
          </h3>
        </div>
        <div id="dash-diet-items" class="diet-preview-list" style="margin-bottom: 24px; min-height: 140px;">
          <!-- Populated dynamically -->
        </div>
        <a href="#/diet" class="btn btn-outline btn-block" style="margin-top:auto; padding:14px 28px;" data-t="view_all">View All</a>
      </div>

      <!-- Workout Widget -->
      <div class="card col-4">
        <div class="card-title-group" style="border:none; margin-bottom:12px; padding:0;">
          <h3>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v8H2zM6 1v7M14 1v7M6 16v7M14 16v7"/></svg>
            <span data-t="today_workout">Today's Workout</span>
          </h3>
        </div>
        <div id="dash-workout-preview" style="margin-bottom: 24px; min-height: 140px; display:flex; align-items:center; justify-content:center;">
          <!-- Populated dynamically -->
        </div>
        <a href="#/workout" class="btn btn-outline btn-block" style="margin-top:auto; padding:14px 28px;" data-t="view_all">View Routine</a>
      </div>

      <!-- Water Intake Widget -->
      <div class="card col-4">
        <div class="card-title-group" style="border:none; margin-bottom:12px; padding:0;">
          <h3>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
            <span data-t="water_intake">Water Intake</span>
          </h3>
        </div>
        <div class="water-card-body" style="min-height: 140px;">
          <div class="water-progress-container">
            <div class="water-wave-fill" id="water-wave" style="height: 0%;"></div>
            <div class="water-progress-text" id="water-text">
              <span class="value" id="water-current-val">0.00</span>
              <span class="unit">/ 3.00 L</span>
            </div>
          </div>
          <div class="water-controls">
            <button class="water-btn water-btn-minus" id="btn-water-minus">−</button>
            <button class="water-btn" id="btn-water-plus">+</button>
          </div>
        </div>
      </div>

      <!-- Bottom Section: Upcoming Zoom Meeting, Progress Summary -->
      <!-- Meetings Widget -->
      <div class="card col-6">
        <div class="card-title-group" style="border:none; margin-bottom:12px; padding:0;">
          <h3>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 7l-7 5 7 5V7z"></path><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
            <span data-t="zoom_meetings">Zoom Meetings</span>
          </h3>
        </div>
        <div id="dash-meeting-preview" style="margin-bottom: 24px; min-height: 100px; display:flex; align-items:center; justify-content:center;">
          <!-- Populated dynamically -->
        </div>
        <a href="#/meetings" class="btn btn-outline btn-block" style="margin-top:auto; padding:14px 28px;" data-t="view_all">Join Room</a>
      </div>

      <!-- Progress Tracking mini widget -->
      <div class="card col-6">
        <div class="card-title-group" style="border:none; margin-bottom:12px; padding:0;">
          <h3>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            <span data-t="progress_summary">Progress Summary</span>
          </h3>
        </div>
        <div id="dash-progress-stats" style="margin-bottom: 24px; min-height: 100px; display:flex; align-items:center; justify-content:center;">
          <!-- Populated dynamically -->
        </div>
        <a href="#/progress" class="btn btn-outline btn-block" style="margin-top:auto; padding:14px 28px;" data-t="view_all">Update Metrics</a>
      </div>
    </div>
  `;

  // 1. Random Motivation Quote
  const activeLang = window.currentLanguage || 'en';
  const quotesList = MOTIVATIONAL_QUOTES[activeLang] || MOTIVATIONAL_QUOTES['en'];
  const rIdx = Math.floor(Math.random() * quotesList.length);
  const selectedQuote = quotesList[rIdx];
  document.getElementById('motivation-text').textContent = `"${selectedQuote.quote}"`;
  document.getElementById('motivation-author').textContent = `- ${selectedQuote.author}`;

  // 2. Fetch and render Diet preview list
  const dietDiv = document.getElementById('dash-diet-items');
  const dateStr = getLocalDateString(0);
  
  try {
    const diets = await api.getDiets(user.id, dateStr);
    const completedMealIds = await api.getDietCompletion(user.id, dateStr);

    // Update welcome stats card
    const mealsDoneEl = document.getElementById('stat-meals-done');
    if (mealsDoneEl) {
      mealsDoneEl.textContent = `${completedMealIds.length}/${diets.length}`;
    }

    if (diets.length === 0) {
      dietDiv.innerHTML = `
        <div class="text-center text-muted" style="padding: 16px 0; width:100%;">
          <p data-t="no_diet_today" style="font-size: 13px;">No diet plan uploaded for today. Relax and eat healthy!</p>
        </div>
      `;
    } else {
      const mealOrder = ["breakfast", "snack_morning", "lunch", "snack_evening", "dinner"];
      diets.sort((a, b) => mealOrder.indexOf(a.meal_type) - mealOrder.indexOf(b.meal_type));

      let dietHtml = "";
      diets.slice(0, 3).forEach(meal => {
        const isCompleted = completedMealIds.includes(meal.id);
        dietHtml += `
          <div class="diet-item-row ${isCompleted ? 'completed' : ''}" style="padding: 10px 14px; margin-bottom: 8px; width:100%;">
            <div class="diet-info">
              <span class="diet-time-tag" style="padding: 1px 8px; font-size:9px; border-radius:50px;">${meal.meal_type.replace('_', ' ')}</span>
              <div class="diet-name" style="font-size:14px; font-weight:600; margin-top:2px;">${meal.meal_name}</div>
            </div>
            ${isCompleted ? '<span class="text-success" style="font-size:12px; font-weight:700; align-self:center; margin-left:auto;">✓ Done</span>' : ''}
          </div>
        `;
      });
      dietDiv.innerHTML = dietHtml;
    }
  } catch (e) {
    dietDiv.innerHTML = `<p style="font-size:12px; color:var(--danger)">Failed to load diets.</p>`;
  }

  // 3. Fetch and render Workout preview
  const workoutDiv = document.getElementById('dash-workout-preview');
  try {
    const workouts = await api.getWorkouts(user.id, dateStr);
    if (workouts.length === 0) {
      workoutDiv.innerHTML = `
        <p class="text-muted text-center" style="font-size: 13px;" data-t="no_workout_today">Rest day! Let muscles recover.</p>
      `;
    } else {
      const workout = workouts[0];
      workoutDiv.innerHTML = `
        <div class="workout-item-card" style="padding: 16px; width:100%; border-radius:var(--border-radius-md);">
          <div class="workout-icon-bg" style="width:44px; height:44px;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v8H2z"/></svg></div>
          <div class="workout-details">
            <span class="workout-title" style="font-size: 15px; font-weight:700;">${workout.title}</span>
            <div class="workout-meta" style="font-size: 12px; margin-top:2px;">Difficulty: ${workout.difficulty}</div>
          </div>
        </div>
      `;
    }
  } catch (e) {
    workoutDiv.innerHTML = `<p style="font-size:12px; color:var(--danger)">Failed to load workout.</p>`;
  }

  // 4. Fetch and render Zoom Meeting
  const meetDiv = document.getElementById('dash-meeting-preview');
  try {
    const meetings = await api.getMeetings();
    const todayMeetings = meetings.filter(m => m.scheduled_time.startsWith(dateStr));
    
    if (todayMeetings.length === 0) {
      meetDiv.innerHTML = `
        <p class="text-muted text-center" style="font-size: 13px;" data-t="no_meetings_today">No meetings scheduled for today.</p>
      `;
    } else {
      const meet = todayMeetings[0];
      const timeStr = new Date(meet.scheduled_time).toLocaleTimeString(undefined, {hour:'2-digit', minute:'2-digit'});
      meetDiv.innerHTML = `
        <div class="meeting-row" style="padding: 16px; width:100%; border-radius:var(--border-radius-md);">
          <div class="meeting-details">
            <span class="meeting-title" style="font-size:15px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:220px;">${meet.title}</span>
            <span class="meeting-time" style="font-size:12px; margin-top:2px;">Join at ${timeStr}</span>
          </div>
          <a href="${meet.meeting_url}" target="_blank" class="btn btn-primary btn-sm" style="padding: 10px 18px; font-size:13px; border-radius:var(--border-radius-md);">Join</a>
        </div>
      `;
    }
  } catch (e) {
    meetDiv.innerHTML = `<p style="font-size:12px; color:var(--danger)">Failed to load meetings.</p>`;
  }

  // 5. Progress log trend mini stats
  const progressDiv = document.getElementById('dash-progress-stats');
  try {
    const logs = await api.getProgressLogs(user.id);
    if (logs.length === 0) {
      progressDiv.innerHTML = `
        <p class="text-muted text-center" style="font-size:13px; padding: 12px 0;" data-t="no_progress_logs">No measurements recorded yet.</p>
      `;
    } else {
      const latest = logs[logs.length - 1];
      const initial = logs[0];
      const weightDiff = (initial.weight - latest.weight).toFixed(1);
      
      progressDiv.innerHTML = `
        <div class="progress-snapshot-grid" style="margin-bottom:0; width:100%;">
          <div class="snapshot-item" style="border-radius:var(--border-radius-md);">
            <div class="snapshot-label">Starting</div>
            <div class="snapshot-value" style="font-size:17px; font-weight:800;">${initial.weight} kg</div>
          </div>
          <div class="snapshot-item" style="border-radius:var(--border-radius-md);">
            <div class="snapshot-label">Current</div>
            <div class="snapshot-value" style="font-size:17px; font-weight:800;">${latest.weight} kg</div>
          </div>
          <div class="snapshot-item" style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius:var(--border-radius-md);">
            <div class="snapshot-label" style="color:var(--primary-dark)">Lost</div>
            <div class="snapshot-value" style="font-size:17px; font-weight:800; color:var(--success)">
              ${weightDiff > 0 ? weightDiff + ' kg 🎉' : weightDiff == 0 ? '0 kg' : Math.abs(weightDiff) + ' kg gained'}
            </div>
          </div>
        </div>
      `;
    }
  } catch (e) {
    progressDiv.innerHTML = `<p style="font-size:12px; color:var(--danger)">Failed to calculate progress metrics.</p>`;
  }

  // 6. Water Tracker controller logic
  const waterKey = `w360_water_${user.id}_${dateStr}`;
  const waterValEl = document.getElementById('water-current-val');
  const waterWaveEl = document.getElementById('water-wave');
  const waterTextEl = document.getElementById('water-text');
  const welcomeWaterDoneEl = document.getElementById('stat-water-done');

  let currentWater = parseFloat(localStorage.getItem(waterKey)) || 0.0;

  const updateWaterUI = () => {
    waterValEl.textContent = currentWater.toFixed(2);
    const fillPercent = Math.min(100, (currentWater / 3.0) * 100);
    waterWaveEl.style.height = `${fillPercent}%`;
    if (fillPercent >= 50) {
      waterTextEl.classList.add('filled');
    } else {
      waterTextEl.classList.remove('filled');
    }
    if (welcomeWaterDoneEl) {
      welcomeWaterDoneEl.textContent = `${currentWater.toFixed(1)} L`;
    }
    localStorage.setItem(waterKey, currentWater);
  };

  updateWaterUI();

  document.getElementById('btn-water-plus').addEventListener('click', () => {
    currentWater = Math.min(10.0, currentWater + 0.25);
    updateWaterUI();
  });

  document.getElementById('btn-water-minus').addEventListener('click', () => {
    currentWater = Math.max(0.0, currentWater - 0.25);
    updateWaterUI();
  });

  window.updateTranslation();
}

// Profile Page rendering
async function renderProfilePage(container, user) {
  // Find coach details
  let coachDetailsText = `<span class="text-muted" data-t="no_coach">No coach assigned yet.</span>`;
  if (user.coach_id) {
    try {
      const coach = await api.getProfile(user.coach_id);
      coachDetailsText = `<strong>${coach.full_name}</strong> (${coach.email})`;
    } catch (e) {
      console.warn("Could not retrieve coach details", e);
    }
  }

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-group">
        <h1 data-t="nav_profile">Profile Settings</h1>
        <p>Manage your account settings and credentials</p>
      </div>
    </div>

    <div class="card profile-card">
      <div class="profile-avatar-large" id="profile-avatar-char">U</div>
      
      <form id="profile-update-form">
        <div class="form-group">
          <label for="prof-name" data-t="full_name">Full Name</label>
          <input type="text" id="prof-name" value="${user.full_name}" required>
        </div>
        <div class="form-group">
          <label for="prof-email" data-t="email">Email Address</label>
          <input type="email" id="prof-email" value="${user.email}" disabled style="background-color: var(--bg-main); cursor: not-allowed;">
        </div>
        <div class="form-group">
          <label data-t="coach_info">Your Assigned Coach</label>
          <div style="background-color: var(--bg-main); padding: 12px 16px; border-radius: var(--border-radius-sm); border: 1px solid var(--border-color); font-size:14px;">
            ${coachDetailsText}
          </div>
        </div>

        <button type="submit" class="btn btn-primary" data-t="save_profile">Save Changes</button>
      </form>
    </div>
  `;

  // Set avatar character
  const char = user.full_name ? user.full_name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase() : 'U';
  document.getElementById('profile-avatar-char').textContent = char;

  document.getElementById('profile-update-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updatedName = document.getElementById('prof-name').value.trim();
    if (!updatedName) return;

    try {
      const updatedProfile = await api.updateProfile({
        ...user,
        full_name: updatedName
      });
      
      // Update local storage session cache
      localStorage.setItem("w360_session", JSON.stringify(updatedProfile));
      window.currentUser = updatedProfile;
      updateShellUI(updatedProfile);
      
      window.showToast("Profile Updated", "Your full name was updated successfully.", "success");
      
      // Refresh page
      renderProfilePage(container, updatedProfile);
    } catch (err) {
      window.showToast("Error", err.message, "error");
    }
  });

  window.updateTranslation();
}

// -------------------------------------------------------------
// CENTRAL VIEWS ROUTING TABLE
// -------------------------------------------------------------
async function renderActiveView(hash, container, user) {
  // Clear any existing active states in sidebar navigation
  document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
    link.classList.remove('active');
  });

  // Extract query if hash has arguments
  const cleanHash = hash.split('?')[0];

  // Set active link sidebar
  const activeNavId = `nav-${cleanHash.substring(2) || 'dashboard'}`;
  const navLink = document.getElementById(activeNavId);
  if (navLink) navLink.classList.add('active');

  const todayStr = getLocalDateString(0);

  switch (cleanHash) {
    case '':
    case '#/':
    case '#/dashboard':
      await renderDashboardPage(container, user);
      break;
    case '#/diet':
      await renderDietPage(container, user.id, todayStr);
      break;
    case '#/workout':
      await renderWorkoutPage(container, user.id, todayStr);
      break;
    case '#/meetings':
      await renderMeetingsPage(container);
      break;
    case '#/progress':
      await renderProgressPage(container, user.id);
      break;
    case '#/profile':
      await renderProfilePage(container, user);
      break;
    case '#/admin':
      if (user.role === 'admin' || user.role === 'associate') {
        await renderAdminPage(container);
      } else {
        // Access denied fallback
        container.innerHTML = `
          <div class="text-center text-danger" style="padding: 100px 0;">
            <h2>Access Denied</h2>
            <p>You do not have administrative permissions to view this panel.</p>
          </div>
        `;
      }
      break;
    default:
      container.innerHTML = `
        <div class="text-center text-muted" style="padding: 100px 0;">
          <h2>404 - Page Not Found</h2>
          <p>The URL route is invalid or has been relocated.</p>
          <a href="#/dashboard" class="btn btn-primary" style="margin-top:16px;">Go to Dashboard</a>
        </div>
      `;
  }
}

// Expose to global scope for local file system run
window.translateDOM = translateDOM;
window.updateShellUI = updateShellUI;
window.refreshNotificationsDrawer = refreshNotificationsDrawer;
window.renderActiveView = renderActiveView;

})();
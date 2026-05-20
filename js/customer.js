(function() {
// Customer features: Diet, Workouts, Zoom meetings, Progress logs & SVG charting
const api = window.api;

// Renders the client-facing Diet page
async function renderDietPage(container, userId, dateString) {
  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-group">
        <h1 data-t="nav_diet">Diet Plan</h1>
        <p><span data-t="today_diet_plan">Today's Diet</span>: ${dateString}</p>
      </div>
      <div>
        <input type="date" id="diet-date-picker" class="btn btn-outline" value="${dateString}">
      </div>
    </div>
    
    <div class="card">
      <div class="card-title-group">
        <h3>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
          <span data-t="today_diet_plan">Today's Diet Plan</span>
        </h3>
        <div class="diet-nutrition-summary">
          <span id="diet-total-calories" class="badge">0 kcal</span>
          <span id="diet-total-protein" class="badge">0g Protein</span>
        </div>
      </div>
      
      <div id="diet-items-list" class="diet-preview-list">
        <div class="page-spinner-container"><div class="spinner"></div></div>
      </div>
    </div>
  `;

  // Attach date picker listener
  document.getElementById('diet-date-picker').addEventListener('change', (e) => {
    renderDietPage(container, userId, e.target.value);
  });

  const listContainer = document.getElementById('diet-items-list');
  const caloriesSummary = document.getElementById('diet-total-calories');
  const proteinSummary = document.getElementById('diet-total-protein');

  try {
    const diets = await api.getDiets(userId, dateString);
    const completedMealIds = await api.getDietCompletion(userId, dateString);

    if (diets.length === 0) {
      listContainer.innerHTML = `
        <div class="text-center text-muted" style="padding: 40px 0;">
          <p data-t="no_diet_today">No diet plan uploaded for today. Relax and eat healthy!</p>
        </div>
      `;
      caloriesSummary.textContent = "0 kcal";
      proteinSummary.textContent = "0g Protein";
      window.updateTranslation();
      return;
    }

    // Sort diets by time sequence (breakfast, snack_morning, lunch, snack_evening, dinner)
    const mealOrder = ["breakfast", "snack_morning", "lunch", "snack_evening", "dinner"];
    diets.sort((a, b) => mealOrder.indexOf(a.meal_type) - mealOrder.indexOf(b.meal_type));

    let totalCal = 0;
    let totalProt = 0;
    let html = "";

    diets.forEach(meal => {
      const isCompleted = completedMealIds.includes(meal.id);
      if (isCompleted) {
        totalCal += meal.calories || 0;
        totalProt += meal.protein || 0;
      }
      
      html += `
        <div class="diet-item-row ${isCompleted ? 'completed' : ''}" data-id="${meal.id}">
          <div class="diet-checkbox-wrapper">
            <input type="checkbox" id="chk-${meal.id}" ${isCompleted ? 'checked' : ''} data-id="${meal.id}">
          </div>
          <div class="diet-info">
            <span class="diet-time-tag">${meal.meal_type.replace('_', ' ')}</span>
            <div class="diet-name">${meal.meal_name}</div>
            <div class="diet-desc text-muted">${meal.instructions}</div>
            <div class="diet-nutrition-labels text-light-muted" style="font-size: 11px; margin-top: 4px;">
              <span>${meal.calories} kcal</span> | <span>${meal.protein}g Protein</span>
            </div>
          </div>
        </div>
      `;
    });

    listContainer.innerHTML = html;
    caloriesSummary.innerHTML = `<strong>${totalCal}</strong> kcal <span style="font-size: 12px; font-weight: normal; color: var(--text-secondary)">logged</span>`;
    proteinSummary.innerHTML = `<strong>${totalProt}</strong>g <span style="font-size: 12px; font-weight: normal; color: var(--text-secondary)">protein</span>`;

    // Attach toggle listeners
    listContainer.querySelectorAll('input[type="checkbox"]').forEach(chk => {
      chk.addEventListener('change', async (e) => {
        const mealId = e.target.getAttribute('data-id');
        const row = listContainer.querySelector(`.diet-item-row[data-id="${mealId}"]`);
        
        try {
          await api.toggleDietCompletion(userId, dateString, mealId);
          
          // Re-trigger render of this page to calculate totals easily
          renderDietPage(container, userId, dateString);
        } catch (err) {
          console.error(err);
          window.showToast("Error", "Failed to update diet progress.", "error");
        }
      });
    });

  } catch (err) {
    console.error(err);
    listContainer.innerHTML = `<p class="text-danger">Failed to load diet plan: ${err.message}</p>`;
  }
  
  window.updateTranslation();
}

// Renders the client-facing Workouts page
async function renderWorkoutPage(container, userId, dateString) {
  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-group">
        <h1 data-t="nav_workout">Workout Routine</h1>
        <p><span data-t="today_workout">Today's Exercises</span>: ${dateString}</p>
      </div>
      <div>
        <input type="date" id="workout-date-picker" class="btn btn-outline" value="${dateString}">
      </div>
    </div>
    
    <div id="workout-main-card" class="card">
      <div class="page-spinner-container"><div class="spinner"></div></div>
    </div>
  `;

  document.getElementById('workout-date-picker').addEventListener('change', (e) => {
    renderWorkoutPage(container, userId, e.target.value);
  });

  const workoutCard = document.getElementById('workout-main-card');

  try {
    const workouts = await api.getWorkouts(userId, dateString);
    if (workouts.length === 0) {
      workoutCard.innerHTML = `
        <div class="text-center text-muted" style="padding: 40px 0;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 48px; height: 48px; color: var(--text-light); margin-bottom: 12px;">
            <circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line>
          </svg>
          <p data-t="no_workout_today">Rest day! Keep active but let muscles recover.</p>
        </div>
      `;
      window.updateTranslation();
      return;
    }

    const workout = workouts[0]; // Take today's workout
    let exercisesHtml = "";
    
    // Support exercises stored as JSON array or string
    let exerciseList = [];
    if (Array.isArray(workout.exercises)) {
      exerciseList = workout.exercises;
    } else {
      try {
        exerciseList = JSON.parse(workout.exercises);
      } catch (e) {
        // Fallback: parse text lines
        exerciseList = workout.exercises.split('\n').filter(l => l.trim()).map(l => {
          const parts = l.split('-');
          return { name: parts[0]?.trim() || l, reps: parts[1]?.trim() || "3 sets", sets: "" };
        });
      }
    }

    exerciseList.forEach(ex => {
      exercisesHtml += `
        <li class="exercise-item">
          <span class="exercise-name">${ex.name}</span>
          <span class="exercise-sets text-muted">${ex.sets ? ex.sets + ' x ' : ''}${ex.reps}</span>
        </li>
      `;
    });

    workoutCard.innerHTML = `
      <div class="card-title-group" style="border:0; padding:0; margin-bottom: 8px;">
        <h3 style="font-size: 20px; color: var(--primary-dark)">${workout.title}</h3>
        <span class="badge" style="background-color: var(--primary-light); color: var(--primary); border: 1px solid var(--primary-hover)">
          ${workout.difficulty}
        </span>
      </div>
      <p class="text-muted" style="font-size: 14px; margin-bottom: 20px;">${workout.description}</p>
      
      ${workout.video_url ? `
        <div style="margin-bottom: 24px; padding: 16px; background-color: var(--bg-body); border-radius: var(--border-radius-md); text-align: center;">
          <a href="${workout.video_url}" target="_blank" class="btn btn-primary" style="display: inline-flex; align-items: center; gap: 8px; justify-content: center; width: 100%;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px;"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
            Watch Workout Video
          </a>
        </div>
      ` : ''}

      <h4 style="font-size: 15px; margin-bottom: 12px; border-bottom: 1px solid var(--border-color); padding-bottom: 8px;">Exercises</h4>
      <ul class="exercise-list">
        ${exercisesHtml}
      </ul>
    `;

  } catch (err) {
    console.error(err);
    workoutCard.innerHTML = `<p class="text-danger">Failed to load workout plan: ${err.message}</p>`;
  }

  window.updateTranslation();
}

// Renders meetings page
async function renderMeetingsPage(container) {
  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-group">
        <h1 data-t="nav_meetings">Zoom Meetings</h1>
        <p>Connect live with your coach and teammates for workout sessions and health education</p>
      </div>
    </div>
    
    <div class="card">
      <div class="card-title-group">
        <h3>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 7l-7 5 7 5V7z"></path><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
          Scheduled Live Sessions
        </h3>
      </div>
      
      <div id="meetings-list-container">
        <div class="page-spinner-container"><div class="spinner"></div></div>
      </div>
    </div>
  `;

  const listContainer = document.getElementById('meetings-list-container');

  try {
    const meetings = await api.getMeetings();

    if (meetings.length === 0) {
      listContainer.innerHTML = `
        <div class="text-center text-muted" style="padding: 40px 0;">
          <p data-t="no_meetings_today">No meetings scheduled for today.</p>
        </div>
      `;
      window.updateTranslation();
      return;
    }

    let html = "";
    meetings.forEach(meet => {
      const scheduledDate = new Date(meet.scheduled_time);
      const options = { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
      const formattedTime = scheduledDate.toLocaleDateString(undefined, options);

      html += `
        <div class="meeting-row">
          <div class="meeting-details">
            <span class="meeting-title">${meet.title}</span>
            <span class="meeting-time">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              ${formattedTime}
            </span>
            <p class="text-muted" style="font-size: 13px; margin-top: 4px; max-width: 500px">${meet.description}</p>
            ${meet.passcode ? `<span class="text-light-muted" style="font-size: 11px; margin-top: 4px;"><span data-t="passcode">Passcode</span>: <strong>${meet.passcode}</strong></span>` : ''}
          </div>
          <a href="${meet.meeting_url}" target="_blank" class="btn btn-primary btn-sm" style="flex-shrink:0;">
            <span data-t="join_meeting">Join Meeting</span>
          </a>
        </div>
      `;
    });

    listContainer.innerHTML = html;
  } catch (err) {
    console.error(err);
    listContainer.innerHTML = `<p class="text-danger">Failed to load meetings: ${err.message}</p>`;
  }

  window.updateTranslation();
}

// Render Progress tracking page (includes logging modal and custom SVG charts)
async function renderProgressPage(container, userId) {
  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-group">
        <h1 data-t="nav_progress">Track Progress</h1>
        <p>Record weights and measurements to visualize your wellness journey</p>
      </div>
      <div>
        <button id="add-progress-log-btn" class="btn btn-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px; height:18px;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          <span data-t="add_log_btn">Log Today's Metrics</span>
        </button>
      </div>
    </div>

    <!-- Charts and visual feedback grid -->
    <div class="progress-panel-split">
      <div class="card col-8">
        <h3 data-t="weight_chart_title">Weight Trend (kg)</h3>
        <div class="chart-container" id="weight-chart-wrapper">
          <!-- Custom SVG graph injected here -->
          <div class="page-spinner-container"><div class="spinner"></div></div>
        </div>
      </div>
      <div class="card col-4">
        <h3 data-t="inches_chart_title">Waist Measurement (inches)</h3>
        <div class="chart-container" id="inches-chart-wrapper">
          <!-- Custom SVG graph injected here -->
          <div class="page-spinner-container"><div class="spinner"></div></div>
        </div>
      </div>
    </div>

    <!-- Logs History -->
    <div class="card" style="margin-top: 24px;">
      <h3 data-t="history_logs">History Logs</h3>
      <div id="progress-history-list" class="history-list">
        <div class="page-spinner-container"><div class="spinner"></div></div>
      </div>
    </div>
  `;

  // Attach button triggers to open entry logger modal
  document.getElementById('add-progress-log-btn').addEventListener('click', () => {
    openAddProgressModal(userId, () => renderProgressPage(container, userId));
  });

  const weightWrapper = document.getElementById('weight-chart-wrapper');
  const inchesWrapper = document.getElementById('inches-chart-wrapper');
  const historyList = document.getElementById('progress-history-list');

  try {
    const logs = await api.getProgressLogs(userId);

    if (logs.length === 0) {
      const emptyHtml = `
        <div class="text-center text-muted" style="padding: 40px 0;">
          <p data-t="no_progress_logs">No progress logs added yet. Let's record your first data point!</p>
        </div>
      `;
      weightWrapper.innerHTML = emptyHtml;
      inchesWrapper.innerHTML = emptyHtml;
      historyList.innerHTML = emptyHtml;
      window.updateTranslation();
      return;
    }

    // Render Custom SVG charts
    renderSVGCharts(logs, weightWrapper, inchesWrapper);

    // Render historical log cards list
    let historyHtml = "";
    // Show newest logs first
    [...logs].reverse().forEach(log => {
      const logDate = new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      const details = [];
      if (log.chest_inch) details.push(`Chest: ${log.chest_inch}"`);
      if (log.waist_inch) details.push(`Waist: ${log.waist_inch}"`);
      if (log.hips_inch) details.push(`Hips: ${log.hips_inch}"`);

      historyHtml += `
        <div class="history-card" data-id="${log.id}">
          <div style="display: flex; gap: 16px; align-items: center;">
            ${log.photo_url ? `
              <div class="history-photo-preview" style="background-image: url('${log.photo_url}')" title="Click to view full photo" onclick="window.openProgressPhoto('${log.photo_url}')"></div>
            ` : `
              <div class="history-photo-preview" style="display:flex; align-items:center; justify-content:center; color: var(--text-light); background-color: var(--border-color);">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:20px; height:20px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
              </div>
            `}
            <div class="history-info">
              <h4>${log.weight} kg <span style="font-weight: normal; font-size: 13px; color: var(--text-secondary)">on ${logDate}</span></h4>
              ${details.length > 0 ? `<div class="history-measurements">${details.join(" | ")}</div>` : ''}
              ${log.notes ? `<p class="text-muted" style="font-size: 12px; margin-top: 4px; max-width: 600px;">"${log.notes}"</p>` : ''}
            </div>
          </div>
          <div>
            <button class="btn btn-outline btn-sm delete-log-btn" data-id="${log.id}">Delete</button>
          </div>
        </div>
      `;
    });

    historyList.innerHTML = historyHtml;

    // Hook delete button actions
    historyList.querySelectorAll('.delete-log-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const logId = e.target.getAttribute('data-id');
        if (confirm("Are you sure you want to delete this progress log?")) {
          try {
            await api.deleteProgressLog(logId);
            window.showToast("Success", "Progress entry deleted", "success");
            renderProgressPage(container, userId);
          } catch (err) {
            window.showToast("Error", err.message, "error");
          }
        }
      });
    });

  } catch (err) {
    console.error(err);
    historyList.innerHTML = `<p class="text-danger">Failed to load progress tracking logs: ${err.message}</p>`;
  }

  window.updateTranslation();
}

// Function to calculate coordinates and draw custom inline responsive SVGs
function renderSVGCharts(logs, weightContainer, waistContainer) {
  // 1. Weight Chart SVG (Wide)
  const wWidth = weightContainer.clientWidth || 500;
  const wHeight = 220;
  const padding = 35;
  
  const weights = logs.map(l => parseFloat(l.weight));
  const minW = Math.min(...weights) - 1;
  const maxW = Math.max(...weights) + 1;
  const rangeW = maxW - minW || 1;

  const pointsW = logs.map((log, idx) => {
    const x = padding + (idx * (wWidth - padding * 2)) / (logs.length > 1 ? logs.length - 1 : 1);
    const y = wHeight - padding - ((parseFloat(log.weight) - minW) * (wHeight - padding * 2)) / rangeW;
    return { x, y, weight: log.weight, date: new Date(log.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) };
  });

  let pathW = `M ${pointsW[0].x} ${pointsW[0].y}`;
  for (let i = 1; i < pointsW.length; i++) {
    pathW += ` L ${pointsW[i].x} ${pointsW[i].y}`;
  }

  let circlesW = "";
  pointsW.forEach((p, idx) => {
    circlesW += `
      <circle cx="${p.x}" cy="${p.y}" r="6" class="chart-line-points" data-index="${idx}">
        <title>${p.weight} kg (${p.date})</title>
      </circle>
      <text x="${p.x}" y="${p.y - 12}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--primary-dark)">${p.weight}</text>
      <text x="${p.x}" y="${wHeight - 12}" text-anchor="middle" font-size="9" fill="var(--text-secondary)">${p.date}</text>
    `;
  });

  weightContainer.innerHTML = `
    <svg viewBox="0 0 ${wWidth} ${wHeight}" class="svg-chart" style="width: 100%; height: 100%;">
      <!-- Grid line helpers -->
      <line x1="${padding}" y1="${padding}" x2="${wWidth - padding}" y2="${padding}" class="chart-axis" stroke-dasharray="4"/>
      <line x1="${padding}" y1="${wHeight - padding}" x2="${wWidth - padding}" y2="${wHeight - padding}" class="chart-axis" />
      
      <!-- Trend Line -->
      ${logs.length > 1 ? `<path d="${pathW}" class="chart-line" />` : ''}
      
      <!-- Dots & Labels -->
      ${circlesW}
    </svg>
  `;

  // 2. Waist Inches Chart SVG (Narrower column)
  const iWidth = waistContainer.clientWidth || 300;
  const iHeight = 220;

  const waists = logs.filter(l => l.waist_inch).map(l => parseFloat(l.waist_inch));
  
  if (waists.length === 0) {
    waistContainer.innerHTML = `<div class="text-center text-muted" style="padding-top:80px">No waist measurements logged.</div>`;
    return;
  }

  const minI = Math.min(...waists) - 0.5;
  const maxI = Math.max(...waists) + 0.5;
  const rangeI = maxI - minI || 1;

  const pointsI = logs.filter(l => l.waist_inch).map((log, idx, arr) => {
    const x = padding + (idx * (iWidth - padding * 2)) / (arr.length > 1 ? arr.length - 1 : 1);
    const y = iHeight - padding - ((parseFloat(log.waist_inch) - minI) * (iHeight - padding * 2)) / rangeI;
    return { x, y, inch: log.waist_inch, date: new Date(log.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) };
  });

  let pathI = `M ${pointsI[0].x} ${pointsI[0].y}`;
  for (let i = 1; i < pointsI.length; i++) {
    pathI += ` L ${pointsI[i].x} ${pointsI[i].y}`;
  }

  let circlesI = "";
  pointsI.forEach((p, idx) => {
    circlesI += `
      <circle cx="${p.x}" cy="${p.y}" r="5" stroke="white" stroke-width="1.5" fill="var(--accent)" style="cursor:pointer;" data-index="${idx}">
        <title>${p.inch}" (${p.date})</title>
      </circle>
      <text x="${p.x}" y="${p.y - 10}" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-dark)">${p.inch}"</text>
      <text x="${p.x}" y="${iHeight - 12}" text-anchor="middle" font-size="9" fill="var(--text-secondary)">${p.date}</text>
    `;
  });

  waistContainer.innerHTML = `
    <svg viewBox="0 0 ${iWidth} ${iHeight}" class="svg-chart" style="width: 100%; height: 100%;">
      <line x1="${padding}" y1="${padding}" x2="${iWidth - padding}" y2="${padding}" class="chart-axis" stroke-dasharray="4"/>
      <line x1="${padding}" y1="${iHeight - padding}" x2="${iWidth - padding}" y2="${iHeight - padding}" class="chart-axis" />
      
      <!-- Trend Line -->
      ${pointsI.length > 1 ? `<path d="${pathI}" class="chart-line" stroke="var(--accent)" stroke-width="2.5" />` : ''}
      
      <!-- Dots & Labels -->
      ${circlesI}
    </svg>
  `;
}

// Modal Form for adding new progress logs
function openAddProgressModal(userId, callback) {
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body-content');
  
  modalTitle.textContent = window.i18next ? window.i18next.t('log_today_progress') : 'Log Today\'s Progress';

  modalBody.innerHTML = `
    <form id="add-progress-form">
      <div class="progress-panel-split" style="gap:16px;">
        <div class="form-group col-6">
          <label for="prog-weight"><span data-t="weight">Weight</span> (kg) *</label>
          <input type="number" step="0.01" id="prog-weight" required placeholder="e.g. 78.5">
        </div>
        <div class="form-group col-6">
          <label for="prog-date">Log Date *</label>
          <input type="date" id="prog-date" required value="${new Date().toISOString().split('T')[0]}">
        </div>
      </div>

      <h4 style="font-size:14px; margin-bottom:12px; border-bottom:1px solid var(--border-color); padding-bottom:6px;">Measurements (Inches - Optional)</h4>
      
      <div class="progress-panel-split" style="gap:12px;">
        <div class="form-group col-4">
          <label for="prog-waist" data-t="waist">Waist</label>
          <input type="number" step="0.1" id="prog-waist" placeholder="inches">
        </div>
        <div class="form-group col-4">
          <label for="prog-chest" data-t="chest">Chest</label>
          <input type="number" step="0.1" id="prog-chest" placeholder="inches">
        </div>
        <div class="form-group col-4">
          <label for="prog-hips" data-t="hips">Hips</label>
          <input type="number" step="0.1" id="prog-hips" placeholder="inches">
        </div>
      </div>

      <div class="form-group">
        <label for="prog-notes">Notes / Workout Feel</label>
        <textarea id="prog-notes" rows="3" placeholder="How do you feel today? Any wins to share with your coach?"></textarea>
      </div>

      <!-- Photo upload simulator (with base64 conversion) -->
      <div class="form-group">
        <label data-t="photo_upload">Progress Photo</label>
        <input type="file" id="prog-photo-file" accept="image/*" class="hidden">
        
        <div class="photo-upload-container" id="photo-upload-dropzone">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
          <span style="font-size:13px; font-weight:600; color:var(--text-secondary)" data-t="photo_upload_sub">Click to upload photo</span>
          <span style="font-size:11px; color:var(--text-light)">Supports PNG, JPG</span>
        </div>

        <div class="photo-preview-box" id="photo-upload-preview">
          <button type="button" class="photo-preview-clear-btn" id="photo-preview-clear">&times;</button>
        </div>
      </div>

      <div class="modal-action-buttons">
        <button type="button" id="progress-modal-cancel" class="btn btn-outline">Cancel</button>
        <button type="submit" class="btn btn-primary">Save Progress</button>
      </div>
    </form>
  `;

  window.updateTranslation();
  document.getElementById('general-modal').classList.remove('hidden');

  let uploadedPhotoBase64 = "";

  // Dropzone drag/click handlers
  const dropzone = document.getElementById('photo-upload-dropzone');
  const fileInput = document.getElementById('prog-photo-file');
  const previewBox = document.getElementById('photo-upload-preview');
  const clearBtn = document.getElementById('photo-preview-clear');

  dropzone.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(evt) {
        uploadedPhotoBase64 = evt.target.result;
        previewBox.style.backgroundImage = `url('${uploadedPhotoBase64}')`;
        previewBox.style.display = "block";
        dropzone.style.display = "none";
      };
      reader.readAsDataURL(file);
    }
  });

  clearBtn.addEventListener('click', () => {
    uploadedPhotoBase64 = "";
    fileInput.value = "";
    previewBox.style.display = "none";
    dropzone.style.display = "flex";
  });

  // Modal actions
  document.getElementById('progress-modal-cancel').addEventListener('click', () => {
    document.getElementById('general-modal').classList.add('hidden');
  });

  document.getElementById('add-progress-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const weight = parseFloat(document.getElementById('prog-weight').value);
    const date = document.getElementById('prog-date').value;
    const waist = parseFloat(document.getElementById('prog-waist').value) || null;
    const chest = parseFloat(document.getElementById('prog-chest').value) || null;
    const hips = parseFloat(document.getElementById('prog-hips').value) || null;
    const notes = document.getElementById('prog-notes').value.trim();

    try {
      await api.saveProgressLog({
        user_id: userId,
        date,
        weight,
        waist_inch: waist,
        chest_inch: chest,
        hips_inch: hips,
        photo_url: uploadedPhotoBase64,
        notes
      });

      window.showToast("Logged Successfully", "Your progress metrics have been updated!", "success");
      document.getElementById('general-modal').classList.add('hidden');
      callback(); // Redraw progress page
    } catch (err) {
      window.showToast("Error", err.message, "error");
    }
  });
}

// Global hook to view full-size progress photo in modal
window.openProgressPhoto = function(photoUrl) {
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body-content');
  
  modalTitle.textContent = "Progress Image View";
  modalBody.innerHTML = `
    <div style="display:flex; justify-content:center; align-items:center;">
      <img src="${photoUrl}" style="max-width:100%; max-height:70vh; border-radius: var(--border-radius-md); box-shadow: var(--shadow-lg);">
    </div>
  `;
  document.getElementById('general-modal').classList.remove('hidden');
};

// Expose to global scope for local file system run
window.renderDietPage = renderDietPage;
window.renderWorkoutPage = renderWorkoutPage;
window.renderMeetingsPage = renderMeetingsPage;
window.renderProgressPage = renderProgressPage;

})();
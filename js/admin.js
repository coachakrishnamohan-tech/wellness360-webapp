(function() {
// Admin and Associate Panel operations logic
const api = window.api;
const getLocalDateString = window.getLocalDateString;

async function renderAdminPage(container) {
  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-group">
        <h1 data-t="admin_dashboard_title">Admin Panel</h1>
        <p>Manage clients, assign coaches, and publish diets, workouts, and meetings</p>
      </div>
    </div>

    <!-- Daily Workflow Guide -->
    <div class="card" style="margin-bottom: 24px; padding: 24px; background: linear-gradient(135deg, var(--primary-light), var(--bg-card)); border-left: 4px solid var(--primary);">
      <h3 style="font-size: 16px; margin-bottom: 16px; color: var(--primary-dark);">🗓️ Daily Workflow for You</h3>
      <div style="display: flex; gap: 24px; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 200px;">
          <h4 style="font-size: 14px; margin-bottom: 8px;">🌅 Morning</h4>
          <ul style="list-style: none; padding: 0; margin: 0; font-size: 13px; color: var(--text-secondary);">
            <li style="margin-bottom: 4px;">✅ Upload diet plans</li>
            <li>✅ Upload workouts</li>
          </ul>
        </div>
        <div style="flex: 1; min-width: 200px;">
          <h4 style="font-size: 14px; margin-bottom: 8px;">🎥 Before Zoom</h4>
          <ul style="list-style: none; padding: 0; margin: 0; font-size: 13px; color: var(--text-secondary);">
            <li style="margin-bottom: 4px;">✅ Add Zoom link</li>
            <li>✅ Add meeting timing</li>
          </ul>
        </div>
        <div style="flex: 1; min-width: 200px;">
          <h4 style="font-size: 14px; margin-bottom: 8px;">🌙 Evening</h4>
          <ul style="list-style: none; padding: 0; margin: 0; font-size: 13px; color: var(--text-secondary);">
            <li style="margin-bottom: 4px;">✅ Check progress updates</li>
            <li>✅ Check attendance</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Admin Tab Navigation -->
    <div class="tab-nav">
      <button class="tab-btn active" id="btn-tab-users" data-t="tab_users">Users & Clients</button>
      <button class="tab-btn" id="btn-tab-diet" data-t="tab_upload_diet">Upload Diet</button>
      <button class="tab-btn" id="btn-tab-workout" data-t="tab_upload_workout">Upload Workout</button>
      <button class="tab-btn" id="btn-tab-meetings" data-t="tab_add_meeting">Add Zoom Link</button>
    </div>

    <!-- Tab Contents -->
    <div id="admin-tab-content" class="card">
      <div class="page-spinner-container"><div class="spinner"></div></div>
    </div>
  `;

  const contentDiv = document.getElementById('admin-tab-content');

  // Wire Tab Switches
  const tabs = {
    users: document.getElementById('btn-tab-users'),
    diet: document.getElementById('btn-tab-diet'),
    workout: document.getElementById('btn-tab-workout'),
    meetings: document.getElementById('btn-tab-meetings')
  };

  const clearActiveTabs = () => {
    Object.values(tabs).forEach(t => t.classList.remove('active'));
  };

  tabs.users.addEventListener('click', () => {
    clearActiveTabs();
    tabs.users.classList.add('active');
    loadUsersTab(contentDiv);
  });

  tabs.diet.addEventListener('click', () => {
    clearActiveTabs();
    tabs.diet.classList.add('active');
    loadDietTab(contentDiv);
  });

  tabs.workout.addEventListener('click', () => {
    clearActiveTabs();
    tabs.workout.classList.add('active');
    loadWorkoutTab(contentDiv);
  });

  tabs.meetings.addEventListener('click', () => {
    clearActiveTabs();
    tabs.meetings.classList.add('active');
    loadMeetingsTab(contentDiv);
  });

  // Default: Load Users
  loadUsersTab(contentDiv);
}

// -------------------------------------------------------------
// TAB 1: USERS AND CLIENTS MANAGEMENT
// -------------------------------------------------------------
async function loadUsersTab(container) {
  container.innerHTML = `<div class="page-spinner-container"><div class="spinner"></div></div>`;

  try {
    const profiles = await api.getAllProfiles();
    const coaches = profiles.filter(p => p.role === 'admin' || p.role === 'associate');
    const clients = profiles.filter(p => p.role === 'customer');

    // Filter clients if logged-in user is an Associate (Associate only manages their assigned customers)
    const currentSessionUser = window.currentUser;
    const isAssociate = currentSessionUser.role === 'associate';

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 style="font-size:18px;" data-t="manage_users_title">Manage Clients</h3>
        <div style="display: flex; gap: 12px;">
          <input type="text" id="admin-search-users" placeholder="Search by name or email..." class="form-control" style="padding: 8px 12px; border: 1px solid var(--border-color); border-radius: var(--border-radius-sm); font-size: 13px; min-width: 200px;">
          <select id="admin-filter-users" class="form-control" style="padding: 8px 12px; border: 1px solid var(--border-color); border-radius: var(--border-radius-sm); font-size: 13px;">
            <option value="all">All Clients</option>
            <option value="my_clients">My Clients</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </div>
      </div>
      
      <!-- Clients Table -->
      <div class="admin-table-container">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Client Name</th>
              <th>Email</th>
              <th>Assigned Coach</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="admin-clients-tbody">
          </tbody>
        </table>
      </div>

      <!-- Coaches and Admins Table (Admins only) -->
      ${currentSessionUser.role === 'admin' ? `
        <h3 style="font-size:18px; margin-top:32px; margin-bottom:16px;">Coaches & Team Associates</h3>
        <div class="admin-table-container">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Coach Name</th>
                <th>Email</th>
                <th>Role Type</th>
              </tr>
            </thead>
            <tbody id="admin-associates-tbody">
            </tbody>
          </table>
        </div>
      ` : ''}
    `;

    const renderClients = () => {
      const searchTerm = document.getElementById('admin-search-users').value.toLowerCase();
      const filterValue = document.getElementById('admin-filter-users').value;
      
      let filteredClients = clients;
      if (isAssociate || filterValue === 'my_clients') {
        filteredClients = filteredClients.filter(c => c.coach_id === currentSessionUser.id);
      } else if (filterValue === 'unassigned') {
        filteredClients = filteredClients.filter(c => !c.coach_id);
      }

      if (searchTerm) {
        filteredClients = filteredClients.filter(c => 
          (c.full_name && c.full_name.toLowerCase().includes(searchTerm)) || 
          (c.email && c.email.toLowerCase().includes(searchTerm))
        );
      }

      let clientsTableRows = "";
      filteredClients.forEach(c => {
        // Find assigned coach name
        const coach = coaches.find(co => co.id === c.coach_id);
        const coachName = coach ? coach.full_name : \`<span class="text-light-muted" data-t="unassigned">Unassigned</span>\`;
        
        let coachSelectHtml = coachName;
        if (currentSessionUser.role === 'admin') {
          let options = \`<option value="">-- Assign Coach --</option>\`;
          coaches.forEach(co => {
            options += \`<option value="\${co.id}" \${c.coach_id === co.id ? 'selected' : ''}>\${co.full_name}</option>\`;
          });
          coachSelectHtml = \`
            <select class="btn-outline assign-coach-dropdown" data-client-id="\${c.id}" style="padding: 4px 8px; font-size:12px; border-radius:4px;">
              \${options}
            </select>
          \`;
        }

        clientsTableRows += \`
          <tr>
            <td><strong>\${c.full_name}</strong></td>
            <td>\${c.email}</td>
            <td>\${coachSelectHtml}</td>
            <td>
              <button class="btn btn-outline btn-sm view-client-progress-btn" data-id="\${c.id}" data-name="\${c.full_name}">
                View Progress
              </button>
            </td>
          </tr>
        \`;
      });
      document.getElementById('admin-clients-tbody').innerHTML = clientsTableRows || '<tr><td colspan="4" class="text-center text-muted">No clients match the criteria.</td></tr>';
      
      if (currentSessionUser.role === 'admin') {
        document.querySelectorAll('.assign-coach-dropdown').forEach(select => {
          select.addEventListener('change', async (e) => {
            const clientId = e.target.getAttribute('data-client-id');
            const coachId = e.target.value || null;
            try {
              await api.assignCoach(clientId, coachId);
              window.showToast("Success", "Coach assignment updated successfully.", "success");
              const client = clients.find(c => c.id === clientId);
              if (client) client.coach_id = coachId;
              renderClients();
            } catch (err) {
              window.showToast("Error", err.message, "error");
            }
          });
        });
      }

      document.querySelectorAll('.view-client-progress-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = e.target.getAttribute('data-id');
          const name = e.target.getAttribute('data-name');
          inspectClientProgress(id, name);
        });
      });
    };

    renderClients();
    
    document.getElementById('admin-search-users').addEventListener('input', renderClients);
    document.getElementById('admin-filter-users').addEventListener('change', renderClients);

    if (currentSessionUser.role === 'admin') {
      let associatesTableRows = "";
      const associates = profiles.filter(p => p.role === 'associate' || p.role === 'admin');
      associates.forEach(a => {
        associatesTableRows += \`
          <tr>
            <td><strong>\${a.full_name}</strong></td>
            <td>\${a.email}</td>
            <td><span class="badge" style="background-color: var(--accent-light); color: var(--accent-dark); padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold;">\${a.role.toUpperCase()}</span></td>
          </tr>
        \`;
      });
      document.getElementById('admin-associates-tbody').innerHTML = associatesTableRows;
    }

  } catch (err) {
    container.innerHTML = `<p class="text-danger">Failed to load users: ${err.message}</p>`;
  }

  window.updateTranslation();
}

// Inspect specific customer progress logs & renders them in a overlay modal
async function inspectClientProgress(clientId, clientName) {
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body-content');
  
  modalTitle.textContent = `${clientName}'s Wellness Progress`;
  modalBody.innerHTML = `<div class="page-spinner-container"><div class="spinner"></div></div>`;
  document.getElementById('general-modal').classList.remove('hidden');

  try {
    const logs = await api.getProgressLogs(clientId);
    if (logs.length === 0) {
      modalBody.innerHTML = `<p class="text-muted text-center" style="padding:24px 0;">This client hasn't logged any weight or measurement records yet.</p>`;
      return;
    }

    let statsHtml = "";
    // Display recent metrics
    const latestLog = logs[logs.length - 1];
    statsHtml = `
      <div class="progress-snapshot-grid" style="margin-bottom: 20px;">
        <div class="snapshot-item">
          <div class="snapshot-label">Current Weight</div>
          <div class="snapshot-value">${latestLog.weight} kg</div>
        </div>
        <div class="snapshot-item">
          <div class="snapshot-label">Waist Line</div>
          <div class="snapshot-value">${latestLog.waist_inch ? latestLog.waist_inch + '"' : '--'}</div>
        </div>
        <div class="snapshot-item">
          <div class="snapshot-label">Chest Size</div>
          <div class="snapshot-value">${latestLog.chest_inch ? latestLog.chest_inch + '"' : '--'}</div>
        </div>
      </div>
    `;

    let historyHtml = "";
    [...logs].reverse().forEach(log => {
      const d = new Date(log.date).toLocaleDateString();
      historyHtml += `
        <div class="history-card" style="padding: 10px 16px; margin-bottom: 8px;">
          <div>
            <strong>${log.weight} kg</strong> on ${d} 
            <span style="font-size:12px; color:var(--text-secondary); margin-left: 8px;">
              ${log.waist_inch ? 'Waist: ' + log.waist_inch + '"' : ''}
              ${log.chest_inch ? ' | Chest: ' + log.chest_inch + '"' : ''}
            </span>
            ${log.notes ? `<p style="font-size:12px; font-style:italic; color:var(--text-secondary); margin-top:4px;">"${log.notes}"</p>` : ''}
          </div>
          ${log.photo_url ? `
            <div class="history-photo-preview" style="width:36px; height:36px; background-image:url('${log.photo_url}')" onclick="window.openProgressPhoto('${log.photo_url}')"></div>
          ` : ''}
        </div>
      `;
    });

    modalBody.innerHTML = `
      ${statsHtml}
      
      <div style="margin-bottom: 20px;">
        <h4 style="font-size:14px; margin-bottom:8px;">Weight Trend (kg)</h4>
        <div id="modal-chart-weight" class="chart-container" style="height:150px;"></div>
      </div>

      <h4 style="font-size:14px; margin-bottom:12px;">Log History</h4>
      <div style="max-height: 250px; overflow-y:auto; padding-right:4px;">
        ${historyHtml}
      </div>
    `;

    // Render Modal Chart
    const chartContainer = document.getElementById('modal-chart-weight');
    const width = chartContainer.clientWidth || 450;
    const height = 150;
    const padding = 20;

    const weights = logs.map(l => parseFloat(l.weight));
    const minW = Math.min(...weights) - 1;
    const maxW = Math.max(...weights) + 1;
    const range = maxW - minW || 1;

    const points = logs.map((log, idx) => {
      const x = padding + (idx * (width - padding * 2)) / (logs.length > 1 ? logs.length - 1 : 1);
      const y = height - padding - ((parseFloat(log.weight) - minW) * (height - padding * 2)) / range;
      return { x, y, weight: log.weight, d: new Date(log.date).toLocaleDateString(undefined, {month:'short', day:'numeric'}) };
    });

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }

    let dots = "";
    points.forEach(p => {
      dots += `
        <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="var(--primary)" stroke="white" stroke-width="1.5" />
        <text x="${p.x}" y="${p.y - 8}" text-anchor="middle" font-size="9" font-weight="700" fill="var(--primary-dark)">${p.weight}</text>
      `;
    });

    chartContainer.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" style="width: 100%; height: 100%;">
        <line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="var(--border-color)"/>
        ${logs.length > 1 ? `<path d="${path}" fill="none" stroke="var(--primary)" stroke-width="2" />` : ''}
        ${dots}
      </svg>
    `;

  } catch (err) {
    modalBody.innerHTML = `<p class="text-danger">Failed to retrieve client logs: ${err.message}</p>`;
  }
}

// -------------------------------------------------------------
// TAB 2: DIET PUBLISHER FORM
// -------------------------------------------------------------
async function loadDietTab(container) {
  container.innerHTML = `<div class="page-spinner-container"><div class="spinner"></div></div>`;

  try {
    const profiles = await api.getAllProfiles();
    const clients = profiles.filter(p => p.role === 'customer');

    // Filter target clients if logged-in user is Associate
    const isAssociate = window.currentUser.role === 'associate';
    const filteredClients = isAssociate ? clients.filter(c => c.coach_id === window.currentUser.id) : clients;

    let clientOptions = "";
    filteredClients.forEach(c => {
      clientOptions += `<option value="${c.id}">${c.full_name} (${c.email})</option>`;
    });

    container.innerHTML = `
      <h3 style="font-size:18px; margin-bottom:16px;" data-t="upload_diet_title">Create / Edit Daily Diet Plan</h3>
      
      <form id="admin-diet-form">
        <input type="hidden" id="ad-diet-id" value="">
        <div class="form-group">
          <label for="ad-client" data-t="client_select">Target Client</label>
          <select id="ad-client" required>
            <option value="">-- Choose Client --</option>
            ${clientOptions}
          </select>
        </div>

        <div class="progress-panel-split" style="gap:16px;">
          <div class="form-group col-6">
            <label for="ad-date">Plan Date</label>
            <input type="date" id="ad-date" required value="${getLocalDateString(0)}">
          </div>
          <div class="form-group col-6">
            <label for="ad-meal-type" data-t="meal_type">Meal Category</label>
            <select id="ad-meal-type" required>
              <option value="breakfast">Breakfast (Shake)</option>
              <option value="snack_morning">Morning Snack (Afresh/Sprouts)</option>
              <option value="lunch">Lunch (Balanced Plate)</option>
              <option value="snack_evening">Evening Snack (Protein Snack)</option>
              <option value="dinner">Dinner (Shake/Light Meal)</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="ad-meal-name" data-t="meal_name">Meal Name / Formula details</label>
          <input type="text" id="ad-meal-name" required placeholder="e.g. Formula 1 (3 scoops) + PPP (2 scoops) in cold Soy Milk">
        </div>

        <div class="progress-panel-split" style="gap:16px;">
          <div class="form-group col-6">
            <label for="ad-calories" data-t="calories_label">Calories (kcal)</label>
            <input type="number" id="ad-calories" required placeholder="e.g. 220" min="0">
          </div>
          <div class="form-group col-6">
            <label for="ad-protein" data-t="protein_label">Protein (grams)</label>
            <input type="number" id="ad-protein" required placeholder="e.g. 24" min="0">
          </div>
        </div>

        <div class="form-group">
          <label for="ad-instructions" data-t="instructions_label">Preparation / Coaching Instructions</label>
          <textarea id="ad-instructions" rows="3" required placeholder="Specify powder amounts, water/milk type, and ideal eating times..."></textarea>
        </div>

        <div style="display: flex; gap: 12px;">
          <button type="submit" class="btn btn-primary" id="ad-submit-btn" data-t="save_plan">Publish Diet Item</button>
          <button type="button" class="btn btn-outline hidden" id="ad-cancel-edit-btn">Cancel Edit</button>
        </div>
      </form>

      <div style="margin-top: 32px;">
        <h4 style="font-size: 15px; margin-bottom: 12px;">Existing Diet Plans for Selected Date</h4>
        <div id="admin-existing-diets" class="history-list">
          <p class="text-muted" style="font-size:13px;">Select a client to view their existing diets for this date.</p>
        </div>
      </div>
    `;

    const loadExistingDiets = async () => {
      const userId = document.getElementById('ad-client').value;
      const date = document.getElementById('ad-date').value;
      const dietsContainer = document.getElementById('admin-existing-diets');
      
      if (!userId || !date) {
        dietsContainer.innerHTML = '<p class="text-muted" style="font-size:13px;">Select a client to view their existing diets for this date.</p>';
        return;
      }

      dietsContainer.innerHTML = `<div class="spinner" style="width: 24px; height: 24px; border-width: 2px;"></div>`;
      
      try {
        const diets = await api.getDiets(userId, date);
        if (diets.length === 0) {
          dietsContainer.innerHTML = '<p class="text-muted" style="font-size:13px;">No diets found for this client on this date.</p>';
          return;
        }

        let html = '';
        diets.forEach(diet => {
          html += `
            <div class="history-card" style="padding: 12px; margin-bottom: 8px;">
              <div>
                <strong>${diet.meal_type.replace('_', ' ').toUpperCase()}</strong>: ${diet.meal_name}
                <div style="font-size: 12px; color: var(--text-secondary); margin-top: 4px;">
                  Calories: ${diet.calories} kcal | Protein: ${diet.protein}g
                </div>
              </div>
              <div>
                <button class="btn btn-outline btn-sm edit-diet-btn" data-id="${diet.id}" data-meal="${diet.meal_type}" data-name="${diet.meal_name}" data-cal="${diet.calories}" data-pro="${diet.protein}" data-inst="${diet.instructions || ''}">Edit</button>
              </div>
            </div>
          `;
        });
        dietsContainer.innerHTML = html;

        dietsContainer.querySelectorAll('.edit-diet-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            document.getElementById('ad-diet-id').value = btn.getAttribute('data-id');
            document.getElementById('ad-meal-type').value = btn.getAttribute('data-meal');
            document.getElementById('ad-meal-name').value = btn.getAttribute('data-name');
            document.getElementById('ad-calories').value = btn.getAttribute('data-cal');
            document.getElementById('ad-protein').value = btn.getAttribute('data-pro');
            document.getElementById('ad-instructions').value = btn.getAttribute('data-inst');
            
            document.getElementById('ad-submit-btn').textContent = "Update Diet Item";
            document.getElementById('ad-cancel-edit-btn').classList.remove('hidden');
            
            // Scroll up to form
            document.getElementById('admin-diet-form').scrollIntoView({behavior: "smooth"});
          });
        });
      } catch (err) {
        dietsContainer.innerHTML = `<p class="text-danger" style="font-size:13px;">Error fetching diets: ${err.message}</p>`;
      }
    };

    document.getElementById('ad-client').addEventListener('change', loadExistingDiets);
    document.getElementById('ad-date').addEventListener('change', loadExistingDiets);

    document.getElementById('ad-cancel-edit-btn').addEventListener('click', () => {
      document.getElementById('ad-diet-id').value = "";
      document.getElementById('ad-meal-name').value = "";
      document.getElementById('ad-calories').value = "";
      document.getElementById('ad-protein').value = "";
      document.getElementById('ad-instructions').value = "";
      document.getElementById('ad-submit-btn').textContent = "Publish Diet Item";
      document.getElementById('ad-cancel-edit-btn').classList.add('hidden');
    });

    document.getElementById('admin-diet-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const dietId = document.getElementById('ad-diet-id').value;
      const userId = document.getElementById('ad-client').value;
      const date = document.getElementById('ad-date').value;
      const meal_type = document.getElementById('ad-meal-type').value;
      const meal_name = document.getElementById('ad-meal-name').value.trim();
      const calories = parseInt(document.getElementById('ad-calories').value);
      const protein = parseInt(document.getElementById('ad-protein').value);
      const instructions = document.getElementById('ad-instructions').value.trim();

      const dietPayload = {
        user_id: userId,
        date,
        meal_type,
        meal_name,
        calories,
        protein,
        instructions
      };
      if (dietId) dietPayload.id = dietId;

      try {
        await api.saveDiet(dietPayload);


        window.showToast("Diet Saved", `Successfully saved ${meal_type} entry for client.`, "success");
        // Reset form for next entry
        document.getElementById('ad-diet-id').value = "";
        document.getElementById('ad-meal-name').value = "";
        document.getElementById('ad-calories').value = "";
        document.getElementById('ad-protein').value = "";
        document.getElementById('ad-instructions').value = "";
        document.getElementById('ad-submit-btn').textContent = "Publish Diet Item";
        document.getElementById('ad-cancel-edit-btn').classList.add('hidden');
        
        loadExistingDiets();
      } catch (err) {
        window.showToast("Error", err.message, "error");
      }
    });

  } catch (err) {
    container.innerHTML = `<p class="text-danger">Failed to initialize form: ${err.message}</p>`;
  }

  window.updateTranslation();
}

// -------------------------------------------------------------
// TAB 3: WORKOUT PUBLISHER FORM
// -------------------------------------------------------------
async function loadWorkoutTab(container) {
  container.innerHTML = `<div class="page-spinner-container"><div class="spinner"></div></div>`;

  try {
    const profiles = await api.getAllProfiles();
    const clients = profiles.filter(p => p.role === 'customer');

    const isAssociate = window.currentUser.role === 'associate';
    const filteredClients = isAssociate ? clients.filter(c => c.coach_id === window.currentUser.id) : clients;

    let clientOptions = `<option value="all">All Clients (Global Workout)</option>`;
    filteredClients.forEach(c => {
      clientOptions += `<option value="${c.id}">${c.full_name} (${c.email})</option>`;
    });

    container.innerHTML = `
      <h3 style="font-size:18px; margin-bottom:16px;" data-t="upload_workout_title">Create Workout Routine</h3>
      
      <form id="admin-workout-form">
        <div class="progress-panel-split" style="gap:16px;">
          <div class="form-group col-6">
            <label for="aw-client" data-t="client_select">Target Client</label>
            <select id="aw-client" required>
              ${clientOptions}
            </select>
          </div>
          <div class="form-group col-6">
            <label for="aw-date">Plan Date</label>
            <input type="date" id="aw-date" required value="${getLocalDateString(0)}">
          </div>
        </div>

        <div class="progress-panel-split" style="gap:16px;">
          <div class="form-group col-8">
            <label for="aw-title" data-t="workout_name">Workout Routine Title</label>
            <input type="text" id="aw-title" required placeholder="e.g. HIIT Abs & Cardio Booster">
          </div>
          <div class="form-group col-4">
            <label for="aw-difficulty" data-t="difficulty">Difficulty</label>
            <select id="aw-difficulty">
              <option value="Easy">Easy</option>
              <option value="Medium" selected>Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="aw-desc">Routine Description</label>
          <textarea id="aw-desc" rows="2" required placeholder="Give a brief context of what this workout focuses on..."></textarea>
        </div>

        <div class="form-group">
          <label for="aw-video">Workout Video Link (Optional)</label>
          <input type="url" id="aw-video" placeholder="e.g. https://youtube.com/watch?v=...">
        </div>

        <div class="form-group">
          <label for="aw-exercises">Exercises (Enter items formatted as: Exercise Name - Reps/Duration - Sets)</label>
          <textarea id="aw-exercises" rows="6" required placeholder="Example:&#10;Jumping Jacks - 45 seconds - 3 sets&#10;Bodyweight Squats - 15 reps - 3 sets&#10;Pushups - 12 reps - 3 sets"></textarea>
          <span style="font-size:11px; color:var(--text-light)">Enter each exercise on a new line.</span>
        </div>

        <button type="submit" class="btn btn-primary" data-t="save_workout">Publish Workout</button>
      </form>
    `;

    document.getElementById('admin-workout-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const userId = document.getElementById('aw-client').value;
      const date = document.getElementById('aw-date').value;
      const title = document.getElementById('aw-title').value.trim();
      const difficulty = document.getElementById('aw-difficulty').value;
      const description = document.getElementById('aw-desc').value.trim();
      const video_url = document.getElementById('aw-video').value.trim();
      const exercisesText = document.getElementById('aw-exercises').value;

      // Transform raw lines to structured Exercise JSON
      const exercises = exercisesText.split('\n').filter(l => l.trim()).map(line => {
        const parts = line.split('-');
        return {
          name: parts[0]?.trim() || line,
          reps: parts[1]?.trim() || "3 sets",
          sets: parts[2]?.trim() || ""
        };
      });

      try {
        await api.saveWorkout({
          user_id: userId,
          date,
          title,
          difficulty,
          description,
          video_url: video_url || null,
          exercises: JSON.stringify(exercises)
        });

        window.showToast("Workout Published", `Successfully saved routine for ${userId === 'all' ? 'all clients' : 'user'}.`, "success");
        document.getElementById('admin-workout-form').reset();
        document.getElementById('aw-date').value = getLocalDateString(0);
      } catch (err) {
        window.showToast("Error", err.message, "error");
      }
    });

  } catch (err) {
    container.innerHTML = `<p class="text-danger">Failed to initialize form: ${err.message}</p>`;
  }

  window.updateTranslation();
}

// -------------------------------------------------------------
// TAB 4: ZOOM MEETING SCHEDULER
// -------------------------------------------------------------
async function loadMeetingsTab(container) {
  container.innerHTML = `
    <h3 style="font-size:18px; margin-bottom:16px;" data-t="add_meeting_title">Schedule Zoom Meeting</h3>
    
    <form id="admin-meetings-form">
      <div class="form-group">
        <label for="am-title" data-t="meeting_title">Meeting Title</label>
        <input type="text" id="am-title" required placeholder="e.g. Daily Shake Club & Community Call">
      </div>

      <div class="form-group">
        <label for="am-desc">Description / Agenda</label>
        <textarea id="am-desc" rows="2" required placeholder="What will be discussed or what nutrition topics will be taught?"></textarea>
      </div>

      <div class="progress-panel-split" style="gap:16px;">
        <div class="form-group col-8">
          <label for="am-url" data-t="meeting_url">Zoom Join URL</label>
          <input type="url" id="am-url" required placeholder="https://zoom.us/j/123456789">
        </div>
        <div class="form-group col-4">
          <label for="am-passcode" data-t="passcode_label">Passcode</label>
          <input type="text" id="am-passcode" placeholder="e.g. WELLNESS">
        </div>
      </div>

      <div class="form-group">
        <label for="am-time" data-t="scheduled_time">Scheduled Date & Time</label>
        <input type="datetime-local" id="am-time" required value="${getLocalDateString(0)}T07:00">
      </div>

      <button type="submit" class="btn btn-primary" data-t="save_meeting">Publish Meeting Link</button>
    </form>

    <h3 style="font-size:16px; margin-top:32px; margin-bottom:12px;">Active Meetings List</h3>
    <div id="admin-active-meetings" class="history-list">
      <div class="page-spinner-container"><div class="spinner"></div></div>
    </div>
  `;

  const meetingsList = document.getElementById('admin-active-meetings');
  
  const refreshMeetings = async () => {
    try {
      const meetings = await api.getMeetings();
      if (meetings.length === 0) {
        meetingsList.innerHTML = `<p class="text-center text-muted" style="padding:16px 0;">No active meetings scheduled.</p>`;
        return;
      }

      let html = "";
      meetings.forEach(meet => {
        const d = new Date(meet.scheduled_time).toLocaleString();
        html += `
          <div class="history-card" style="padding: 12px 16px;">
            <div>
              <strong>${meet.title}</strong>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Scheduled for: ${d}</div>
              <div style="font-size:12px; color:var(--text-light); margin-top:2px;">Link: <a href="${meet.meeting_url}" target="_blank">${meet.meeting_url}</a></div>
            </div>
            <div>
              <button class="btn btn-outline btn-sm delete-meet-btn" data-id="${meet.id}">Delete</button>
            </div>
          </div>
        `;
      });
      meetingsList.innerHTML = html;

      // Hook Delete buttons
      meetingsList.querySelectorAll('.delete-meet-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
          const id = e.target.getAttribute('data-id');
          if (confirm("Delete this scheduled meeting? It will remove access for all clients.")) {
            try {
              await api.deleteMeeting(id);
              window.showToast("Meeting Removed", "Zoom meeting canceled.", "success");
              refreshMeetings();
            } catch (err) {
              window.showToast("Error", err.message, "error");
            }
          }
        });
      });

    } catch (err) {
      meetingsList.innerHTML = `<p class="text-danger">Failed to load meetings: ${err.message}</p>`;
    }
  };

  refreshMeetings();

  document.getElementById('admin-meetings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = document.getElementById('am-title').value.trim();
    const description = document.getElementById('am-desc').value.trim();
    const meeting_url = document.getElementById('am-url').value.trim();
    const passcode = document.getElementById('am-passcode').value.trim();
    const scheduled_time = document.getElementById('am-time').value;

    try {
      await api.saveMeeting({
        title,
        description,
        meeting_url,
        passcode,
        scheduled_time
      });

      window.showToast("Meeting Scheduled", "Broadcasted zoom link to all client feeds.", "success");
      document.getElementById('admin-meetings-form').reset();
      document.getElementById('am-time').value = `${getLocalDateString(0)}T07:00`;
      refreshMeetings();
    } catch (err) {
      window.showToast("Error", err.message, "error");
    }
  });

  window.updateTranslation();
}

// Expose to global scope for local file system run
window.renderAdminPage = renderAdminPage;

})();
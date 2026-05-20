(function() {
// Wellness360 SPA Main Entry & Orchestrator Bootstrapper
const getDBMode = window.getDBMode;
const getSupabaseConfig = window.getSupabaseConfig;
const saveSupabaseConfig = window.saveSupabaseConfig;
const clearSupabaseConfig = window.clearSupabaseConfig;
const getActiveSession = window.getActiveSession;
const initAuthListeners = window.initAuthListeners;
const translateDOM = window.translateDOM;
const updateShellUI = window.updateShellUI;
const renderActiveView = window.renderActiveView;
const refreshNotificationsDrawer = window.refreshNotificationsDrawer;

// Setup Global States
window.currentUser = null;
window.currentLanguage = localStorage.getItem("w360_lang") || "en";

// -------------------------------------------------------------
// TOAST ALERTS HELPER
// -------------------------------------------------------------
window.showToast = function(title, message, type = "info") {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Custom Icon SVGs
  let iconSvg = "";
  if (type === 'success') {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
  } else if (type === 'error') {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
  } else if (type === 'warning') {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
  } else {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  toast.innerHTML = `
    ${iconSvg}
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close">&times;</button>
  `;

  // Append & Auto Dismiss
  container.appendChild(toast);
  
  const dismiss = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => toast.remove(), 300);
  };

  toast.querySelector('.toast-close').addEventListener('click', dismiss);
  setTimeout(dismiss, 4000);
};

// Global helper to refresh all labels dynamically
window.updateTranslation = function() {
  translateDOM(window.currentLanguage);
};

// -------------------------------------------------------------
// APP INITIALIZATION
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', async () => {
  // Bind Auth Listeners (Login/Signup Forms submits)
  initAuthListeners();

  // Check Active Session
  const sessionUser = getActiveSession();
  const authWrapper = document.getElementById('auth-wrapper');
  const appWrapper = document.getElementById('app-wrapper');
  const contentContainer = document.getElementById('app-content-container');

  // Wire Language drop-downs
  setupLanguageSelectors();

  // Setup Database mode layouts
  refreshDBModeBadge();

  // Setup Click drop-down panels
  setupDropdownMenus();

  // Wire Supabase configurations setup modal
  setupSupabaseModal();

  if (sessionUser) {
    window.currentUser = sessionUser;
    authWrapper.classList.add('hidden');
    appWrapper.classList.remove('hidden');
    updateShellUI(sessionUser);
    
    // Redirect if they land on login
    const targetHash = window.location.hash || "#/dashboard";
    window.location.hash = targetHash === '#/login' ? "#/dashboard" : targetHash;
    
    // Initial Route compilation
    await handleRouting(window.location.hash, contentContainer);
  } else {
    window.currentUser = null;
    appWrapper.classList.add('hidden');
    authWrapper.classList.remove('hidden');
    if (window.resetAuthForms) window.resetAuthForms();
    window.location.hash = "#/login";
  }

  // Window Router Hash Change Hooks
  window.addEventListener('hashchange', async () => {
    const activeSession = getActiveSession();
    
    if (!activeSession) {
      window.currentUser = null;
      appWrapper.classList.add('hidden');
      authWrapper.classList.remove('hidden');
      if (window.resetAuthForms) window.resetAuthForms();
      if (window.location.hash !== '#/login') {
        window.location.hash = "#/login";
      }
      return;
    }
    
    if (window.location.hash === '#/login') {
      window.location.hash = "#/dashboard";
      return;
    }

    window.currentUser = activeSession;
    authWrapper.classList.add('hidden');
    appWrapper.classList.remove('hidden');
    updateShellUI(activeSession);
    
    // Load Page view
    await handleRouting(window.location.hash, contentContainer);
  });

  // Handle custom notifications pushed in Mock DB
  window.addEventListener('w360_new_notification', (e) => {
    if (window.currentUser) {
      const notice = e.detail;
      window.showToast(notice.title, notice.message, "info");
      refreshNotificationsDrawer(window.currentUser.id);
    }
  });

  // Handle global db connection shifts (Live vs Mock)
  window.addEventListener('w360_db_mode_change', async () => {
    refreshDBModeBadge();
    window.showToast("Database Connected", "Connected to live Supabase project.", "success");
    if (window.currentUser) {
      // Force refresh current route
      await handleRouting(window.location.hash, contentContainer);
    }
  });
});

// Routing spinner handler
async function handleRouting(hash, container) {
  // Show spinner loading
  container.innerHTML = `
    <div class="page-spinner-container" id="app-loading-spinner">
      <div class="spinner"></div>
    </div>
  `;
  
  try {
    await renderActiveView(hash, container, window.currentUser);
  } catch (err) {
    console.error(err);
    container.innerHTML = `
      <div class="card" style="margin: 24px; padding: 24px; border: 1px solid var(--danger);">
        <h3 class="text-danger">Routing / Execution Error</h3>
        <p class="text-muted" style="margin-top: 8px;">Failed to process page: <strong>${err.message}</strong></p>
        <button onclick="window.location.reload();" class="btn btn-primary" style="margin-top: 16px;">Reload Web Client</button>
      </div>
    `;
  }
}

// -------------------------------------------------------------
// DROPDOWNS & UTILITIES HANDLERS
// -------------------------------------------------------------

function setupLanguageSelectors() {
  const langBtn = document.getElementById('lang-btn');
  const dropdown = document.getElementById('lang-dropdown-menu');
  const currentLangLabel = document.getElementById('current-lang-label');

  // Initial UI language check
  translateDOM(window.currentLanguage);
  currentLangLabel.textContent = window.currentLanguage.toUpperCase();

  // Highlight active language button in login screen
  document.querySelectorAll('.auth-lang-btn').forEach(btn => {
    if (btn.getAttribute('data-lang') === window.currentLanguage) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Wire Header dropdown clicks
  langBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });

  // Wire language switches in Header Dropdown
  dropdown.querySelectorAll('.dropdown-item').forEach(item => {
    item.addEventListener('click', (e) => {
      const selected = e.target.getAttribute('data-lang');
      changeLanguage(selected);
      dropdown.classList.add('hidden');
    });
  });

  // Wire language switches in Auth Screen buttons
  document.querySelectorAll('.auth-lang-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const selected = e.target.getAttribute('data-lang');
      changeLanguage(selected);
    });
  });
}

function changeLanguage(langCode) {
  window.currentLanguage = langCode;
  localStorage.setItem("w360_lang", langCode);
  
  // Update header button label
  document.getElementById('current-lang-label').textContent = langCode.toUpperCase();
  
  // Highlight button in login
  document.querySelectorAll('.auth-lang-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-lang') === langCode);
  });

  // Apply translate script
  translateDOM(langCode);

  // Re-run router view so translated dynamic variables update
  if (window.currentUser) {
    const content = document.getElementById('app-content-container');
    renderActiveView(window.location.hash, content, window.currentUser);
  }
}

function refreshDBModeBadge() {
  const mode = getDBMode();
  const badges = [
    { el: document.getElementById('db-mode-badge'), txt: document.getElementById('db-mode-text') },
    { el: document.getElementById('auth-db-mode-badge'), txt: document.getElementById('auth-db-mode-text') }
  ];

  badges.forEach(b => {
    if (b.el && b.txt) {
      if (mode === 'live') {
        b.el.className = "db-badge live";
        b.txt.textContent = "Supabase Live";
      } else {
        b.el.className = "db-badge mock";
        b.txt.textContent = "Mock Mode";
      }
    }
  });
}

function setupDropdownMenus() {
  const bellBtn = document.getElementById('bell-btn');
  const notificationsPanel = document.getElementById('notification-panel');
  const profileBtn = document.getElementById('profile-menu-btn');
  const profileMenu = document.getElementById('profile-dropdown-menu');

  bellBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    notificationsPanel.classList.toggle('hidden');
    profileMenu.classList.add('hidden'); // close other
  });

  profileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    profileMenu.classList.toggle('hidden');
    notificationsPanel.classList.add('hidden'); // close other
  });

  // Mark notifications read when bell panel is opened/closed
  document.getElementById('mark-read-btn').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (window.currentUser) {
      try {
        await api.markNotificationsRead(window.currentUser.id);
        refreshNotificationsDrawer(window.currentUser.id);
        window.showToast("Success", "All notifications marked as read.", "success");
      } catch (err) {
        console.warn(err);
      }
    }
  });

  // Wire general purpose modal close handlers
  const generalModal = document.getElementById('general-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  if (generalModal && modalCloseBtn) {
    modalCloseBtn.addEventListener('click', () => {
      generalModal.classList.add('hidden');
    });
    generalModal.classList.addEventListener ? generalModal.addEventListener('click', (e) => {
      if (e.target === generalModal) {
        generalModal.classList.add('hidden');
      }
    }) : null;
  }

  // Close dropdowns on clicking body outside
  document.addEventListener('click', () => {
    notificationsPanel.classList.add('hidden');
    profileMenu.classList.add('hidden');
    document.getElementById('lang-dropdown-menu').classList.add('hidden');
  });
}

function setupSupabaseModal() {
  const badge = document.getElementById('db-mode-badge');
  const authBadge = document.getElementById('auth-db-mode-badge');
  const configBtn = document.getElementById('supabase-config-btn');
  const modal = document.getElementById('supabase-modal');
  const closeBtn = document.getElementById('supabase-modal-close');
  const form = document.getElementById('supabase-config-form');
  const clearBtn = document.getElementById('sb-clear-btn');

  const openModal = () => {
    const config = getSupabaseConfig();
    document.getElementById('sb-url').value = config.url;
    document.getElementById('sb-key').value = config.key;
    modal.classList.remove('hidden');
  };

  if (badge) badge.addEventListener('click', openModal);
  if (authBadge) authBadge.addEventListener('click', openModal);
  if (configBtn) {
    configBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  }

  closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });

  // Save key config
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = document.getElementById('sb-url').value.trim();
    const key = document.getElementById('sb-key').value.trim();

    try {
      saveSupabaseConfig(url, key);
      window.showToast("Success", "Supabase credentials updated and active!", "success");
      modal.classList.add('hidden');
    } catch (err) {
      window.showToast("Failed to Connect", err.message, "error");
    }
  });

  // Clear keys
  clearBtn.addEventListener('click', () => {
    clearSupabaseConfig();
    window.showToast("Connection Reset", "Reverted database to default live configuration.", "info");
    modal.classList.add('hidden');
  });
}

})();
(function() {
// Authentication controller
const auth = window.auth;

const KEY_SESSION = "w360_session";

// Expose active user session
function getActiveSession() {
  const session = localStorage.getItem(KEY_SESSION);
  return session ? JSON.parse(session) : null;
}

function saveSession(userProfile) {
  localStorage.setItem(KEY_SESSION, JSON.stringify(userProfile));
  window.currentUser = userProfile;
  window.dispatchEvent(new CustomEvent('w360_auth_change', { detail: userProfile }));
}

function clearSession() {
  localStorage.removeItem(KEY_SESSION);
  window.currentUser = null;
  window.dispatchEvent(new CustomEvent('w360_auth_change', { detail: null }));
}

function initAuthListeners() {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const showSignupBtn = document.getElementById('show-signup');
  const showLoginBtn = document.getElementById('show-login');
  const authErrorDiv = document.getElementById('auth-error');
  const logoutBtn = document.getElementById('logout-btn');

  // Toggle Login/Signup views
  showSignupBtn.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    document.getElementById('auth-title').setAttribute('data-t', 'sign_up');
    document.getElementById('auth-subtitle').setAttribute('data-t', 'role_type');
    window.updateTranslation();
    authErrorDiv.classList.add('hidden');
  });

  showLoginBtn.addEventListener('click', (e) => {
    e.preventDefault();
    signupForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    document.getElementById('auth-title').setAttribute('data-t', 'welcome_back');
    document.getElementById('auth-subtitle').setAttribute('data-t', 'sign_in');
    window.updateTranslation();
    authErrorDiv.classList.add('hidden');
  });

  // Handle Login submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authErrorDiv.classList.add('hidden');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const submitBtn = document.getElementById('btn-login-submit');

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = window.i18next ? window.i18next.t('signing_in') : 'Signing In...';

      const userProfile = await auth.signIn(email, password);
      saveSession(userProfile);
      window.showToast("Success", `Welcome back, ${userProfile.full_name}!`, "success");
      
      // Clear form inputs
      loginForm.reset();
      
      // Redirect to dashboard hash
      window.location.hash = "#/dashboard";
    } catch (err) {
      console.error(err);
      authErrorDiv.textContent = err.message || "Failed to authenticate.";
      authErrorDiv.classList.remove('hidden');
      window.showToast("Authentication Error", err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.setAttribute('data-t', 'sign_in');
      window.updateTranslation();
    }
  });

  // Handle Signup submission
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authErrorDiv.classList.add('hidden');
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;
    const submitBtn = document.getElementById('btn-signup-submit');

    try {
      submitBtn.disabled = true;
      submitBtn.textContent = window.i18next ? window.i18next.t('creating_account') : 'Creating Account...';

      const userProfile = await auth.signUp(name, email, password, role);
      
      // Auto sign in user on signup success
      saveSession(userProfile);
      window.showToast("Success", `Registration completed! Welcome, ${userProfile.full_name}`, "success");
      
      signupForm.reset();
      
      // Go to dashboard
      window.location.hash = "#/dashboard";
    } catch (err) {
      console.error(err);
      authErrorDiv.textContent = err.message || "Failed to register user.";
      authErrorDiv.classList.remove('hidden');
      window.showToast("Registration Error", err.message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.setAttribute('data-t', 'sign_up');
      window.updateTranslation();
    }
  });

  // Handle Logout clicks
  logoutBtn.addEventListener('click', async () => {
    try {
      await auth.signOut();
      clearSession();
      window.showToast("Logged Out", "You have logged out of your session.", "info");
      window.location.hash = "#/login";
    } catch (e) {
      console.error("Sign out error", e);
      // Hard logout fallback
      clearSession();
      window.location.hash = "#/login";
    }
  });

  // Quick Seed Testing Accounts autofill clicks
  document.querySelectorAll('.seed-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const role = e.currentTarget.getAttribute('data-role');
      let email = "";
      let password = "";

      if (role === 'admin') {
        email = "admin@wellness360.com";
        password = "admin123";
      } else if (role === 'associate') {
        email = "associate@wellness360.com";
        password = "associate123";
      } else {
        email = "customer@wellness360.com";
        password = "customer123";
      }

      // Ensure we are in login mode
      if (loginForm.classList.contains('hidden')) {
        showLoginBtn.click();
      }

      document.getElementById('login-email').value = email;
      document.getElementById('login-password').value = password;
      
      // Highlight the form submit
      const submitBtn = document.getElementById('btn-login-submit');
      submitBtn.classList.add('pulse-glow');
      setTimeout(() => submitBtn.classList.remove('pulse-glow'), 1500);

      window.showToast("Autofill Applied", `Selected demo credentials for role: ${role}`, "info");
    });
  });
}

function resetAuthForms() {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const authErrorDiv = document.getElementById('auth-error');
  if (loginForm && signupForm) {
    loginForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
    document.getElementById('auth-title').setAttribute('data-t', 'welcome_back');
    document.getElementById('auth-subtitle').setAttribute('data-t', 'sign_in');
    if (authErrorDiv) authErrorDiv.classList.add('hidden');
    if (window.updateTranslation) window.updateTranslation();
  }
}

// Expose to global scope for local file system run
window.getActiveSession = getActiveSession;
window.saveSession = saveSession;
window.clearSession = clearSession;
window.initAuthListeners = initAuthListeners;
window.resetAuthForms = resetAuthForms;

})();
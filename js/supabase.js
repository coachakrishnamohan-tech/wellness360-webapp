(function() {
// Supabase Client Wrapper (Live Supabase Only)

// Helper to get ISO date string (YYYY-MM-DD)
function getLocalDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}
window.getLocalDateString = getLocalDateString;

const KEY_SB_URL = "w360_sb_url";
const KEY_SB_KEY = "w360_sb_key";

const DEFAULT_SB_URL = "https://yfynhzvaiphzojrzuvci.supabase.co";
const DEFAULT_SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmeW5oenZhaXBoem9qcnp1dmNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkyNjg2ODEsImV4cCI6MjA5NDg0NDY4MX0.vEGiKuF3xJxToh-6ESa0KM1okmPGKMpRIZw5zWwu2e4";

let sbClient = null;

// Determine active database mode (always live)
function getDBMode() {
  return "live";
}

// Get raw configurations
function getSupabaseConfig() {
  return {
    url: localStorage.getItem(KEY_SB_URL) || DEFAULT_SB_URL,
    key: localStorage.getItem(KEY_SB_KEY) || DEFAULT_SB_KEY
  };
}

// Initialize Supabase Client
function initSupabase() {
  const url = localStorage.getItem(KEY_SB_URL) || DEFAULT_SB_URL;
  const key = localStorage.getItem(KEY_SB_KEY) || DEFAULT_SB_KEY;
  if (url && key && window.supabase) {
    try {
      sbClient = window.supabase.createClient(url, key);
      console.log("Wellness360: Connected to live Supabase Instance.");
      return true;
    } catch (e) {
      console.error("Wellness360: Failed to initialize Supabase client", e);
      sbClient = null;
    }
  } else {
    sbClient = null;
  }
  return false;
}

// Get active client or throw configuration error
function getClient() {
  if (!sbClient) {
    initSupabase();
  }
  if (!sbClient) {
    throw new Error("Supabase client is not initialized. Please configure your URL and Anon Key.");
  }
  return sbClient;
}

// Initialize on load
initSupabase();

// Save new credentials
function saveSupabaseConfig(url, key) {
  if (!url || !key) throw new Error("Supabase URL and Anon Key are required.");
  localStorage.setItem(KEY_SB_URL, url);
  localStorage.setItem(KEY_SB_KEY, key);
  const success = initSupabase();
  if (!success) {
    localStorage.removeItem(KEY_SB_URL);
    localStorage.removeItem(KEY_SB_KEY);
    throw new Error("Failed to connect with provided Supabase parameters. Make sure URL is correct.");
  }
  window.dispatchEvent(new Event('w360_db_mode_change'));
}

// Clear credentials (resets to default pre-configured Supabase project)
function clearSupabaseConfig() {
  localStorage.removeItem(KEY_SB_URL);
  localStorage.removeItem(KEY_SB_KEY);
  initSupabase();
  window.dispatchEvent(new Event('w360_db_mode_change'));
}

// LIVE API ROUTER
const api = {
  // 1. PROFILES & USERS
  async getProfile(userId) {
    const client = getClient();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    if (error) throw error;
    return data;
  },

  async saveProfile(profile) {
    const client = getClient();
    const { data, error } = await client
      .from('profiles')
      .upsert(profile)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getProfiles() {
    const client = getClient();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .order('full_name', { ascending: true });
    if (error) throw error;
    return data;
  },

  async assignCoach(clientId, coachId) {
    const client = getClient();
    const { data, error } = await client
      .from('profiles')
      .update({ coach_id: coachId })
      .eq('id', clientId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  // 2. DIET PLANS
  async getDiets(userId, date) {
    const client = getClient();
    const { data, error } = await client
      .from('diets')
      .select('*')
      .eq('user_id', userId)
      .eq('date', date);
    if (error) throw error;
    return data;
  },

  async saveDiet(diet) {
    const client = getClient();
    const { data, error } = await client
      .from('diets')
      .upsert(diet)
      .select()
      .single();
    if (error) throw error;
    
    // Notify via Live Table insert if notifications table is configured
    try {
      await client.from('notifications').insert({
        user_id: diet.user_id,
        title: "📋 Diet Plan Updated",
        message: `A new diet item (${diet.meal_name}) was logged/modified for your plan.`,
        read: false
      });
    } catch (e) {
      console.warn("Could not insert push notification in live mode", e);
    }

    return data;
  },

  async deleteDiet(id) {
    const client = getClient();
    const { error } = await client
      .from('diets')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // Diet Completion status stored in LocalStorage for client convenience
  async getDietCompletion(userId, date) {
    const logs = JSON.parse(localStorage.getItem("w360_diet_completion") || "{}");
    const key = `${userId}_${date}`;
    return logs[key] || [];
  },

  async toggleDietCompletion(userId, date, mealId) {
    const logs = JSON.parse(localStorage.getItem("w360_diet_completion") || "{}");
    const key = `${userId}_${date}`;
    if (!logs[key]) logs[key] = [];
    
    const idx = logs[key].indexOf(mealId);
    if (idx !== -1) {
      logs[key].splice(idx, 1);
    } else {
      logs[key].push(mealId);
    }
    localStorage.setItem("w360_diet_completion", JSON.stringify(logs));
    return logs[key];
  },

  // 3. WORKOUT ROUTINES
  async getWorkouts(userId, date) {
    const client = getClient();
    const { data, error } = await client
      .from('workouts')
      .select('*')
      .or(`user_id.eq.all,user_id.eq.${userId}`)
      .eq('date', date);
    if (error) throw error;
    return data;
  },

  async saveWorkout(workout) {
    const client = getClient();
    const { data, error } = await client
      .from('workouts')
      .upsert(workout)
      .select()
      .single();
    if (error) throw error;

    if (workout.user_id !== 'all') {
      try {
        await client.from('notifications').insert({
          user_id: workout.user_id,
          title: "⚡ Workout Routine Updated",
          message: `Your coach assigned a new workout: ${workout.title}`,
          read: false
        });
      } catch (e) {
        console.warn("Could not insert push notification in live mode", e);
      }
    }
    return data;
  },

  async deleteWorkout(id) {
    const client = getClient();
    const { error } = await client
      .from('workouts')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // 4. MEETINGS
  async getMeetings() {
    const client = getClient();
    const { data, error } = await client
      .from('meetings')
      .select('*')
      .order('scheduled_time', { ascending: true });
    if (error) throw error;
    return data;
  },

  async saveMeeting(meeting) {
    const client = getClient();
    const { data, error } = await client
      .from('meetings')
      .upsert(meeting)
      .select()
      .single();
    if (error) throw error;

    // Send notifications to all customer profiles
    try {
      const profiles = await this.getProfiles();
      const customers = profiles.filter(p => p.role === 'customer');
      const inserts = customers.map(cust => ({
        user_id: cust.id,
        title: "🎥 Zoom Meeting Scheduled",
        message: `New video coaching session: ${meeting.title}`,
        read: false
      }));
      if (inserts.length > 0) {
        await client.from('notifications').insert(inserts);
      }
    } catch (e) {
      console.warn("Could not send meeting notifications to customers", e);
    }

    return data;
  },

  async deleteMeeting(id) {
    const client = getClient();
    const { error } = await client
      .from('meetings')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // 5. PROGRESS LOGS
  async getProgressLogs(userId) {
    const client = getClient();
    const { data, error } = await client
      .from('progress_logs')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: true });
    if (error) throw error;
    return data;
  },

  async saveProgressLog(log) {
    const client = getClient();
    const { data, error } = await client
      .from('progress_logs')
      .upsert(log)
      .select()
      .single();
    if (error) throw error;

    // Notify the assigned coach
    try {
      const user = await this.getProfile(log.user_id);
      if (user && user.coach_id) {
        await client.from('notifications').insert({
          user_id: user.coach_id,
          title: "📈 Client Progress Logged",
          message: `${user.full_name || 'Client'} logged new weight/measurements: ${log.weight} kg.`,
          read: false
        });
      }
    } catch (e) {
      console.warn("Could not send progress log notification to coach", e);
    }

    return data;
  },

  async deleteProgressLog(id) {
    const client = getClient();
    const { error } = await client
      .from('progress_logs')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },

  // 6. NOTIFICATIONS
  async getNotifications(userId) {
    const client = getClient();
    const { data, error } = await client
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  async markNotificationsRead(userId) {
    const client = getClient();
    const { error } = await client
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId);
    if (error) throw error;
  }
};

// LIVE SUPABASE AUTH WRAPPER
const auth = {
  async signUp(fullName, email, password, role) {
    const client = getClient();
    // 1. Supabase Signup
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role
        }
      }
    });
    if (error) throw error;
    if (!data.user) throw new Error("Registration failed.");

    // 2. Insert Profile row directly (in case trigger takes a moment)
    const newProfile = {
      id: data.user.id,
      email: email.toLowerCase(),
      full_name: fullName,
      role: role,
      coach_id: null
    };

    try {
      await client.from('profiles').upsert(newProfile);
    } catch (err) {
      console.warn("Profile table insertion skipped or handled by DB trigger", err);
    }

    return newProfile;
  },

  async signIn(email, password) {
    const client = getClient();
    // 1. Supabase Signin
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password
    });
    if (error) throw error;
    if (!data.user) throw new Error("Login failed.");

    // 2. Fetch User Profile
    try {
      const profile = await api.getProfile(data.user.id);
      return profile;
    } catch (e) {
      // Fallback in case trigger hasn't finished writing the profile row yet
      const meta = data.user.user_metadata || {};
      return {
        id: data.user.id,
        email: data.user.email,
        full_name: meta.full_name || "User",
        role: meta.role || "customer",
        coach_id: null
      };
    }
  },

  async signOut() {
    const client = getClient();
    await client.auth.signOut();
  }
};

// Expose to global scope
window.getDBMode = getDBMode;
window.getSupabaseConfig = getSupabaseConfig;
window.saveSupabaseConfig = saveSupabaseConfig;
window.clearSupabaseConfig = clearSupabaseConfig;
window.api = api;
window.auth = auth;

})();
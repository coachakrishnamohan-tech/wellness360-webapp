(function() {
// LocalStorage database engine for Mock Mode, loaded with rich wellness datasets.

const KEY_PROFILES = "w360_profiles";
const KEY_DIETS = "w360_diets";
const KEY_WORKOUTS = "w360_workouts";
const KEY_MEETINGS = "w360_meetings";
const KEY_PROGRESS = "w360_progress";
const KEY_NOTIFICATIONS = "w360_notifications";
const KEY_DIET_COMPLETION = "w360_diet_completion";

// Helper to generate UUIDs
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Initial Data Seed
const SEED_PROFILES = [
  {
    id: "admin-id-1111",
    email: "admin@wellness360.com",
    password: "admin123",
    full_name: "Coach Shiva Prasad",
    role: "admin",
    coach_id: null,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString()
  },
  {
    id: "assoc-id-2222",
    email: "associate@wellness360.com",
    password: "associate123",
    full_name: "Associate Rupa Devi",
    role: "associate",
    coach_id: "admin-id-1111",
    created_at: new Date(Date.now() - 20 * 86400000).toISOString()
  },
  {
    id: "user-id-3333",
    email: "customer@wellness360.com",
    password: "customer123",
    full_name: "Kiran Kumar",
    role: "customer",
    coach_id: "assoc-id-2222",
    created_at: new Date(Date.now() - 25 * 86400000).toISOString()
  }
];

// Helper to get ISO date string (YYYY-MM-DD)
function getLocalDateString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split('T')[0];
}

const SEED_DIETS = [
  // Today's diet for customer
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0),
    meal_type: "breakfast",
    meal_name: "Herbalife Formula 1 Shake + Personalized Protein Powder (PPP)",
    calories: 220,
    protein: 24,
    instructions: "Mix 3 scoops of Formula 1 (Mango/Chocolate flavor) + 2 scoops of PPP in 300ml of cold skimmed milk or soy milk. Blend well."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0),
    meal_type: "snack_morning",
    meal_name: "Herbalife Afresh Energy Drink + Sprouts Salad",
    calories: 120,
    protein: 8,
    instructions: "Mix 1 spoon of Afresh (Lemon/Peach flavor) in hot water. Enjoy with a small bowl of mixed boiled sprouts salad with cucumber and lemon juice."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0),
    meal_type: "lunch",
    meal_name: "Balanced Nutrition Plate (Paneer/Chicken + Brown Rice + Salad)",
    calories: 550,
    protein: 35,
    instructions: "150g Grilled Tofu/Paneer (or Chicken breast), 1 cup cooked Brown Rice, 1 bowl steamed Broccoli/Carrots, and a fresh green cucumber-tomato salad."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0),
    meal_type: "snack_evening",
    meal_name: "Herbalife Afresh Energy Drink + Handful of Roasted Chana",
    calories: 100,
    protein: 6,
    instructions: "Take 1 glass of hot Afresh. Pair with 30g of roasted, skinless chickpeas (chana) for fiber and crunch."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0),
    meal_type: "dinner",
    meal_name: "Herbalife Shake (Rebuild Strength / Formula 1)",
    calories: 240,
    protein: 25,
    instructions: "F1 Shake with 250ml low fat milk or water. Consume before 8:30 PM. Drink plenty of water afterwards."
  }
];

const SEED_WORKOUTS = [
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0),
    title: "Weight Loss HIIT Cardio (Beginner)",
    description: "High-Intensity Interval Training to boost metabolism and burn calories. Rest 30 seconds between rounds.",
    exercises: [
      { name: "Jumping Jacks", reps: "45 seconds", sets: "3" },
      { name: "Bodyweight Squats", reps: "15 reps", sets: "3" },
      { name: "Knee Push-Ups (or standard)", reps: "10-12 reps", sets: "3" },
      { name: "Plank Hold", reps: "30-45 seconds", sets: "3" },
      { name: "High Knees", reps: "40 seconds", sets: "3" }
    ],
    difficulty: "Medium"
  }
];

const SEED_MEETINGS = [
  {
    id: generateUUID(),
    title: "🌅 Morning Virtual Nutrition Club (Shake Party)",
    description: "Start your day with coach interactions, daily motivation, and drink your shake together!",
    meeting_url: "https://zoom.us/j/9998887771",
    passcode: "HEALTHY",
    scheduled_time: `${getLocalDateString(0)}T07:00:00`
  },
  {
    id: generateUUID(),
    title: "💡 Weekly Wellness Education & Recognition",
    description: "Topic: The Role of Protein in Weight Loss and Herbalife Rebuild Nutrition.",
    meeting_url: "https://zoom.us/j/9998887772",
    passcode: "COACH360",
    scheduled_time: `${getLocalDateString(1)}T20:00:00` // Tomorrow at 8 PM
  }
];

// Historical progress log records for chart rendering
const SEED_PROGRESS = [
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(-21), // 3 weeks ago
    weight: 85.0,
    chest_inch: 40.5,
    waist_inch: 38.0,
    hips_inch: 42.0,
    photo_url: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=150",
    notes: "Starting weight. Feeling sluggish and bloated. Coach Rupa helped me plan my Herbalife trial pack."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(-14), // 2 weeks ago
    weight: 83.8,
    chest_inch: 40.0,
    waist_inch: 37.2,
    hips_inch: 41.5,
    photo_url: "",
    notes: "Energy levels are way up. The Afresh drink is amazing. Weight is dropping already."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(-7), // 1 week ago
    weight: 82.2,
    chest_inch: 39.5,
    waist_inch: 36.5,
    hips_inch: 41.0,
    photo_url: "",
    notes: "Lost 1.6kg this week! Doing the HIIT workouts 3 times a week as recommended."
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    date: getLocalDateString(0), // Today
    weight: 81.2,
    chest_inch: 39.0,
    waist_inch: 35.5,
    hips_inch: 40.2,
    photo_url: "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=200",
    notes: "Total loss of 3.8kg in 3 weeks! Waist size is down by 2.5 inches. Feeling incredibly fit!"
  }
];

const SEED_NOTIFICATIONS = [
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    title: "📋 New Diet Plan Assigned",
    message: "Coach Rupa Devi has assigned a new daily Herbalife Shake & Protein Diet Plan for you. Check it out!",
    read: false,
    created_at: new Date(Date.now() - 4 * 3600000).toISOString() // 4 hours ago
  },
  {
    id: generateUUID(),
    user_id: "user-id-3333",
    title: "⚡ Workout Reminder",
    message: "Don't forget to complete your HIIT Workout today to hit your active calorie goals!",
    read: true,
    created_at: new Date(Date.now() - 24 * 3600000).toISOString()
  }
];

// Initialize LocalStorage Data
function initMockDB() {
  const ensureArray = (key, seedData) => {
    let data = [];
    try {
      data = JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
      data = [];
    }
    if (!Array.isArray(data) || data.length === 0) {
      localStorage.setItem(key, JSON.stringify(seedData));
      return seedData;
    }
    return data;
  };

  const profiles = ensureArray(KEY_PROFILES, SEED_PROFILES);
  ensureArray(KEY_DIETS, SEED_DIETS);
  ensureArray(KEY_WORKOUTS, SEED_WORKOUTS);
  ensureArray(KEY_MEETINGS, SEED_MEETINGS);
  ensureArray(KEY_PROGRESS, SEED_PROGRESS);
  ensureArray(KEY_NOTIFICATIONS, SEED_NOTIFICATIONS);

  if (!localStorage.getItem(KEY_DIET_COMPLETION)) {
    localStorage.setItem(KEY_DIET_COMPLETION, JSON.stringify({}));
  }

  // Ensure all 3 seed accounts are always present in the profiles
  let modified = false;
  SEED_PROFILES.forEach(seed => {
    if (!profiles.some(p => p.email.toLowerCase() === seed.email.toLowerCase())) {
      profiles.push(seed);
      modified = true;
    }
  });
  if (modified) {
    localStorage.setItem(KEY_PROFILES, JSON.stringify(profiles));
  }
}

// Database CRUD Wrapper for Mocking
const mockDB = {
  // Authentication & Users
  getProfiles() {
    return JSON.parse(localStorage.getItem(KEY_PROFILES) || "[]");
  },
  
  saveProfile(profile) {
    const profiles = this.getProfiles();
    const idx = profiles.findIndex(p => p.id === profile.id);
    if (idx !== -1) {
      profiles[idx] = { ...profiles[idx], ...profile, updated_at: new Date().toISOString() };
    } else {
      profiles.push({ ...profile, id: profile.id || generateUUID(), created_at: new Date().toISOString() });
    }
    localStorage.setItem(KEY_PROFILES, JSON.stringify(profiles));
    return profile;
  },

  registerUser(fullName, email, password, role) {
    const profiles = this.getProfiles();
    if (profiles.find(p => p.email.toLowerCase() === email.toLowerCase())) {
      throw new Error("Email address already registered.");
    }
    
    // Auto-assign default coach for testing
    let coachId = null;
    if (role === 'customer') {
      const coaches = profiles.filter(p => p.role === 'admin' || p.role === 'associate');
      if (coaches.length > 0) coachId = coaches[0].id;
    }

    const newProfile = {
      id: generateUUID(),
      email: email.toLowerCase(),
      password: password, // For mock testing, stored in plain text
      full_name: fullName,
      role: role,
      coach_id: coachId,
      created_at: new Date().toISOString()
    };
    
    profiles.push(newProfile);
    localStorage.setItem(KEY_PROFILES, JSON.stringify(profiles));
    return newProfile;
  },

  authenticateUser(email, password) {
    const profiles = this.getProfiles();
    const user = profiles.find(p => p.email.toLowerCase() === email.toLowerCase() && p.password === password);
    if (!user) throw new Error("Invalid email or password.");
    return user;
  },

  // Diets
  getDiets(userId, date) {
    const diets = JSON.parse(localStorage.getItem(KEY_DIETS) || "[]");
    return diets.filter(d => d.user_id === userId && d.date === date);
  },

  saveDiet(diet) {
    const diets = JSON.parse(localStorage.getItem(KEY_DIETS) || "[]");
    const id = diet.id || generateUUID();
    const newDiet = { ...diet, id };
    
    const idx = diets.findIndex(d => d.id === id);
    if (idx !== -1) {
      diets[idx] = newDiet;
    } else {
      diets.push(newDiet);
    }
    localStorage.setItem(KEY_DIETS, JSON.stringify(diets));
    
    // Push notification to user
    this.addNotification(diet.user_id, "📋 Diet Plan Updated", `A new diet item (${diet.meal_name}) was logged/modified for your plan.`);
    
    return newDiet;
  },

  deleteDiet(id) {
    const diets = JSON.parse(localStorage.getItem(KEY_DIETS) || "[]");
    const filtered = diets.filter(d => d.id !== id);
    localStorage.setItem(KEY_DIETS, JSON.stringify(filtered));
  },

  // Diet Completion checkbox logs
  getDietCompletion(userId, date) {
    const logs = JSON.parse(localStorage.getItem(KEY_DIET_COMPLETION) || "{}");
    const key = `${userId}_${date}`;
    return logs[key] || [];
  },

  toggleDietCompletion(userId, date, mealId) {
    const logs = JSON.parse(localStorage.getItem(KEY_DIET_COMPLETION) || "{}");
    const key = `${userId}_${date}`;
    if (!logs[key]) logs[key] = [];
    
    const idx = logs[key].indexOf(mealId);
    if (idx !== -1) {
      logs[key].splice(idx, 1); // uncheck
    } else {
      logs[key].push(mealId); // check
    }
    localStorage.setItem(KEY_DIET_COMPLETION, JSON.stringify(logs));
    return logs[key];
  },

  // Workouts
  getWorkouts(userId, date) {
    const workouts = JSON.parse(localStorage.getItem(KEY_WORKOUTS) || "[]");
    // If specific client workout doesn't exist, check for a global workout (where user_id is 'all')
    const userWorkouts = workouts.filter(w => w.user_id === userId && w.date === date);
    if (userWorkouts.length > 0) return userWorkouts;
    
    // Fallback: Global template workouts
    return workouts.filter(w => w.user_id === 'all' && w.date === date);
  },

  saveWorkout(workout) {
    const workouts = JSON.parse(localStorage.getItem(KEY_WORKOUTS) || "[]");
    const id = workout.id || generateUUID();
    const newWorkout = { ...workout, id };
    
    const idx = workouts.findIndex(w => w.id === id);
    if (idx !== -1) {
      workouts[idx] = newWorkout;
    } else {
      workouts.push(newWorkout);
    }
    localStorage.setItem(KEY_WORKOUTS, JSON.stringify(workouts));

    if (workout.user_id !== 'all') {
      this.addNotification(workout.user_id, "⚡ Workout Routine Updated", `Your coach assigned a new workout: ${workout.title}`);
    }
    return newWorkout;
  },

  deleteWorkout(id) {
    const workouts = JSON.parse(localStorage.getItem(KEY_WORKOUTS) || "[]");
    const filtered = workouts.filter(w => w.id !== id);
    localStorage.setItem(KEY_WORKOUTS, JSON.stringify(filtered));
  },

  // Zoom Meetings
  getMeetings() {
    const meetings = JSON.parse(localStorage.getItem(KEY_MEETINGS) || "[]");
    // Sort meetings by scheduled time ascending
    return meetings.sort((a, b) => new Date(a.scheduled_time) - new Date(b.scheduled_time));
  },

  saveMeeting(meeting) {
    const meetings = this.getMeetings();
    const id = meeting.id || generateUUID();
    const newMeeting = { ...meeting, id };

    const idx = meetings.findIndex(m => m.id === id);
    if (idx !== -1) {
      meetings[idx] = newMeeting;
    } else {
      meetings.push(newMeeting);
    }
    localStorage.setItem(KEY_MEETINGS, JSON.stringify(meetings));

    // Send notifications to all customer profiles
    const profiles = this.getProfiles();
    profiles.filter(p => p.role === 'customer').forEach(cust => {
      this.addNotification(cust.id, "🎥 Zoom Meeting Scheduled", `New video coaching session: ${meeting.title}`);
    });

    return newMeeting;
  },

  deleteMeeting(id) {
    const meetings = this.getMeetings();
    const filtered = meetings.filter(m => m.id !== id);
    localStorage.setItem(KEY_MEETINGS, JSON.stringify(filtered));
  },

  // Progress Logs
  getProgressLogs(userId) {
    const logs = JSON.parse(localStorage.getItem(KEY_PROGRESS) || "[]");
    return logs.filter(l => l.user_id === userId).sort((a, b) => new Date(a.date) - new Date(b.date));
  },

  saveProgressLog(log) {
    const logs = JSON.parse(localStorage.getItem(KEY_PROGRESS) || "[]");
    const id = log.id || generateUUID();
    const newLog = { ...log, id };

    const idx = logs.findIndex(l => l.id === id);
    if (idx !== -1) {
      logs[idx] = newLog;
    } else {
      logs.push(newLog);
    }
    localStorage.setItem(KEY_PROGRESS, JSON.stringify(logs));
    
    // Notify the assigned coach
    const user = this.getProfiles().find(p => p.id === log.user_id);
    if (user && user.coach_id) {
      this.addNotification(user.coach_id, "📈 Client Progress Logged", `${user.full_name} logged new weight/measurements: ${log.weight} kg.`);
    }

    return newLog;
  },

  deleteProgressLog(id) {
    const logs = JSON.parse(localStorage.getItem(KEY_PROGRESS) || "[]");
    const filtered = logs.filter(l => l.id !== id);
    localStorage.setItem(KEY_PROGRESS, JSON.stringify(filtered));
  },

  // Notifications
  getNotifications(userId) {
    const notifications = JSON.parse(localStorage.getItem(KEY_NOTIFICATIONS) || "[]");
    return notifications
      .filter(n => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  },

  addNotification(userId, title, message) {
    const notifications = JSON.parse(localStorage.getItem(KEY_NOTIFICATIONS) || "[]");
    const newNotification = {
      id: generateUUID(),
      user_id: userId,
      title,
      message,
      read: false,
      created_at: new Date().toISOString()
    };
    notifications.push(newNotification);
    localStorage.setItem(KEY_NOTIFICATIONS, JSON.stringify(notifications));
    
    // Trigger custom event so UI can instantly update bell badge if same user is logged in
    window.dispatchEvent(new CustomEvent('w360_new_notification', { detail: newNotification }));
    return newNotification;
  },

  markNotificationsRead(userId) {
    const notifications = JSON.parse(localStorage.getItem(KEY_NOTIFICATIONS) || "[]");
    notifications.forEach(n => {
      if (n.user_id === userId) n.read = true;
    });
    localStorage.setItem(KEY_NOTIFICATIONS, JSON.stringify(notifications));
  }
};

// Expose to global scope for local file system run
window.getLocalDateString = getLocalDateString;
window.initMockDB = initMockDB;
window.mockDB = mockDB;

})();
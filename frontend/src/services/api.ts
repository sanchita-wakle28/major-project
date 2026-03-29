// ============================================
// DATABASE-READY API LAYER
// ============================================
// All data access goes through this file.
// Currently uses localStorage. To connect to a real database:
//   1. Set USE_DATABASE = true
//   2. Set DB_API_URL to your API endpoint
//   3. Replace each function body with fetch() calls
// ============================================

import { User, Task } from "../data/generateUsers";
import { FAKE_USERS } from "../data/fakeUsers";

export const parseUserJSONFields = (user: any) => {
  if (!user) return user;
  
  // Parse stringified JSON arrays
  if (typeof user.badges === 'string') user.badges = JSON.parse(user.badges || "[]");
  if (typeof user.tasks === 'string') user.tasks = JSON.parse(user.tasks || "[]");
  if (typeof user.dailyData === 'string') user.dailyData = JSON.parse(user.dailyData || "[]");
  if (typeof user.weeklyData === 'string') user.weeklyData = JSON.parse(user.weeklyData || "[]");
  if (typeof user.streakCalendar === 'string') user.streakCalendar = JSON.parse(user.streakCalendar || "[]");
  if (typeof user.penaltyHistory === 'string') user.penaltyHistory = JSON.parse(user.penaltyHistory || "[]");
  
  // Construct streaks object if missing (from backend fields)
  if (!user.streaks) {
    user.streaks = {
      daily: user.currentStreak || 0,
      study: user.longestStreak || 0,
      tasks: user.completedTasks || 0
    };
  }
  
  // Provide defaults for missing profile fields
  if (!user.avatar) user.avatar = user.name ? user.name[0].toUpperCase() : 'U';
  if (!user.age) user.age = 18;
  if (!user.rollNumber) user.rollNumber = `2024${String(user.id || '000').slice(-3)}`;
  if (!user.level) user.level = 1;
  if (!user.xp) user.xp = 0;
  if (!user.badges) user.badges = [];
  if (!user.tasks) user.tasks = [];
  
  return user;
};

const encodeUserJSONFields = (user: any) => {
  const payload = { ...user };
  if(Array.isArray(payload.badges)) payload.badges = JSON.stringify(payload.badges) as any;
  if(Array.isArray(payload.tasks)) payload.tasks = JSON.stringify(payload.tasks) as any;
  if(Array.isArray(payload.dailyData)) payload.dailyData = JSON.stringify(payload.dailyData) as any;
  if(Array.isArray(payload.weeklyData)) payload.weeklyData = JSON.stringify(payload.weeklyData) as any;
  if(Array.isArray(payload.streakCalendar)) payload.streakCalendar = JSON.stringify(payload.streakCalendar) as any;
  if(Array.isArray(payload.penaltyHistory)) payload.penaltyHistory = JSON.stringify(payload.penaltyHistory) as any;
  return payload;
};

// ============================================
// ⚙️ DATABASE CONFIGURATION
// ============================================
// Set USE_DATABASE to true and provide your API URL to switch from
// localStorage to a real database (MongoDB, Supabase, Firebase, etc.)

const USE_DATABASE = true;
const DB_API_URL = "/api";

// ============================================
// 🔑 SESSION MANAGEMENT (client-side cache)
// ============================================
// These always use localStorage — they cache the current session
// on the client. Even with a DB, the session is stored locally
// for fast access. The DB is the source of truth for user DATA.

export const getSession = (): { user: User | null; token: string | null } => {
  try {
    const storedUser = localStorage.getItem('currentUser');
    const storedToken = localStorage.getItem('authToken');
    if (storedUser && storedToken) {
      return { user: JSON.parse(storedUser), token: storedToken };
    }
  } catch {}
  return { user: null, token: null };
};

export const setSession = (user: User, token: string): void => {
  localStorage.setItem('currentUser', JSON.stringify(user));
  localStorage.setItem('authToken', token);
};

export const updateSessionUser = (user: User): void => {
  localStorage.setItem('currentUser', JSON.stringify(user));
};

export const clearSession = (): void => {
  localStorage.removeItem('currentUser');
  localStorage.removeItem('authToken');
};

// ============================================
// 🔐 AUTHENTICATION
// ============================================

export interface AuthResponse {
  success: boolean;
  user?: User;
  error?: string;
  token?: string;
}

export interface UserAccount {
  id: string;
  email: string;
  username: string;
  createdAt: string;
}

export const loginUser = async (email: string, password: string): Promise<AuthResponse> => {
  if (USE_DATABASE) {
    try {
      const res = await fetch(`${DB_API_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include'
      });
      if (!res.ok) {
        const err = await res.json();
        return { success: false, error: err.error || "Login failed" };
      }
      let userData = await res.json();
      userData = parseUserJSONFields(userData);
      return { success: true, user: userData, token: `db-token-${userData.id}` };
    } catch (error) {
       console.error(error);
       return { success: false, error: "Network error logging in" };
    }
  }

  try {
    const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
    
    const emailLower = email.toLowerCase().trim();
    const user = storedUsers.find((u: any) => 
      u.email && u.email.toLowerCase().trim() === emailLower && u.password === password
    );
    
    if (user) {
      return { success: true, user: user.userData, token: `mock-token-${user.id}` };
    }
    
    const emailExists = storedUsers.some((u: any) => u.email && u.email.toLowerCase().trim() === emailLower);
    if (emailExists) {
      return { success: false, error: "Incorrect password. Please try again." };
    }
    
    return { success: false, error: "No account found with this email. Please sign up first." };
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, error: "Login failed. Please try again." };
  }
};

export const registerUser = async (
  email: string, 
  password: string, 
  username: string
): Promise<AuthResponse> => {
  if (USE_DATABASE) {
    try {
      const payload = encodeUserJSONFields({ email, password, username, name: username, 
        tasks: [], badges: [],
        dailyData: [
          { day: "Mon", hours: 0 }, { day: "Tue", hours: 0 }, { day: "Wed", hours: 0 },
          { day: "Thu", hours: 0 }, { day: "Fri", hours: 0 }, { day: "Sat", hours: 0 },
          { day: "Sun", hours: 0 }
        ],
        weeklyData: [{ week: "W1", hours: 0 }, { week: "W2", hours: 0 }, { week: "W3", hours: 0 }, { week: "W4", hours: 0 }],
        streakCalendar: [{ date: new Date().toISOString().split('T')[0], loggedIn: true, studyCompleted: false }],
        penaltyHistory: [],
        lastLoginDate: new Date().toISOString()
      });
      const res = await fetch(`${DB_API_URL}/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      });
      if (!res.ok) {
        const err = await res.json();
        return { success: false, error: err.error || "Registration failed" };
      }
      let userData = await res.json();
      userData = parseUserJSONFields(userData);
      return { success: true, user: userData, token: `db-token-${userData.id}` };
    } catch (error) {
      console.error(error);
      return { success: false, error: "Network error registering" };
    }
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  
  // Check if email already registered (case-insensitive)
  const emailLower = email.toLowerCase().trim();
  if (storedUsers.find((u: any) => u.email.toLowerCase().trim() === emailLower)) {
    return { success: false, error: "Email already registered" };
  }
  
  // Check if username already taken (case-insensitive)
  const usernameLower = username.toLowerCase().trim();
  if (storedUsers.find((u: any) => u.username.toLowerCase().trim() === usernameLower)) {
    return { success: false, error: "Username already taken. Please choose a different username." };
  }
  
  // Check against demo user usernames
  if (FAKE_USERS.find(u => u.username.toLowerCase() === usernameLower)) {
    return { success: false, error: "This username is reserved. Please choose a different username." };
  }

  const todayStr = new Date().toISOString().split('T')[0];
  
  const newUser: User = {
    id: Date.now(),
    username,
    name: username,
    age: 18,
    rollNumber: `2024${String(storedUsers.length + 1).padStart(3, '0')}`,
    avatar: username[0].toUpperCase(),
    xp: 0,
    level: 1,
    completedTasks: 0,
    pomodoroSessions: 0,
    streaks: { daily: 0, study: 0, tasks: 0 },
    badges: [],
    tasks: [],
    dailyData: [
      { day: "Mon", hours: 0 },
      { day: "Tue", hours: 0 },
      { day: "Wed", hours: 0 },
      { day: "Thu", hours: 0 },
      { day: "Fri", hours: 0 },
      { day: "Sat", hours: 0 },
      { day: "Sun", hours: 0 }
    ],
    weeklyData: [
      { week: "W1", hours: 0 },
      { week: "W2", hours: 0 },
      { week: "W3", hours: 0 },
      { week: "W4", hours: 0 }
    ],
    lastLoginDate: new Date().toISOString(),
    totalStudyMinutes: 0,
    nightOwlSessions: 0,
    earlyBirdSessions: 0,
    consecutiveNightOwlDays: 0,
    consecutiveEarlyBirdDays: 0,
    longestStreak: 0,
    tasksPendingCount: 0,
    penaltyHistory: [],
    streakCalendar: [{ date: todayStr, loggedIn: true, studyCompleted: false }],
    currentStreak: 0
  };

  storedUsers.push({
    id: newUser.id,
    email: emailLower,
    password,
    username,
    userData: newUser,
    createdAt: new Date().toISOString()
  });

  localStorage.setItem('registeredUsers', JSON.stringify(storedUsers));
  
  // Notify same-tab listeners
  window.dispatchEvent(new CustomEvent('registeredUsersUpdated'));
  
  // Verify save
  const verify = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const saved = verify.find((u: any) => u.email === emailLower);
  if (!saved) {
    return { success: false, error: "Failed to save account. Please try again." };
  }
  
  return { success: true, user: newUser, token: `mock-token-${newUser.id}` };
};

// ============================================
// 👤 USER DATA OPERATIONS
// ============================================

export const saveUserData = async (userId: number, userData: Partial<User>): Promise<boolean> => {
  if (USE_DATABASE) {
    try {
      const payload = encodeUserJSONFields(userData);
      const res = await fetch(`${DB_API_URL}/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include'
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const userIndex = storedUsers.findIndex((u: any) => u.userData.id === userId);
  
  if (userIndex !== -1) {
    storedUsers[userIndex].userData = { ...storedUsers[userIndex].userData, ...userData };
    localStorage.setItem('registeredUsers', JSON.stringify(storedUsers));
    return true;
  }
  return false;
};

export const getUserData = async (userId: number): Promise<User | null> => {
  if (USE_DATABASE) {
    try {
      const res = await fetch(`${DB_API_URL}/users/${userId}`);
      if (!res.ok) return null;
      let userData = await res.json();
      return parseUserJSONFields(userData);
    } catch (e) {
      return null;
    }
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const user = storedUsers.find((u: any) => u.userData.id === userId);
  return user?.userData || null;
};

export const getUserAccounts = async (email: string): Promise<UserAccount[]> => {
  if (USE_DATABASE) {
    try {
      const res = await fetch(`${DB_API_URL}/users?email=${email}`);
      if (!res.ok) return [];
      const users = await res.json();
      return users.map(parseUserJSONFields);
    } catch (e) {
      return [];
    }
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  return storedUsers
    .filter((u: any) => u.email === email)
    .map((u: any) => ({
      id: u.id,
      email: u.email,
      username: u.username,
      createdAt: u.createdAt
    }));
};

// ============================================
// 🗑️ ACCOUNT DELETION
// ============================================

export const deleteUserAccount = async (userId: number): Promise<boolean> => {
  if (USE_DATABASE) {
    try {
      const res = await fetch(`${DB_API_URL}/users/${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        clearSession();
        window.dispatchEvent(new CustomEvent('registeredUsersUpdated'));
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const updatedUsers = storedUsers.filter((u: any) => u.userData?.id !== userId);
  localStorage.setItem('registeredUsers', JSON.stringify(updatedUsers));
  
  // Clear session
  clearSession();
  
  // Notify scoreboard to refresh
  window.dispatchEvent(new CustomEvent('registeredUsersUpdated'));
  
  return true;
};

// ============================================
// ⭐ XP & PENALTY OPERATIONS
// ============================================

export const applyXPPenalty = async (
  userId: number, 
  penaltyType: string, 
  amount: number
): Promise<boolean> => {
  if (USE_DATABASE) {
    // TODO: Replace with your API call (should be an atomic operation)
    // const res = await fetch(`${DB_API_URL}/users/${userId}/penalty`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ penaltyType, amount })
    // });
    // return res.ok;
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const userIndex = storedUsers.findIndex((u: any) => u.userData.id === userId);
  
  if (userIndex !== -1) {
    const user = storedUsers[userIndex].userData;
    user.xp = Math.max(0, user.xp - amount);
    user.level = Math.floor(user.xp / 100) + 1;
    user.penaltyHistory = user.penaltyHistory || [];
    user.penaltyHistory.push({
      type: penaltyType,
      amount,
      date: new Date().toISOString()
    });
    localStorage.setItem('registeredUsers', JSON.stringify(storedUsers));
    return true;
  }
  return false;
};

export const awardXP = async (
  userId: number, 
  xpType: string, 
  amount: number
): Promise<boolean> => {
  if (USE_DATABASE) {
    // TODO: Replace with your API call
    // const res = await fetch(`${DB_API_URL}/users/${userId}/xp`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ xpType, amount })
    // });
    // return res.ok;
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const userIndex = storedUsers.findIndex((u: any) => u.userData.id === userId);
  
  if (userIndex !== -1) {
    const user = storedUsers[userIndex].userData;
    user.xp += amount;
    user.level = Math.floor(user.xp / 100) + 1;
    localStorage.setItem('registeredUsers', JSON.stringify(storedUsers));
    return true;
  }
  return false;
};

// ============================================
// 🏅 BADGE OPERATIONS
// ============================================

export const awardBadge = async (userId: number, badgeId: number): Promise<boolean> => {
  if (USE_DATABASE) {
    // TODO: Replace with your API call
    // const res = await fetch(`${DB_API_URL}/users/${userId}/badges`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ badgeId })
    // });
    // return res.ok;
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const userIndex = storedUsers.findIndex((u: any) => u.userData.id === userId);
  
  if (userIndex !== -1) {
    const user = storedUsers[userIndex].userData;
    if (!user.badges.includes(badgeId)) {
      user.badges.push(badgeId);
      localStorage.setItem('registeredUsers', JSON.stringify(storedUsers));
    }
    return true;
  }
  return false;
};

// ============================================
// 🏆 LEADERBOARD
// ============================================

export const getAllRegisteredUsers = (): User[] => {
  if (USE_DATABASE) {
    return []; // For now, sync leaderboard isn't strictly necessary dynamically without await, but would be done globally in AppContext.
  }

  try {
    const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
    return storedUsers
      .map((u: any) => u.userData)
      .filter((u: User) => u && u.id)
      .map((u: User) => ({ ...u, isFakeUser: false }));
  } catch {
    return [];
  }
};

export const getLeaderboard = async (sortBy: string = 'xp'): Promise<User[]> => {
  if (USE_DATABASE) {
     try {
       const res = await fetch(`${DB_API_URL}/users/all`, { credentials: 'include' });
       let users = await res.json();
       users = users.map(parseUserJSONFields);
       switch (sortBy) {
         case 'level': return users.sort((a: User, b: User) => b.level - a.level);
         case 'badges': return users.sort((a: User, b: User) => b.badges.length - a.badges.length);
         case 'xp': return users.sort((a: User, b: User) => b.xp - a.xp);
         case 'mostProgress': return users.sort((a: User, b: User) => b.completedTasks - a.completedTasks);
         case 'leastProgress': return users.sort((a: User, b: User) => a.completedTasks - b.completedTasks);
         default: return users.sort((a: User, b: User) => b.xp - a.xp);
       }
     } catch (e) { return []; }
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const users = storedUsers.map((u: any) => parseUserJSONFields(u.userData));
  
  switch (sortBy) {
    case 'level':
      return users.sort((a: User, b: User) => Number(b.level || 0) - Number(a.level || 0));
    case 'badges':
      return users.sort((a: User, b: User) => (Array.isArray(b.badges) ? b.badges.length : 0) - (Array.isArray(a.badges) ? a.badges.length : 0));
    case 'xp':
      return users.sort((a: User, b: User) => Number(b.xp || 0) - Number(a.xp || 0));
    case 'mostProgress':
      return users.sort((a: User, b: User) => Number(b.completedTasks || 0) - Number(a.completedTasks || 0));
    case 'leastProgress':
      return users.sort((a: User, b: User) => Number(a.completedTasks || 0) - Number(b.completedTasks || 0));
    default:
      return users.sort((a: User, b: User) => Number(b.xp || 0) - Number(a.xp || 0));
  }
};

// ============================================
// 🔄 USER SYNC (used by AuthContext)
// ============================================
// Syncs the current user's data to the registeredUsers store.
// With a DB, this becomes a PATCH call to update the user record.

export const syncUserToStore = (user: User): void => {
  if (USE_DATABASE) {
     const payload = encodeUserJSONFields(user);
     // FIX: Added credentials: 'include' to ensure the session allows the PATCH request
     fetch(`${DB_API_URL}/users/${user.id}`, {
       method: 'PATCH',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify(payload),
       credentials: 'include'
     });
     return;
  }

  const storedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
  const userIndex = storedUsers.findIndex((u: any) => u.userData.id === user.id);
  
  if (userIndex !== -1) {
    storedUsers[userIndex].userData = user;
    localStorage.setItem('registeredUsers', JSON.stringify(storedUsers));
    // Notify leaderboard to refresh
    window.dispatchEvent(new CustomEvent('registeredUsersUpdated'));
  }
};

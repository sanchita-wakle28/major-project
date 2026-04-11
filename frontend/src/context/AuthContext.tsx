import React, { createContext, useState, useContext, ReactNode, useEffect, useRef } from "react";
import { User } from "../data/generateUsers";
import { XP_REWARDS, XP_PENALTIES } from "../data/badges";
import { toast } from "sonner";
import { diffLocalDays, toLocalISODate } from "../lib/dateUtils";
import { getLevelFromXP } from "../lib/xpUtils";
import { getSession, setSession, updateSessionUser, clearSession, syncUserToStore } from "../services/api";

interface AuthContextType {
  isAuthenticated: boolean;
  currentUser: User | null;
  realUser: User | null;
  token: string | null;
  isDemoMode: boolean;
  isLoading: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateCurrentUser: (updates: Partial<User>) => void;
  checkAndApplyPenalties: () => void;
  revalidateStreak: () => void;
  switchToDemoUser: (user: User) => void;
  exitDemoMode: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [realUser, setRealUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log("🚀 Classroom+ XP System v2.1 Activated");
  }, []);

  // Check for existing session on mount
  useEffect(() => {
    const { user: storedUser, token: storedToken } = getSession();
    
    if (storedUser && storedToken) {
      // Migrate old users: ensure proper data structure for graphs and streaks
      const user = migrateUserData(storedUser);
      
      setCurrentUser(user);
      setRealUser(user);
      setToken(storedToken);
      setIsAuthenticated(true);
      
      // Persist migrated data
      updateSessionUser(user);
      syncUserToStore(user);
    }
    setIsLoading(false);
  }, []);

  // Migrate old user data to ensure proper structure
  const migrateUserData = (user: User): User => {
    const todayStr = toLocalISODate(new Date());
    
    // Ensure dailyData has all 7 days
    if (!user.dailyData || user.dailyData.length === 0) {
      user.dailyData = [
        { day: "Mon", hours: 0 },
        { day: "Tue", hours: 0 },
        { day: "Wed", hours: 0 },
        { day: "Thu", hours: 0 },
        { day: "Fri", hours: 0 },
        { day: "Sat", hours: 0 },
        { day: "Sun", hours: 0 }
      ];
    }
    
    // Ensure weeklyData has 4 weeks
    if (!user.weeklyData || user.weeklyData.length === 0) {
      user.weeklyData = [
        { week: "W1", hours: 0 },
        { week: "W2", hours: 0 },
        { week: "W3", hours: 0 },
        { week: "W4", hours: 0 }
      ];
    }
    
    // Ensure streakCalendar exists
    if (!user.streakCalendar) {
      user.streakCalendar = [{ date: todayStr, loggedIn: true, studyCompleted: false }];
    }
    
    // Ensure currentStreak exists
    if (user.currentStreak === undefined) {
      user.currentStreak = 0;
    }
    
    // Ensure longestStreak exists
    if (user.longestStreak === undefined) {
      user.longestStreak = 0;
    }
    
    // Ensure totalStudyMinutes exists
    if (user.totalStudyMinutes === undefined) {
      user.totalStudyMinutes = 0;
    }
    
    // Ensure pomodoroSessions exists
    if (user.pomodoroSessions === undefined) {
      user.pomodoroSessions = 0;
    }
    
    // Ensure completedTasks exists
    if (user.completedTasks === undefined) {
      user.completedTasks = 0;
    }
    
    return user;
  };

  const login = (user: User, authToken: string) => {
    // Apply migration to ensure proper data structure
    let migratedUser = migrateUserData({ ...user });
    
    setCurrentUser(migratedUser);
    setRealUser(migratedUser);
    setToken(authToken);
    setIsAuthenticated(true);
    setIsDemoMode(false);
    
    setSession(migratedUser, authToken);
    syncUserToStore(migratedUser);
    
    // Notify AppContext to refresh leaderboard with latest user data
    window.dispatchEvent(new CustomEvent('registeredUsersUpdated'));
  };
  
  // Guard to prevent penalty check from running multiple times
  const hasCheckedPenalties = useRef(false);
  
  // Check penalties when user state is set (after login or page load)
  useEffect(() => {
    if (currentUser && isAuthenticated && !isDemoMode && !hasCheckedPenalties.current) {
      hasCheckedPenalties.current = true;
      // Only run penalty check if we haven't already today (use local date consistently)
      const todayStr = toLocalISODate(new Date());
      const lastLogin = currentUser.lastLoginDate ? toLocalISODate(new Date(currentUser.lastLoginDate)) : null;
      
      // If lastLogin is null or not today, check for rewards/penalties
      if (!lastLogin || lastLogin !== todayStr) {
        // Use setTimeout to ensure state is fully settled before penalty check
        setTimeout(() => {
          checkAndApplyPenalties();
        }, 100);
      }
    }
    
    // Reset guard on logout
    if (!isAuthenticated) {
      hasCheckedPenalties.current = false;
    }
  }, [isAuthenticated]);

  const switchToDemoUser = (demoUser: User) => {
    if (currentUser && !isDemoMode) {
      setRealUser(currentUser);
    }
    setCurrentUser({ ...demoUser });
    setIsDemoMode(true);
    toast.info(`Viewing ${demoUser.name}'s account (Demo Mode - changes won't save)`);
  };

  const exitDemoMode = () => {
    if (realUser) {
      setCurrentUser(realUser);
      setIsDemoMode(false);
      toast.success('Returned to your account');
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setRealUser(null);
    setToken(null);
    setIsAuthenticated(false);
    setIsDemoMode(false);
    
    clearSession();
  };

  const updateCurrentUser = (updates: Partial<User>) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const updatedUser = { ...prev, ...updates };

      // Only persist changes if not in demo mode
      if (!isDemoMode) {
        updateSessionUser(updatedUser);
        syncUserToStore(updatedUser);
      }

      return updatedUser;
    });
  };

  const checkAndApplyPenalties = () => {
    if (!currentUser) return;
    
    const now = new Date();
    const todayStr = toLocalISODate(now);
    const lastLoginStr = currentUser.lastLoginDate
      ? toLocalISODate(new Date(currentUser.lastLoginDate))
      : todayStr;
    const daysSinceLastLogin = diffLocalDays(lastLoginStr, todayStr);
    
    let totalPenalty = 0;
    const penalties: { type: string; amount: number; date: string }[] = [];
    
    // --- Reset streak if missed a day ---
    let currentStreak = currentUser.currentStreak || 0;
    const streakCalendar = currentUser.streakCalendar || [];
    
    // Check if yesterday had a study session
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toLocalISODate(yesterday);
    const yesterdayEntry = streakCalendar.find(s => s.date === yesterdayStr);
    
    // streaks stores multiple types of streaks
    let updatedStreaks = { ...(currentUser.streaks || { daily: 0, study: 0, tasks: 0 }) };

    // Reset LOGIN streak if more than 1 day since last login
    if (daysSinceLastLogin > 1) {
      currentStreak = 0;
      updatedStreaks.daily = 0;
    }
    
    // Reset STUDY streak if missed studying yesterday
    if (daysSinceLastLogin >= 1 && (!yesterdayEntry || !yesterdayEntry.studyCompleted)) {
      updatedStreaks.study = 0;
    }
    
    // --- Mark today as logged in ---
    const wasLoggedInToday = streakCalendar.find(s => s.date === todayStr)?.loggedIn;
    const updatedStreakCalendar = [...streakCalendar];
    let todayEntryIndex = updatedStreakCalendar.findIndex(s => s.date === todayStr);
    
    if (todayEntryIndex !== -1) {
      updatedStreakCalendar[todayEntryIndex] = { ...updatedStreakCalendar[todayEntryIndex], loggedIn: true };
    } else {
      updatedStreakCalendar.push({ date: todayStr, loggedIn: true, studyCompleted: false });
    }

    // --- Dynamic Streak Recomputation (Ensures Grid and Card always match) ---
    const uniqueLoginDates = Array.from(new Set(
      updatedStreakCalendar
        .filter(s => s.loggedIn)
        .map(s => s.date)
    )).sort((a, b) => b.localeCompare(a)); // Newest first (Today, Yesterday, ...)

    let recomputedStreak = 0;
    // Current streak only counts if logged in today
    if (uniqueLoginDates.length > 0 && uniqueLoginDates[0] === todayStr) {
      recomputedStreak = 1;
      let checkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      for (let i = 1; i < uniqueLoginDates.length; i++) {
        checkDate.setDate(checkDate.getDate() - 1);
        const expectedDate = toLocalISODate(checkDate);
        if (uniqueLoginDates[i] === expectedDate) {
          recomputedStreak++;
        } else {
          break; // Gap found
        }
      }
    }
    
    currentStreak = recomputedStreak;
    updatedStreaks.daily = currentStreak;
    
    // Update longest streak if needed
    const newLongestStreak = Math.max(currentStreak, currentUser.longestStreak || 0);
    
    // === DAILY STARTER REWARDS ===
    let loginRewards = 0;
    const hour = now.getHours();
    
    // Only award login rewards on first login of the day
    if (!wasLoggedInToday) {
      // Base daily login reward
      loginRewards += XP_REWARDS.DAILY_LOGIN;
      toast.success(`🌅 Daily Login! +${XP_REWARDS.DAILY_LOGIN} XP`);
      window.dispatchEvent(new CustomEvent('app-notification', { detail: { text: `Daily Login Bonus: +${XP_REWARDS.DAILY_LOGIN} XP`, type: 'xp' }}));
      
      // Time-based login bonuses
      if (hour >= 6 && hour < 7) {
        loginRewards += XP_REWARDS.DAILY_LOGIN_6AM;
        toast.success(`☀️ Early Bird (6 AM)! +${XP_REWARDS.DAILY_LOGIN_6AM} XP`);
      } else if (hour >= 15 && hour < 16) {
        loginRewards += XP_REWARDS.DAILY_LOGIN_3PM;
        toast.success(`🌤️ Afternoon Login (3 PM)! +${XP_REWARDS.DAILY_LOGIN_3PM} XP`);
      } else if (hour >= 0 && hour < 1) {
        loginRewards += XP_REWARDS.DAILY_LOGIN_12AM;
        toast.success(`🌙 Midnight Login! +${XP_REWARDS.DAILY_LOGIN_12AM} XP`);
      }
      
      // 7-day login streak bonus (repeatable)
      let consecutiveLoginDays = updatedStreaks.daily;
      if (consecutiveLoginDays > 0 && consecutiveLoginDays % 7 === 0) {
        loginRewards += XP_REWARDS.LOGIN_STREAK_7_DAYS;
        toast.success(`🔥 7-Day Login Streak! +${XP_REWARDS.LOGIN_STREAK_7_DAYS} XP`);
      }
    }
    
    // Missed daily login penalty (only if user has XP)
    if (daysSinceLastLogin >= 1 && currentUser.xp > 0) {
      const missedDays = Math.min(daysSinceLastLogin, 7);
      const potentialPenalty = XP_PENALTIES.MISSED_DAILY_LOGIN * missedDays;
      const actualPenalty = Math.min(potentialPenalty, currentUser.xp - totalPenalty);
      if (actualPenalty > 0) {
        totalPenalty += actualPenalty;
        penalties.push({
          type: `Missed ${missedDays} daily login(s)`,
          amount: actualPenalty,
          date: now.toISOString()
        });
        window.dispatchEvent(new CustomEvent('app-notification', { detail: { text: `Penalty: -${actualPenalty} XP for missed logins`, type: 'xp' }}));
      }
    }
    
    // Activity penalties
    if (daysSinceLastLogin >= 7 && currentUser.xp > totalPenalty) {
      const actualPenalty = Math.min(XP_PENALTIES.INACTIVITY_7_DAYS, currentUser.xp - totalPenalty);
      if (actualPenalty > 0) {
        totalPenalty += actualPenalty;
        penalties.push({ type: '7-day inactivity', amount: actualPenalty, date: now.toISOString() });
      }
    } else if (daysSinceLastLogin >= 3 && currentUser.xp > totalPenalty) {
      const actualPenalty = Math.min(XP_PENALTIES.INACTIVITY_3_DAYS, currentUser.xp - totalPenalty);
      if (actualPenalty > 0) {
        totalPenalty += actualPenalty;
        penalties.push({ type: '3-day inactivity', amount: actualPenalty, date: now.toISOString() });
      }
    }
    
    // Incomplete tasks penalty
    const pendingTasks = currentUser.tasks?.filter(t => !t.completed) || [];
    if (pendingTasks.length > 3 && currentUser.xp > totalPenalty) {
      const extraPending = pendingTasks.length - 3;
      const potentialPenalty = XP_PENALTIES.MISSED_SCHEDULED_TASK * extraPending;
      const actualPenalty = Math.min(potentialPenalty, currentUser.xp - totalPenalty);
      if (actualPenalty > 0) {
        totalPenalty += actualPenalty;
        penalties.push({ type: `${extraPending} overdue tasks`, amount: actualPenalty, date: now.toISOString() });
      }
    }
    
    // Apply rewards and penalties
    const newXP = Math.max(0, currentUser.xp + loginRewards - totalPenalty);
    
    updateCurrentUser({
      xp: newXP,
      level: getLevelFromXP(newXP),
      streaks: updatedStreaks,
      currentStreak,
      longestStreak: newLongestStreak,
      streakCalendar: updatedStreakCalendar,
      penaltyHistory: [...(currentUser.penaltyHistory || []), ...penalties],
      lastLoginDate: now.toISOString()
    });
  };

  const revalidateStreak = () => {
    if (!currentUser) return;
    
    const now = new Date();
    const todayStr = toLocalISODate(now);
    const streakCalendar = currentUser.streakCalendar || [];
    
    const uniqueLoginDates = Array.from(new Set(
      streakCalendar.filter(s => s.loggedIn).map(s => s.date)
    )).sort((a, b) => b.localeCompare(a));

    let recomputedStreak = 0;
    if (uniqueLoginDates.length > 0 && uniqueLoginDates[0] === todayStr) {
      recomputedStreak = 1;
      let checkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      for (let i = 1; i < uniqueLoginDates.length; i++) {
        checkDate.setDate(checkDate.getDate() - 1);
        const expected = toLocalISODate(checkDate);
        if (uniqueLoginDates[i] === expected) {
          recomputedStreak++;
        } else {
          break;
        }
      }
    }

    const updatedStreaks = {
      ...(currentUser.streaks || { daily: 0, study: 0, tasks: 0 }),
      daily: recomputedStreak
    };

    updateCurrentUser({
      currentStreak: recomputedStreak,
      streaks: updatedStreaks
    });
    
    toast.success(`Streak re-validated: ${recomputedStreak} days`);
  };

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      currentUser,
      realUser,
      token,
      isDemoMode,
      isLoading,
      login,
      logout,
      updateCurrentUser,
      checkAndApplyPenalties,
      revalidateStreak,
      switchToDemoUser,
      exitDemoMode
    }}>
      {children}
    </AuthContext.Provider>
  );
};


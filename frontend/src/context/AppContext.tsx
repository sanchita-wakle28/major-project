import React, { createContext, useState, useContext, ReactNode, useEffect, useMemo } from "react";
import { User } from "../data/generateUsers";
import { FAKE_USERS } from "../data/fakeUsers";
import { XP_REWARDS, XP_PENALTIES, BADGE_DEFINITIONS } from "../data/badges";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import { getLevelFromXP, getXPForDuration, applyPenalty, isValidSession, TIMER_OPTIONS } from "../lib/xpUtils";
import { toLocalISODate, diffLocalDays } from "../lib/dateUtils";
import { getAllRegisteredUsers, getLeaderboard } from "../services/api";

interface Notification {
  id: number;
  text: string;
  time: string;
  unread: boolean;
}

type SortOption = 'xp' | 'level' | 'badges' | 'mostProgress' | 'leastProgress';

interface AppContextType {
  theme: string;
  palette: string;
  setPalette: (p: string) => void;
  toggleTheme: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  currentPage: string;
  setCurrentPage: (page: string) => void;
  notifications: Notification[];
  time: number;
  setTime: React.Dispatch<React.SetStateAction<number>>;
  running: boolean;
  setRunning: (running: boolean) => void;
  sessionType: string;
  setSessionType: (type: string) => void;
  currentUser: User | undefined;
  users: User[];
  leaderboard: User[];
  showLogin: boolean;
  setShowLogin: (show: boolean) => void;
  currentUserId: number;
  setCurrentUserId: (id: number) => void;
  addTask: (title: string, dueDate?: string, isExam?: boolean) => void;
  deleteTask: (id: number) => void;
  toggleTaskComplete: (id: number) => void;
  completePomodoroSession: (sessionDuration: number, taskTitle: string | null) => void;
  completeTaskByTitle: (taskTitle: string) => void;
  selectedUser: User | null;
  setSelectedUser: (user: User | null) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  activeTaskTitle: string | null;
  setActiveTaskTitle: (title: string | null) => void;
  activeTaskId: number | null;
  setActiveTaskId: (id: number | null) => void;
  activeTaskDuration: number | null;
  setActiveTaskDuration: (duration: number | null) => void;
  completeTaskById: (id: number) => void;
  cancelTimer: () => void;
  checkAndAwardBadges: () => void;
  // Classroom Caching
  classroomCourses: any[];
  classroomAssignments: Record<string, any[]>;
  classroomAnnouncements: Record<string, any[]>;
  isClassroomLoading: boolean;
  syncClassroomData: (force?: boolean) => Promise<void>;
  revisionContext: { courseId: string; courseName: string } | null;
  setRevisionContext: (ctx: { courseId: string; courseName: string } | null) => void;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider = ({ children }: AppProviderProps) => {
  const { currentUser: authUser, updateCurrentUser } = useAuth();
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("theme-mode");
    if (saved) return saved;
    // Default to dark mode for a premium feel
    localStorage.setItem("theme-mode", "dark");
    return "dark";
  });
  const [palette, setPalette] = useState(() => localStorage.getItem("theme-palette") || "bloodmoon");

  useEffect(() => {
    localStorage.setItem("theme-mode", theme);
    document.documentElement.setAttribute("data-mode", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("theme-palette", palette);
    document.documentElement.setAttribute("data-palette", palette);
  }, [palette]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentPage, setCurrentPage] = useState("dashboard");
  const [time, setTime] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionType, setSessionType] = useState("focus");
  const [showLogin, setShowLogin] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('xp');
  const [activeTaskTitle, setActiveTaskTitle] = useState<string | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [activeTaskDuration, setActiveTaskDuration] = useState<number | null>(null);
  const [usersRefreshTrigger, setUsersRefreshTrigger] = useState(0);

  // Classroom Cache State
  const [classroomCourses, setClassroomCourses] = useState<any[]>([]);
  const [classroomAssignments, setClassroomAssignments] = useState<Record<string, any[]>>({});
  const [classroomAnnouncements, setClassroomAnnouncements] = useState<Record<string, any[]>>({});
  const [isClassroomLoading, setIsClassroomLoading] = useState(false);
  const [lastSync, setLastSync] = useState<number>(0);
  const [revisionContext, setRevisionContext] = useState<{ courseId: string; courseName: string } | null>(null);

  const currentUserId = authUser?.id || 0;
  const currentUser = authUser || undefined;

  const [allUsers, setAllUsers] = useState<User[]>([...FAKE_USERS]);

  // Asynchronously fetch all real registered users from MongoDB
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const backendUsers = await getLeaderboard('xp'); // Fetches from DB_API_URL/users/all
        
        const combined = [...FAKE_USERS];
        backendUsers.forEach(realUser => {
          // Don't add duplicates
          if (!combined.find(u => u.id === realUser.id)) {
            combined.push(realUser);
          }
        });
        
        setAllUsers(combined);
      } catch (err) {
        console.error("Failed to fetch scoreboard users from DB", err);
      }
    };
    
    fetchUsers();
  }, [authUser, usersRefreshTrigger]); // Re-fetch from DB whenever an event (like Registration) triggers

  // Listen for storage changes (multi-tab sync) and same-tab registration events
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'registeredUsers') {
        setUsersRefreshTrigger(prev => prev + 1);
      }
    };
    const handleSameTabUpdate = () => {
      setUsersRefreshTrigger(prev => prev + 1);
    };
    
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('registeredUsersUpdated', handleSameTabUpdate);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('registeredUsersUpdated', handleSameTabUpdate);
    };
  }, []);

  // Refresh users list periodically and on auth changes
  useEffect(() => {
    setUsersRefreshTrigger(prev => prev + 1);
  }, [authUser]);

  const notifications: Notification[] = []; // Strip out the dummy "You earned 50 XP!" hard-coded message

  const toggleTheme = () => setTheme(prev => prev === "light" ? "dark" : "light");

  // Check for time-based login bonuses (6am, 3pm, 12am)
  const checkTimeBasedBonus = (): { bonusXP: number; type: string } => {
    const hour = new Date().getHours();
    
    if (hour >= 6 && hour < 7) {
      return { bonusXP: XP_REWARDS.DAILY_LOGIN_6AM, type: 'Early Login (6 AM) 🌅' };
    } else if (hour >= 15 && hour < 16) {
      return { bonusXP: XP_REWARDS.DAILY_LOGIN_3PM, type: 'Afternoon Login (3 PM) ☀️' };
    } else if (hour >= 0 && hour < 1) {
      return { bonusXP: XP_REWARDS.DAILY_LOGIN_12AM, type: 'Midnight Login 🌙' };
    }
    
    return { bonusXP: 0, type: '' };
  };

  const addTask = (title: string, dueDate?: string, isExam?: boolean) => {
    if (!currentUser) return;
    
    const newTask = { id: Date.now(), title, completed: false, verified: false, dueDate, isExam };
    const updatedTasks = [...currentUser.tasks, newTask];
    
    updateCurrentUser({ 
      tasks: updatedTasks
    });
    
    toast.success(isExam ? "Exam/Deadline created! ⏳" : "Task created!");
  };

  const deleteTask = (id: number) => {
    if (!currentUser) return;
    
    const updatedTasks = currentUser.tasks.filter(t => t.id !== id);
    updateCurrentUser({ tasks: updatedTasks });
  };

  const toggleTaskComplete = (id: number) => {
    if (!currentUser) return;
    
    const updatedTasks = currentUser.tasks.map(t => {
      if (t.id === id) {
        // Only allow manual toggle of the "completed" UI status
        // WE NEVER touch completedTasks or XP here to prevent cheating
        return { ...t, completed: !t.completed };
      }
      return t;
    });

    updateCurrentUser({
      tasks: updatedTasks
    });
    
    // Minimal notification for simple check-off
    const task = currentUser.tasks.find(t => t.id === id);
    if (task && !task.completed) {
      toast.info("Task marked as done (personal organization)");
    }
  };

  const completePomodoroSession = (sessionDuration: number, taskTitle: string | null) => {
    if (!currentUser) return;
    
    // Validate session - must match one of the timer options and be linked to a task
    if (!isValidSession(sessionDuration, taskTitle)) {
      return; // Invalid session, no XP/stats
    }
    
    const now = new Date();
    const todayStr = toLocalISODate(now);
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    
    const newSessions = currentUser.pomodoroSessions + 1;
    
    // XP = 1 per minute for valid sessions (20-120 min)
    const baseXP = getXPForDuration(sessionDuration);
    
    // Deep Worker Bonus: +50 XP for sessions ≥45 minutes
    const deepWorkBonus = sessionDuration >= 45 ? XP_REWARDS.DEEP_WORK_BONUS : 0;
    
    let bonusXP = deepWorkBonus;
    const newBadges = [...currentUser.badges];
    
    // --- Update Streak Calendar ---
    const streakCalendar = [...(currentUser.streakCalendar || [])];
    const todayEntry = streakCalendar.find(s => s.date === todayStr);
    
    if (todayEntry) {
      todayEntry.studyCompleted = true;
      todayEntry.loggedIn = true;
      todayEntry.sessionsDone = (todayEntry.sessionsDone || 0) + 1;
    } else {
      streakCalendar.push({ date: todayStr, loggedIn: true, studyCompleted: true, sessionsDone: 1 });
    }
    
    // --- Calculate Current Streak (consecutive study days ending today) ---
    let currentStreak = 0;
    const sortedDates = streakCalendar
      .filter(s => s.studyCompleted)
      .map(s => s.date)
      .sort((a, b) => b.localeCompare(a)); // Descending
    
    if (sortedDates.length > 0 && sortedDates[0] === todayStr) {
      currentStreak = 1;
      let checkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      for (let i = 1; i < sortedDates.length; i++) {
        checkDate.setDate(checkDate.getDate() - 1);
        const expectedDate = toLocalISODate(checkDate);
        
        if (sortedDates[i] === expectedDate) {
          currentStreak++;
        } else {
          break;
        }
      }
    }
    
    // --- Update Longest Streak ---
    const longestStreak = Math.max(currentUser.longestStreak || 0, currentStreak);
    
    // --- Consistency King: Streak XP Bonuses (one-time per milestone) ---
    const previousStreak = currentUser.currentStreak || 0;
    
    // Check if user just hit a milestone (first time reaching it)
    if (currentStreak >= 7 && previousStreak < 7) {
      bonusXP += XP_REWARDS.STREAK_BONUS_7;
      toast.success(`🔥 7-Day Streak Bonus! +${XP_REWARDS.STREAK_BONUS_7} XP`);
    }
    if (currentStreak >= 30 && previousStreak < 30) {
      bonusXP += XP_REWARDS.STREAK_BONUS_30;
      toast.success(`👑 30-Day Streak Bonus! +${XP_REWARDS.STREAK_BONUS_30} XP`);
    }
    if (currentStreak >= 100 && previousStreak < 100) {
      bonusXP += XP_REWARDS.STREAK_BONUS_100;
      toast.success(`🏆 100-Day Streak Bonus! +${XP_REWARDS.STREAK_BONUS_100} XP`);
    }
    
    // Calculate total XP after all bonuses
    const totalXP = baseXP + bonusXP;
    const newXP = currentUser.xp + totalXP;
    const newLevel = getLevelFromXP(newXP);
    
    // Show deep work bonus notification
    if (deepWorkBonus > 0) {
      toast.success(`💪 Deep Work Bonus! +${deepWorkBonus} XP`);
    }
    
    // --- Update Daily Data (hours for today) ---
    const sessionHours = sessionDuration / 60;
    let dailyData = [...(currentUser.dailyData || [])];
    const todayDayName = dayNames[dayOfWeek];
    
    // Ensure dailyData has all 7 days
    if (dailyData.length === 0 || dailyData.length < 7) {
      dailyData = [
        { day: "Mon", hours: 0 },
        { day: "Tue", hours: 0 },
        { day: "Wed", hours: 0 },
        { day: "Thu", hours: 0 },
        { day: "Fri", hours: 0 },
        { day: "Sat", hours: 0 },
        { day: "Sun", hours: 0 }
      ];
    }
    
    const dailyIdx = dailyData.findIndex(d => d.day === todayDayName);
    if (dailyIdx !== -1) {
      dailyData[dailyIdx] = { ...dailyData[dailyIdx], hours: dailyData[dailyIdx].hours + sessionHours };
    }
    
    // --- Update Weekly Data (current week) ---
    const weekOfMonth = Math.ceil((now.getDate()) / 7);
    const weekLabel = `W${weekOfMonth}`;
    let weeklyData = [...(currentUser.weeklyData || [])];
    
    // Ensure weeklyData has 4 weeks
    if (weeklyData.length === 0 || weeklyData.length < 4) {
      weeklyData = [
        { week: "W1", hours: 0 },
        { week: "W2", hours: 0 },
        { week: "W3", hours: 0 },
        { week: "W4", hours: 0 }
      ];
    }
    
    const weeklyIdx = weeklyData.findIndex(w => w.week === weekLabel);
    if (weeklyIdx !== -1) {
      weeklyData[weeklyIdx] = { ...weeklyData[weeklyIdx], hours: weeklyData[weeklyIdx].hours + sessionHours };
    } else {
      // Update first available week slot or add hours to last week
      weeklyData[weeklyData.length - 1].hours += sessionHours;
    }
    
    // Track time-based sessions
    const hour = now.getHours();
    let nightOwlSessions = currentUser.nightOwlSessions || 0;
    let earlyBirdSessions = currentUser.earlyBirdSessions || 0;
    let consecutiveNightOwlDays = currentUser.consecutiveNightOwlDays || 0;
    let consecutiveEarlyBirdDays = currentUser.consecutiveEarlyBirdDays || 0;
    
    if (hour >= 3 && hour < 4) {
      nightOwlSessions++;
      consecutiveNightOwlDays++;
      
      if (consecutiveNightOwlDays >= 5 && !newBadges.includes(11)) {
        newBadges.push(11);
        toast.success('🦉 Night Owl Badge Unlocked!');
      }
    }
    
    if (hour >= 6 && hour < 7) {
      earlyBirdSessions++;
      consecutiveEarlyBirdDays++;
      
      if (consecutiveEarlyBirdDays >= 5 && !newBadges.includes(12)) {
        newBadges.push(12);
        toast.success('🌅 Early Bird Badge Unlocked!');
      }
    }
    
    if (newBadges.includes(11) && newBadges.includes(12) && !newBadges.includes(16)) {
      newBadges.push(16);
      toast.success('⚔️ Paradox Keeper Badge Unlocked! The impossible achieved!');
    }

    // --- Inline Badge Checks (so they apply immediately) ---
    const totalStudyHours = ((currentUser.totalStudyMinutes || 0) + sessionDuration) / 60;
    
    // Badge 1: Hot Streak - 7-day streak
    if (currentStreak >= 7 && !newBadges.includes(1)) {
      newBadges.push(1);
      toast.success('🔥 Hot Streak Badge Unlocked! 7-day streak!');
    }
    
    // Badge 7: Diamond Focus - 50 focus sessions
    if (newSessions >= 50 && !newBadges.includes(7)) {
      newBadges.push(7);
      toast.success('💎 Diamond Focus Badge Unlocked! 50 sessions!');
    }
    
    // Badge 3: Time Master - 100 focus sessions
    if (newSessions >= 100 && !newBadges.includes(3)) {
      newBadges.push(3);
      toast.success('⏰ Time Master Badge Unlocked! 100 sessions!');
    }
    
    // Badge 28: Eagle Eye - 200 focus sessions
    if (newSessions >= 200 && !newBadges.includes(28)) {
      newBadges.push(28);
      toast.success('🦅 Eagle Eye Badge Unlocked! 200 sessions!');
    }
    
    // Badge 9: Progress Pro - 500 XP
    if (newXP >= 500 && !newBadges.includes(9)) {
      newBadges.push(9);
      toast.success('📈 Progress Pro Badge Unlocked! 500 XP!');
    }
    
    // Badge 6: Rising Star - Level 10
    if (newLevel >= 10 && !newBadges.includes(6)) {
      newBadges.push(6);
      toast.success('🌟 Rising Star Badge Unlocked! Level 10!');
    }
    
    // Badge 10: Scholar - 100 hours study time
    if (totalStudyHours >= 100 && !newBadges.includes(10)) {
      newBadges.push(10);
      toast.success('🎓 Scholar Badge Unlocked! 100 hours of study!');
    }
    
    // Badge 26: Ice King - 100-day streak
    if (currentStreak >= 100 && !newBadges.includes(26)) {
      newBadges.push(26);
      toast.success('🧊 Ice King Badge Unlocked! 100-day streak!');
    }
    
    // Badge 21: Eternal Grinder - 365-day streak
    if (currentStreak >= 365 && !newBadges.includes(21)) {
      newBadges.push(21);
      toast.success('⏳ Eternal Grinder Badge Unlocked! 365-day streak!');
    }
    
    // Badge 23: Monument - 500 hours study time
    if (totalStudyHours >= 500 && !newBadges.includes(23)) {
      newBadges.push(23);
      toast.success('🗿 Monument Badge Unlocked! 500 hours!');
    }

    updateCurrentUser({
      pomodoroSessions: newSessions,
      xp: newXP,
      level: newLevel,
      badges: newBadges,
      totalStudyMinutes: (currentUser.totalStudyMinutes || 0) + sessionDuration,
      nightOwlSessions,
      earlyBirdSessions,
      consecutiveNightOwlDays,
      consecutiveEarlyBirdDays,
      streakCalendar,
      currentStreak,
      longestStreak,
      dailyData,
      weeklyData
    });
  };

  // Mark a task as complete by its specific ID (more precise than title)
  const completeTaskById = (id: number) => {
    if (!currentUser) return;
    
    const task = currentUser.tasks.find(t => t.id === id && !t.completed);
    if (!task) return; 
    
    const updatedTasks = currentUser.tasks.map(t =>
      t.id === id ? { ...t, completed: true, verified: true } : t
    );
    
    const newCompletedTasks = (currentUser.completedTasks || 0) + 1;
    const newBadges = [...currentUser.badges];
    
    // Check task-based badges
    if (newCompletedTasks >= 50 && !newBadges.includes(2)) {
      newBadges.push(2);
      toast.success('📚 Bookworm Badge Unlocked! 50 tasks completed!');
    }
    if (newCompletedTasks >= 100 && !newBadges.includes(4)) {
      newBadges.push(4);
      toast.success('🎯 Goal Crusher Badge Unlocked! 100 tasks!');
    }
    
    updateCurrentUser({ 
      tasks: updatedTasks,
      completedTasks: newCompletedTasks,
      badges: newBadges
    });
  };

  // Cancel timer immediately (used when switching accounts/logout)
  const cancelTimer = () => {
    setRunning(false);
    setTime(25 * 60);
    setActiveTaskTitle(null);
    setActiveTaskId(null);
    setActiveTaskDuration(null);
  };

  // Check and award badges based on current user state
  const checkAndAwardBadges = () => {
    if (!currentUser) return;
    
    const newBadges = [...currentUser.badges];
    const streakCalendar = currentUser.streakCalendar || [];
    const totalStudyDays = streakCalendar.filter(s => s.studyCompleted).length;
    const totalStudyHours = (currentUser.totalStudyMinutes || 0) / 60;
    
    // Badge 1: Hot Streak - 7-day streak
    if ((currentUser.currentStreak || 0) >= 7 && !newBadges.includes(1)) {
      newBadges.push(1);
      toast.success('🔥 Hot Streak Badge Unlocked! 7-day streak!');
    }
    
    // Badge 2: Bookworm - 50 tasks
    if ((currentUser.completedTasks || 0) >= 50 && !newBadges.includes(2)) {
      newBadges.push(2);
      toast.success('📚 Bookworm Badge Unlocked! 50 tasks completed!');
    }
    
    // Badge 3: Time Master - 100 focus sessions
    if ((currentUser.pomodoroSessions || 0) >= 100 && !newBadges.includes(3)) {
      newBadges.push(3);
      toast.success('⏰ Time Master Badge Unlocked! 100 sessions!');
    }
    
    // Badge 4: Goal Crusher - 100 tasks
    if ((currentUser.completedTasks || 0) >= 100 && !newBadges.includes(4)) {
      newBadges.push(4);
      toast.success('🎯 Goal Crusher Badge Unlocked! 100 tasks!');
    }
    
    // Badge 6: Rising Star - Level 10
    if ((currentUser.level || 1) >= 10 && !newBadges.includes(6)) {
      newBadges.push(6);
      toast.success('🌟 Rising Star Badge Unlocked! Level 10!');
    }
    
    // Badge 7: Diamond Focus - 50 focus sessions
    if ((currentUser.pomodoroSessions || 0) >= 50 && !newBadges.includes(7)) {
      newBadges.push(7);
      toast.success('💎 Diamond Focus Badge Unlocked! 50 sessions!');
    }
    
    // Badge 9: Progress Pro - 500 XP
    if ((currentUser.xp || 0) >= 500 && !newBadges.includes(9)) {
      newBadges.push(9);
      toast.success('📈 Progress Pro Badge Unlocked! 500 XP!');
    }
    
    // Badge 10: Scholar - 100 hours study time
    if (totalStudyHours >= 100 && !newBadges.includes(10)) {
      newBadges.push(10);
      toast.success('🎓 Scholar Badge Unlocked! 100 hours of study!');
    }
    
    // Badge 21: Eternal Grinder - 365-day streak
    if ((currentUser.currentStreak || 0) >= 365 && !newBadges.includes(21)) {
      newBadges.push(21);
      toast.success('⏳ Eternal Grinder Badge Unlocked! 365-day streak!');
    }
    
    // Badge 22: Infinite Loop - Level 100
    if ((currentUser.level || 1) >= 100 && !newBadges.includes(22)) {
      newBadges.push(22);
      toast.success('🌀 Infinite Loop Badge Unlocked! Level 100!');
    }
    
    // Badge 23: Monument - 500 hours study time
    if (totalStudyHours >= 500 && !newBadges.includes(23)) {
      newBadges.push(23);
      toast.success('🗿 Monument Badge Unlocked! 500 hours!');
    }
    
    // Badge 26: Ice King - 100-day streak
    if ((currentUser.currentStreak || 0) >= 100 && !newBadges.includes(26)) {
      newBadges.push(26);
      toast.success('🧊 Ice King Badge Unlocked! 100-day streak!');
    }
    
    // Badge 28: Eagle Eye - 200 focus sessions
    if ((currentUser.pomodoroSessions || 0) >= 200 && !newBadges.includes(28)) {
      newBadges.push(28);
      toast.success('🦅 Eagle Eye Badge Unlocked! 200 sessions!');
    }
    
    // Only update if new badges were awarded
    if (newBadges.length > currentUser.badges.length) {
      updateCurrentUser({ badges: newBadges });
    }
  };

  // Sort leaderboard
  const getSortedLeaderboard = (): User[] => {
    const sorted = [...allUsers];
    
    switch (sortBy) {
      case 'level':
        return sorted.sort((a, b) => {
          const levelA = getLevelFromXP(a.xp);
          const levelB = getLevelFromXP(b.xp);
          if (levelB !== levelA) return levelB - levelA;
          return b.xp - a.xp; // tiebreaker: more XP wins
        });
      case 'badges':
        return sorted.sort((a, b) => {
          if (b.badges.length !== a.badges.length) return b.badges.length - a.badges.length;
          return b.xp - a.xp; // tiebreaker: more XP wins
        });
      case 'xp':
        return sorted.sort((a, b) => b.xp - a.xp);
      case 'mostProgress':
        return sorted.sort((a, b) => {
          const pb = Number(b.completedTasks || 0);
          const pa = Number(a.completedTasks || 0);
          if (pa !== pb) return pb - pa;
          return Number(b.xp || 0) - Number(a.xp || 0);
        });
      case 'leastProgress':
        return sorted.sort((a, b) => {
          const pb = Number(b.completedTasks || 0);
          const pa = Number(a.completedTasks || 0);
          if (pa !== pb) return pa - pb;
          return Number(a.xp || 0) - Number(b.xp || 0);
        });
      default:
        return sorted.sort((a, b) => b.xp - a.xp);
    }
  };

  const leaderboard = getSortedLeaderboard();

  // Classroom Sync Logic
  const syncClassroomData = async (force: boolean = false) => {
    // Cache for 5 minutes unless forced
    const now = Date.now();
    if (!force && classroomCourses.length > 0 && (now - lastSync < 5 * 60 * 1000)) {
      return;
    }

    setIsClassroomLoading(true);
    try {
      const { fetchCourses, fetchAssignments, fetchAnnouncements } = await import("../services/backendApi");
      const courses = await fetchCourses();
      if (courses && Array.isArray(courses)) {
        setClassroomCourses(courses);
        
        const assignmentsMap: Record<string, any[]> = {};
        const announcementsMap: Record<string, any[]> = {};

        // Fetch everything in parallel
        await Promise.all(courses.map(async (c: any) => {
          try {
            const [assign, ann] = await Promise.all([
              fetchAssignments(c.id).catch(() => []),
              fetchAnnouncements(c.id).catch(() => [])
            ]);
            assignmentsMap[c.id] = assign;
            announcementsMap[c.id] = ann;
          } catch (e) {
            console.error(`Failed to sync course ${c.id}`, e);
          }
        }));

        setClassroomAssignments(assignmentsMap);
        setClassroomAnnouncements(announcementsMap);
        setLastSync(now);
      }
    } catch (err) {
      console.error("Global Classroom Sync Failed", err);
    } finally {
      setIsClassroomLoading(false);
    }
  };

  return (
    <AppContext.Provider value={{
      theme,
      palette,
      setPalette,
      toggleTheme,
      sidebarOpen,
      setSidebarOpen,
      currentPage,
      setCurrentPage,
      notifications,
      time,
      setTime,
      running,
      setRunning,
      sessionType,
      setSessionType,
      currentUser,
      users: allUsers,
      leaderboard,
      showLogin,
      setShowLogin,
      currentUserId,
      setCurrentUserId: () => {},
      addTask,
      deleteTask,
      toggleTaskComplete,
      completePomodoroSession,
      completeTaskByTitle: () => {}, // Deprecated but kept for type safety if needed briefly
      completeTaskById,
      selectedUser,
      setSelectedUser,
      sortBy,
      setSortBy,
      activeTaskTitle,
      setActiveTaskTitle,
      activeTaskId,
      setActiveTaskId,
      activeTaskDuration,
      setActiveTaskDuration,
      cancelTimer,
      checkAndAwardBadges,
      classroomCourses,
      classroomAssignments,
      classroomAnnouncements,
      isClassroomLoading,
      syncClassroomData,
      revisionContext,
      setRevisionContext
    }}>
      {children}
    </AppContext.Provider>
  );
};
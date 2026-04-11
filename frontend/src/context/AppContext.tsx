import React, { createContext, useState, useContext, ReactNode, useEffect, useMemo, useRef } from "react";
import { User } from "../data/generateUsers";
import { FAKE_USERS } from "../data/fakeUsers";
import { XP_REWARDS, XP_PENALTIES, BADGE_DEFINITIONS } from "../data/badges";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import { getLevelFromXP, getXPForDuration, applyPenalty, isValidSession, TIMER_OPTIONS } from "../lib/xpUtils";
import { toLocalISODate, diffLocalDays, getAcademicYearBounds } from "../lib/dateUtils";
import { getAllRegisteredUsers, getLeaderboard } from "../services/api";

interface Notification {
  id: number;
  text: string;
  time: string;
  unread: boolean;
  type?: 'xp' | 'classroom' | 'message' | 'reply';
  timestamp: number;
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
  addNotification: (text: string, type?: 'xp' | 'classroom' | 'message' | 'reply') => void;
  markNotificationAsRead: (id: number) => void;
  clearNotifications: () => void;
  // Background Quiz State
  backgroundQuizStatus: {
    isGenerating: boolean;
    progress: number;
    status: string;
    courseName?: string;
    result?: any[];
  };
  setBackgroundQuizStatus: (status: any) => void;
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
  pinnedCourseIds: string[];
  togglePinnedCourse: (id: string) => void;
  activeClassroomCourses: any[];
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
  const [backgroundQuizStatus, setBackgroundQuizStatus] = useState({
    isGenerating: false,
    progress: 0,
    status: "",
    courseName: "",
    result: undefined
  });
  const [revisionContext, setRevisionContext] = useState<{ courseId: string; courseName: string } | null>(null);
  const [pinnedCourseIds, setPinnedCourseIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("pinned-courses") || "[]");
    } catch { return []; }
  });

  const togglePinnedCourse = (id: string) => {
    setPinnedCourseIds(prev => {
      const next = prev.includes(id) ? prev.filter(cid => cid !== id) : [...prev, id];
      localStorage.setItem("pinned-courses", JSON.stringify(next));
      return next;
    });
  };

  const { startDate, endDate } = getAcademicYearBounds();

  const activeClassroomCourses = useMemo(() => {
    return classroomCourses.filter(course => {
      const isPinned = pinnedCourseIds.includes(course.id);
      if (isPinned) return true;
      if (!course.creationTime) return true;
      const created = new Date(course.creationTime);
      return created >= startDate && created <= endDate;
    });
  }, [classroomCourses, pinnedCourseIds, startDate, endDate]);

  const currentUserId = authUser?.id || 0;
  const currentUser = authUser || undefined;

  const [allUsers, setAllUsers] = useState<User[]>([...FAKE_USERS]);

  const leaderboard = useMemo(() => {
    return [...allUsers].sort((a, b) => {
      if (sortBy === 'xp') return (b.xp || 0) - (a.xp || 0);
      if (sortBy === 'level') return (b.level || 1) - (a.level || 1);
      if (sortBy === 'badges') return (b.badges?.length || 0) - (a.badges?.length || 0);
      return (b.xp || 0) - (a.xp || 0);
    });
  }, [allUsers, sortBy]);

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

  const [notifications, setNotifications] = useState<Notification[]>(() => {
    const saved = localStorage.getItem("user-notifications");
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      // Prune notifications older than 7 days
      const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      return parsed.filter((n: Notification) => n.timestamp > oneWeekAgo);
    } catch {
      return [];
    }
  });
  
  useEffect(() => {
    localStorage.setItem("user-notifications", JSON.stringify(notifications));
  }, [notifications]);

  const lastSoundTime = useRef<number>(0);
  const playNotificationSound = () => {
    try {
      // Prevent static-ish noise by debouncing rapid notification sounds
      const now = Date.now();
      if (now - lastSoundTime.current < 500) return;
      lastSoundTime.current = now;

      // Sophisticated subtle ting sound
      const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3");
      audio.volume = 0.3; // Reverted to 0.3 to prevent clipping/distortion
      audio.play().catch(e => console.log("Audio play blocked", e));
    } catch (e) {
      console.error("Failed to play notification sound", e);
    }
  };

  const addNotification = (text: string, type?: 'xp' | 'classroom' | 'message' | 'reply') => {
    const newNotif: Notification = {
      id: Date.now(),
      text,
      time: 'Just now',
      unread: true,
      type,
      timestamp: Date.now()
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 50)); // Keep last 50
    playNotificationSound();
  };

  const markNotificationAsRead = (id: number) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, unread: false } : n));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  useEffect(() => {
    const handleNotificationEvent = (e: any) => {
      if (e.detail && e.detail.text) {
        addNotification(e.detail.text, e.detail.type);
      }
    };
    window.addEventListener('app-notification' as any, handleNotificationEvent);
    return () => window.removeEventListener('app-notification' as any, handleNotificationEvent);
  }, [addNotification]);

  // --- Background Polling for Messages & Forum Replies ---
  const lastProcessedMessageIds = useRef<Set<string>>(new Set());
  const lastProcessedTopicReplies = useRef<Map<string, number>>(new Map());
  const isInitialPoll = useRef<boolean>(true);

  useEffect(() => {
    if (!currentUser) {
      isInitialPoll.current = true;
      return;
    }

    const pollNotifications = async () => {
      try {
        const { fetchRecentMessages, fetchMyTopics } = await import("../services/backendApi");
        
        // 1. Poll Messages
        const messages = await fetchRecentMessages();
        if (Array.isArray(messages)) {
          let newFound = false;
          messages.forEach((msg: any) => {
            if (!lastProcessedMessageIds.current.has(msg.id)) {
              lastProcessedMessageIds.current.add(msg.id);
              // Only notify if NOT the very first poll since load/login
              if (!isInitialPoll.current) {
                addNotification(`New message from ${msg.senderEmail}`, 'message');
                newFound = true;
              }
            }
          });
        }

        // 2. Poll Forum Replies
        const topics = await fetchMyTopics();
        if (Array.isArray(topics)) {
          topics.forEach((topic: any) => {
            const replyCount = Array.isArray(topic.replies) ? topic.replies.length : 0;
            const lastCount = lastProcessedTopicReplies.current.get(topic.id);
            
            if (!isInitialPoll.current && lastCount !== undefined && replyCount > lastCount) {
              addNotification(`New reply on your topic: ${topic.title}`, 'reply');
            }
            lastProcessedTopicReplies.current.set(topic.id, replyCount);
          });
        }

        // After first successful run, we allow future notifications
        isInitialPoll.current = false;
      } catch (err) {
        console.error("Polling failed", err);
      }
    };

    // Run every 60 seconds
    const interval = setInterval(pollNotifications, 60000);
    pollNotifications(); // Run immediately on mount

    return () => clearInterval(interval);
  }, [currentUser]); // Re-run when user changes

  const toggleTheme = () => setTheme(prev => prev === "light" ? "dark" : "light");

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
        return { ...t, completed: !t.completed };
      }
      return t;
    });

    updateCurrentUser({
      tasks: updatedTasks
    });
    
    const task = currentUser.tasks.find(t => t.id === id);
    if (task && !task.completed) {
      toast.info("Task marked as done (personal organization)");
    }
  };

  const completePomodoroSession = (sessionDuration: number, taskTitle: string | null) => {
    if (!currentUser) return;
    
    if (!isValidSession(sessionDuration, taskTitle)) {
      return;
    }
    
    const now = new Date();
    const todayStr = toLocalISODate(now);
    const dayOfWeek = now.getDay(); 
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    
    const newSessions = currentUser.pomodoroSessions + 1;
    const baseXP = getXPForDuration(sessionDuration);
    const deepWorkBonus = sessionDuration >= 45 ? XP_REWARDS.DEEP_WORK_BONUS : 0;
    
    let bonusXP = deepWorkBonus;
    const newBadges = [...currentUser.badges];
    
    const streakCalendar = [...(currentUser.streakCalendar || [])];
    const todayEntry = streakCalendar.find(s => s.date === todayStr);
    
    if (todayEntry) {
      todayEntry.studyCompleted = true;
      todayEntry.loggedIn = true;
      todayEntry.sessionsDone = (todayEntry.sessionsDone || 0) + 1;
    } else {
      streakCalendar.push({ date: todayStr, loggedIn: true, studyCompleted: true, sessionsDone: 1 });
    }
    
    let studyStreak = 0;
    const sortedDates = streakCalendar
      .filter(s => s.studyCompleted)
      .map(s => s.date)
      .sort((a, b) => b.localeCompare(a));
    
    if (sortedDates.length > 0 && sortedDates[0] === todayStr) {
      studyStreak = 1;
      let checkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      for (let i = 1; i < sortedDates.length; i++) {
        checkDate.setDate(checkDate.getDate() - 1);
        const expectedDate = toLocalISODate(checkDate);
        if (sortedDates[i] === expectedDate) {
          studyStreak++;
        } else {
          break;
        }
      }
    }
    
    const longestStreak = Math.max(currentUser.longestStreak || 0, currentUser.currentStreak || 0, studyStreak);
    const previousStudyStreak = currentUser.streaks?.study || 0;
    
    if (studyStreak >= 7 && previousStudyStreak < 7) {
      bonusXP += XP_REWARDS.STREAK_BONUS_7;
      toast.success(`🔥 7-Day Study Streak! +${XP_REWARDS.STREAK_BONUS_7} XP`);
    }
    if (studyStreak >= 30 && previousStudyStreak < 30) {
      bonusXP += XP_REWARDS.STREAK_BONUS_30;
      toast.success(`👑 30-Day Study Streak! +${XP_REWARDS.STREAK_BONUS_30} XP`);
    }
    
    const totalXP = baseXP + bonusXP;
    const newXP = currentUser.xp + totalXP;
    const newLevel = getLevelFromXP(newXP);
    
    addNotification(`You earned ${totalXP} XP!`, 'xp');
    if (deepWorkBonus > 0) toast.success(`💪 Deep Work Bonus! +${deepWorkBonus} XP`);
    
    const sessionHours = sessionDuration / 60;
    let dailyData = [...(currentUser.dailyData || [])];
    const todayDayName = dayNames[dayOfWeek];
    
    if (dailyData.length === 0 || dailyData.length < 7) {
      dailyData = [
        { day: "Mon", hours: 0 }, { day: "Tue", hours: 0 }, { day: "Wed", hours: 0 },
        { day: "Thu", hours: 0 }, { day: "Fri", hours: 0 }, { day: "Sat", hours: 0 },
        { day: "Sun", hours: 0 }
      ];
    }
    
    const dailyIdx = dailyData.findIndex(d => d.day === todayDayName);
    if (dailyIdx !== -1) {
      dailyData[dailyIdx] = { ...dailyData[dailyIdx], hours: dailyData[dailyIdx].hours + sessionHours };
    }
    
    const weekOfMonth = Math.ceil((now.getDate()) / 7);
    const weekLabel = `W${weekOfMonth}`;
    let weeklyData = [...(currentUser.weeklyData || [])];
    
    if (weeklyData.length === 0 || weeklyData.length < 4) {
      weeklyData = [
        { week: "W1", hours: 0 }, { week: "W2", hours: 0 }, { week: "W3", hours: 0 }, { week: "W4", hours: 0 }
      ];
    }
    
    const weeklyIdx = weeklyData.findIndex(w => w.week === weekLabel);
    if (weeklyIdx !== -1) {
      weeklyData[weeklyIdx] = { ...weeklyData[weeklyIdx], hours: weeklyData[weeklyIdx].hours + sessionHours };
    } else {
      weeklyData[weeklyData.length - 1].hours += sessionHours;
    }
    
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
      toast.success('⚔️ Paradox Keeper Badge Unlocked!');
    }

    if (studyStreak >= 7 && !newBadges.includes(1)) {
      newBadges.push(1);
      toast.success('🔥 Hot Streak Badge Unlocked!');
    }
    if (newSessions >= 50 && !newBadges.includes(7)) {
      newBadges.push(7);
      toast.success('💎 Diamond Focus Badge Unlocked!');
    }
    if (newLevel >= 10 && !newBadges.includes(6)) {
      newBadges.push(6);
      toast.success('🌟 Rising Star Badge Unlocked!');
    }

    const updatedStreaks = {
      ...(currentUser.streaks || { daily: 0, study: 0, tasks: 0 }),
      study: studyStreak
    };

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
      streaks: updatedStreaks,
      longestStreak,
      dailyData,
      weeklyData
    });
  };

  const completeTaskById = (id: number) => {
    if (!currentUser) return;
    const task = currentUser.tasks.find(t => t.id === id && !t.completed);
    if (!task) return; 
    
    const updatedTasks = currentUser.tasks.map(t =>
      t.id === id ? { ...t, completed: true, verified: true } : t
    );
    
    const newCompletedTasks = (currentUser.completedTasks || 0) + 1;
    const newBadges = [...currentUser.badges];
    
    if (newCompletedTasks >= 50 && !newBadges.includes(2)) {
      newBadges.push(2);
      toast.success('📚 Bookworm Badge Unlocked!');
    }
    if (newCompletedTasks >= 100 && !newBadges.includes(4)) {
      newBadges.push(4);
      toast.success('🎯 Goal Crusher Badge Unlocked!');
    }
    
    updateCurrentUser({ 
      tasks: updatedTasks,
      completedTasks: newCompletedTasks,
      badges: newBadges
    });
  };

  const cancelTimer = () => {
    setRunning(false);
    setTime(25 * 60);
    setActiveTaskTitle(null);
    setActiveTaskId(null);
    setActiveTaskDuration(null);
  };

  const checkAndAwardBadges = () => {
    if (!currentUser) return;
    const newBadges = [...currentUser.badges];
    const totalStudyHours = (currentUser.totalStudyMinutes || 0) / 60;
    
    if ((currentUser.currentStreak || 0) >= 7 && !newBadges.includes(1)) {
      newBadges.push(1);
      toast.success('🔥 Hot Streak Badge Unlocked!');
    }
    if ((currentUser.level || 1) >= 10 && !newBadges.includes(6)) {
      newBadges.push(6);
      toast.success('🌟 Rising Star Badge Unlocked!');
    }
    
    if (newBadges.length > currentUser.badges.length) {
      updateCurrentUser({ badges: newBadges });
    }
  };

  const syncClassroomData = async (force: boolean = false) => {
    const now = Date.now();
    if (!force && classroomCourses.length > 0 && (now - lastSync < 5 * 60 * 1000)) return;

    setIsClassroomLoading(true);
    try {
      const { fetchCourses, fetchAssignments, fetchAnnouncements } = await import("../services/backendApi");
      const courses = await fetchCourses();
      if (courses && Array.isArray(courses)) {
        setClassroomCourses(courses);
        const assignmentsMap: Record<string, any[]> = {};
        const announcementsMap: Record<string, any[]> = {};

        await Promise.all(courses.map(async (c: any) => {
          try {
            const [assign, ann] = await Promise.all([
              fetchAssignments(c.id).catch(() => []),
              fetchAnnouncements(c.id).catch(() => [])
            ]);
            assignmentsMap[c.id] = assign;
            announcementsMap[c.id] = ann;
          } catch (e) {}
        }));

        setClassroomAssignments(assignmentsMap);
        setClassroomAnnouncements(announcementsMap);
        setLastSync(now);
      }
    } catch (err) {} finally {
      setIsClassroomLoading(false);
    }
  };

  return (
    <AppContext.Provider value={{
      theme, palette, setPalette, toggleTheme,
      sidebarOpen, setSidebarOpen,
      currentPage, setCurrentPage,
      notifications, addNotification, markNotificationAsRead, clearNotifications,
      time, setTime, running, setRunning,
      sessionType, setSessionType,
      currentUser, users: allUsers, leaderboard,
      showLogin, setShowLogin,
      currentUserId, setCurrentUserId: () => {},
      backgroundQuizStatus, setBackgroundQuizStatus,
      addTask, deleteTask, toggleTaskComplete,
      completePomodoroSession, completeTaskByTitle: () => {},
      completeTaskById,
      selectedUser, setSelectedUser,
      sortBy, setSortBy,
      activeTaskTitle, setActiveTaskTitle,
      activeTaskId, setActiveTaskId,
      activeTaskDuration, setActiveTaskDuration,
      cancelTimer, checkAndAwardBadges,
      classroomCourses, classroomAssignments, classroomAnnouncements,
      isClassroomLoading, syncClassroomData,
      revisionContext,
      setRevisionContext,
      pinnedCourseIds,
      togglePinnedCourse,
      activeClassroomCourses
    }}>
      {children}
    </AppContext.Provider>
  );
};

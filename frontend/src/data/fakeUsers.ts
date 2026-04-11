import { User, PenaltyRecord, StreakDay } from "./generateUsers";
import { getTotalXPForLevel, getLevelFromXP } from "../lib/xpUtils";

// Generate sample analytics data for fake users
const generateDailyData = (baseFactor: number) => {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return days.map(day => ({
    day,
    hours: Math.round((Math.random() * 3 + baseFactor) * 10) / 10
  }));
};

const generateWeeklyData = (baseFactor: number) => {
  const weeks = ["Week 1", "Week 2", "Week 3", "Week 4"];
  return weeks.map(week => ({
    week,
    hours: Math.round((Math.random() * 10 + baseFactor * 5) * 10) / 10
  }));
};

// Generate fake penalty history for demo users
const generatePenaltyHistory = (count: number): PenaltyRecord[] => {
  const penaltyTypes = [
    { type: "Missed daily login", amount: 5 },
    { type: "Incomplete task deleted", amount: 10 },
    { type: "Scheduled task missed", amount: 5 },
    { type: "Streak broken", amount: 15 },
    { type: "Inactivity penalty", amount: 20 }
  ];
  
  const penalties: PenaltyRecord[] = [];
  const now = new Date();
  
  for (let i = 0; i < count; i++) {
    const daysAgo = Math.floor(Math.random() * 30) + 1;
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    
    const penalty = penaltyTypes[Math.floor(Math.random() * penaltyTypes.length)];
    penalties.push({
      type: penalty.type,
      amount: penalty.amount,
      date: date.toISOString()
    });
  }
  
  return penalties.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

// Generate streak calendar data for demo users
// Generates enough data to cover the full streak + extra days for 2025-2026
const generateStreakCalendar = (streakDays: number, studyFrequency: number): StreakDay[] => {
  const calendar: StreakDay[] = [];
  const today = new Date();
  
  // Generate enough days to cover the streak + some buffer (at least 400 days for demo users with 365 day streaks)
  const daysToGenerate = Math.max(400, streakDays + 30);
  
  for (let i = daysToGenerate - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    // For days within the streak, always logged in and high study probability
    if (i < streakDays) {
      // Within current streak - always logged in, high study completion
      calendar.push({
        date: dateStr,
        loggedIn: true,
        studyCompleted: Math.random() < (studyFrequency / 100 + 0.3) // High study probability
      });
    } else {
      // Before current streak started - random activity
      const loginProbability = i <= streakDays + 30 ? 0.6 : 0.4;
      const studyProbability = studyFrequency / 300;
      
      const loggedIn = Math.random() < loginProbability;
      const studyCompleted = loggedIn && Math.random() < studyProbability;
      
      calendar.push({
        date: dateStr,
        loggedIn,
        studyCompleted
      });
    }
  }
  
  return calendar;
};

// Create a demo user with correct XP for their level
const createDemoUser = (
  id: number,
  level: number,
  username: string,
  name: string,
  avatar: string,
  completedTasks: number,
  pomodoroSessions: number,
  streaks: { daily: number; study: number; tasks: number },
  badges: number[]
): User => {
  // Calculate XP from level using the proper formula
  const xp = getTotalXPForLevel(level);
  
  return {
    id,
    username,
    name,
    age: 20 + Math.floor(Math.random() * 5),
    rollNumber: `DEMO${String(Math.abs(id)).padStart(3, '0')}`,
    avatar,
    xp,
    level,
    completedTasks,
    pomodoroSessions,
    streaks,
    badges,
    tasks: [{ id: 1, title: "Demo task", completed: true }],
    dailyData: generateDailyData(level / 25),
    weeklyData: generateWeeklyData(level / 20),
    lastLoginDate: new Date().toISOString(),
    totalStudyMinutes: pomodoroSessions * 25,
    nightOwlSessions: Math.floor(pomodoroSessions * 0.1),
    earlyBirdSessions: Math.floor(pomodoroSessions * 0.08),
    consecutiveNightOwlDays: level >= 50 ? 5 : 2,
    consecutiveEarlyBirdDays: level >= 50 ? 5 : 2,
    longestStreak: streaks.daily,
    tasksPendingCount: 0,
    penaltyHistory: generatePenaltyHistory(Math.floor(level / 15)),
    isFakeUser: true,
    streakCalendar: generateStreakCalendar(streaks.daily, streaks.study),
    currentStreak: streaks.daily
  };
};

// 10 Static demo users at fixed levels: 100, 90, 80, 70, 60, 50, 40, 30, 20, 10
// These NEVER change stats, XP, or rank
export const FAKE_USERS: User[] = [
  createDemoUser(
    -1, 100, "legendary_master", "Alex Legend", "A",
    500, 800, { daily: 365, study: 400, tasks: 200 },
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]
  ),
  createDemoUser(
    -2, 90, "study_champion", "Jordan Elite", "J",
    420, 680, { daily: 300, study: 350, tasks: 180 },
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 21, 23, 28]
  ),
  createDemoUser(
    -3, 80, "focus_warrior", "Sam Focus", "S",
    350, 560, { daily: 240, study: 280, tasks: 150 },
    [1, 2, 3, 4, 6, 7, 8, 9, 10, 13, 18, 26]
  ),
  createDemoUser(
    -4, 70, "night_scholar", "Morgan Night", "M",
    280, 450, { daily: 180, study: 220, tasks: 120 },
    [1, 2, 3, 7, 9, 10, 11, 13, 14, 27]
  ),
  createDemoUser(
    -5, 60, "dawn_riser", "Casey Dawn", "C",
    220, 360, { daily: 140, study: 170, tasks: 95 },
    [1, 2, 4, 5, 6, 9, 12, 14, 24]
  ),
  createDemoUser(
    -6, 50, "steady_grinder", "Taylor Grind", "T",
    170, 280, { daily: 100, study: 130, tasks: 75 },
    [1, 3, 7, 8, 9, 10, 15, 28]
  ),
  createDemoUser(
    -7, 40, "task_master", "Riley Task", "R",
    130, 200, { daily: 70, study: 90, tasks: 55 },
    [1, 2, 4, 5, 6, 9, 25]
  ),
  createDemoUser(
    -8, 30, "badge_collector", "Quinn Badge", "Q",
    90, 150, { daily: 50, study: 60, tasks: 40 },
    [1, 2, 6, 7, 9, 10, 11, 12, 15, 24, 29]
  ),
  createDemoUser(
    -9, 20, "rising_star", "Drew Rising", "D",
    55, 90, { daily: 30, study: 40, tasks: 25 },
    [1, 2, 6, 7, 9]
  ),
  createDemoUser(
    -10, 10, "new_starter", "Avery Start", "A",
    25, 40, { daily: 12, study: 15, tasks: 10 },
    [1, 9]
  )
];


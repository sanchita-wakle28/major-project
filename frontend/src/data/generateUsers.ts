import { FIRST_NAMES, LAST_NAMES } from "./names";

export interface Task {
  id: number;
  title: string;
  completed: boolean;
  dueDate?: string; // YYYY-MM-DD
  isGoogle?: boolean;
  isExam?: boolean;
  verified?: boolean;
}

export interface PenaltyRecord {
  type: string;
  amount: number;
  date: string;
}

export interface ScheduledTask {
  id: number;
  title: string;
  scheduledDate: string;
  scheduledTime?: string;
  completed: boolean;
  completedOnTime?: boolean;
  completedAtCorrectTime?: boolean;
}

export interface StreakDay {
  date: string;
  loggedIn: boolean;
  studyCompleted: boolean;
  sessionsDone?: number;
}

export interface User {
  id: number;
  username: string;
  name: string;
  email?: string;
  age: number;
  rollNumber: string;
  avatar: string;
  xp: number;
  level: number;
  completedTasks: number;
  pomodoroSessions: number;
  streaks: {
    daily: number;
    study: number;
    tasks: number;
  };
  badges: number[];
  tasks: Task[];
  dailyData: { day: string; hours: number }[];
  weeklyData: { week: string; hours: number }[];
  // Extended fields for backend
  lastLoginDate?: string;
  totalStudyMinutes?: number;
  nightOwlSessions?: number;
  earlyBirdSessions?: number;
  consecutiveNightOwlDays?: number;
  consecutiveEarlyBirdDays?: number;
  longestStreak?: number;
  tasksPendingCount?: number;
  penaltyHistory?: PenaltyRecord[];
  isFakeUser?: boolean;
  scheduledTasks?: ScheduledTask[];
  // Streak calendar data
  streakCalendar?: StreakDay[];
  currentStreak?: number;
  revisionNotes?: string;
  usernameChangeCount?: number;
}

export const generateUsers = (): User[] => {
  return Array.from({ length: 25 }, (_, i) => {
    const xp = Math.floor(Math.random() * 2000) + 100;
    const level = Math.floor(xp / 100) + 1;
    const completedTasks = Math.floor(Math.random() * 150);
    const pomodoroSessions = Math.floor(Math.random() * 120);
    const earnedBadges: number[] = [];

    if (Math.random() > 0.3) earnedBadges.push(1);
    if (completedTasks >= 50) earnedBadges.push(2);
    if (pomodoroSessions >= 100) earnedBadges.push(3);
    if (completedTasks >= 100) earnedBadges.push(4);
    if (Math.random() > 0.7) earnedBadges.push(5);
    if (level >= 10) earnedBadges.push(6);
    if (pomodoroSessions >= 50) earnedBadges.push(7);
    if (Math.random() > 0.8) earnedBadges.push(8);
    if (xp >= 500) earnedBadges.push(9);
    if (Math.random() > 0.6) earnedBadges.push(10);

    return {
      id: i + 1,
      username: `${FIRST_NAMES[i].toLowerCase()}${i + 1}`,
      name: `${FIRST_NAMES[i]} ${LAST_NAMES[i]}`,
      age: 18 + Math.floor(Math.random() * 8),
      rollNumber: `2024${String(i + 1).padStart(3, '0')}`,
      avatar: FIRST_NAMES[i][0],
      xp,
      level,
      completedTasks,
      pomodoroSessions,
      streaks: {
        daily: Math.floor(Math.random() * 30),
        study: Math.floor(Math.random() * 50),
        tasks: Math.floor(Math.random() * 20)
      },
      badges: earnedBadges,
      tasks: [
        { id: 1, title: "Complete Math Assignment", completed: false },
        { id: 2, title: "Study for History Test", completed: false },
        { id: 3, title: "Read Chapter 5", completed: true }
      ],
      dailyData: Array.from({ length: 7 }, (_, j) => ({
        day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][j],
        hours: Math.random() * 5
      })),
      weeklyData: Array.from({ length: 4 }, (_, j) => ({
        week: `W${j + 1}`,
        hours: Math.random() * 30 + 10
      }))
    };
  });
};


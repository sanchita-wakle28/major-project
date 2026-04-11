export interface BadgeDefinition {
  id: number;
  name: string;
  desc: string;
  requirement: string;
  category: 'standard' | 'time-locked' | 'impossible';
  isImpossible?: boolean;
  timeRequirement?: {
    hour?: number;
    consecutiveDays?: number;
    condition?: string;
  };
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // Standard Badges (1-10)
  { id: 1, name: "🔥 Hot Streak", desc: "Maintain a 7-day daily streak", requirement: "7 consecutive days active", category: 'standard' },
  { id: 2, name: "📚 Bookworm", desc: "Complete 50 tasks", requirement: "Complete 50 tasks total", category: 'standard' },
  { id: 3, name: "⏰ Time Master", desc: "Complete 100 focus sessions", requirement: "100 focus sessions", category: 'standard' },
  { id: 4, name: "🎯 Goal Crusher", desc: "Complete 100 tasks", requirement: "Complete 100 tasks", category: 'standard' },
  { id: 5, name: "⚡ Speed Demon", desc: "Complete 10 tasks in one day", requirement: "10 tasks in a single day", category: 'standard' },
  { id: 6, name: "🌟 Rising Star", desc: "Reach Level 10", requirement: "Achieve Level 10", category: 'standard' },
  { id: 7, name: "💎 Diamond Focus", desc: "Complete 50 focus sessions", requirement: "50 focus sessions", category: 'standard' },
  { id: 8, name: "🏆 Champion", desc: "Reach top 3 in leaderboard", requirement: "Top 3 ranking", category: 'standard' },
  { id: 9, name: "📈 Progress Pro", desc: "Gain 500 XP", requirement: "Accumulate 500 XP", category: 'standard' },
  { id: 10, name: "🎓 Scholar", desc: "Study for 100 hours total", requirement: "100 hours of study time", category: 'standard' },

  // Time-Locked Badges (11-15)
  { 
    id: 11, 
    name: "🦉 Night Owl", 
    desc: "Study at 3 AM for 5 consecutive days", 
    requirement: "Complete a focus session between 3:00-4:00 AM for 5 days in a row",
    category: 'time-locked',
    isImpossible: true,
    timeRequirement: { hour: 3, consecutiveDays: 5, condition: 'Study at 3 AM' }
  },
  { 
    id: 12, 
    name: "🌅 Early Bird", 
    desc: "Study at 6 AM for 5 consecutive days", 
    requirement: "Complete a focus session between 6:00-7:00 AM for 5 days in a row",
    category: 'time-locked',
    isImpossible: true,
    timeRequirement: { hour: 6, consecutiveDays: 5, condition: 'Study at 6 AM' }
  },
  { 
    id: 13, 
    name: "🌙 Midnight Scholar", 
    desc: "Study at midnight for 7 consecutive days", 
    requirement: "Study between 12:00-1:00 AM for 7 days straight",
    category: 'time-locked',
    isImpossible: true,
    timeRequirement: { hour: 0, consecutiveDays: 7 }
  },
  { 
    id: 14, 
    name: "☀️ Dawn Warrior", 
    desc: "Study at 5 AM for 10 consecutive days", 
    requirement: "Complete focus session at 5 AM for 10 days",
    category: 'time-locked',
    isImpossible: true,
    timeRequirement: { hour: 5, consecutiveDays: 10 }
  },
  { 
    id: 15, 
    name: "🌃 Twilight Master", 
    desc: "Study at 4 AM for 3 consecutive days", 
    requirement: "Focus session at 4 AM for 3 days",
    category: 'time-locked',
    timeRequirement: { hour: 4, consecutiveDays: 3 }
  },

  // Impossible/Conflicting Badges (16-22)
  { 
    id: 16, 
    name: "⚔️ Paradox Keeper", 
    desc: "Be both Night Owl and Early Bird", 
    requirement: "Earn both Night Owl and Early Bird badges",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 17, 
    name: "🔮 Time Bender", 
    desc: "Complete 24-hour continuous study", 
    requirement: "Study for 24 hours without break",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 18, 
    name: "🌈 Perfect Month", 
    desc: "Complete all daily tasks for 30 days", 
    requirement: "Zero missed tasks for an entire month",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 19, 
    name: "💀 Sleepless Legend", 
    desc: "Study sessions at 3 AM AND 6 AM same day, 3 days in a row", 
    requirement: "Both 3 AM and 6 AM sessions for 3 consecutive days",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 20, 
    name: "🎭 Dual Personality", 
    desc: "Complete 1000 tasks AND 1000 focus sessions", 
    requirement: "1000 of each",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 21, 
    name: "⏳ Eternal Grinder", 
    desc: "365-day streak without any breaks", 
    requirement: "One full year of daily activity",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 22, 
    name: "🌀 Infinite Loop", 
    desc: "Reach Level 100", 
    requirement: "Accumulate ~1,000,000 XP",
    category: 'impossible',
    isImpossible: true
  },

  // Extreme Time Requirement Badges (23-28)
  { 
    id: 23, 
    name: "🗿 Monument", 
    desc: "500 hours total study time", 
    requirement: "Accumulate 500 hours of focus time",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 24, 
    name: "🌍 World Traveler", 
    desc: "Study in every hour of the day at least once", 
    requirement: "Have study sessions logged for all 24 hours",
    category: 'time-locked'
  },
  { 
    id: 25, 
    name: "🎪 Circus Master", 
    desc: "Complete 50 tasks in one day", 
    requirement: "50 tasks completed within 24 hours",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 26, 
    name: "🧊 Ice King", 
    desc: "Maintain 100-day streak", 
    requirement: "100 consecutive days active",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 27, 
    name: "👻 Ghost Protocol", 
    desc: "Study only between 2-4 AM for 7 days", 
    requirement: "All sessions between 2-4 AM for a week",
    category: 'impossible',
    isImpossible: true
  },
  { 
    id: 28, 
    name: "🦅 Eagle Eye", 
    desc: "Complete 200 focus sessions", 
    requirement: "200 focus sessions total",
    category: 'standard'
  },

  // (Secret badges removed)
];

// XP rewards for different actions - ONLY 4 CATEGORIES (Task Scheduler removed)
export const XP_REWARDS = {
  // Task Grinder - Complete X tasks (reduced inflation pattern)
  TASK_25MIN: 25,
  TASK_50MIN: 35,
  TASK_75MIN: 45,
  TASK_100MIN: 55,
  TASK_120MIN: 75,
  
  // Deep Worker - Long-duration tasks (≥45 min)
  DEEP_WORK_BONUS: 50,
  
  // Consistency King - Streak milestones
  STREAK_BONUS_7: 100,
  STREAK_BONUS_30: 500,
  STREAK_BONUS_100: 2000,
  
  // Daily Starter - Login milestones (6am, 3pm, 12am for 7 days)
  DAILY_LOGIN: 10,
  DAILY_LOGIN_6AM: 25,
  DAILY_LOGIN_3PM: 25,
  DAILY_LOGIN_12AM: 25,
  LOGIN_STREAK_7_DAYS: 200,
  
  // Scheduled Task Bonus
  SCHEDULED_TASK_BONUS: 100
};

// XP penalties - CAPPED AT CURRENT XP (never go negative)
export const XP_PENALTIES = {
  // Session penalties
  CANCELLED_SESSION: 0, // No XP for cancelled
  SESSION_INVALID: 0, // Invalid session
  
  // Task penalties
  ABANDONED_SCHEDULED_TASK: 10,
  MISSED_SCHEDULED_TASK: 5,
  TASK_DELETED_INCOMPLETE: 5,
  
  // Inactivity & login penalties
  MISSED_DAILY_LOGIN: 5,
  INACTIVITY_3_DAYS: 10,
  INACTIVITY_7_DAYS: 25,
  LOW_COMPLETION_RATE: 15
};

export const getBadgeById = (id: number): BadgeDefinition | undefined => {
  return BADGE_DEFINITIONS.find(b => b.id === id);
};

export const getImpossibleBadges = (): BadgeDefinition[] => {
  return BADGE_DEFINITIONS.filter(b => b.isImpossible);
};

export const getTimeLockdBadges = (): BadgeDefinition[] => {
  return BADGE_DEFINITIONS.filter(b => b.category === 'time-locked');
};

export const getSecretBadges = (): BadgeDefinition[] => {
  // Secret badges removed from the app.
  return [];
};

export const getStandardBadges = (): BadgeDefinition[] => {
  return BADGE_DEFINITIONS.filter(b => b.category === 'standard');
};

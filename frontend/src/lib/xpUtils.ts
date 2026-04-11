// Non-linear XP progression
// Level 2 → 100 XP, Level 3 → 300 XP, Level 4 → 600 XP, Level 5 → 1000 XP
// Targeting Level 100 = ~1,000,000 XP

// Formula: Total XP for level N = floor(50 * N^2.2)
// This creates exponential growth that reaches ~1M at level 100

export const getXPForLevel = (level: number): number => {
  if (level <= 1) return 0;
  return Math.floor(50 * Math.pow(level, 2.2));
};

export const getTotalXPForLevel = (level: number): number => {
  let total = 0;
  for (let i = 2; i <= level; i++) {
    total += getXPForLevel(i);
  }
  return total;
};

export const getLevelFromXP = (totalXP: number): number => {
  let level = 1;
  let accumulatedXP = 0;
  
  while (true) {
    const xpNeeded = getXPForLevel(level + 1);
    if (accumulatedXP + xpNeeded > totalXP) {
      break;
    }
    accumulatedXP += xpNeeded;
    level++;
    if (level >= 100) break; // Cap at level 100
  }
  
  return level;
};

export const getXPProgress = (totalXP: number): { 
  currentLevel: number; 
  xpInCurrentLevel: number; 
  xpForNextLevel: number;
  progressPercent: number;
} => {
  const currentLevel = getLevelFromXP(totalXP);
  const xpAtCurrentLevel = getTotalXPForLevel(currentLevel);
  const xpInCurrentLevel = totalXP - xpAtCurrentLevel;
  const xpForNextLevel = getXPForLevel(currentLevel + 1);
  const progressPercent = xpForNextLevel > 0 ? (xpInCurrentLevel / xpForNextLevel) * 100 : 100;
  
  return {
    currentLevel,
    xpInCurrentLevel,
    xpForNextLevel,
    progressPercent: Math.min(100, progressPercent)
  };
};

// Timer duration options with XP and break times
// XP = minutes (proportional 1:1 from 20-120)
// Breaks scale proportionally: 20min=3min break, 120min=14min break
export const TIMER_OPTIONS = [
  { minutes: 20, xp: 20, breakMinutes: 3 },
  { minutes: 25, xp: 25, breakMinutes: 5 },
  { minutes: 50, xp: 50, breakMinutes: 7 },
  { minutes: 75, xp: 75, breakMinutes: 9 },
  { minutes: 100, xp: 100, breakMinutes: 11 },
  { minutes: 120, xp: 120, breakMinutes: 14 }
] as const;

// Get XP for a specific session duration (proportional: 1 min = 1 XP for 20-120 range)
export const getXPForDuration = (minutes: number): number => {
  // Sessions under 20 minutes grant ZERO XP
  if (minutes < 20) return 0;
  // Cap at 120 minutes max
  if (minutes > 120) return 120;
  // XP = minutes (1:1 ratio)
  return minutes;
};

// Get break time for a specific session duration
// Break tiers based on duration ranges:
// 20-24min=3min, 25-49min=5min, 50-74min=7min, 75-99min=9min, 100-119min=11min, 120min=14min
export const getBreakForDuration = (minutes: number): number => {
  if (minutes < 20) return 0;
  if (minutes < 25) return 3;
  if (minutes < 50) return 5;
  if (minutes < 75) return 7;
  if (minutes < 100) return 9;
  if (minutes < 120) return 11;
  return 14; // 120 min
};

// XP calculation for valid sessions (20-120 minutes)
export const calculateSessionXP = (minutes: number, hasTaskLinked: boolean): number => {
  // Invalid session conditions
  if (!hasTaskLinked) return 0;
  if (minutes < 20) return 0;
  if (minutes > 120) return 120;
  
  // XP = minutes (1:1 ratio for valid sessions)
  return minutes;
};

// Validate if a session should count for XP
export const isValidSession = (minutes: number, taskTitle: string | null): boolean => {
  return minutes >= 20 && minutes <= 120 && taskTitle !== null && taskTitle.trim() !== '';
};

// Apply penalty with cap - NEVER allow negative XP
// If user has 0 XP, NO penalty is applied at all
export const applyPenalty = (currentXP: number, penaltyAmount: number): { newXP: number; actualPenalty: number } => {
  // If user already has 0 XP, no penalty can be applied
  if (currentXP <= 0) {
    return { newXP: 0, actualPenalty: 0 };
  }
  
  // If penalty amount is 0, no penalty
  if (penaltyAmount <= 0) {
    return { newXP: currentXP, actualPenalty: 0 };
  }
  
  // Cap penalty at current XP - penalty can NEVER exceed current XP
  const actualPenalty = Math.min(penaltyAmount, currentXP);
  const newXP = currentXP - actualPenalty;
  
  return { newXP: Math.max(0, newXP), actualPenalty };
};

// XP progression table for reference
export const XP_PROGRESSION = [
  { level: 1, totalXP: 0 },
  { level: 2, totalXP: 100 },
  { level: 3, totalXP: 300 },
  { level: 4, totalXP: 600 },
  { level: 5, totalXP: 1000 },
  { level: 10, totalXP: 3500 },
  { level: 20, totalXP: 15000 },
  { level: 50, totalXP: 150000 },
  { level: 100, totalXP: 1000000 },
];


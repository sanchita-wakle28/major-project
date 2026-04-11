/**
 * Local-date helpers.
 * We store and compare streak/login dates as LOCAL calendar dates (YYYY-MM-DD)
 * to avoid timezone/UTC off-by-one issues.
 */

export const toLocalISODate = (date: Date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const parseLocalISODate = (iso: string): Date => {
  const [y, m, d] = iso.split("-").map((n) => Number(n));
  return new Date(y, (m || 1) - 1, d || 1);
};

export const diffLocalDays = (fromISO: string, toISO: string): number => {
  const from = parseLocalISODate(fromISO);
  const to = parseLocalISODate(toISO);
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
};

export const getAcademicYearBounds = () => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed, 5 = June

  let startYear, endYear;
  if (currentMonth < 5) { // Before June (e.g. Spring semester)
    startYear = currentYear - 1;
    endYear = currentYear;
  } else { // June or later (e.g. Fall semester)
    startYear = currentYear;
    endYear = currentYear + 1;
  }

  // June 1st of startYear to May 31st of endYear
  const startDate = new Date(startYear, 5, 1); 
  const endDate = new Date(endYear, 5, 0, 23, 59, 59); // Day 0 of June = May 31st

  return { startDate, endDate };
};


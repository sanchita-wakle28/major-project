export const getSubjectColor = (title: string): string => {
  const t = title.toLowerCase();
  if (t.includes('math') || t.includes('algebra') || t.includes('calculation')) return "hsl(210, 100%, 60%)"; // blue
  if (t.includes('phy') || t.includes('science') || t.includes('chem') || t.includes('bio')) return "hsl(142, 71%, 45%)"; // green
  if (t.includes('exam') || t.includes('test') || t.includes('deadline') || t.includes('quiz')) return "hsl(0, 84%, 60%)"; // red
  if (t.includes('coding') || t.includes('java') || t.includes('python') || t.includes('cs') || t.includes('ds')) return "hsl(262, 83%, 58%)"; // purple
  if (t.includes('history') || t.includes('civics') || t.includes('english')) return "hsl(31, 95%, 58%)"; // orange
  return "hsl(var(--primary))";
};

export const getStressLevel = (tasks: any[]): 'low' | 'medium' | 'high' => {
  if (tasks.length === 0) return 'low';
  const hasExam = tasks.some(t => t.isExam || t.title.toLowerCase().includes('exam') || t.title.toLowerCase().includes('test'));
  if (hasExam || tasks.length > 4) return 'high';
  if (tasks.length > 2) return 'medium';
  return 'low';
};

export const calculateMonthlyTrend = (streakCalendar: any[] = []) => {
  const now = new Date();
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (29 - i));
    const iso = d.toISOString().split('T')[0];
    const entry = streakCalendar.find(s => s.date === iso);
    return { date: iso, sessions: entry?.sessionsDone || 0 };
  });
  return last30Days;
};

export const getSubjectDistribution = (tasks: any[]) => {
  const dist: Record<string, number> = {
    'Math': 0,
    'Science': 0,
    'Exams': 0,
    'Tech': 0,
    'Other': 0
  };

  tasks.forEach(t => {
    const title = t.title.toLowerCase();
    if (title.includes('math')) dist['Math']++;
    else if (title.includes('phy') || title.includes('chem') || title.includes('bio')) dist['Science']++;
    else if (title.includes('exam') || title.includes('test') || title.includes('quiz')) dist['Exams']++;
    else if (title.includes('java') || title.includes('python') || title.includes('cs')) dist['Tech']++;
    else dist['Other']++;
  });

  return Object.entries(dist)
    .filter(([_, count]) => count > 0)
    .map(([label, value]) => ({ label, value }));
};

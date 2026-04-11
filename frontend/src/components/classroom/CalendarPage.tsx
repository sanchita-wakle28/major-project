import React, { useState } from "react";
import { useAppContext } from "../../context/AppContext";
import CalendarWidget from "./CalendarWidget";
import { Plus, Trash2, CheckCircle2, Circle, Calendar, X, TrendingUp, Zap, Target, PieChart } from "lucide-react";
import { toast } from "sonner";
import { calculateMonthlyTrend, getSubjectDistribution, getSubjectColor } from "../../lib/analystUtils";

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[m - 1]} ${d}, ${y}`;
};

const CalendarPage = () => {
  const { theme, currentUser, addTask, toggleTaskComplete, deleteTask } = useAppContext();

  const todayISO = toISO(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(todayISO);
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDate, setNewTaskDate] = useState(todayISO);

  const allTasks: any[] = currentUser?.tasks || [];
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const handleDateSelect = (iso: string) => {
    setSelectedDate(prev => prev === iso ? null : iso);
    setNewTaskDate(iso);
    setShowAddTask(false);
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    if (newTaskDate && newTaskDate < todayISO) {
      toast.error("You cannot add tasks for past dates.");
      return;
    }
    const isDuplicate = allTasks.some(
      (t: any) => t.title.toLowerCase() === newTaskTitle.trim().toLowerCase()
    );
    if (isDuplicate) {
      toast.error("A task with this name already exists!");
      return;
    }
    addTask(newTaskTitle.trim(), newTaskDate || undefined);
    setNewTaskTitle("");
    setShowAddTask(false);
  };

  const tasksForSelected = selectedDate
    ? allTasks.filter((t: any) => t.dueDate === selectedDate)
    : allTasks;

  const filteredTasks = tasksForSelected.filter((t: any) => {
    if (filter === 'pending') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const bg = "color-mix(in srgb, var(--card), transparent 20%)";
  const border = "color-mix(in srgb, var(--border), transparent 50%)";
  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";

  // Data for Analyst features
  const monthTrend = calculateMonthlyTrend(currentUser?.streakCalendar);
  const subjectDist = getSubjectDistribution(allTasks);
  const efficiency = allTasks.length > 0 
    ? Math.round((allTasks.filter(t => t.completed).length / allTasks.length) * 100) 
    : 0;
  const maxSessions = Math.max(...monthTrend.map(d => d.sessions), 1);
  const streak = currentUser?.currentStreak || 0;

  return (
    <div style={{ padding: "0 10px", maxWidth: "1400px", margin: "0 auto" }}>
      {/* ── HEADER & NAVIGATION ──────────────────────────────── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "32px", gap: "24px", flexWrap: "wrap" }}>
        <div style={{ flex: "1" }}>
          <h2 style={{ fontSize: "32px", fontWeight: "900", color: textColor, margin: 0, letterSpacing: "-0.04em" }}>
            📅 Calendar Analysis
          </h2>
          <p style={{ margin: "4px 0 20px 0", color: subColor, fontSize: "14px", fontWeight: "600" }}>
            {selectedDate ? `Focusing on ${formatDate(selectedDate)}` : "Viewing your full academic schedule"}
          </p>
          
          <div style={{ display: "flex", gap: "10px" }}>
            <button 
              onClick={() => handleDateSelect(todayISO)}
              style={{ padding: "8px 16px", borderRadius: "10px", border: `2px solid color-mix(in srgb, var(--primary), transparent 50%)`, background: "color-mix(in srgb, var(--primary), transparent 90%)", color: "var(--primary)", cursor: "pointer", fontSize: "13px", fontWeight: "800", transition: "all 0.2s" }}
            >
              Today
            </button>
            <div style={{ display: "flex", gap: "4px" }}>
              <button 
                onClick={() => {
                  const d = new Date(selectedDate || todayISO);
                  d.setDate(d.getDate() - 1);
                  handleDateSelect(toISO(d));
                }}
                style={{ width: "36px", height: "36px", borderRadius: "10px", border: `1px solid ${border}`, background: bg, color: textColor, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                ←
              </button>
              <button 
                onClick={() => {
                  const d = new Date(selectedDate || todayISO);
                  d.setDate(d.getDate() + 1);
                  handleDateSelect(toISO(d));
                }}
                style={{ width: "36px", height: "36px", borderRadius: "10px", border: `1px solid ${border}`, background: bg, color: textColor, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                →
              </button>
            </div>
          </div>
        </div>

        {/* ── ANALYST STAT CARDS ──────────────────────────────── */}
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          {[
            { label: "Efficiency", val: `${efficiency}%`, icon: <Target size={18} />, color: "var(--primary)" },
            { label: "Momentum", val: `${streak} Days`, icon: <Zap size={18} />, color: "var(--secondary)" },
            { label: "Month Peak", val: `${maxSessions} Sessions`, icon: <TrendingUp size={18} />, color: "hsl(262, 83%, 58%)" }
          ].map((stat, i) => (
            <div key={i} style={{ background: bg, padding: "16px 20px", borderRadius: "20px", border: `1px solid ${border}`, display: "flex", alignItems: "center", gap: "14px", minWidth: "160px", flex: "1" }}>
               <div style={{ color: stat.color, background: `${stat.color}22`, padding: "8px", borderRadius: "10px" }}>{stat.icon}</div>
               <div>
                 <div style={{ fontSize: "10px", fontWeight: "800", color: subColor, textTransform: "uppercase", letterSpacing: "0.05em" }}>{stat.label}</div>
                 <div style={{ fontSize: "18px", fontWeight: "900" }}>{stat.val}</div>
               </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── PRODUCTIVITY WAVE ────────────────────────────────── */}
      <div style={{ background: bg, padding: "24px", borderRadius: "24px", border: `1px solid ${border}`, marginBottom: "32px", position: "relative", overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
          <span style={{ fontSize: "14px", fontWeight: "800", color: subColor, display: "flex", alignItems: "center", gap: "8px" }}>
            <TrendingUp size={16} /> 30-Day Productivity Wave
          </span>
          <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--primary)", opacity: 0.8 }}>Real-time Analysis</span>
        </div>
        <div style={{ height: "100px", width: "100%" }}>
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
            <defs>
              <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path 
              d={`M 0 100 ${monthTrend.map((d, i) => `L ${i * (300/29)} ${100 - (d.sessions / maxSessions) * 80}`).join(' ')} L 300 100 Z`} 
              fill="url(#waveGrad)" 
            />
            <path 
              d={`M 0 ${100 - (monthTrend[0].sessions / maxSessions) * 80} ${monthTrend.map((d, i) => `L ${i * (300/29)} ${100 - (d.sessions / maxSessions) * 80}`).join(' ')}`} 
              fill="none" 
              stroke="var(--primary)" 
              strokeWidth="3" 
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* ── MAIN CONTENT GRID ────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))", gap: "24px", marginBottom: "40px" }}>
        
        {/* Calendar Widget */}
        <div style={{ minWidth: 0 }}>
          <CalendarWidget onSelectDate={handleDateSelect} selectedDate={selectedDate} />
        </div>

        {/* Tasks & Subject IQ Breakdown */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* Tasks List */}
          <div style={{ background: bg, backdropFilter: "blur(12px)", borderRadius: "24px", padding: "24px", border: `1px solid ${border}`, flex: "1" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <div>
                <h3 style={{ margin: "0 0 4px 0", fontSize: "18px", fontWeight: "800", color: textColor }}>
                  {formatDate(selectedDate || todayISO)}
                </h3>
                <div style={{ display: "flex", gap: "12px" }}>
                  {['all', 'pending', 'completed'].map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f as any)}
                      style={{ background: "none", border: "none", color: filter === f ? "var(--primary)" : subColor, fontSize: "12px", fontWeight: "700", cursor: "pointer", padding: 0 }}
                    >
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => { setShowAddTask(s => !s); setNewTaskDate(selectedDate || todayISO); }}
                style={{ background: "var(--primary)", border: "none", borderRadius: "10px", width: "36px", height: "36px", cursor: "pointer", color: "white", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
              >
                {showAddTask ? <X size={20} /> : <Plus size={20} />}
              </button>
            </div>

            {showAddTask && (
              <div style={{ background: "color-mix(in srgb, var(--primary), transparent 90%)", borderRadius: "12px", padding: "16px", border: "1px solid color-mix(in srgb, var(--primary), transparent 80%)", marginBottom: "20px" }}>
                <input
                  autoFocus
                  type="text"
                  placeholder="What's the mission?"
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAddTask()}
                  style={{ width: "100%", background: "none", border: "none", color: textColor, fontSize: "14px", fontWeight: "600", outline: "none", marginBottom: "12px" }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button onClick={handleAddTask} style={{ background: "var(--primary)", color: "white", border: "none", borderRadius: "6px", padding: "6px 14px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>Add Task</button>
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {filteredTasks.map((t: any) => (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px", borderRadius: "12px", background: "color-mix(in srgb, var(--muted), transparent 90%)", border: `1px solid ${border}` }}>
                  <button onClick={() => toggleTaskComplete(t.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, color: t.completed ? "var(--primary)" : subColor }}>
                    {t.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                  </button>
                  <span style={{ flex: 1, fontSize: "14px", fontWeight: "600", color: t.completed ? subColor : textColor, textDecoration: t.completed ? "line-through" : "none" }}>
                    {t.title}
                  </span>
                  <button onClick={() => deleteTask(t.id)} style={{ background: "none", border: "none", color: "color-mix(in srgb, var(--destructive), transparent 50%)", cursor: "pointer", padding: "4px" }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {filteredTasks.length === 0 && (
                <div style={{ textAlign: "center", padding: "40px 0", color: subColor }}>
                  <p style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>No missions found</p>
                </div>
              )}
            </div>
          </div>

          {/* Subject IQ Breakdown */}
          <div style={{ background: bg, padding: "24px", borderRadius: "24px", border: `1px solid ${border}` }}>
            <h4 style={{ margin: "0 0 20px 0", fontSize: "15px", fontWeight: "900", color: textColor, display: "flex", alignItems: "center", gap: "10px" }}>
              <PieChart size={18} style={{ color: "var(--primary)" }} /> Subject IQ Breakdown
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {subjectDist.map((s, idx) => (
                <div key={idx}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: "800", marginBottom: "8px" }}>
                    <span>{s.label}</span>
                    <span style={{ color: subColor }}>{s.value} Tasks</span>
                  </div>
                  <div style={{ height: "8px", background: "color-mix(in srgb, var(--muted), transparent 80%)", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ 
                      height: "100%", 
                      width: `${(s.value / (allTasks.length || 1)) * 100}%`,
                      background: getSubjectColor(s.label),
                      borderRadius: "4px",
                      boxShadow: `0 0 10px ${getSubjectColor(s.label)}44`
                    }}></div>
                  </div>
                </div>
              ))}
              {subjectDist.length === 0 && <p style={{ fontSize: "13px", opacity: 0.6, textAlign: "center", margin: "10px 0" }}>Start scheduling to see insights.</p>}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CalendarPage;


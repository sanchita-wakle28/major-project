import React, { useState, useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import { ExamCountdown } from "./ExamCountdown";
import QuickRevisionNotes from "./AIRevisionAssistant";
import PracticeQuiz from "./PracticeQuiz";
import { Trash2, CheckCircle2, Circle, Calendar, RefreshCw, Clock, ShieldCheck, AlertTriangle, TrendingUp, Zap, Award, Activity, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { fetchCourses, fetchAssignments, fetchAnnouncements } from "../../services/backendApi";
import { getAcademicYearBounds } from "../../lib/dateUtils";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const formatDate = (iso: string) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[m - 1]} ${d}, ${y}`;
};

const TaskCard = ({ task, onToggle, onDelete }: any) => {
  const textColor = "hsl(var(--foreground))";
  const sub = "hsl(var(--muted-foreground))";
  const bg = "hsl(var(--card) / 0.6)";
  const border = "hsl(var(--border) / 0.5)";

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      style={{
        background: bg,
        backdropFilter: "blur(8px)",
        borderRadius: "16px",
        padding: "16px 18px",
        marginBottom: "12px",
        display: "flex",
        alignItems: "center", // Changed to center for better alignment
        gap: "14px",
        border: `1px solid ${border}`,
        borderLeft: `5px solid ${task.completed ? "hsl(var(--secondary))" : (task.isExam ? "hsl(var(--destructive))" : "hsl(var(--primary))")}`,
        transition: "all 0.2s",
        opacity: task.completed ? 0.7 : 1,
        boxShadow: task.completed ? "none" : "0 4px 15px rgba(0,0,0,0.05)"
      }}
    >
      <button
        onClick={() => onToggle(task.id)}
        style={{ 
          background: "none", 
          border: "none", 
          cursor: "pointer", 
          padding: 0,
          color: task.completed ? "hsl(var(--secondary))" : (task.isExam ? "hsl(var(--destructive))" : "hsl(var(--primary))"), 
          flexShrink: 0,
          display: "flex",
          alignItems: "center"
        }}
      >
        {task.completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
          <p style={{ 
            margin: 0, 
            fontSize: "15px", 
            fontWeight: "700", 
            color: textColor, 
            textDecoration: task.completed ? "line-through" : "none",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis"
          }}>
            {task.title}
          </p>
          {task.isExam && (
            <span style={{ fontSize: "10px", background: "hsl(var(--destructive) / 0.15)", color: "hsl(var(--destructive))", padding: "2px 8px", borderRadius: "20px", fontWeight: "800" }}>
              EXAM
            </span>
          )}
        </div>
        <div style={{ fontSize: "12px", color: sub, display: "flex", alignItems: "center", gap: "10px" }}>
           <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
             <Calendar size={13} /> {task.dueDate ? formatDate(task.dueDate) : "No due date"}
           </div>
           {task.isGoogle && <span style={{ opacity: 0.7 }}>• Classroom Synced</span>}
        </div>
      </div>
      <button
        onClick={() => onDelete(task.id)}
        style={{ 
          background: "hsl(var(--destructive) / 0.1)", 
          border: "none", 
          color: "hsl(var(--destructive))", 
          cursor: "pointer", 
          width: "32px",
          height: "32px",
          borderRadius: "8px", 
          display: "flex", 
          alignItems: "center", 
          justifyContent: "center",
          transition: "all 0.2s"
        }}
        onMouseEnter={e => e.currentTarget.style.background = "hsl(var(--destructive) / 0.2)"}
        onMouseLeave={e => e.currentTarget.style.background = "hsl(var(--destructive) / 0.1)"}
      >
        <Trash2 size={16} />
      </button>
    </motion.div>
  );
};

const Dashboard = () => {
  const { theme, currentUser, addTask, toggleTaskComplete, deleteTask } = useAppContext();
  const { updateCurrentUser } = useAuth();
  
  const todayISO = toISO(new Date());
  const tomorrowISO = toISO(new Date(Date.now() + 86400000));
  
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDate, setNewTaskDate] = useState(todayISO);
  const [isExam, setIsExam] = useState(false);
  const [syncingClassroom, setSyncingClassroom] = useState(false);
  const [newsItems, setNewsItems] = useState<string[]>([]);

  // Fetch latest announcements and assignments for scrolling banner (last 5 days)
  useEffect(() => {
    const loadNews = async () => {
      try {
        const courses = await fetchCourses();
        if (!courses || !Array.isArray(courses) || courses.length === 0) return;
        
        // Use a date 5 days ago from NOW
        const now = new Date();
        const fiveDaysAgo = new Date(now.getTime() - (5 * 24 * 60 * 60 * 1000));
        fiveDaysAgo.setHours(0,0,0,0);
        
        // Fetch from all courses in parallel
        const results = await Promise.all(courses.map(async (c: any) => {
          try {
            const [anns, assigns] = await Promise.all([
              fetchAnnouncements(c.id),
              fetchAssignments(c.id)
            ]);
            
            const courseItems: { text: string, date: string }[] = [];
            
            if (Array.isArray(anns)) {
              anns.forEach((a: any) => {
                const time = a.creationTime || a.date;
                if (time) {
                  const stamp = new Date(time);
                  if (stamp >= fiveDaysAgo) {
                    courseItems.push({
                      text: `📣 ${c.name}: ${a.text || a.title || 'New announcement'}`,
                      date: time
                    });
                  }
                }
              });
            }
            if (Array.isArray(assigns)) {
              assigns.forEach((a: any) => {
                if (a.creationTime) {
                  const stamp = new Date(a.creationTime);
                  if (stamp >= fiveDaysAgo) {
                    courseItems.push({
                      text: `📝 ${c.name}: New assignment "${a.title}"`,
                      date: a.creationTime
                    });
                  }
                }
              });
            }
            return courseItems;
          } catch (err) {
            console.error(`Error fetching for course ${c.name}:`, err);
            return [];
          }
        }));

        const flattened = results.flat();
        
        // Sort by date descending
        const sortedItems = flattened
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .map(i => i.text);
          
        setNewsItems(sortedItems);
      } catch (err) {
        console.error('Error loading news banner:', err);
      }
    };
    loadNews();
  }, []);

  const bannerContainerStyle: React.CSSProperties = {
    overflow: 'hidden',
    background: 'linear-gradient(90deg, hsl(var(--secondary)), hsl(var(--primary)))',
    color: 'hsl(var(--secondary-foreground))',
    padding: '14px 0',
    fontSize: '16px',
    position: 'relative',
    borderRadius: '16px',
    boxShadow: `0 8px 32px hsl(var(--secondary) / 0.2)`,
    marginBottom: '32px',
    display: 'flex',
    alignItems: 'center',
  };

  const marqueeWrapperStyle: React.CSSProperties = {
    overflow: 'hidden',
    flex: 1,
    display: 'flex',
    alignItems: 'center'
  };

  const itemsCount = newsItems.length || 1;
  const scrollDuration = Math.max(30, itemsCount * 12) + 's';

  const bannerContentStyle: React.CSSProperties = {
    display: 'flex',
    whiteSpace: 'nowrap',
    animation: `scroll-left ${scrollDuration} linear infinite`,
  };

  const bannerJSX = (
    <div style={bannerContainerStyle}>
      <div style={marqueeWrapperStyle}>
        <div style={bannerContentStyle}>
          {newsItems.length > 0 ? (
            <>
              {/* Primary set */}
              {newsItems.map((msg, i) => (
                <span key={`p-${i}`} style={{ paddingRight: '8rem', fontWeight: 700 }}>{msg}</span>
              ))}
              {/* Duplicated set for seamless loop */}
              {newsItems.map((msg, i) => (
                <span key={`d-${i}`} style={{ paddingRight: '8rem', fontWeight: 700 }}>{msg}</span>
              ))}
            </>
          ) : (
            <span style={{ opacity: 0.9, paddingLeft: '30px', fontWeight: 600 }}>
              No major classroom updates in the last 5 days.
            </span>
          )}
        </div>
      </div>
    </div>
  );

  const bannerKeyframes = `
    @keyframes scroll-left {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
  `;

  const bannerStyleTag = <style>{bannerKeyframes}</style>;

  const handleSyncClassroom = async () => {
    if (!currentUser) return;
    setSyncingClassroom(true);
    try {
      const courses = await fetchCourses();
      if (!courses || !Array.isArray(courses) || courses.length === 0) {
        toast.info("No active Google Classroom courses found.");
        setSyncingClassroom(false);
        return;
      }
      
      const fetchPromises = courses.map((c: any) => fetchAssignments(c.id));
      const allAssignmentsLists = await Promise.all(fetchPromises);
      const flattened = allAssignmentsLists.flat().filter(Boolean);
      
      const { startDate, endDate } = getAcademicYearBounds();
      let addedCount = 0;
      let updatedTasks = currentUser.tasks ? [...currentUser.tasks] : [];
      
      flattened.forEach((a: any) => {
        if (a.creationTime) {
          const posted = new Date(a.creationTime);
          if (posted < startDate || posted > endDate) return;
        }
        
        const taskTitle = `📖 ${a.title}`;
        if (!updatedTasks.find(t => t.title === taskTitle)) {
          let dueDateStr = undefined;
          if (a.dueDate) {
            dueDateStr = `${a.dueDate.year}-${String(a.dueDate.month).padStart(2,'0')}-${String(a.dueDate.day).padStart(2,'0')}`;
          }
          updatedTasks.push({
            id: Date.now() + Math.random(),
            title: taskTitle,
            completed: false,
            dueDate: dueDateStr,
            isGoogle: true
          } as any);
          addedCount++;
        }
      });
      
      if (addedCount > 0) {
        updateCurrentUser({ tasks: updatedTasks });
        toast.success(`Synced ${addedCount} assignments from Classroom!`);
      } else {
        toast.info("Tasks are already up to date.");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Sync Error: " + (err.message || String(err)));
    }
    setSyncingClassroom(false);
  };

  const allTasks = currentUser?.tasks || [];
  const pendingCount = allTasks.filter(t => !t.completed).length;

  const handleDateSelect = (iso: string) => {
    setSelectedDate(prev => prev === iso ? null : iso);
    setNewTaskDate(iso);
  };

  const handleAddTask = () => {
    if (!newTaskTitle.trim()) return;
    
    // 1. Logic Check: No tasks for past dates
    if (newTaskDate < todayISO) {
      toast.error("You cannot add tasks for past dates.");
      return;
    }

    // 2. Logic Check: No duplicate task names (case-insensitive)
    const isDuplicate = allTasks.some(
      t => t.title.toLowerCase() === newTaskTitle.trim().toLowerCase()
    );
    if (isDuplicate) {
      toast.error("A task with this name already exists!");
      return;
    }

    addTask(newTaskTitle.trim(), newTaskDate, isExam);
    setNewTaskTitle("");
    setIsExam(false);
  };

  const visibleTasks = allTasks.filter(t => {
    if (t.completed) return false;
    if (selectedDate && t.dueDate !== selectedDate) return false;
    return true;
  });

  const getUrgencyCategory = (task: any) => {
    if (task.dueDate === tomorrowISO) return 0;
    if (!task.dueDate) return 1;
    if (task.dueDate < todayISO) return 2;
    return 3;
  };

  const sortedTasks = [...visibleTasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const catA = getUrgencyCategory(a);
    const catB = getUrgencyCategory(b);
    if (catA !== catB) return catA - catB;
    if (a.dueDate && b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    return 0;
  });

  const textColor = "hsl(var(--foreground))";
  const subColor = "hsl(var(--muted-foreground))";
  const bg = "hsl(var(--card) / 0.7)";
  const border = "hsl(var(--border) /  const getTimeBasedGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const chartData = currentUser?.dailyData || [];
  const levelXPProgress = (currentUser?.xp % 100);

  return (
    <div style={{ padding: "0 10px pb-20" }}>
      {bannerStyleTag}
      
      {/* --- HERO HEADER --- */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          padding: "40px 0 20px 0",
          marginBottom: "32px"
        }}
      >
        <div style={{ marginBottom: "24px" }}>
          <h2 style={{ fontSize: "14px", fontWeight: "800", color: "hsl(var(--primary))", textTransform: "uppercase", letterSpacing: "2px", margin: "0 0 8px 0" }}>
            {getTimeBasedGreeting()}, {currentUser?.name || "Student"}
          </h2>
          <h1 style={{ fontSize: "42px", fontWeight: "900", color: textColor, margin: 0, letterSpacing: "-1px" }}>
            Your Learning Dashboard
          </h1>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
          {/* XP & LEVEL CARD */}
          <div style={{ 
            background: "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary) / 0.8))", 
            borderRadius: "24px", 
            padding: "24px", 
            color: "white",
            boxShadow: "0 15px 35px hsl(var(--primary) / 0.2)",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <p style={{ fontSize: "12px", fontWeight: "700", opacity: 0.8, textTransform: "uppercase" }}>Current Standing</p>
                <p style={{ fontSize: "28px", fontWeight: "900" }}>Level {currentUser?.level || 1}</p>
              </div>
              <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "14px" }}>
                <Award size={28} />
              </div>
            </div>
            <div style={{ marginBottom: "8px", display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: "600" }}>
              <span>XP Progress</span>
              <span>{levelXPProgress}%</span>
            </div>
            <div style={{ height: "10px", background: "rgba(255,255,255,0.2)", borderRadius: "5px", overflow: "hidden" }}>
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${levelXPProgress}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                style={{ height: "100%", background: "white" }} 
              />
            </div>
            <p style={{ marginTop: "12px", fontSize: "13px", opacity: 0.9 }}>Total XP: <span style={{ fontWeight: 800 }}>{currentUser?.xp || 0}</span></p>
          </div>

          {/* STREAK CARD */}
          <div style={{ 
            background: "linear-gradient(135deg, #FF6B6B, #EE5253)", 
            borderRadius: "24px", 
            padding: "24px", 
            color: "white",
            boxShadow: "0 15px 35px rgba(255, 107, 107, 0.2)",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <p style={{ fontSize: "12px", fontWeight: "700", opacity: 0.8, textTransform: "uppercase" }}>Daily Consistency</p>
                <p style={{ fontSize: "28px", fontWeight: "900" }}>{currentUser?.streaks?.daily || 0} Days</p>
              </div>
              <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "14px" }}>
                <Zap size={28} />
              </div>
            </div>
            <p style={{ fontSize: "14px", fontWeight: "600" }}>Keep the streak alive! You're doing great.</p>
            <div style={{ position: "absolute", bottom: "-10px", right: "-10px", opacity: 0.1 }}>
              <TrendingUp size={100} />
            </div>
          </div>

          {/* TASKS CARD */}
          <div style={{ 
            background: "linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--secondary) / 0.8))", 
            borderRadius: "24px", 
            padding: "24px", 
            color: "white",
            boxShadow: "0 15px 35px hsl(var(--secondary) / 0.2)"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <p style={{ fontSize: "12px", fontWeight: "700", opacity: 0.8, textTransform: "uppercase" }}>Tasks Productivity</p>
                <p style={{ fontSize: "28px", fontWeight: "900" }}>{allTasks.filter((t: any) => t.completed).length}</p>
              </div>
              <div style={{ background: "rgba(255,255,255,0.2)", padding: "10px", borderRadius: "14px" }}>
                <CheckCircle2 size={28} />
              </div>
            </div>
            <p style={{ fontSize: "14px", fontWeight: "600" }}>{pendingCount} tasks remaining today.</p>
            <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
              {Array.from({ length: Math.min(pendingCount, 5) }).map((_, i) => (
                <div key={i} style={{ width: "24px", height: "6px", borderRadius: "3px", background: "white" }} />
              ))}
              {pendingCount > 5 && <span style={{ fontSize: "10px", fontWeight: "800" }}>+{pendingCount - 5}</span>}
            </div>
          </div>
        </div>
      </motion.div>

      {/* --- SCROLLING NEWS --- */}
      {bannerJSX}

      {/* --- MAIN CONTENT GRID --- */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "32px", alignItems: "start" }}>
        
        {/* LEFT COLUMN: ACTIVE TASKS */}
        <motion.div 
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          style={{ background: bg, backdropFilter: "blur(20px)", borderRadius: "24px", padding: "28px", border: `1px solid ${border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.05)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
               <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "hsl(var(--primary) / 0.1)", color: "hsl(var(--primary))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                 <Activity size={24} />
               </div>
               <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "850", color: textColor, letterSpacing: "-0.5px" }}>Active Missions</h2>
            </div>
            <button 
                onClick={handleSyncClassroom}
                disabled={syncingClassroom}
                style={{ 
                  background: "transparent", 
                  color: "hsl(var(--primary))", 
                  border: "none",
                  borderRadius: "10px", 
                  padding: "8px", 
                  fontSize: "12px", 
                  fontWeight: "800",
                  cursor: syncingClassroom ? "default" : "pointer", 
                  display: "flex", 
                  alignItems: "center", 
                  gap: "6px",
                  opacity: syncingClassroom ? 0.6 : 1,
                  transition: "all 0.2s"
                }}
                onMouseEnter={e => e.currentTarget.style.background = "hsl(var(--primary) / 0.1)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
            >
              <RefreshCw size={16} style={{ transform: syncingClassroom ? "rotate(360deg)" : "rotate(0)", transition: "transform 1s linear infinite" } as any} /> 
              {syncingClassroom ? "Syncing..." : "Sync Classroom"}
            </button>
          </div>
          
          <div style={{ 
            background: "hsl(var(--muted) / 0.3)", 
            padding: "18px", 
            borderRadius: "16px", 
            marginBottom: "24px",
            border: `1px solid ${border}`
          }}>
            <div style={{ display: "flex", gap: "12px", marginBottom: "12px" }}>
              <input
                type="text"
                placeholder="Next goal for today?"
                value={newTaskTitle}
                onChange={e => setNewTaskTitle(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddTask()}
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  borderRadius: "12px",
                  border: `1.5px solid hsl(var(--border))`,
                  background: 'hsl(var(--background))',
                  color: textColor,
                  fontSize: "15px",
                  fontWeight: "600",
                  outline: "none",
                  transition: "all 0.2s"
                }}
              />
              <button
                onClick={handleAddTask}
                disabled={!newTaskTitle.trim()}
                style={{
                  padding: "0 22px",
                  borderRadius: "12px",
                  border: "none",
                  background: "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))",
                  color: "white",
                  fontWeight: "850",
                  cursor: "pointer",
                  opacity: newTaskTitle.trim() ? 1 : 0.6,
                  boxShadow: "0 8px 15px hsl(var(--primary) / 0.25)"
                }}
              >
                Launch
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "15px", fontSize: "13px", color: subColor }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "hsl(var(--background))", padding: "6px 12px", borderRadius: "20px", border: `1px solid ${border}` }}>
                <Calendar size={14} />
                <span style={{ fontWeight: 700 }}>{formatDate(newTaskDate)}</span>
              </div>
              
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", userSelect: "none" }}>
                <input 
                  type="checkbox" 
                  checked={isExam} 
                  onChange={e => setIsExam(e.target.checked)}
                  style={{ width: "18px", height: "18px", borderRadius: "6px", accentColor: "hsl(var(--destructive))" }}
                />
                <span style={{ fontWeight: "800", fontSize: "12px", color: isExam ? "hsl(var(--destructive))" : subColor }}>
                   High Priority / Exam
                </span>
              </label>
            </div>
          </div>

          <div style={{ maxHeight: "500px", overflowY: "auto", paddingRight: "8px" }}>
            <AnimatePresence mode="popLayout">
              {sortedTasks.length > 0 ? (
                sortedTasks.map((task: any) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onToggle={toggleTaskComplete}
                    onDelete={deleteTask}
                  />
                ))
              ) : (
                <div style={{ textAlign: "center", padding: "40px 0", color: subColor }}>
                  <ShieldCheck size={48} style={{ opacity: 0.2, marginBottom: "16px" }} />
                  <p style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>All clear! You've achieved your goals.</p>
                  <p style={{ fontSize: "13px", opacity: 0.7 }}>Enjoy your free time or add a new challenge.</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: ANALYTICS & WIDGETS */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          
          {/* PRODUCTIVITY CHART */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            style={{ background: bg, backdropFilter: "blur(20px)", borderRadius: "24px", padding: "28px", border: `1px solid ${border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.05)" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "12px", background: "hsl(var(--secondary) / 0.1)", color: "hsl(var(--secondary))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                   <TrendingUp size={24} />
                 </div>
                 <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "850", color: textColor }}>Productivity Flow</h3>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: subColor, fontWeight: 700 }}>PAST 7 DAYS</p>
            </div>

            <div style={{ height: "200px", width: "100%", marginTop: "10px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.3)" />
                  <XAxis 
                    dataKey="day" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: subColor, fontSize: 10, fontWeight: 700 }}
                    dy={10}
                  />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      background: 'hsl(var(--card))', 
                      border: `1px solid ${border}`,
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                      fontSize: '12px',
                      fontWeight: 700
                    }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="hours" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorHours)" 
                    animationDuration={2000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "20px", padding: "15px", background: "hsl(var(--muted) / 0.2)", borderRadius: "16px" }}>
              <div>
                <p style={{ fontSize: "11px", fontWeight: "800", color: subColor, marginBottom: "4px" }}>AVG STUDY TIME</p>
                <p style={{ fontSize: "18px", fontWeight: "900", color: textColor }}>
                  {(chartData.reduce((acc: number, curr: any) => acc + curr.hours, 0) / 7).toFixed(1)} hrs
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "11px", fontWeight: "800", color: subColor, marginBottom: "4px" }}>TOTAL WEEKLY</p>
                <p style={{ fontSize: "18px", fontWeight: "900", color: "hsl(var(--primary))" }}>
                   {chartData.reduce((acc: number, curr: any) => acc + curr.hours, 0)} hrs
                </p>
              </div>
            </div>
          </motion.div>

          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
             <ExamCountdown />
             <div style={{ background: bg, borderRadius: "24px", padding: "20px", border: `1px solid ${border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                   <h3 style={{ fontSize: "14px", fontWeight: "850", color: subColor, margin: 0 }}>WEEKLY GLANCE</h3>
                   <button onClick={() => handleDateSelect(todayISO)} style={{ background: "none", border: "none", color: "hsl(var(--primary))", fontSize: "11px", fontWeight: "800", cursor: "pointer" }}>TODAY</button>
                </div>
                <div style={{ display: "flex", gap: "10px", overflowX: "auto", paddingBottom: "5px" }}>
                  {Array.from({ length: 7 }).map((_, i) => {
                    const d = new Date();
                    d.setDate(d.getDate() + i - 3); 
                    const iso = toISO(d);
                    const isToday = iso === todayISO;
                    const isSelected = iso === selectedDate;
                    const dayTasks = allTasks.filter((t: any) => t.dueDate === iso);
                    
                    return (
                      <div 
                        key={i}
                        onClick={() => handleDateSelect(iso)}
                        style={{
                          minWidth: "48px",
                          padding: "12px 6px",
                          borderRadius: "16px",
                          background: isSelected ? "hsl(var(--primary))" : isToday ? "hsl(var(--primary) / 0.15)" : "transparent",
                          border: `1px solid ${isSelected ? "hsl(var(--primary))" : border}`,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                          transition: "all 0.2s",
                          color: isSelected ? "white" : textColor
                        }}
                      >
                        <span style={{ fontSize: "9px", fontWeight: "800", opacity: 0.6 }}>{["S","M","T","W","T","F","S"][d.getDay()]}</span>
                        <span style={{ fontSize: "15px", fontWeight: "900" }}>{d.getDate()}</span>
                        {dayTasks.length > 0 && <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: isSelected ? "white" : "hsl(var(--primary))" }} />}
                      </div>
                    );
                  })}
                </div>
             </div>
             <QuickRevisionNotes />
             <PracticeQuiz />
          </div>
        </div>
      </div>
    </div>
  );
};
   </div>
  );
};

export default Dashboard;

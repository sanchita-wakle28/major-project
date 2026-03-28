import React, { useState, useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import { ExamCountdown } from "./ExamCountdown";
import QuickRevisionNotes from "./AIRevisionAssistant";
import PracticeQuiz from "./PracticeQuiz";
import { Trash2, CheckCircle2, Circle, Calendar, RefreshCw, Clock, ShieldCheck, AlertTriangle } from "lucide-react";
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

const TaskCard = ({ task, onToggle, onDelete, theme }: any) => {
  const textColor = "hsl(var(--foreground))";
  const sub = "hsl(var(--muted-foreground))";
  const bg = "hsl(var(--card) / 0.6)";
  const border = "hsl(var(--border) / 0.5)";

  return (
    <div style={{
      background: bg,
      borderRadius: "12px",
      padding: "12px 14px",
      marginBottom: "10px",
      display: "flex",
      alignItems: "flex-start",
      gap: "12px",
      border: `1px solid ${border}`,
      borderLeft: `4px solid ${task.completed ? "hsl(var(--secondary))" : "hsl(var(--primary))"}`,
      transition: "all 0.2s",
      opacity: task.completed ? 0.6 : 1,
      boxShadow: task.completed ? "none" : "0 4px 12px rgba(0,0,0,0.05)"
    }}>
      <button
        onClick={() => onToggle(task.id)}
        style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 0", color: task.completed ? "hsl(var(--secondary))" : "hsl(var(--primary))", flexShrink: 0 }}
      >
        {task.completed ? <CheckCircle2 size={20} /> : <Circle size={20} />}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
          <p style={{ margin: 0, fontSize: "14px", fontWeight: "600", color: textColor, textDecoration: task.completed ? "line-through" : "none" }}>
            {task.title}
          </p>
          {task.verified && (
            <span style={{ 
              fontSize: "10px", 
              background: "hsl(var(--secondary) / 0.15)", 
              color: "hsl(var(--secondary))", 
              padding: "2px 6px", 
              borderRadius: "4px", 
              fontWeight: "700",
              display: "flex",
              alignItems: "center",
              gap: "3px"
            }}>
              <CheckCircle2 size={10} /> Verified
            </span>
          )}
        </div>
        {task.dueDate && (
          <div style={{ fontSize: "12px", color: sub, display: "flex", alignItems: "center", gap: "4px" }}>
            <Calendar size={12} /> {formatDate(task.dueDate)}
          </div>
        )}
      </div>
      <button
        onClick={() => onDelete(task.id)}
        style={{ background: "none", border: "none", color: "hsl(var(--destructive))", cursor: "pointer", padding: "4px", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <Trash2 size={16} />
      </button>
    </div>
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
  const border = "hsl(var(--border) / 0.5)";

  return (
    <div style={{ padding: "0 10px" }}>
      {bannerStyleTag}
      <div style={{
        background: "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))",
        borderRadius: "24px",
        padding: "32px",
        marginBottom: "32px",
        color: "hsl(var(--primary-foreground))",
        boxShadow: "0 20px 50px hsl(var(--primary) / 0.3)",
      }}>
        <h1 style={{ margin: "0 0 10px 0", fontSize: "32px", fontWeight: "700" }}>
          Welcome back, {currentUser?.name || "Student"}! 🎓
        </h1>
        <div style={{ display: "flex", gap: "20px" }}>
           <div>
             <span style={{ fontSize: "24px", fontWeight: "800" }}>{pendingCount}</span>
             <span style={{ fontSize: "14px", marginLeft: "8px", opacity: 0.9 }}>Pending Tasks</span>
           </div>
           <div>
             <span style={{ fontSize: "24px", fontWeight: "800" }}>{allTasks.length}</span>
             <span style={{ fontSize: "14px", marginLeft: "8px", opacity: 0.9 }}>Total Tasks</span>
           </div>
        </div>
      </div>

      {bannerJSX}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px" }}>
        <div style={{ background: bg, backdropFilter: "blur(12px)", borderRadius: "16px", padding: "20px", border: `1px solid ${border}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
            <h2 style={{ margin: "0", fontSize: "20px", fontWeight: "700", color: textColor }}>My Tasks</h2>
            <button 
                onClick={handleSyncClassroom}
                disabled={syncingClassroom}
                style={{ 
                  background: "hsl(var(--primary) / 0.1)", 
                  color: "hsl(var(--primary))", 
                  border: `1px solid hsl(var(--primary) / 0.3)`, 
                  borderRadius: "10px", 
                  padding: "6px 14px", 
                  fontSize: "12px", 
                  fontWeight: "700",
                  cursor: syncingClassroom ? "default" : "pointer", 
                  display: "flex", 
                  alignItems: "center", 
                  gap: "6px",
                  opacity: syncingClassroom ? 0.6 : 1,
                  transition: "all 0.2s"
                }}
            >
              <RefreshCw size={14} style={{ opacity: syncingClassroom ? 0.5 : 1 }} /> 
              {syncingClassroom ? "Syncing..." : "Sync Classroom"}
            </button>
          </div>
          
          <div style={{ 
            background: theme === "light" ? "rgba(0,123,255,0.05)" : "rgba(255,255,255,0.05)", 
            padding: "15px", 
            borderRadius: "12px", 
            marginBottom: "20px",
            border: `1px solid ${theme === "light" ? "rgba(0,123,255,0.1)" : "rgba(255,255,255,0.1)"}`
          }}>
            <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                type="text"
                placeholder="Add a new task..."
                value={newTaskTitle}
                onChange={e => setNewTaskTitle(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddTask()}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: `1px solid hsl(var(--border))`,
                  background: 'hsl(var(--background) / 0.5)',
                  color: textColor,
                  fontSize: "14px",
                  outline: "none"
                }}
              />
              <button
                onClick={handleAddTask}
                disabled={!newTaskTitle.trim()}
                style={{
                  padding: "0 18px",
                  borderRadius: "10px",
                  border: "none",
                  background: "linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))",
                  color: "hsl(var(--primary-foreground))",
                  fontWeight: "800",
                  cursor: "pointer",
                  opacity: newTaskTitle.trim() ? 1 : 0.6,
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
                }}
              >
                Add
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: subColor, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Calendar size={14} />
                <span>For: {formatDate(newTaskDate)}</span>
              </div>
              
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", marginLeft: "10px" }}>
                <input 
                  type="checkbox" 
                  checked={isExam} 
                  onChange={e => setIsExam(e.target.checked)}
                  style={{ width: "16px", height: "16px", borderRadius: "4px", accentColor: "hsl(var(--destructive))" }}
                />
                <span style={{ fontWeight: "700", fontSize: "12px", color: isExam ? "hsl(var(--destructive))" : subColor }}>
                  {isExam ? "🔥 Mark as Exam/Deadline" : "Mark as Exam"}
                </span>
              </label>

              {selectedDate && (
                <button 
                  onClick={() => { setSelectedDate(null); setNewTaskDate(todayISO); }}
                  style={{ background: "none", border: "none", color: "#007BFF", cursor: "pointer", fontSize: "12px", marginLeft: "auto", fontWeight: "600" }}
                >
                  Clear Date
                </button>
              )}
            </div>
          </div>

          <div style={{ maxHeight: "400px", overflowY: "auto", paddingRight: "5px" }}>
            {sortedTasks.length > 0 ? (
              sortedTasks.map((task: any) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  theme={theme}
                  onToggle={toggleTaskComplete}
                  onDelete={deleteTask}
                />
              ))
            ) : (
              <p style={{ textAlign: "center", opacity: 0.6, fontSize: "14px", marginTop: "20px" }}>
                {selectedDate ? `No tasks for ${formatDate(selectedDate)}` : "No tasks yet."}
              </p>
            )}
          </div>
        </div>

        <div style={{ minWidth: 0 }}>
          {/* Weekly Overview - Compact alternative to the main calendar */}
          <div style={{ background: bg, padding: "24px", borderRadius: "24px", border: `1px solid ${border}`, boxSizing: "border-box" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "800", color: subColor }}>Weekly Glance</h3>
              <button 
                onClick={() => handleDateSelect(todayISO)}
                style={{ background: "none", border: "none", color: "hsl(var(--primary))", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
              >
                Go to Today
              </button>
            </div>
            <div style={{ display: "flex", gap: "10px", overflowX: "auto", paddingBottom: "10px" }}>
              {Array.from({ length: 7 }).map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() + i - 3); // Center around today
                const iso = toISO(d);
                const isToday = iso === todayISO;
                const isSelected = iso === selectedDate;
                const dayTasks = allTasks.filter((t: any) => t.dueDate === iso);
                
                return (
                  <div 
                    key={i}
                    onClick={() => handleDateSelect(iso)}
                    style={{
                      minWidth: "55px",
                      padding: "12px 8px",
                      borderRadius: "14px",
                      background: isSelected ? "hsl(var(--primary))" : isToday ? "hsl(var(--primary) / 0.1)" : "hsl(var(--muted) / 0.1)",
                      border: `1px solid ${isSelected ? "hsl(var(--primary))" : "transparent"}`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "4px",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      color: isSelected ? "white" : textColor
                    }}
                  >
                    <span style={{ fontSize: "10px", fontWeight: "800", opacity: 0.6 }}>
                      {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]}
                    </span>
                    <span style={{ fontSize: "16px", fontWeight: "900" }}>{d.getDate()}</span>
                    {dayTasks.length > 0 && (
                      <div style={{ display: "flex", gap: "2px", marginTop: "4px" }}>
                        {Array.from({ length: Math.min(dayTasks.length, 3) }).map((_, idx) => (
                          <div key={idx} style={{ width: "4px", height: "4px", borderRadius: "2px", background: isSelected ? "white" : "hsl(var(--primary))" }} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <ExamCountdown />
          <QuickRevisionNotes />
          <PracticeQuiz />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

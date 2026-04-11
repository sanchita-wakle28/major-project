import React, { useState, useEffect } from "react";
import { useAppContext } from "../../context/AppContext";
import { ExamCountdown } from "./ExamCountdown";
import QuickRevisionNotes from "./AIRevisionAssistant";
import PracticeQuiz from "./PracticeQuiz";
import RevisionQAHistory from "./RevisionQAHistory";
import RevisionQA from "./RevisionQA";
import { Trash2, CheckCircle2, Circle, Calendar, RefreshCw, Clock, ShieldCheck, AlertTriangle, Brain } from "lucide-react";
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
  const textColor = "var(--foreground)";
  const sub = "var(--muted-foreground)";
  const bg = "color-mix(in srgb, var(--card), transparent 40%)";
  const border = "color-mix(in srgb, var(--border), transparent 50%)";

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
      borderLeft: `4px solid ${task.completed ? "var(--secondary)" : "var(--primary)"}`,
      transition: "all 0.2s",
      opacity: task.completed ? 0.6 : 1,
      boxShadow: task.completed ? "none" : "0 4px 12px rgba(0,0,0,0.05)"
    }}>
      <button
        onClick={() => onToggle(task.id)}
        style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 0", color: task.completed ? "var(--secondary)" : "var(--primary)", flexShrink: 0 }}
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
              background: "color-mix(in srgb, var(--secondary), transparent 85%)", 
              color: "var(--secondary)", 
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
        style={{ background: "none", border: "none", color: "var(--destructive)", cursor: "pointer", padding: "4px", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center" }}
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
  const [showQA, setShowQA] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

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
    background: 'linear-gradient(90deg, var(--secondary), var(--primary))',
    color: 'var(--secondary-foreground)',
    padding: '14px 0',
    fontSize: '16px',
    position: 'relative',
    borderRadius: '16px',
    boxShadow: `0 8px 32px color-mix(in srgb, var(--secondary), transparent 80%)`,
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
            <span style={{ opacity: 0.9, padding: '0 40px', fontWeight: 600, width: '100%', textAlign: 'center' }}>
              No classroom updates in the last 5 days.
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

  const textColor = "var(--foreground)";
  const subColor = "var(--muted-foreground)";
  const bg = "color-mix(in srgb, var(--card), transparent 30%)";
  const border = "color-mix(in srgb, var(--border), transparent 50%)";

  return (
    <div style={{ padding: "0 10px", maxWidth: "1600px", margin: "0 auto" }}>
      {bannerStyleTag}
      
      {/* 1. Hero Banner */}
      <div style={{
        background: "linear-gradient(135deg, var(--primary), var(--secondary))",
        borderRadius: "28px",
        padding: "40px",
        marginBottom: "32px",
        color: "var(--primary-foreground)",
        boxShadow: "0 20px 50px color-mix(in srgb, var(--primary), transparent 75%)",
        position: "relative",
        overflow: "hidden"
      }}>
        {/* Decorative elements */}
        <div style={{ position: "absolute", top: "-20px", right: "-20px", width: "150px", height: "150px", borderRadius: "50%", background: "white", opacity: 0.1 }} />
        <div style={{ position: "absolute", bottom: "-40px", left: "20%", width: "100px", height: "100px", borderRadius: "50%", background: "white", opacity: 0.05 }} />

        <div style={{ position: "relative", zIndex: 1 }}>
          <h1 style={{ margin: "0 0 12px 0", fontSize: "36px", fontWeight: "800", letterSpacing: "-0.5px" }}>
            Welcome back, {currentUser?.name || "Student"}! 🎓
          </h1>
          <div style={{ display: "flex", gap: "24px" }}>
             <div style={{ background: "rgba(255,255,255,0.15)", padding: "10px 20px", borderRadius: "16px", backdropFilter: "blur(4px)" }}>
               <span style={{ fontSize: "28px", fontWeight: "900" }}>{pendingCount}</span>
               <span style={{ fontSize: "14px", marginLeft: "10px", opacity: 0.9, fontWeight: "600" }}>Pending Tasks</span>
             </div>
             <div style={{ background: "rgba(0,0,0,0.1)", padding: "10px 20px", borderRadius: "16px", backdropFilter: "blur(4px)" }}>
               <span style={{ fontSize: "28px", fontWeight: "900" }}>{allTasks.length}</span>
               <span style={{ fontSize: "14px", marginLeft: "10px", opacity: 0.9, fontWeight: "600" }}>Total Tasks</span>
             </div>
          </div>
        </div>
      </div>

      {/* 2. News Banner */}
      {bannerJSX}

      {/* 3. Main Dashboard Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Tasks & Glance (8/12) */}
        <div className="lg:col-span-8 flex flex-col gap-8">
          
          {/* Weekly Glance - Horizontal Header Style */}
          <div style={{ background: bg, backdropFilter: "blur(20px)", padding: "28px", borderRadius: "24px", border: `1px solid ${border}`, boxShadow: "0 10px 30px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: textColor }}>Weekly Glance</h3>
                <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: subColor }}>Quick view of your upcoming schedule</p>
              </div>
              <button 
                onClick={() => handleDateSelect(todayISO)}
                style={{ 
                  background: "color-mix(in srgb, var(--primary), transparent 90%)", 
                  border: "none", 
                  color: "var(--primary)", 
                  fontSize: "12px", 
                  fontWeight: "800", 
                  cursor: "pointer",
                  padding: "8px 16px",
                  borderRadius: "10px",
                  transition: "all 0.2s"
                }}
              >
                Go to Today
              </button>
            </div>
            
            <div style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px", scrollbarWidth: "none" }}>
              {Array.from({ length: 9 }).map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() + i - 2); // 2 days past, 6 days future
                const iso = toISO(d);
                const isToday = iso === todayISO;
                const isSelected = iso === selectedDate;
                const dayTasks = allTasks.filter((t: any) => t.dueDate === iso);
                
                return (
                  <div 
                    key={i}
                    onClick={() => handleDateSelect(iso)}
                    style={{
                      minWidth: "75px",
                      flex: 1,
                      padding: "16px 10px",
                      borderRadius: "18px",
                      background: isSelected ? "var(--primary)" : isToday ? "color-mix(in srgb, var(--primary), transparent 88%)" : "transparent",
                      border: `1px solid ${isSelected ? "var(--primary)" : isToday ? "color-mix(in srgb, var(--primary), transparent 80%)" : border}`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      transform: isSelected ? "scale(1.05)" : "none",
                      color: isSelected ? "white" : textColor
                    }}
                  >
                    <span style={{ fontSize: "11px", fontWeight: "800", opacity: isSelected ? 0.9 : 0.6, textTransform: "uppercase" }}>
                      {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]}
                    </span>
                    <span style={{ fontSize: "20px", fontWeight: "900" }}>{d.getDate()}</span>
                    {dayTasks.length > 0 && (
                      <div style={{ display: "flex", gap: "3px", marginTop: "4px" }}>
                        {Array.from({ length: Math.min(dayTasks.length, 3) }).map((_, idx) => (
                          <div key={idx} style={{ width: "5px", height: "5px", borderRadius: "50%", background: isSelected ? "white" : "var(--primary)" }} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Task Manager Section */}
          <div style={{ background: bg, backdropFilter: "blur(20px)", borderRadius: "24px", padding: "28px", border: `1px solid ${border}`, boxShadow: "0 10px 30px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <div>
                <h2 style={{ margin: "0", fontSize: "22px", fontWeight: "800", color: textColor, letterSpacing: "-0.5px" }}>My Task Manager</h2>
                <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: subColor }}>
                  {selectedDate ? `Tasks for ${formatDate(selectedDate)}` : "All pending assignments & goals"}
                </p>
              </div>
              <button 
                  onClick={handleSyncClassroom}
                  disabled={syncingClassroom}
                  style={{ 
                    background: syncingClassroom ? "transparent" : "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 80%), color-mix(in srgb, var(--secondary), transparent 80%))", 
                    color: "var(--primary)", 
                    border: `1px solid color-mix(in srgb, var(--primary), transparent 80%)`, 
                    borderRadius: "12px", 
                    padding: "10px 18px", 
                    fontSize: "13px", 
                    fontWeight: "800",
                    cursor: syncingClassroom ? "default" : "pointer", 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "8px",
                    opacity: syncingClassroom ? 0.6 : 1,
                    transition: "all 0.2s"
                  }}
              >
                <RefreshCw size={16} className={syncingClassroom ? "animate-spin" : ""} /> 
                {syncingClassroom ? "Syncing..." : "Sync Classroom"}
              </button>
            </div>
            
            {/* Task Input Area */}
            <div style={{ 
              background: "color-mix(in srgb, var(--primary), transparent 97%)", 
              padding: "20px", 
              borderRadius: "20px", 
              marginBottom: "28px",
              border: `1px solid ${border}`
            }}>
              <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <input
                    type="text"
                    placeholder="Capture a new objective..."
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleAddTask()}
                    style={{
                      width: "100%",
                      padding: "14px 18px",
                      borderRadius: "14px",
                      border: `1px solid ${border}`,
                      background: 'var(--background)',
                      color: textColor,
                      fontSize: "15px",
                      fontWeight: "600",
                      outline: "none",
                      boxShadow: "inset 0 2px 4px rgba(0,0,0,0.02)",
                      transition: "border-color 0.2s"
                    }}
                  />
                </div>
                <button
                  onClick={handleAddTask}
                  disabled={!newTaskTitle.trim()}
                  style={{
                    padding: "0 24px",
                    borderRadius: "14px",
                    border: "none",
                    background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                    color: "white",
                    fontWeight: "800",
                    cursor: "pointer",
                    fontSize: "15px",
                    opacity: newTaskTitle.trim() ? 1 : 0.4,
                    boxShadow: "0 8px 20px color-mix(in srgb, var(--primary), transparent 75%)",
                    transition: "all 0.2s"
                  }}
                >
                  Create Task
                </button>
              </div>
              
              <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "14px", color: subColor, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "color-mix(in srgb, var(--muted), transparent 70%)", padding: "6px 12px", borderRadius: "8px" }}>
                  <Calendar size={16} />
                  <span style={{ fontWeight: "700" }}>{formatDate(newTaskDate)}</span>
                </div>
                
                <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", userSelect: "none" }}>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <input 
                      type="checkbox" 
                      checked={isExam} 
                      onChange={e => setIsExam(e.target.checked)}
                      style={{ 
                        width: "18px", 
                        height: "18px", 
                        borderRadius: "5px", 
                        cursor: "pointer",
                        accentColor: "var(--destructive)"
                      }}
                    />
                  </div>
                  <span style={{ fontWeight: "700", fontSize: "13px", color: isExam ? "var(--destructive)" : subColor, transition: "color 0.2s" }}>
                    {isExam ? "🔥 Critical Deadline" : "Mark as Exam"}
                  </span>
                </label>

                {selectedDate && (
                  <button 
                    onClick={() => { setSelectedDate(null); setNewTaskDate(todayISO); }}
                    style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: "13px", marginLeft: "auto", fontWeight: "800", display: "flex", alignItems: "center", gap: "4px" }}
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            </div>

            {/* Task List (SCROLLABLE Area) */}
            <div style={{ 
              maxHeight: "500px", 
              overflowY: "auto", 
              paddingRight: "10px",
              scrollbarWidth: "thin",
              scrollbarColor: "var(--border) transparent"
            }}>
              {sortedTasks.length > 0 ? (
                <div style={{ display: "grid", gap: "2px" }}>
                  {sortedTasks.map((task: any) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      theme={theme}
                      onToggle={toggleTaskComplete}
                      onDelete={deleteTask}
                    />
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "60px 0", opacity: 0.5 }}>
                  <div style={{ fontSize: "40px", marginBottom: "16px" }}>✨</div>
                  <h3 style={{ fontSize: "16px", fontWeight: "700", margin: "0" }}>All caught up!</h3>
                  <p style={{ margin: "4px 0 0 0", fontSize: "14px" }}>
                    {selectedDate ? `No objectives found for ${formatDate(selectedDate)}` : "No pending objectives. Enjoy your day!"}
                  </p>
                </div>
              )}
            </div>
          </div>
          <QuickRevisionNotes />
        </div>

        {/* Right Column: Sidebar Stats & Assistant (4/12) */}
        <div className="lg:col-span-4 flex flex-col gap-8">
          
          {/* 1. Exam Countdown - Highlight Widget */}
          <div style={{ boxShadow: "0 15px 35px color-mix(in srgb, var(--destructive), transparent 90%)" }}>
             <ExamCountdown />
          </div>

          {/* 2. AI Assistant & Quick Notes */}
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <div style={{ background: bg, backdropFilter: "blur(20px)", borderRadius: "24px", padding: "24px", border: `1px solid ${border}`, boxShadow: "0 10px 30px rgba(0,0,0,0.03)" }}>
              <h4 style={{ margin: "0 0 16px 0", fontSize: "16px", fontWeight: "900", color: textColor, display: "flex", alignItems: "center", gap: "10px" }}>
                <Brain size={18} style={{ color: "var(--primary)" }} /> Knowledge Forge
              </h4>
              <RevisionQAHistory 
                onOpenSession={(id) => { setActiveSessionId(id); setShowQA(true); }}
                onNewChat={() => { setActiveSessionId(Date.now().toString()); setShowQA(true); }}
              />
            </div>
            <PracticeQuiz />
          </div>

          {/* 3. Small Stats Card (Optional extra) */}
          <div style={{ 
            background: "linear-gradient(135deg, var(--card), color-mix(in srgb, var(--muted), transparent 50%))", 
            padding: "24px", 
            borderRadius: "24px", 
            border: `1px solid ${border}`,
            display: "flex",
            alignItems: "center",
            gap: "16px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.02)"
          }}>
            <div style={{ width: "48px", height: "48px", borderRadius: "14px", background: "color-mix(in srgb, var(--secondary), transparent 85%)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--secondary)" }}>
              <ShieldCheck size={24} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: "12px", color: subColor, fontWeight: "700", textTransform: "uppercase" }}>Academic Standing</p>
              <p style={{ margin: 0, fontSize: "16px", color: textColor, fontWeight: "800" }}>Verified Scholar</p>
            </div>
          </div>
          
        </div>
    </div>
      <RevisionQA 
        isOpen={showQA} 
        onClose={() => setShowQA(false)} 
        activeSessionId={activeSessionId}
        files={[]}
        fileIds={[]}
      />
    </div>
  );
};

export default Dashboard;


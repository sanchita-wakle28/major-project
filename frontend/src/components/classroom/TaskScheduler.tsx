import { useState, useMemo } from "react";
import { useAppContext } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import { toast } from "sonner";
import { Plus, Check, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { toLocalISODate } from "../../lib/dateUtils";
import { XP_PENALTIES } from "../../data/badges";
import { applyPenalty, getLevelFromXP } from "../../lib/xpUtils";

interface ScheduledTask {
  id: number;
  title: string;
  scheduledDate: string;
  scheduledTime: string; // HH:MM format
  completed: boolean;
  completedOnTime?: boolean;
  completedAtCorrectTime?: boolean;
  hasTimeBonus?: boolean;
  createdAt: number; // timestamp for 24h cooldown
}

const MAX_TASKS_PER_24H = 3;

const TaskScheduler = () => {
  const { theme, currentUser } = useAppContext();
  const { updateCurrentUser } = useAuth();
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedHour, setSelectedHour] = useState("5");
  const [selectedMinute, setSelectedMinute] = useState("00");
  const [selectedPeriod, setSelectedPeriod] = useState<"AM" | "PM">("PM");
  const [viewMonth, setViewMonth] = useState(new Date());
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [taskToComplete, setTaskToComplete] = useState<number | null>(null);
  const [wantsTimeBonus, setWantsTimeBonus] = useState(false);

  // Convert 12h to 24h for storage
  const getTime24 = () => {
    let hour = parseInt(selectedHour);
    if (selectedPeriod === "PM" && hour !== 12) hour += 12;
    if (selectedPeriod === "AM" && hour === 12) hour = 0;
    return `${hour.toString().padStart(2, '0')}:${selectedMinute}`;
  };

  const scheduledTasks: ScheduledTask[] = (currentUser?.scheduledTasks || []) as ScheduledTask[];
  
  const today = toLocalISODate(new Date());

  // Count tasks created in last 24 hours - recalculates reactively
  const tasksCreatedInLast24Hours = useMemo(() => {
    const now = Date.now();
    const twentyFourHoursAgo = now - (24 * 60 * 60 * 1000);
    return scheduledTasks.filter(t => (t.createdAt || 0) > twentyFourHoursAgo).length;
  }, [scheduledTasks]);

  // Count tasks per date
  const getTaskCountForDate = (date: string) => {
    return scheduledTasks.filter(t => t.scheduledDate === date && !t.completed).length;
  };

  const addScheduledTask = () => {
    if (!newTaskTitle.trim() || !selectedDate || !currentUser) return;

    // Check if max tasks per 24h reached
    if (tasksCreatedInLast24Hours >= MAX_TASKS_PER_24H) {
      toast.error(`Maximum ${MAX_TASKS_PER_24H} tasks per 24 hours! Wait for cooldown.`);
      return;
    }

    const newTask: ScheduledTask = {
      id: Date.now(),
      title: newTaskTitle,
      scheduledDate: selectedDate,
      scheduledTime: wantsTimeBonus ? getTime24() : "",
      completed: false,
      hasTimeBonus: wantsTimeBonus,
      createdAt: Date.now()
    };

    updateCurrentUser({
      scheduledTasks: [...scheduledTasks, newTask]
    });

    setNewTaskTitle("");
    setSelectedDate("");
    setWantsTimeBonus(false);
    
    if (wantsTimeBonus) {
      toast.success(`Task scheduled for ${selectedHour}:${selectedMinute} ${selectedPeriod}! +15 XP on-time + 100 XP time bonus!`);
    } else {
      toast.success(`Task scheduled! +15 XP on-time completion.`);
    }
  };

  const handleCompleteClick = (taskId: number) => {
    setTaskToComplete(taskId);
    setConfirmDialogOpen(true);
  };

  const completeScheduledTask = () => {
    if (!currentUser || !taskToComplete) return;

    const task = scheduledTasks.find(t => t.id === taskToComplete);
    if (!task) return;

    const todayStr = toLocalISODate(new Date());
    const isOnDate = task.scheduledDate === todayStr;
    
      // Check if completed at the correct time (within 40 min window after scheduled time) - only if time bonus enabled
      let isAtCorrectTime = false;
      if (task.hasTimeBonus && task.scheduledTime) {
        const now = new Date();
        const currentHour = now.getHours();
        const currentMin = now.getMinutes();
        const [scheduledHour, scheduledMin] = task.scheduledTime.split(':').map(Number);
        
        const currentTotalMin = currentHour * 60 + currentMin;
        const scheduledTotalMin = scheduledHour * 60 + scheduledMin;
        const timeDiff = currentTotalMin - scheduledTotalMin;
        // Can get bonus from scheduled time up to 40 min after
        isAtCorrectTime = timeDiff >= 0 && timeDiff <= 40;
      }
    
    const updatedTasks = scheduledTasks.map(t =>
      t.id === taskToComplete ? { 
        ...t, 
        completed: true, 
        completedOnTime: isOnDate,
        completedAtCorrectTime: isOnDate && isAtCorrectTime
      } : t
    );

    let newXP = currentUser.xp;
    let message = "";

    if (isOnDate) {
      newXP += 15; // Base XP for completing on scheduled day
      message = "+15 XP for on-time completion!";
      
      if (task.hasTimeBonus && isAtCorrectTime) {
        newXP += 100; // Bonus for correct time slot (+100 XP)
        message = "🎉 +115 XP (15 on-time + 100 time slot bonus)!";
      }
    } else if (task.scheduledDate < todayStr) {
      // Missed the scheduled date - penalty
      newXP = Math.max(0, newXP - 5);
      message = "⚠️ Task completed late. -5 XP penalty.";
      
      // Add to penalty history
      const penaltyRecord = {
        type: "Scheduled task missed",
        amount: 5,
        date: new Date().toISOString()
      };
      updateCurrentUser({
        scheduledTasks: updatedTasks,
        xp: newXP,
        level: Math.floor(newXP / 100) + 1,
        penaltyHistory: [...(currentUser.penaltyHistory || []), penaltyRecord]
      });
      
      toast.warning(message);
      setConfirmDialogOpen(false);
      setTaskToComplete(null);
      return;
    } else {
      // Completed before scheduled date - no bonus
      message = "Task completed early (no time bonus)";
    }

    updateCurrentUser({
      scheduledTasks: updatedTasks,
      xp: newXP,
      level: Math.floor(newXP / 100) + 1
    });
    
    toast.success(message);
    setConfirmDialogOpen(false);
    setTaskToComplete(null);
  };

  const deleteScheduledTask = (taskId: number) => {
    if (!currentUser) return;
    
    // Calculate abandon penalty
    let newXP = currentUser.xp;
    let actualPenalty = 0;
    
    // Only apply penalty if task is not completed (abandoned)
    const task = scheduledTasks.find(t => t.id === taskId);
    if (task && !task.completed) {
      const penaltyResult = applyPenalty(currentUser.xp, XP_PENALTIES.ABANDONED_SCHEDULED_TASK);
      newXP = penaltyResult.newXP;
      actualPenalty = penaltyResult.actualPenalty;
      
      if (actualPenalty > 0) {
        const penaltyRecord = {
          type: "Abandoned Scheduled Task",
          amount: actualPenalty,
          date: new Date().toISOString()
        };
        
        updateCurrentUser({
          scheduledTasks: scheduledTasks.filter(t => t.id !== taskId),
          xp: newXP,
          level: getLevelFromXP(newXP),
          penaltyHistory: [...(currentUser.penaltyHistory || []), penaltyRecord]
        });
        
        toast.warning(`Task abandoned! -${actualPenalty} XP penalty applied.`);
        return;
      }
    }
    
    updateCurrentUser({
      scheduledTasks: scheduledTasks.filter(t => t.id !== taskId)
    });
    toast.warning("Scheduled task removed");
  };

  // Calendar logic with 3-year limit
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];
    
    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }
    
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  };

  const getTasksForDate = (date: Date) => {
    const dateStr = toLocalISODate(date);
    return scheduledTasks.filter(t => t.scheduledDate === dateStr);
  };

  const formatMonth = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // 3 year limit for calendar navigation
  const now = new Date();
  const minDate = new Date(now.getFullYear() - 1, 0, 1);
  const maxDate = new Date(now.getFullYear() + 2, 11, 31);

  const prevMonth = () => {
    const newMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1);
    if (newMonth >= minDate) {
      setViewMonth(newMonth);
    }
  };

  const nextMonth = () => {
    const newMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
    if (newMonth <= maxDate) {
      setViewMonth(newMonth);
    }
  };

  const upcomingTasks = scheduledTasks.filter(t => !t.completed && t.scheduledDate >= today)
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  const canSelectDate = (dateStr: string) => {
    if (dateStr <= today) return false;
    return true;
  };

  // Helper to convert 24h time to 12h format for display
  const formatTime12h = (time24: string) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const hours12 = hours % 12 || 12;
    return `${hours12}:${minutes.toString().padStart(2, '0')} ${period}`;
  };

  const tasksRemaining = MAX_TASKS_PER_24H - tasksCreatedInLast24Hours;

  return (
    <div style={{
      padding: "30px",
      borderRadius: "24px",
      background: "color-mix(in srgb, var(--card), transparent 20%)",
      color: "var(--foreground)",
      boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
      border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
      backdropFilter: "blur(16px)"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
        <h2 style={{ margin: 0, fontWeight: "800", fontSize: "22px" }}>Task Scheduler</h2>
      </div>

      {/* Rules Info */}
      <div style={{
        display: "flex",
        gap: "12px",
        marginBottom: "24px",
        flexWrap: "wrap"
      }}>
        <span style={{
          fontSize: "12px",
          padding: "6px 12px",
          borderRadius: "6px",
          background: "color-mix(in srgb, var(--secondary), transparent 80%)",
          color: "var(--secondary)",
          fontWeight: "700"
        }}>+15 XP on-time</span>
        <span style={{
          fontSize: "12px",
          padding: "6px 12px",
          borderRadius: "6px",
          background: "color-mix(in srgb, var(--primary), transparent 80%)",
          color: "var(--primary)",
          fontWeight: "700"
        }}>+100 XP time bonus</span>
        <span style={{
          fontSize: "12px",
          padding: "6px 12px",
          borderRadius: "6px",
          background: "color-mix(in srgb, var(--destructive), transparent 80%)",
          color: "var(--destructive)",
          fontWeight: "700"
        }}>-5 XP if missed</span>
        <span style={{
          fontSize: "12px",
          padding: "6px 12px",
          borderRadius: "6px",
          background: "color-mix(in srgb, var(--muted), transparent 80%)",
          color: "var(--muted-foreground)",
          fontWeight: "700"
        }}>{tasksRemaining} tasks left (24h)</span>
      </div>

      {/* Add new scheduled task */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        marginBottom: "24px"
      }}>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <input
            type="text"
            placeholder="Task title..."
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            style={{
              flex: 2,
              minWidth: "180px",
              padding: "14px 18px",
              borderRadius: "12px",
              border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
              background: "color-mix(in srgb, var(--background), transparent 50%)",
              color: "var(--foreground)",
              outline: "none",
              fontSize: "15px",
              fontWeight: "600"
            }}
          />
        </div>

        {/* Time Bonus Toggle */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          padding: "16px 20px",
          borderRadius: "14px",
          background: "color-mix(in srgb, var(--primary), transparent 90%)",
          flexWrap: "wrap",
          border: "1px solid color-mix(in srgb, var(--primary), transparent 80%)"
        }}>
          <span style={{ fontWeight: "700", fontSize: "14px" }}>Want +100 XP time bonus?</span>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => setWantsTimeBonus(true)}
              style={{
                padding: "8px 20px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
                background: wantsTimeBonus ? "var(--secondary)" : "color-mix(in srgb, var(--muted), transparent 80%)",
                color: wantsTimeBonus ? "var(--secondary-foreground)" : "var(--foreground)",
                fontSize: "14px",
                fontWeight: "700"
              }}
            >
              Yes
            </button>
            <button
              onClick={() => setWantsTimeBonus(false)}
              style={{
                padding: "8px 20px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
                background: !wantsTimeBonus ? "var(--destructive)" : "color-mix(in srgb, var(--muted), transparent 80%)",
                color: !wantsTimeBonus ? "var(--destructive-foreground)" : "var(--foreground)",
                fontSize: "14px",
                fontWeight: "700"
              }}
            >
              No
            </button>
          </div>
        </div>

        {/* Time input - only show if user wants time bonus */}
        {wantsTimeBonus && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "14px 18px",
            borderRadius: "12px",
            background: "color-mix(in srgb, var(--muted), transparent 85%)",
            flexWrap: "wrap",
            border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`
          }}>
            <span style={{ fontWeight: "700", fontSize: "14px" }}>Set Time:</span>
            <input
              type="number"
              min={1}
              max={12}
              value={selectedHour}
              onChange={(e) => {
                const val = Math.min(12, Math.max(1, parseInt(e.target.value) || 1));
                setSelectedHour(val.toString());
              }}
              style={{
                width: "50px",
                padding: "10px",
                borderRadius: "8px",
                border: "none",
                background: "color-mix(in srgb, var(--muted), transparent 70%)",
                color: "var(--foreground)",
                outline: "none",
                textAlign: "center",
                fontSize: "16px",
                fontWeight: "700"
              }}
            />
            <span style={{ fontWeight: "700", fontSize: "18px" }}>:</span>
            <input
              type="number"
              min={0}
              max={59}
              value={selectedMinute}
              onChange={(e) => {
                const val = Math.min(59, Math.max(0, parseInt(e.target.value) || 0));
                setSelectedMinute(val.toString().padStart(2, '0'));
              }}
              style={{
                width: "50px",
                padding: "10px",
                borderRadius: "8px",
                border: "none",
                background: "color-mix(in srgb, var(--muted), transparent 70%)",
                color: "var(--foreground)",
                outline: "none",
                textAlign: "center",
                fontSize: "16px",
                fontWeight: "700"
              }}
            />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as "AM" | "PM")}
              style={{
                padding: "10px 14px",
                borderRadius: "8px",
                border: "none",
                background: "color-mix(in srgb, var(--muted), transparent 70%)",
                color: "var(--foreground)",
                outline: "none",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "700"
              }}
            >
              <option value="AM" style={{ background: "var(--card)" }}>AM</option>
              <option value="PM" style={{ background: "var(--card)" }}>PM</option>
            </select>
          </div>
        )}

        <button
          onClick={addScheduledTask}
          disabled={!newTaskTitle.trim() || !selectedDate || tasksRemaining <= 0}
          style={{
            padding: "14px 28px",
            borderRadius: "12px",
            border: "none",
            cursor: "pointer",
            background: "linear-gradient(135deg, var(--primary), var(--secondary))",
            color: "var(--primary-foreground)",
            fontWeight: "700",
            fontSize: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            opacity: (!newTaskTitle.trim() || !selectedDate || tasksRemaining <= 0) ? 0.5 : 1
          }}
        >
          <Plus size={20} /> Schedule Task
        </button>
      </div>

      {/* Calendar View - Single big calendar */}
      <div style={{ marginBottom: "24px" }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "16px"
        }}>
          <button onClick={prevMonth} style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            fontSize: "24px",
            fontWeight: "700",
            color: "var(--foreground)",
            padding: "8px 16px"
          }}>←</button>
          <h3 style={{ margin: 0, fontWeight: "700", fontSize: "20px" }}>{formatMonth(viewMonth)}</h3>
          <button onClick={nextMonth} style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            fontSize: "24px",
            fontWeight: "700",
            color: "var(--foreground)",
            padding: "8px 16px"
          }}>→</button>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gap: "6px",
          textAlign: "center"
        }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} style={{
              padding: "10px",
              fontSize: "14px",
              fontWeight: "700",
              color: "#94a3b8"
            }}>{day}</div>
          ))}
          
          {getDaysInMonth(viewMonth).map((date, idx) => {
            if (!date) {
              return <div key={`empty-${idx}`} style={{ padding: "10px" }}></div>;
            }
            
            const tasksForDay = getTasksForDate(date);
            const dateStr = toLocalISODate(date);
            const isToday = dateStr === today;
            const taskCount = tasksForDay.filter(t => !t.completed).length;
            const canSelect = canSelectDate(dateStr);
            
            return (
              <div
                key={dateStr}
                onClick={() => canSelect && setSelectedDate(dateStr)}
                style={{
                  padding: "12px",
                  borderRadius: "10px",
                  cursor: canSelect ? "pointer" : "not-allowed",
                  background: isToday 
                    ? "color-mix(in srgb, var(--primary), transparent 70%)" 
                    : selectedDate === dateStr 
                      ? "color-mix(in srgb, var(--secondary), transparent 70%)" 
                      : "transparent",
                  border: taskCount > 0 
                    ? `2px solid var(--secondary)` 
                    : `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
                  position: "relative",
                  opacity: canSelect ? 1 : 0.4
                }}
              >
                <span style={{ fontSize: "16px", fontWeight: "600" }}>{date.getDate()}</span>
                {taskCount > 0 && (
                  <div style={{
                    position: "absolute",
                    bottom: "4px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontSize: "11px",
                    fontWeight: "700",
                    color: 'var(--secondary)'
                  }}>{taskCount}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming Tasks */}
      <div>
        <h3 style={{ marginBottom: "16px", fontWeight: "700", fontSize: "18px" }}>
          Upcoming Tasks
        </h3>
        
        {upcomingTasks.length === 0 ? (
          <p style={{ opacity: 0.6, textAlign: "center", padding: "20px", fontWeight: "600" }}>
            No scheduled tasks. Add one above!
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "300px", overflowY: "auto" }}>
            {upcomingTasks.map(task => {
              const isToday = task.scheduledDate === today;
              const taskDate = new Date(task.scheduledDate);
              const formattedDate = taskDate.toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
              });
              
              return (
                <div key={task.id} style={{
                  padding: "16px",
                  borderRadius: "14px",
                  background: isToday 
                    ? "color-mix(in srgb, var(--secondary), transparent 85%)" 
                    : "color-mix(in srgb, var(--muted), transparent 90%)",
                  border: isToday ? "2px solid color-mix(in srgb, var(--secondary), transparent 60%)" : "1px solid color-mix(in srgb, var(--border), transparent 70%)",
                  display: "flex",
                  alignItems: "center",
                  gap: "14px"
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: "700", marginBottom: "6px", fontSize: "16px" }}>{task.title}</div>
                    <div style={{ 
                      fontSize: "14px", 
                      color: isToday ? "#20C997" : "#94a3b8",
                      fontWeight: "600",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flexWrap: "wrap"
                    }}>
                      <span>{isToday ? "Today" : formattedDate}</span>
                      {task.hasTimeBonus && task.scheduledTime && (
                        <>
                          <span>•</span>
                          <span>{formatTime12h(task.scheduledTime)}</span>
                          <span style={{ color: "var(--secondary)", fontWeight: "800" }}>+100 XP bonus</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {(() => {
                    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
                    let isTimeValid = true;
                    if (isToday && task.hasTimeBonus && task.scheduledTime) {
                      const [h, m] = task.scheduledTime.split(':').map(Number);
                      const scheduledTotalMin = h * 60 + m;
                      isTimeValid = currentTotalMin >= scheduledTotalMin;
                    }
                    const canCompleteNow = isToday && isTimeValid;
                    
                    return (
                      <button
                        onClick={() => handleCompleteClick(task.id)}
                        disabled={!canCompleteNow}
                        title={canCompleteNow ? "Complete task" : (isToday ? "Complete after scheduled time" : "Can only complete on scheduled day")}
                        style={{
                          width: "40px",
                          height: "40px",
                          borderRadius: "10px",
                          border: "none",
                          cursor: canCompleteNow ? "pointer" : "not-allowed",
                          background: canCompleteNow ? "rgba(32,201,151,0.25)" : "rgba(128,128,128,0.2)",
                          color: canCompleteNow ? "#20C997" : "#94a3b8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          opacity: canCompleteNow ? 1 : 0.5
                        }}
                      >
                        <Check size={20} />
                      </button>
                    );
                  })()}
                  
                  <button
                    onClick={() => deleteScheduledTask(task.id)}
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      border: "none",
                      cursor: "pointer",
                      background: "rgba(239,68,68,0.2)",
                      color: "#ef4444",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Complete Scheduled Task?</AlertDialogTitle>
            <AlertDialogDescription>
              Complete this task now to earn XP. Completing at the scheduled time gives you a +100 XP bonus!
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setConfirmDialogOpen(false);
              setTaskToComplete(null);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={completeScheduledTask} style={{
              background: "linear-gradient(135deg, #007BFF, #20C997)",
              color: "#fff"
            }}>
              <Check size={16} style={{ marginRight: "6px" }} />
              Complete Task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TaskScheduler;

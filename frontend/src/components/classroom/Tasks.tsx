import { useState } from "react";
import { useAppContext } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import { toast } from "sonner";
import { calculateSessionXP, getLevelFromXP } from "../../lib/xpUtils";

interface TaskWithDuration {
  id: number;
  title: string;
  completed: boolean;
  durationMinutes: number;
}

const Tasks = () => {
  const { 
    theme, currentUser, deleteTask, 
    setTime, setRunning, running,
    setActiveTaskTitle, activeTaskTitle,
    setActiveTaskId, activeTaskId,
    setActiveTaskDuration,
    setSessionType
  } = useAppContext();
  const { updateCurrentUser } = useAuth();
  const [newTask, setNewTask] = useState("");
  const [taskDuration, setTaskDuration] = useState(25);

  const startTask = (taskId: number) => {
    const task = currentUser?.tasks.find(t => t.id === taskId) as TaskWithDuration | undefined;
    if (!task || task.completed) return;
    
    const duration = Math.min(120, task.durationMinutes || 25);
    
    // Link this task to the timer AND store the original duration directly
    setActiveTaskTitle(task.title);
    setActiveTaskId(task.id);
    setActiveTaskDuration(duration); // Store original duration for accurate XP/break calculation
    setTime(duration * 60);
    setSessionType(duration === 25 ? "focus" : "custom");
    setRunning(true);
    
    toast.info(`Timer started: ${task.title} (${duration} min)`);
  };

  const handleAdd = () => {
    if (!newTask.trim() || !currentUser) return;
    
    // Case-insensitive duplicate check
    const isDuplicate = currentUser.tasks.some(
      t => t.title.toLowerCase() === newTask.trim().toLowerCase()
    );
    if (isDuplicate) {
      toast.error("A task with this name already exists!");
      return;
    }
    
    // Clamp duration between 1 and 120
    const clampedDuration = Math.min(120, Math.max(1, taskDuration));
    
    const newTaskObj: TaskWithDuration = {
      id: Date.now(),
      title: newTask,
      completed: false,
      durationMinutes: clampedDuration
    };
    
    const updatedTasks = [...currentUser.tasks, newTaskObj];
    
    // NO XP for creating tasks - XP only comes from completing focus timer
    updateCurrentUser({
      tasks: updatedTasks
    });
    
    toast.success(`Task added: ${newTask}`);
    setNewTask("");
    setTaskDuration(25);
  };

  const stopActiveTask = () => {
    setActiveTaskTitle(null);
    setActiveTaskId(null);
    setActiveTaskDuration(null);
    setRunning(false);
    setTime(25 * 60);
    toast.warning("Task timer stopped - no XP earned");
  };

  // Handle task completion via timer finish (called from Timer component via context)
  // Tasks can ONLY be marked complete when their timer finishes naturally

  return (
    <div style={{
      flex: 1,
      padding: "32px",
      borderRadius: "24px",
      minWidth: "320px",
      background: "color-mix(in srgb, var(--card), transparent 20%)",
      color: "var(--foreground)",
      boxShadow: "0 12px 48px rgba(0,0,0,0.12)",
      border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
      backdropFilter: "blur(12px)"
    }}>
      <h2 style={{ 
        marginBottom: "24px", 
        fontSize: "26px", 
        fontWeight: "800",
        letterSpacing: "-0.02em"
      }}>Tasks</h2>

      {/* Active Task Indicator */}
      {activeTaskTitle && (
        <div style={{
          padding: "18px",
          borderRadius: "16px",
          background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 85%), color-mix(in srgb, var(--secondary), transparent 85%))",
          border: "2px solid color-mix(in srgb, var(--secondary), transparent 60%)",
          marginBottom: "24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between"
        }}>
          <div>
            <div style={{ 
              fontSize: "13px", 
              fontWeight: "700", 
              color: "var(--muted-foreground)",
              marginBottom: "6px" 
            }}>
              Active in Timer
            </div>
            <div style={{ 
              fontWeight: "800", 
              fontSize: "18px",
              color: "var(--foreground)"
            }}>{activeTaskTitle}</div>
          </div>
          <button onClick={stopActiveTask} style={{
            padding: "10px 20px",
            borderRadius: "10px",
            border: "none",
            cursor: "pointer",
            background: "var(--destructive)",
            color: "var(--destructive-foreground)",
            fontSize: "14px",
            fontWeight: "700"
          }}>
            Stop
          </button>
        </div>
      )}

      {/* Add Task Form */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "24px", flexWrap: "wrap" }}>
        <input
          type="text"
          value={newTask}
          onChange={e => setNewTask(e.target.value)}
          onKeyPress={e => e.key === "Enter" && handleAdd()}
          placeholder="Add a new task..."
          style={{
            flex: 2,
            minWidth: "200px",
            padding: "14px 18px",
            borderRadius: "12px",
            border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
            background: "color-mix(in srgb, var(--background), transparent 50%)",
            color: "var(--foreground)",
            outline: "none",
            fontSize: "16px",
            fontWeight: "500"
          }}
        />
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "10px 16px",
          borderRadius: "12px",
          background: "color-mix(in srgb, var(--background), transparent 50%)",
          border: "1px solid color-mix(in srgb, var(--border), transparent 50%)"
        }}>
          <input
            type="number"
            value={taskDuration}
            onChange={e => setTaskDuration(Math.min(120, Math.max(0, parseInt(e.target.value) || 0)))}
            min={0}
            max={120}
            style={{
              width: "55px",
              padding: "6px",
              borderRadius: "8px",
              border: "none",
              background: "transparent",
              color: "var(--foreground)",
              outline: "none",
              textAlign: "center",
              fontSize: "16px",
              fontWeight: "600"
            }}
          />
          <span style={{ fontSize: "14px", color: "#94a3b8", fontWeight: "500" }}>min</span>
        </div>
        <button onClick={handleAdd} style={{
          padding: "14px 28px",
          borderRadius: "12px",
          border: "none",
          cursor: "pointer",
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "var(--primary-foreground)",
          fontWeight: "700",
          whiteSpace: "nowrap",
          fontSize: "16px"
        }}>Add Task</button>
      </div>

      {/* Task List */}
      <ul style={{ listStyle: "none", padding: 0, maxHeight: "450px", overflowY: "auto" }}>
        {/* Only show pending tasks - focusing on what needs to be done */}
        {currentUser?.tasks.filter(t => !t.completed).map(task => {
          const taskWithDuration = task as TaskWithDuration;
          const duration = Math.min(120, taskWithDuration.durationMinutes || 25);
          const xpValue = calculateSessionXP(duration, true);
          const isActive = activeTaskId === task.id;
          
          return (
            <li key={task.id} style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "18px",
              borderRadius: "14px",
              marginBottom: "12px",
              background: isActive 
                ? "color-mix(in srgb, var(--secondary), transparent 80%)"
                : "color-mix(in srgb, var(--muted), transparent 85%)",
              border: isActive ? "2px solid var(--secondary)" : "1px solid color-mix(in srgb, var(--border), transparent 70%)"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1 }}>
                {/* Visual indicator only - no checkbox functionality */}
                <div
                  style={{ 
                    width: "22px", 
                    height: "22px", 
                    borderRadius: "6px",
                    border: task.completed 
                      ? "none" 
                      : `2px solid var(--border)`,
                    background: task.completed ? "var(--secondary)" : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--secondary-foreground)",
                    fontSize: "14px",
                    fontWeight: "800"
                  }}
                  title={task.completed ? "Completed" : "Complete timer to finish task"}
                >
                  {task.completed && "✓"}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{
                      textDecoration: task.completed ? "line-through" : "none",
                      opacity: task.completed ? 0.6 : 1,
                      fontWeight: "800",
                      fontSize: "17px",
                      letterSpacing: "-0.01em",
                      color: "var(--foreground)"
                    }}>{task.title}</span>
                    {(task as any).verified && (
                      <span style={{ fontSize: "10px", background: "color-mix(in srgb, var(--secondary), transparent 85%)", color: "var(--secondary)", padding: "2px 6px", borderRadius: "5px", fontWeight: "700" }}>
                        ✓ Verified
                      </span>
                    )}
                  </div>
                  <div style={{ 
                    fontSize: "14px", 
                    color: "var(--muted-foreground)", 
                    marginTop: "4px",
                    fontWeight: "700"
                  }}>
                    {duration} min {duration >= 20 && !task.completed && `• +${duration} XP`}
                    {duration < 20 && !task.completed && " • no XP"}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "10px", marginLeft: "12px", alignItems: "center" }}>
                {!task.completed && !isActive && (
                  <button onClick={() => startTask(task.id)} style={{
                    background: "var(--secondary)",
                    border: "none",
                    borderRadius: "10px",
                    color: "var(--secondary-foreground)",
                    cursor: "pointer",
                    padding: "8px 16px",
                    fontSize: "14px",
                    fontWeight: "800"
                  }}>
                    Start
                  </button>
                )}
                <button onClick={() => deleteTask(task.id)} style={{
                  background: "var(--destructive)",
                  border: "none",
                  borderRadius: "10px",
                  color: "var(--destructive-foreground)",
                  cursor: "pointer",
                  padding: "8px 16px",
                  fontSize: "14px",
                  fontWeight: "700"
                }}>Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
      <div style={{ 
        marginTop: "16px", 
        fontSize: "12px", 
        color: "var(--muted-foreground)", 
        background: "color-mix(in srgb, var(--muted), transparent 90%)", 
        padding: "10px", 
        borderRadius: "10px",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        fontWeight: "600"
      }}>
        <span style={{ fontSize: "16px" }}>🛡️</span>
        Only tasks finished via the timer are "Verified" and count towards XP/Badges.
      </div>
    </div>
  );
};

export default Tasks;


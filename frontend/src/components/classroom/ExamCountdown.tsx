import { useAppContext } from "../../context/AppContext";
import { Clock, AlertTriangle, Calendar } from "lucide-react";

export const ExamCountdown = () => {
  const { currentUser } = useAppContext();
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const examTasks = (currentUser?.tasks || [])
    .filter(t => t.isExam && !t.completed && t.dueDate)
    .map(t => {
      const dueDate = new Date(t.dueDate!);
      dueDate.setHours(0, 0, 0, 0);
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return { ...t, diffDays };
    })
    .filter(t => t.diffDays >= 0)
    .sort((a, b) => a.diffDays - b.diffDays)
    .slice(0, 3);

  if (examTasks.length === 0) return null;

  return (
    <div style={{
      background: "linear-gradient(135deg, hsl(var(--destructive) / 0.1), hsl(var(--primary) / 0.1))",
      border: "1px solid hsl(var(--destructive) / 0.2)",
      borderRadius: "20px",
      padding: "20px",
      marginBottom: "20px"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
        <div style={{ width: "32px", height: "32px", borderRadius: "8px", background: "hsl(var(--destructive))", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
          <AlertTriangle size={18} />
        </div>
        <h3 style={{ fontSize: "16px", fontWeight: "800", margin: 0, color: "hsl(var(--foreground))" }}>Upcoming Exams & Deadlines</h3>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {examTasks.map(task => (
          <div key={task.id} style={{ 
            background: "hsl(var(--card))", 
            padding: "14px", 
            borderRadius: "14px", 
            border: "1px solid hsl(var(--border) / 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: "800", fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: "4px" }}>
                {task.title}
              </div>
              <div style={{ fontSize: "12px", color: "hsl(var(--muted-foreground))", display: "flex", alignItems: "center", gap: "4px" }}>
                <Calendar size={12} /> {task.dueDate}
              </div>
            </div>
            
            <div style={{ 
              textAlign: "right",
              paddingLeft: "12px"
            }}>
              <div style={{ 
                fontSize: "20px", 
                fontWeight: "900", 
                color: task.diffDays <= 2 ? "hsl(var(--destructive))" : "hsl(var(--primary))",
                lineHeight: 1
              }}>
                {task.diffDays === 0 ? "TODAY" : task.diffDays}
              </div>
              <div style={{ fontSize: "10px", fontWeight: "800", opacity: 0.7 }}>
                {task.diffDays === 0 ? "" : task.diffDays === 1 ? "DAY LEFT" : "DAYS LEFT"}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

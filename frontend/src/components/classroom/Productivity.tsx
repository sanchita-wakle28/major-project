import Timer from "./Timer";
import Tasks from "./Tasks";
import DetailedAnalytics from "./DetailedAnalytics";
import TaskScheduler from "./TaskScheduler";
import StreakCalendar from "./StreakCalendar";

const Productivity = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: "30px", padding: "20px" }}>
    {/* Timer and Tasks side by side */}
    <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "flex-start" }}>
      <Timer />
      <Tasks />
    </div>
    
    {/* 1. Task Scheduler */}
    <TaskScheduler />
    
    {/* 2. Streak Calendar */}
    <StreakCalendar />
    
    {/* 3. Pomodoro Breakdown + 4. Insights */}
    <DetailedAnalytics />
  </div>
);

export default Productivity;


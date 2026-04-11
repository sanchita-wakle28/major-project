import { useAppContext } from "../../context/AppContext";
import { Clock, Target, TrendingUp, Timer } from "lucide-react";

const DetailedAnalytics = () => {
  const { theme, currentUser } = useAppContext();

  if (!currentUser) return null;

  // Get data from user - these update in real-time when completePomodoroSession is called
  const dailyData = currentUser.dailyData || [];
  const weeklyData = currentUser.weeklyData || [];
  
  // Calculate totals from actual data
  const totalDailyHours = dailyData.reduce((sum, d) => sum + d.hours, 0);
  const totalWeeklyHours = weeklyData.reduce((sum, w) => sum + w.hours, 0);
  
  // Average calculations (avoid division by zero)
  const avgDailyHours = dailyData.length > 0 ? totalDailyHours / dailyData.length : 0;
  const avgWeeklyHours = weeklyData.length > 0 ? totalWeeklyHours / weeklyData.length : 0;

  // Pomodoro stats - directly from user data (updated in real-time)
  const totalSessions = currentUser.pomodoroSessions || 0;
  const totalMinutes = currentUser.totalStudyMinutes || 0;
  
  // Calculate sessions per day based on streak calendar study days
  const streakCalendar = currentUser.streakCalendar || [];
  const totalStudyDays = streakCalendar.filter(s => s.studyCompleted).length || 1; // At least 1 to avoid division by 0
  
  // Sessions per study day (more meaningful metric)
  const sessionsPerDay = Math.round((totalSessions / totalStudyDays) * 10) / 10;
  
  // Sessions per week (assuming 4 weeks of data)
  const sessionsPerWeek = Math.round(totalSessions / 4);


  // Get max values for chart scaling - always have minimum of 1 for proper display
  const maxDaily = Math.max(...dailyData.map(d => d.hours), 0.1);
  const maxWeekly = Math.max(...weeklyData.map(w => w.hours), 1);

  const StatCard = ({ icon: Icon, label, value, subvalue, color }: {
    icon: any;
    label: string;
    value: string;
    subvalue?: string;
    color: string;
  }) => (
    <div style={{
      flex: 1,
      minWidth: "180px",
      padding: "20px",
      borderRadius: "16px",
      background: "color-mix(in srgb, var(--muted), transparent 85%)",
      border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
        <div style={{
          width: "36px",
          height: "36px",
          borderRadius: "10px",
          background: `${color}20`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }}>
          <Icon size={18} color={color} />
        </div>
        <span style={{ fontSize: "13px", opacity: 0.7 }}>{label}</span>
      </div>
      <div style={{ fontSize: "28px", fontWeight: "700", marginBottom: "4px" }}>{value}</div>
      {subvalue && (
        <div style={{ fontSize: "12px", opacity: 0.6 }}>{subvalue}</div>
      )}
    </div>
  );

  return (
    <div style={{
      padding: "30px",
      borderRadius: "20px",
      background: "color-mix(in srgb, var(--card), transparent 20%)",
      color: "var(--foreground)",
      boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
      border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
      backdropFilter: "blur(12px)"
    }}>
      <h2 style={{ marginBottom: "24px" }}>📊 Pomodoro Breakdown</h2>

      {/* Charts - iPhone Health Style with thick bars */}
      <div style={{ display: "flex", gap: "40px", flexWrap: "wrap", marginBottom: "40px" }}>
        {/* Daily Focus Chart */}
        <div style={{ flex: 1, minWidth: "300px" }}>
          <h4 style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px", fontWeight: "700", fontSize: "16px" }}>
            <Clock size={20} color="var(--primary)" /> Daily Focus Hours
          </h4>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "6px", height: "320px", padding: "10px 0" }}>
            {dailyData.map(d => (
              <div key={d.day} style={{ 
                flex: 1, 
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                gap: "12px",
                height: "100%",
                justifyContent: "flex-end"
              }}>
                <div style={{
                  width: "80%",
                  height: d.hours > 0 ? `${Math.max((d.hours / maxDaily) * 85, 15)}%` : "60px",
                  background: d.hours > 0 
                    ? "linear-gradient(180deg, var(--primary) 0%, var(--secondary) 100%)"
                    : "color-mix(in srgb, var(--primary), transparent 85%)",
                  borderRadius: "10px",
                  minHeight: "60px",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "center",
                  paddingTop: "10px",
                  transition: "all 0.5s ease",
                  boxShadow: d.hours > 0 ? "0 4px 12px rgba(0,123,255,0.3)" : "inset 0 0 0 1px rgba(0,123,255,0.3)",
                  border: d.hours === 0 ? "1px dashed rgba(0,123,255,0.4)" : "none"
                }}>
                  <span style={{ 
                    fontSize: "14px", 
                    color: d.hours > 0 ? "var(--primary-foreground)" : "var(--primary)", 
                    fontWeight: "700",
                    opacity: d.hours > 0 ? 1 : 0.7
                  }}>
                    {d.hours.toFixed(1)}h
                  </span>
                </div>
                <span style={{ fontSize: "14px", color: "var(--muted-foreground)", fontWeight: "600" }}>{d.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly Trend Chart */}
        <div style={{ flex: 1, minWidth: "300px" }}>
          <h4 style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px", fontWeight: "700", fontSize: "16px" }}>
            <TrendingUp size={20} color="var(--secondary)" /> Weekly Trend
          </h4>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", height: "320px", padding: "10px 0" }}>
            {weeklyData.map(w => (
              <div key={w.week} style={{ 
                flex: 1, 
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                gap: "12px",
                height: "100%",
                justifyContent: "flex-end"
              }}>
                <div style={{
                  width: "80%",
                  height: w.hours > 0 ? `${Math.max((w.hours / maxWeekly) * 85, 15)}%` : "60px",
                  background: w.hours > 0 
                    ? "linear-gradient(180deg, var(--secondary) 0%, var(--primary) 100%)"
                    : "color-mix(in srgb, var(--secondary), transparent 85%)",
                  borderRadius: "10px",
                  minHeight: "60px",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "center",
                  paddingTop: "10px",
                  transition: "all 0.5s ease",
                  boxShadow: w.hours > 0 ? "0 4px 12px rgba(255,126,95,0.3)" : "inset 0 0 0 1px rgba(255,126,95,0.3)",
                  border: w.hours === 0 ? "1px dashed rgba(255,126,95,0.4)" : "none"
                }}>
                  <span style={{ 
                    fontSize: "14px", 
                    color: w.hours > 0 ? "var(--secondary-foreground)" : "var(--secondary)", 
                    fontWeight: "700",
                    opacity: w.hours > 0 ? 1 : 0.7
                  }}>
                    {w.hours < 1 && w.hours > 0 ? `${Math.round(w.hours * 60)}m` : `${w.hours.toFixed(1)}h`}
                  </span>
                </div>
                <span style={{ fontSize: "14px", color: "var(--muted-foreground)", fontWeight: "600" }}>{w.week}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pomodoro Breakdown Stats */}
      <div style={{ 
        padding: "24px", 
        borderRadius: "16px",
        background: "color-mix(in srgb, var(--muted), transparent 90%)",
        border: "1px solid color-mix(in srgb, var(--border), transparent 70%)",
        marginBottom: "30px"
      }}>
        <h4 style={{ marginBottom: "20px", fontWeight: "700", fontSize: "16px" }}>Session Stats</h4>
        <div style={{ display: "flex", gap: "40px", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "13px", opacity: 0.6, marginBottom: "6px", fontWeight: "500" }}>Valid Sessions</div>
            <div style={{ fontSize: "32px", fontWeight: "800" }}>{totalSessions}</div>
          </div>
          <div>
            <div style={{ fontSize: "13px", opacity: 0.6, marginBottom: "6px", fontWeight: "500" }}>Total Focus Time</div>
            <div style={{ fontSize: "32px", fontWeight: "800" }}>
              {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
            </div>
          </div>
          <div>
            <div style={{ fontSize: "13px", opacity: 0.6, marginBottom: "6px", fontWeight: "500" }}>Tasks Completed</div>
            <div style={{ fontSize: "32px", fontWeight: "800" }}>{currentUser.completedTasks || 0}</div>
          </div>
        </div>
      </div>

      {/* Insights Section */}
      <div style={{ 
        padding: "24px", 
        borderRadius: "16px",
        background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 90%), color-mix(in srgb, var(--secondary), transparent 90%))",
        border: "1px solid color-mix(in srgb, var(--primary), transparent 80%)"
      }}>
        <h4 style={{ marginBottom: "20px", fontWeight: "700", fontSize: "16px", color: "var(--primary)" }}>💡 Insights</h4>
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
          <StatCard
            icon={Clock}
            label="Avg Daily Focus"
            value={`${avgDailyHours.toFixed(1)}h`}
            subvalue="hours per day"
            color="#007BFF"
          />
          <StatCard
            icon={TrendingUp}
            label="Avg Weekly Trend"
            value={`${avgWeeklyHours.toFixed(0)}h`}
            subvalue="hours per week"
            color="#FF7E5F"
          />
          <StatCard
            icon={Target}
            label="Pomodoros/Day"
            value={sessionsPerDay.toString()}
            subvalue={`${Math.round(sessionsPerDay * 25)} mins/day`}
            color="#20C997"
          />
          <StatCard
            icon={Timer}
            label="Pomodoros/Week"
            value={sessionsPerWeek.toString()}
            subvalue={`${totalMinutes} total mins`}
            color="#8B5CF6"
          />
        </div>
      </div>
    </div>
  );
};

export default DetailedAnalytics;

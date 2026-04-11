import { useState } from "react";
import { useAppContext } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import { Flame, TrendingUp, BookOpen, ChevronLeft, ChevronRight, Calendar, RefreshCw } from "lucide-react";
import { toLocalISODate } from "../../lib/dateUtils";

interface StreakDay {
  date: string;
  loggedIn: boolean;
  studyCompleted: boolean;
}

const StreakCalendar = () => {
  const { theme, currentUser } = useAppContext();
  const { updateCurrentUser } = useAuth();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  if (!currentUser) return null;

  // Available years to view (only 2025 and 2026)
  const availableYears = [2025, 2026];

  // Get streak data from user or initialize
  let streakData: StreakDay[] = [];
  try {
    streakData = typeof currentUser.streakCalendar === 'string' 
      ? JSON.parse(currentUser.streakCalendar) 
      : (currentUser.streakCalendar || []);
  } catch (e) {
    streakData = [];
  }
  
  const currentStreak = currentUser.currentStreak || 0;
  const longestStreak = currentUser.longestStreak || 0;

  // Get all dates for a specific year
  const getYearDates = (year: number): Date[] => {
    const dates: Date[] = [];
    const startDate = new Date(year, 0, 1); // Jan 1
    const endDate = new Date(year, 11, 31); // Dec 31
    
    const current = new Date(startDate);
    while (current <= endDate) {
      dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  };

  const yearDates = getYearDates(selectedYear);

  // Group by week for GitHub-style layout
  const weeks: Date[][] = [];
  let currentWeek: Date[] = [];
  
  // Pad the first week with empty slots
  const firstDayOfYear = yearDates[0].getDay();
  for (let i = 0; i < firstDayOfYear; i++) {
    currentWeek.push(null as unknown as Date);
  }
  
  yearDates.forEach((date, idx) => {
    if (date.getDay() === 0 && currentWeek.length > 0) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(date);
    if (idx === yearDates.length - 1) {
      weeks.push(currentWeek);
    }
  });

  const getStreakForDate = (date: Date): StreakDay | undefined => {
    if (!date) return undefined;
    const dateStr = toLocalISODate(date);
    return streakData.find(s => s.date === dateStr);
  };

  const getCellColor = (date: Date): string => {
    if (!date) return "transparent";
    
    const streak = getStreakForDate(date);
    const today = toLocalISODate(new Date());
    const dateStr = toLocalISODate(date);
    
    if (dateStr > today) {
      return "color-mix(in srgb, var(--muted), transparent 90%)";
    }
    
    if (!streak) {
      return "color-mix(in srgb, var(--muted), transparent 85%)";
    }
    
    if (streak.studyCompleted) {
      return "var(--secondary)"; // Study completed
    }
    
    if (streak.loggedIn) {
      return "color-mix(in srgb, var(--secondary), transparent 60%)"; // Logged in only
    }
    
    return "color-mix(in srgb, var(--muted), transparent 85%)";
  };

  const formatDate = (date: Date): string => {
    if (!date) return "";
    return date.toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  // Get month positions for labels
  const getMonthPositions = (): { month: string; position: number }[] => {
    const positions: { month: string; position: number }[] = [];
    let currentMonth = -1;
    
    weeks.forEach((week, weekIdx) => {
      const validDates = week.filter(d => d !== null);
      if (validDates.length > 0) {
        const firstDate = validDates[0];
        const month = firstDate.getMonth();
        if (month !== currentMonth) {
          positions.push({
            month: monthLabels[month],
            position: weekIdx
          });
          currentMonth = month;
        }
      }
    });
    
    return positions;
  };

  const monthPositions = getMonthPositions();

  // Calculate year-specific stats
  const yearStreakData = streakData.filter(s => s.date.startsWith(String(selectedYear)));
  const totalStudyDays = yearStreakData.filter(s => s.studyCompleted).length;
  // Ensure we count unique days to avoid double-counting if data is messy
  const yearLoginDaysCount = new Set(yearStreakData.filter(s => s.loggedIn).map(s => s.date)).size;

  // Calculate total all-time stats
  const totalAllTimeStudyDays = streakData.filter(s => s.studyCompleted).length;
  const totalAllTimeLoginDays = new Set(streakData.filter(s => s.loggedIn).map(s => s.date)).size;

  const navigateYear = (direction: number) => {
    const newYear = selectedYear + direction;
    if (availableYears.includes(newYear)) {
      setSelectedYear(newYear);
    }
  };

  const isCurrentYear = selectedYear === new Date().getFullYear();

  return (
    <div style={{
      padding: "32px",
      borderRadius: "20px",
      background: "color-mix(in srgb, var(--card), transparent 20%)",
      color: "var(--foreground)",
      boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
      border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
      backdropFilter: "blur(12px)",
      width: "100%"
    }}>
      {/* Header with Year Navigation */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "space-between",
        marginBottom: "24px",
        flexWrap: "wrap",
        gap: "16px"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Flame size={28} color="#f97316" />
          <h2 style={{ margin: 0, fontSize: "22px", fontWeight: "700" }}>Streak Calendar</h2>
        </div>
        
        {/* Year Navigation */}
        <div style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "8px",
          background: "color-mix(in srgb, var(--muted), transparent 85%)",
          borderRadius: "12px",
          padding: "6px 12px"
        }}>
          <button
            onClick={() => navigateYear(-1)}
            disabled={selectedYear === 2025}
            style={{
              background: "none",
              border: "none",
              cursor: selectedYear === 2025 ? "not-allowed" : "pointer",
              opacity: selectedYear === 2025 ? 0.3 : 1,
              padding: "4px",
              display: "flex",
              alignItems: "center",
              color: "inherit"
            }}
          >
            <ChevronLeft size={20} />
          </button>
          
          <div style={{ 
            display: "flex", 
            gap: "8px", 
            alignItems: "center"
          }}>
            {availableYears.map(year => (
              <button
                key={year}
                onClick={() => setSelectedYear(year)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: selectedYear === year ? "700" : "500",
                  fontSize: "14px",
                  background: selectedYear === year 
                    ? "linear-gradient(135deg, #f97316, #fb923c)" 
                    : "transparent",
                  color: selectedYear === year 
                    ? "white" 
                    : "var(--muted-foreground)",
                  transition: "all 0.2s"
                }}
              >
                {year}
              </button>
            ))}
          </div>
          
          <button
            onClick={() => navigateYear(1)}
            disabled={selectedYear === 2026}
            style={{
              background: "none",
              border: "none",
              cursor: selectedYear === 2026 ? "not-allowed" : "pointer",
              opacity: selectedYear === 2026 ? 0.3 : 1,
              padding: "4px",
              display: "flex",
              alignItems: "center",
              color: "inherit"
            }}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Year Stats Banner */}
      <div style={{
        display: "flex",
        gap: "24px",
        marginBottom: "20px",
        padding: "16px 20px",
        background: "color-mix(in srgb, var(--muted), transparent 90%)",
        border: "1px solid color-mix(in srgb, var(--border), transparent 70%)",
        borderRadius: "12px",
        flexWrap: "wrap"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Calendar size={18} color="#f97316" />
          <span style={{ fontSize: "14px", opacity: 0.7 }}>Year {selectedYear}:</span>
          <span style={{ fontWeight: "700", color: "#22c55e" }}>{totalStudyDays} study days</span>
          <span style={{ opacity: 0.5 }}>•</span>
          <span style={{ fontWeight: "600" }}>{yearLoginDaysCount} login days</span>
        </div>
        {isCurrentYear && (
          <div style={{ 
            marginLeft: "auto", 
            fontSize: "13px",
            padding: "4px 12px",
            background: "linear-gradient(135deg, #f97316, #fb923c)",
            borderRadius: "20px",
            color: "white",
            fontWeight: "600"
          }}>
            Current Year
          </div>
        )}
      </div>

      {/* Month Labels */}
      {/* Month labels + grid must share the SAME horizontal scroll area */}
      <div style={{
        width: "100%",
        overflowX: "auto",
        overflowY: "hidden",
        WebkitOverflowScrolling: "touch",
        overscrollBehaviorX: "contain",
        paddingBottom: "12px"
      }}>
        <div style={{
          width: "max-content",
          minWidth: "100%"
        }}>
          {/* Month Labels */}
          <div style={{
            display: "flex",
            marginLeft: "45px",
            marginBottom: "8px",
            position: "relative",
            height: "22px"
          }}>
            {monthPositions.map((label, idx) => (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  left: `${label.position * 22}px`,
                  fontSize: "13px",
                  color: "var(--muted-foreground)",
                  fontWeight: "700"
                }}
              >
                {label.month}
              </div>
            ))}
          </div>

          {/* Calendar Grid - Full Year */}
          <div style={{
            display: "flex",
            gap: "4px"
          }}>
            {/* Day labels */}
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              paddingRight: "8px",
              flexShrink: 0
            }}>
              {dayLabels.map((day, idx) => (
                <div
                  key={day}
                  style={{
                    height: "18px",
                    fontSize: "11px",
                    color: "#94a3b8",
                    display: "flex",
                    alignItems: "center",
                    fontWeight: "500",
                    visibility: idx % 2 === 1 ? "visible" : "hidden"
                  }}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Weeks */}
            <div style={{
              display: "flex",
              gap: "4px"
            }}>
              {weeks.map((week, weekIdx) => (
                <div key={weekIdx} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  {week.map((date, dayIdx) => (
                    <div
                      key={`${weekIdx}-${dayIdx}`}
                      title={date ? `${formatDate(date)}${getStreakForDate(date)?.studyCompleted ? ' - Study completed!' : getStreakForDate(date)?.loggedIn ? ' - Logged in' : ''}` : ''}
                      style={{
                        width: "18px",
                        height: "18px",
                        borderRadius: "4px",
                        background: getCellColor(date),
                        cursor: date ? "pointer" : "default",
                        transition: "transform 0.15s, box-shadow 0.15s",
                        border: date ? `1px solid color-mix(in srgb, var(--border), transparent 50%)` : "none",
                        boxSizing: "border-box"
                      }}
                      onMouseEnter={(e) => {
                        if (date) {
                          e.currentTarget.style.transform = "scale(1.3)";
                          e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.3)";
                        }
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "scale(1)";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ 
        display: "flex", 
        alignItems: "center", 
        gap: "16px", 
        marginTop: "16px",
        fontSize: "12px",
        color: "#94a3b8",
        flexWrap: "wrap"
      }}>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <div style={{ 
              width: "14px", 
              height: "14px", 
              borderRadius: "3px",
              background: "color-mix(in srgb, var(--muted), transparent 70%)"
            }} />
            <span>No activity</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <div style={{ 
              width: "14px", 
              height: "14px", 
              borderRadius: "3px",
              background: "rgba(34,197,94,0.4)"
            }} />
            <span>Login only</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <div style={{ 
              width: "14px", 
              height: "14px", 
              borderRadius: "3px",
              background: "#22c55e"
            }} />
            <span>Study completed</span>
          </div>
        </div>
        <div style={{ 
          marginLeft: "auto", 
          fontSize: "11px", 
          opacity: 0.6 
        }}>
          Hover over cells for details
        </div>
      </div>

      {/* Stats Cards - Below Calendar */}
      <div style={{ 
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: "16px",
        marginTop: "24px"
      }}>
        {/* Current Streak */}
        <div style={{
          padding: "20px",
          borderRadius: "16px",
          background: "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 85%), color-mix(in srgb, var(--secondary), transparent 90%))",
          border: "1px solid color-mix(in srgb, var(--primary), transparent 70%)",
          display: "flex",
          alignItems: "center",
          gap: "14px"
        }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, var(--primary), var(--secondary))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <Flame size={22} color="var(--primary-foreground)" />
          </div>
          <div>
            <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "2px" }}>Current Streak</div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--primary)" }}>
              {currentStreak} <span style={{ fontSize: "14px" }}>days</span>
            </div>
          </div>
        </div>

        {/* Longest Streak */}
        <div style={{
          padding: "20px",
          borderRadius: "16px",
          background: "color-mix(in srgb, var(--muted), transparent 85%)",
          border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
          display: "flex",
          alignItems: "center",
          gap: "14px"
        }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, var(--secondary), var(--primary))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <TrendingUp size={22} color="var(--secondary-foreground)" />
          </div>
          <div>
            <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "2px" }}>Longest Streak</div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--foreground)" }}>
              {longestStreak} <span style={{ fontSize: "14px" }}>days</span>
            </div>
          </div>
        </div>

        {/* Year Study Days */}
        <div style={{
          padding: "20px",
          borderRadius: "16px",
          background: "color-mix(in srgb, var(--muted), transparent 85%)",
          border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
          display: "flex",
          alignItems: "center",
          gap: "14px"
        }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, var(--secondary), var(--primary))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <BookOpen size={22} color="var(--secondary-foreground)" />
          </div>
          <div>
            <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "2px" }}>{selectedYear} Study Days</div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--secondary)" }}>
              {totalStudyDays} <span style={{ fontSize: "14px" }}>days</span>
            </div>
          </div>
        </div>

        {/* All Time Login Days */}
        <div style={{
          padding: "20px",
          borderRadius: "16px",
          background: "color-mix(in srgb, var(--muted), transparent 85%)",
          border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
          display: "flex",
          alignItems: "center",
          gap: "14px"
        }}>
          <div style={{
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, var(--primary), var(--secondary))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0
          }}>
            <Calendar size={22} color="var(--primary-foreground)" />
          </div>
          <div>
            <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "2px" }}>All-Time Logins</div>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--primary)" }}>
              {totalAllTimeLoginDays} <span style={{ fontSize: "14px" }}>days</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StreakCalendar;

import { useAppContext } from "../../context/AppContext";

const Analytics = () => {
  const { theme, currentUser } = useAppContext();

  if (!currentUser) return null;

  const maxDaily = Math.max(...currentUser.dailyData.map(d => d.hours));
  const maxWeekly = Math.max(...currentUser.weeklyData.map(w => w.hours));

  return (
    <div style={{
      padding: "30px",
      borderRadius: "24px",
      background: "color-mix(in srgb, var(--card), transparent 20%)",
      color: "var(--foreground)",
      boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
      border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
      backdropFilter: "blur(12px)"
    }}>
      <h2 style={{ marginBottom: "30px" }}>Analytics</h2>

      <div style={{ display: "flex", gap: "40px", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: "300px" }}>
          <h4 style={{ marginBottom: "20px" }}>Daily Focus Hours</h4>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "15px", height: "200px" }}>
            {currentUser.dailyData.map(d => (
              <div key={d.day} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                <div style={{
                  width: "100%",
                  height: `${(d.hours / maxDaily) * 100}%`,
                  background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                  borderRadius: "8px 8px 0 0",
                  minHeight: "20px",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: "5px"
                }}>
                  <span style={{ fontSize: "10px", color: "var(--primary-foreground)", fontWeight: "800" }}>{d.hours.toFixed(1)}h</span>
                </div>
                <span style={{ fontSize: "12px", color: "var(--muted-foreground)", fontWeight: "700" }}>{d.day}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, minWidth: "300px" }}>
          <h4 style={{ marginBottom: "20px" }}>Weekly Trend</h4>
          <div style={{ display: "flex", alignItems: "flex-end", gap: "15px", height: "200px" }}>
            {currentUser.weeklyData.map(w => (
              <div key={w.week} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                <div style={{
                  width: "100%",
                  height: `${(w.hours / maxWeekly) * 100}%`,
                  background: "linear-gradient(135deg, var(--secondary), var(--primary))",
                  borderRadius: "8px 8px 0 0",
                  minHeight: "20px",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  paddingBottom: "5px"
                }}>
                  <span style={{ fontSize: "10px", color: "var(--primary-foreground)", fontWeight: "800" }}>{w.hours.toFixed(0)}h</span>
                </div>
                <span style={{ fontSize: "12px", color: "var(--muted-foreground)", fontWeight: "700" }}>{w.week}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;


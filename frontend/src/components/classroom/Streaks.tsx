import { useAppContext } from "../../context/AppContext";

const Streaks = () => {
  const { currentUser } = useAppContext();

  if (!currentUser) return null;

  return (
    <div style={{
      flex: 1,
      padding: "30px",
      borderRadius: "24px",
      minWidth: "300px",
      background: "linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--primary)))",
      color: "hsl(var(--primary-foreground))",
      boxShadow: `0 12px 48px hsl(var(--secondary) / 0.35)`,
      border: "1px solid hsl(var(--border) / 0.3)"
    }}>
      <h2 style={{ marginBottom: "20px" }}>🔥 Streaks</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
        <div>
          <div style={{ fontSize: "14px", opacity: 0.9 }}>Daily Streak</div>
          <div style={{ fontSize: "32px", fontWeight: "700" }}>{currentUser.streaks.daily} days</div>
        </div>
        <div>
          <div style={{ fontSize: "14px", opacity: 0.9 }}>Study Streak</div>
          <div style={{ fontSize: "32px", fontWeight: "700" }}>{currentUser.streaks.study} days</div>
        </div>
        <div>
          <div style={{ fontSize: "14px", opacity: 0.9 }}>Task Completion</div>
          <div style={{ fontSize: "32px", fontWeight: "700" }}>{currentUser.streaks.tasks} days</div>
        </div>
      </div>
    </div>
  );
};

export default Streaks;

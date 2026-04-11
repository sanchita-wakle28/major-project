import { useAppContext } from "../../context/AppContext";

type SortOption = 'xp' | 'level' | 'badges' | 'mostProgress' | 'leastProgress';

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'xp', label: '💰 XP' },
  { value: 'level', label: '📊 Level' },
  { value: 'badges', label: '🏅 Badges' },
  { value: 'mostProgress', label: '📈 Most Progress' },
  { value: 'leastProgress', label: '📉 Least Progress' }
];

const Leaderboard = () => {
  const { theme, leaderboard, setSelectedUser, sortBy, setSortBy } = useAppContext();

  return (
    <div style={{
      flex: 1,
      padding: "30px",
      borderRadius: "20px",
      minWidth: "300px",
      background: "color-mix(in srgb, var(--card), transparent 20%)",
      color: "var(--foreground)",
      boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
      border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
      backdropFilter: "blur(12px)"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ margin: 0 }}>🏆 Leaderboard</h2>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          style={{
            padding: "10px 16px",
            borderRadius: "10px",
            border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
            background: "color-mix(in srgb, var(--background), transparent 50%)",
            color: "var(--foreground)",
            fontSize: "14px",
            fontWeight: "500",
            cursor: "pointer",
            outline: "none"
          }}
        >
          {sortOptions.map(opt => (
            <option key={opt.value} value={opt.value} style={{ background: "var(--card)", color: "var(--foreground)" }}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "calc(100vh - 250px)", overflowY: "auto", paddingRight: "4px" }}>
        {leaderboard.map((u, i) => (
          <button
            key={u.id}
            onClick={() => setSelectedUser(u)}
            style={{
              padding: "15px",
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              gap: "15px",
              background: "color-mix(in srgb, var(--muted), transparent 85%)",
              border: "1px solid color-mix(in srgb, var(--border), transparent 70%)",
              cursor: "pointer",
              textAlign: "left",
              color: "var(--foreground)",
              transition: "all 0.2s"
            }}
            onMouseOver={(e) => (e.currentTarget.style.transform = "scale(1.02)")}
            onMouseOut={(e) => (e.currentTarget.style.transform = "scale(1)")}
          >
            <div style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "800",
              fontSize: "16px",
              background: i === 0 ? "linear-gradient(135deg, #FFD700, #FFA500)" : i === 1 ? "linear-gradient(135deg, #C0C0C0, #808080)" : i === 2 ? "linear-gradient(135deg, #CD7F32, #8B4513)" : "color-mix(in srgb, var(--muted), transparent 80%)",
              color: i < 3 ? "white" : "var(--foreground)",
              boxShadow: i < 3 ? "0 4px 12px rgba(0,0,0,0.2)" : "none"
            }}>{i + 1}</div>
            <div style={{
              width: "44px",
              height: "44px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, var(--primary), var(--secondary))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              fontWeight: "700",
              color: "var(--primary-foreground)"
            }}>{u.avatar}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: "600" }}>{u.name}</div>
              <div style={{ fontSize: "12px", opacity: 0.7 }}>Level {u.level} • {u.xp} XP</div>
            </div>
            <div style={{ fontSize: "12px", opacity: 0.7 }}>{u.badges.length} badges</div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Leaderboard;


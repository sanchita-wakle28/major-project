import { useAuth } from "../../context/AuthContext";
import { useAppContext } from "../../context/AppContext";

const PenaltyHistory = () => {
  const { currentUser } = useAuth();
  const { theme } = useAppContext();

  const penalties = currentUser?.penaltyHistory || [];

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
      <h2 style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
        ⚠️ XP Penalty History
      </h2>

      {penalties.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "40px",
          opacity: 0.6
        }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>🎉</div>
          <p>No penalties yet! Keep up the great work!</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", maxHeight: "400px", overflowY: "auto" }}>
          {penalties.slice().reverse().map((penalty, index) => (
            <div
              key={index}
              style={{
                padding: "16px",
                borderRadius: "14px",
                background: "color-mix(in srgb, var(--destructive), transparent 85%)",
                border: "1px solid color-mix(in srgb, var(--destructive), transparent 70%)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <div>
                <div style={{ fontWeight: "700", marginBottom: "4px", color: "var(--destructive)" }}>
                  {penalty.type}
                </div>
                <div style={{ fontSize: "12px", opacity: 0.7 }}>
                  {new Date(penalty.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </div>
              <div style={{
                padding: "8px 12px",
                borderRadius: "10px",
                background: "var(--destructive)",
                color: "var(--destructive-foreground)",
                fontWeight: "800",
                fontSize: "14px"
              }}>
                -{penalty.amount} XP
              </div>
            </div>
          ))}
        </div>
      )}

      {penalties.length > 0 && (
        <div style={{
          marginTop: "20px",
          padding: "20px",
          borderRadius: "16px",
          background: "color-mix(in srgb, var(--muted), transparent 85%)",
          border: "1px solid color-mix(in srgb, var(--border), transparent 70%)"
        }}>
          <h4 style={{ marginBottom: "12px", fontSize: "14px" }}>📊 Summary</h4>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
            <span>Total Penalties:</span>
            <span style={{ fontWeight: "600" }}>{penalties.length}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginTop: "8px" }}>
            <span>Total XP Lost:</span>
            <span style={{ fontWeight: "800", color: "var(--destructive)" }}>
              -{penalties.reduce((sum: any, p: any) => sum + p.amount, 0)} XP
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PenaltyHistory;


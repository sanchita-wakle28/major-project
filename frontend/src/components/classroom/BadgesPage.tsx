import { useAppContext } from "../../context/AppContext";
import { BADGE_DEFINITIONS } from "../../data/badges";

const BadgesPage = () => {
  const { theme, currentUser } = useAppContext();

  if (!currentUser) return null;

  const userBadges = currentUser.badges;

  return (
    <div style={{ padding: "20px" }}>
      <div style={{
        padding: "30px",
        borderRadius: "20px",
        background: "color-mix(in srgb, var(--card), transparent 20%)",
        color: "var(--foreground)",
        boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
        backdropFilter: "blur(12px)",
        border: "1px solid color-mix(in srgb, var(--border), transparent 50%)"
      }}>
        <h2 style={{ marginBottom: "10px", fontWeight: "800", color: "var(--foreground)" }}>All Badges</h2>
        <p style={{ marginBottom: "30px", fontSize: "15px", color: "var(--muted-foreground)", fontWeight: "600" }}>You have earned {userBadges.length} out of {BADGE_DEFINITIONS.length} badges</p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "20px" }}>
          {BADGE_DEFINITIONS.map(badge => {
            const earned = userBadges.includes(badge.id);
            return (
              <div key={badge.id} style={{
                padding: "25px",
                borderRadius: "15px",
                textAlign: "center",
                background: earned
                  ? "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 70%), color-mix(in srgb, var(--secondary), transparent 70%))"
                  : "color-mix(in srgb, var(--muted), transparent 90%)",
                border: earned ? "2px solid color-mix(in srgb, var(--primary), transparent 50%)" : "1px solid color-mix(in srgb, var(--border), transparent 70%)",
                opacity: earned ? 1 : 0.5,
                position: "relative"
              }}>
                {earned && (
                  <div style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    background: "var(--secondary)",
                    color: "var(--secondary-foreground)",
                    borderRadius: "50%",
                    width: "28px",
                    height: "28px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "14px",
                    fontWeight: "800",
                    boxShadow: "0 4px 10px rgba(0,0,0,0.2)"
                  }}>✓</div>
                )}
                <div style={{ fontSize: "52px", marginBottom: "15px", filter: earned ? "none" : "grayscale(1) brightness(0.5)" }}>{badge.name.split(" ")[0]}</div>
                <h4 style={{ marginBottom: "10px", fontWeight: "800", fontSize: "18px" }}>{badge.name.split(" ").slice(1).join(" ")}</h4>
                <p style={{ fontSize: "14px", marginBottom: "10px", color: "var(--muted-foreground)", fontWeight: "600" }}>{badge.desc}</p>
                <p style={{ fontSize: "12px", color: "var(--primary)", fontStyle: "italic", fontWeight: "700" }}>{badge.requirement}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BadgesPage;


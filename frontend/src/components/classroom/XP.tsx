import { useAppContext } from "../../context/AppContext";
import { getXPProgress, getLevelFromXP } from "../../lib/xpUtils";

const XP = () => {
  const { currentUser } = useAppContext();

  if (!currentUser) return null;

  // Use consistent XP calculation from single source
  const userLevel = getLevelFromXP(currentUser.xp);
  const { xpInCurrentLevel, xpForNextLevel, progressPercent } = getXPProgress(currentUser.xp);

  return (
    <div style={{
      flex: 1,
      padding: "36px",
      borderRadius: "24px",
      minWidth: "320px",
      background: "linear-gradient(135deg, var(--primary), var(--secondary))",
      color: "var(--primary-foreground)",
      boxShadow: `0 12px 48px color-mix(in srgb, var(--primary), transparent 65%)`,
      border: "1px solid color-mix(in srgb, var(--border), transparent 70%)"
    }}>
      <h2 style={{ 
        marginBottom: "24px", 
        fontSize: "24px", 
        fontWeight: "800",
        letterSpacing: "-0.02em"
      }}>⚡ XP & Level</h2>
      
      <div style={{ 
        fontSize: "64px", 
        fontWeight: "800", 
        marginBottom: "12px",
        letterSpacing: "-0.04em",
        lineHeight: 1
      }}>
        Level {userLevel}
      </div>
      
      <p style={{ 
        fontSize: "22px", 
        marginBottom: "24px", 
        fontWeight: "700",
        opacity: 0.95
      }}>
        {currentUser.xp.toLocaleString()} XP
      </p>
      
      <div style={{ 
        background: "color-mix(in srgb, var(--primary-foreground), transparent 75%)", 
        borderRadius: "14px", 
        height: "28px", 
        overflow: "hidden",
        border: "1px solid color-mix(in srgb, var(--primary-foreground), transparent 90%)"
      }}>
        <div style={{
          width: `${progressPercent}%`,
          background: "var(--primary-foreground)",
          height: "100%",
          borderRadius: "14px",
          transition: "width 0.5s ease"
        }}></div>
      </div>
      
      <p style={{ 
        fontSize: "15px", 
        marginTop: "14px", 
        opacity: 0.85,
        fontWeight: "600"
      }}>
        {xpInCurrentLevel.toLocaleString()} / {xpForNextLevel.toLocaleString()} XP to Level {userLevel + 1}
      </p>
      
      {userLevel >= 100 && (
        <div style={{
          marginTop: "20px",
          padding: "16px",
          background: "color-mix(in srgb, var(--primary-foreground), transparent 80%)",
          borderRadius: "14px",
          fontSize: "18px",
          fontWeight: "900",
          textAlign: "center"
        }}>
          🏆 Max Level Reached!
        </div>
      )}
    </div>
  );
};

export default XP;


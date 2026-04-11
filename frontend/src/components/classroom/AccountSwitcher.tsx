import { useEffect, useRef } from "react";
import { useAppContext } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import { FAKE_USERS } from "../../data/fakeUsers";

interface AccountSwitcherProps {
  onClose: () => void;
}

const AccountSwitcher = ({ onClose }: AccountSwitcherProps) => {
  const { theme, cancelTimer } = useAppContext();
  const { switchToDemoUser, exitDemoMode, isDemoMode, currentUser, realUser } = useAuth();
  const modalRef = useRef<HTMLDivElement>(null);

  // Close modal when tapping outside the white box
  useEffect(() => {
    const handleOutside = (event: Event) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener("pointerdown", handleOutside, true);
    document.addEventListener("touchstart", handleOutside, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutside, true);
      document.removeEventListener("touchstart", handleOutside, true);
    };
  }, [onClose]);

  return (
    <div style={{
      position: "fixed",
      top: 0, left: 0, right: 0, bottom: 0,
      background: "color-mix(in srgb, var(--background), transparent 20%)",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "flex-end",
      paddingTop: "80px",
      paddingRight: "20px",
      zIndex: 2000
    }}>
      <div
        ref={modalRef}
        style={{
          background: "var(--card)",
          borderRadius: "20px",
          padding: "24px",
          width: "380px",
          maxHeight: "calc(100vh - 110px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: "1px solid var(--border)",
          boxShadow: "0 15px 50px rgba(0,0,0,0.3)"
        }}
      >
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px"
        }}>
          <h2 style={{ color: "var(--foreground)", margin: 0, fontWeight: "800" }}>
            👤 Demo Accounts
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontSize: "24px",
              color: "var(--foreground)"
            }}
          >
            ×
          </button>
        </div>

        {isDemoMode && (
          <div style={{
            padding: "16px",
            borderRadius: "14px",
            background: "color-mix(in srgb, var(--secondary), transparent 85%)",
            border: "1px solid color-mix(in srgb, var(--secondary), transparent 70%)",
            marginBottom: "16px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div>
                <div style={{ color: "var(--secondary)", fontWeight: "800", fontSize: "14px" }}>
                  🎭 Demo Mode Active
                </div>
                <div style={{ fontSize: "12px", opacity: 0.9, color: "var(--foreground)", fontWeight: "600" }}>
                  Viewing as {currentUser?.name}
                </div>
              </div>
              <button
                onClick={() => { cancelTimer(); exitDemoMode(); onClose(); }}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  background: "var(--secondary)",
                  color: "var(--secondary-foreground)",
                  fontWeight: "800",
                  fontSize: "12px",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)"
                }}
              >
                Exit Demo
              </button>
            </div>
            
            {realUser && (
              <button
                onClick={() => { cancelTimer(); exitDemoMode(); onClose(); }}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  background: "linear-gradient(135deg, color-mix(in srgb, var(--secondary), transparent 20%), color-mix(in srgb, var(--primary), transparent 20%))",
                  border: "none",
                  cursor: "pointer",
                  textAlign: "left",
                  color: "var(--primary-foreground)"
                }}
              >
                <div style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "16px"
                }}>
                  {realUser.avatar}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "600", fontSize: "14px" }}>↩️ Back to My Account</div>
                  <div style={{ fontSize: "12px", opacity: 0.9 }}>{realUser.name}</div>
                </div>
              </button>
            )}
          </div>
        )}

        <p style={{
          color: "var(--muted-foreground)",
          fontSize: "14px",
          marginBottom: "16px"
        }}>
          Switch to any demo account to explore the app. All features work, but changes won't be saved.
        </p>

        <div style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          overflowY: "auto",
          flex: 1,
          minHeight: 0,
          paddingRight: "4px",
          WebkitOverflowScrolling: "touch",
          overscrollBehavior: "contain"
        }}>
          {FAKE_USERS.filter(u => u.name === 'Alex Legend').map((user) => {
            const isCurrentDemo = isDemoMode && currentUser?.id === user.id;
            return (
              <button
                key={user.id}
                onClick={() => {
                  cancelTimer();
                  switchToDemoUser(user);
                  onClose();
                }}
                disabled={isCurrentDemo}
                style={{
                  padding: "16px",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  background: isCurrentDemo 
                    ? "color-mix(in srgb, var(--primary), transparent 80%)" 
                    : "color-mix(in srgb, var(--muted), transparent 90%)",
                  border: isCurrentDemo ? "2px solid var(--primary)" : "1px solid color-mix(in srgb, var(--border), transparent 70%)",
                  cursor: isCurrentDemo ? "default" : "pointer",
                  textAlign: "left",
                  color: "var(--foreground)",
                  transition: "all 0.2s",
                  opacity: isCurrentDemo ? 0.8 : 1
                }}
                onMouseOver={(e) => {
                  if (!isCurrentDemo) {
                    e.currentTarget.style.background = "color-mix(in srgb, var(--primary), transparent 90%)";
                    e.currentTarget.style.borderColor = "var(--primary)";
                  }
                }}
                onMouseOut={(e) => {
                  if (!isCurrentDemo) {
                    e.currentTarget.style.background = "color-mix(in srgb, var(--muted), transparent 90%)";
                    e.currentTarget.style.borderColor = "color-mix(in srgb, var(--border), transparent 70%)";
                  }
                }}
              >
              <div style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, var(--primary), var(--secondary))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                color: "var(--primary-foreground)",
                fontWeight: "700"
              }}>
                {user.avatar}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: "600", marginBottom: "4px" }}>{user.name}</div>
                <div style={{ fontSize: "12px", opacity: 0.7 }}>
                  Level {user.level} • {user.xp} XP • {user.badges.length} badges
                </div>
              </div>
              <div style={{
                padding: "4px 8px",
                borderRadius: "6px",
                background: isCurrentDemo ? "color-mix(in srgb, var(--primary), transparent 70%)" : "rgba(245,158,11,0.2)",
                color: isCurrentDemo ? "var(--primary)" : "#f59e0b",
                fontSize: "11px",
                fontWeight: "600"
              }}>
                {isCurrentDemo ? "ACTIVE" : "DEMO"}
              </div>
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
};

export default AccountSwitcher;


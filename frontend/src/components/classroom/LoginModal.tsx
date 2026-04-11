import { useState } from "react";
import { X } from "lucide-react";
import { useAppContext } from "../../context/AppContext";

const LoginModal = () => {
  const { users, setCurrentUserId, setShowLogin, theme } = useAppContext();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{
      position: "fixed",
      top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 2000,
      background: "color-mix(in srgb, var(--background), transparent 20%)",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center"
    }}>
      <div style={{
        background: "var(--card)",
        borderRadius: "24px",
        padding: "32px",
        width: "90%",
        maxWidth: "600px",
        maxHeight: "85vh",
        overflow: "auto",
        border: "1px solid color-mix(in srgb, var(--border), transparent 50%)",
        boxShadow: "0 20px 50px rgba(0,0,0,0.3)"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h2 style={{ color: "var(--foreground)", margin: 0, fontWeight: "800" }}>Login as User</h2>
          <button onClick={() => setShowLogin(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--foreground)" }}>
            <X size={24} />
          </button>
        </div>
        <input
          type="text"
          placeholder="Search by name or username..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: "100%",
            padding: "14px 18px",
            borderRadius: "12px",
            border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
            background: "color-mix(in srgb, var(--background), transparent 50%)",
            color: "var(--foreground)",
            marginBottom: "20px",
            outline: "none",
            fontSize: "15px",
            fontWeight: "600"
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {filteredUsers.map(user => (
            <button
              key={user.id}
              onClick={() => {
                setCurrentUserId(user.id);
                setShowLogin(false);
              }}
              style={{
                padding: "16px",
                borderRadius: "14px",
                border: "1px solid color-mix(in srgb, var(--border), transparent 70%)",
                cursor: "pointer",
                background: "color-mix(in srgb, var(--muted), transparent 90%)",
                color: "var(--foreground)",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: "15px",
                transition: "all 0.2s"
              }}
            >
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
              }}>
                {user.avatar}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: "600" }}>{user.name}</div>
                <div style={{ fontSize: "12px", opacity: 0.7 }}>@{user.username} • Level {user.level} • {user.xp} XP</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LoginModal;


import { useState } from "react";
import { useAppContext } from "../../context/AppContext";
import { getLevelFromXP, getXPProgress } from "../../lib/xpUtils";

const Scoreboard = () => {
  const { theme, leaderboard, setSelectedUser, sortBy, setSortBy, currentUser } = useAppContext();
  const [showDemo, setShowDemo] = useState(true);

  // Separate demo users from real users
  const demoUsers = leaderboard.filter(u => u.isFakeUser);
  const realUsers = leaderboard.filter(u => !u.isFakeUser);

  const sortOptions = [
    { value: 'xp', label: 'XP' },
    { value: 'level', label: 'Level' },
    { value: 'badges', label: 'Badges' },
    { value: 'mostProgress', label: 'Most Progress' },
    { value: 'leastProgress', label: 'Least Progress' }
  ];

  // Current user XP progress
  const userProgress = currentUser ? getXPProgress(currentUser.xp) : null;

  const handleToggle = (isDemo: boolean) => {
    setShowDemo(isDemo);
  };


  const renderUserCard = (u: any, index: number, isDemo: boolean) => {
    if (!u) return null;
    const userXP = u.xp || 0;
    const userLevel = u.level || getLevelFromXP(userXP);
    const { progressPercent } = getXPProgress(userXP);
    const badgeCount = Array.isArray(u.badges) ? u.badges.length : 0;
    const completedTasksCount = u.completedTasks || 0;
    
    return (
      <button
        key={u.id}
        onClick={() => setSelectedUser(u)}
        style={{
          padding: "20px",
          borderRadius: "16px",
          display: "flex",
          alignItems: "center",
          gap: "18px",
          background: isDemo 
            ? "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 85%), color-mix(in srgb, var(--secondary), transparent 85%))"
            : "color-mix(in srgb, var(--card), transparent 20%)",
          border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`,
          cursor: "pointer",
          textAlign: "left",
          color: "var(--foreground)",
          transition: "all 0.2s ease",
          width: "100%"
        }}
      >
        {/* Rank Badge */}
        <div style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: "800",
          fontSize: "20px",
          background: index === 0 ? "linear-gradient(135deg, #FFD700, #FFA500)" 
            : index === 1 ? "linear-gradient(135deg, #C0C0C0, #A0A0A0)" 
            : index === 2 ? "linear-gradient(135deg, #CD7F32, #8B4513)" 
            : "color-mix(in srgb, var(--muted), transparent 50%)",
          color: index < 3 ? "black" : "var(--foreground)",
          boxShadow: index < 3 ? "0 4px 12px rgba(0,0,0,0.2)" : "none"
        }}>{index + 1}</div>
        
        {/* Avatar */}
        <div style={{
          width: "52px",
          height: "52px",
          borderRadius: "50%",
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "22px",
          fontWeight: "800",
          color: "var(--primary-foreground)"
        }}>{u.avatar || (u.name ? u.name[0] : 'U')}</div>
        
        {/* User Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ 
            fontWeight: "700", 
            fontSize: "18px",
            marginBottom: "4px",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            {u.name || "Unknown"}
            {isDemo && (
              <span style={{
                fontSize: "11px",
                padding: "2px 8px",
                borderRadius: "4px",
                background: "color-mix(in srgb, var(--primary), transparent 80%)",
                color: "var(--primary)",
                fontWeight: "700"
              }}>DEMO</span>
            )}
          </div>
          <div style={{ 
            fontSize: "15px", 
            fontWeight: "600",
            color: "var(--muted-foreground)"
          }}>
            Level {userLevel} • {userXP.toLocaleString()} XP
          </div>
          {/* XP Progress Bar */}
          <div style={{
            marginTop: "8px",
            height: "6px",
            background: "color-mix(in srgb, var(--muted), transparent 50%)",
            borderRadius: "3px",
            overflow: "hidden"
          }}>
            <div style={{
              width: `${progressPercent}%`,
              height: "100%",
              background: isDemo 
                ? "linear-gradient(90deg, var(--primary), var(--secondary))"
                : "linear-gradient(90deg, var(--primary), var(--secondary))",
              borderRadius: "3px",
              transition: "width 0.5s"
            }}></div>
          </div>
        </div>
        
        {/* Stats */}
        <div style={{ 
          textAlign: "right",
          display: "flex",
          flexDirection: "column",
          gap: "4px"
        }}>
          <div style={{ 
            fontSize: "14px", 
            fontWeight: "800",
            color: "var(--secondary)"
          }}>{badgeCount} badges</div>
          <div style={{ 
            fontSize: "13px", 
            fontWeight: "600",
            color: "var(--muted-foreground)"
          }}>{completedTasksCount} tasks</div>
        </div>
      </button>
    );
  };

  const displayedUsers = showDemo ? demoUsers : realUsers;

  return (
    <div style={{ 
      display: "flex", 
      flexDirection: "column", 
      gap: "24px", 
      padding: "24px",
      maxWidth: "900px",
      margin: "0 auto"
    }}>
      {/* Header */}
      <h1 style={{
        fontSize: "32px",
        fontWeight: "800",
        margin: 0,
        background: "linear-gradient(135deg, var(--primary), var(--secondary))",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent"
      }}>Scoreboard</h1>

      {/* Current User Stats Card with XP Progress Bar */}
      {currentUser && userProgress && (
        <div style={{
          padding: "24px",
          borderRadius: "20px",
          background: "linear-gradient(135deg, var(--primary), var(--secondary))",
          color: "var(--primary-foreground)",
          boxShadow: "0 10px 40px color-mix(in srgb, var(--primary), transparent 70%)"
        }}>
          <div style={{ fontSize: "14px", opacity: 0.9, marginBottom: "8px", fontWeight: "600" }}>YOUR STATS</div>
          <div style={{ display: "flex", gap: "40px", flexWrap: "wrap", marginBottom: "20px" }}>
            <div>
              <div style={{ fontSize: "42px", fontWeight: "800" }}>Level {getLevelFromXP(currentUser.xp)}</div>
              <div style={{ fontSize: "18px", fontWeight: "600", opacity: 0.9 }}>{currentUser.xp.toLocaleString()} XP</div>
            </div>
            <div>
              <div style={{ fontSize: "42px", fontWeight: "800" }}>{currentUser.badges.length}</div>
              <div style={{ fontSize: "18px", fontWeight: "600", opacity: 0.9 }}>Badges</div>
            </div>
            <div>
              <div style={{ fontSize: "42px", fontWeight: "800" }}>{currentUser.completedTasks}</div>
              <div style={{ fontSize: "18px", fontWeight: "600", opacity: 0.9 }}>Tasks Done</div>
            </div>
          </div>
          
          {/* XP Progress Bar */}
          <div style={{ marginBottom: "8px" }}>
            <div style={{ 
              display: "flex", 
              justifyContent: "space-between", 
              fontSize: "14px", 
              fontWeight: "600",
              marginBottom: "8px",
              opacity: 0.9
            }}>
              <span>Progress to Level {userProgress.currentLevel + 1}</span>
              <span>{userProgress.xpInCurrentLevel.toLocaleString()} / {userProgress.xpForNextLevel.toLocaleString()} XP</span>
            </div>
            <div style={{
              height: "16px",
              background: "rgba(255,255,255,0.25)",
              borderRadius: "8px",
              overflow: "hidden"
            }}>
              <div style={{
                width: `${userProgress.progressPercent}%`,
                height: "100%",
                background: "var(--primary-foreground)",
                borderRadius: "8px",
                transition: "width 0.5s ease"
              }}></div>
            </div>
          </div>
        </div>
      )}

      {/* Sort Button - Below Your Stats */}
      <div style={{
        display: "flex",
        justifyContent: "flex-end"
      }}>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          style={{
            padding: "14px 20px",
            borderRadius: "12px",
            border: `1px solid color-mix(in srgb, var(--border), transparent 50%)`,
            background: "color-mix(in srgb, var(--card), transparent 20%)",
            color: "var(--foreground)",
            fontSize: "16px",
            fontWeight: "600",
            cursor: "pointer",
            outline: "none"
          }}
        >
          {sortOptions.map(opt => (
            <option key={opt.value} value={opt.value} style={{ background: "var(--card)", color: "var(--foreground)" }}>
              Sort by {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Demo/Real Toggle - Above the champions section */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "12px",
        padding: "16px",
        borderRadius: "16px",
        background: "transparent",
        border: "none",
        outline: "none"
      }}>
        <button
          onClick={() => handleToggle(true)}
          style={{
            padding: "12px 24px",
            borderRadius: "10px",
            border: "none",
            outline: "none",
            cursor: "pointer",
            fontWeight: "700",
            fontSize: "15px",
            background: showDemo 
              ? "linear-gradient(135deg, var(--primary), var(--secondary))" 
               : "color-mix(in srgb, var(--card), transparent 50%)",
            color: showDemo ? "var(--primary-foreground)" : "var(--foreground)",
            transition: "all 0.2s"
          }}
        >
          Demo Users
        </button>
        <button
          onClick={() => handleToggle(false)}
          style={{
            padding: "12px 24px",
            borderRadius: "10px",
            border: "none",
            outline: "none",
            cursor: "pointer",
            fontWeight: "700",
            fontSize: "15px",
            background: !showDemo 
              ? "linear-gradient(135deg, var(--primary), var(--secondary))" 
               : "color-mix(in srgb, var(--card), transparent 50%)",
            color: !showDemo ? "var(--primary-foreground)" : "var(--foreground)",
            transition: "all 0.2s"
          }}
        >
          Real Players
        </button>
      </div>

      {/* Users List */}
      <div style={{
        padding: "24px",
        borderRadius: "20px",
        background: "color-mix(in srgb, var(--card), transparent 20%)",
        backdropFilter: "blur(12px)",
        boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
        border: `1px solid color-mix(in srgb, var(--border), transparent 70%)`
      }}>
        {/* Always show header */}
          <h2 style={{ 
            margin: "0 0 20px 0",
            fontSize: "22px",
            fontWeight: "800",
            color: "var(--foreground)",
            position: "relative",
            zIndex: 1,
            lineHeight: 1.2
          }}>
            <span style={{
              display: "inline-block",
              color: "var(--foreground)",
            paddingBottom: "6px",
            backgroundImage: "linear-gradient(135deg, var(--primary), var(--secondary))",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 100%",
            backgroundSize: "100% 4px"
          }}>
            {showDemo ? "Demo Champions" : "Real Champions"}
          </span>
        </h2>
        
        {displayedUsers.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: "60px 40px",
            color: "var(--muted-foreground)",
            background: "color-mix(in srgb, var(--muted), transparent 95%)",
            borderRadius: "16px",
            border: `1px dashed color-mix(in srgb, var(--border), transparent 70%)`
          }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>🏆</div>
            <div style={{ fontSize: "18px", fontWeight: "600", marginBottom: "8px" }}>
              {showDemo ? "No demo users available" : "No real players yet!"}
            </div>
            <div style={{ fontSize: "14px", opacity: 0.8 }}>
              {showDemo 
                ? "Demo users will appear here." 
                : "Complete tasks and earn XP to climb the leaderboard!"}
            </div>
          </div>
        ) : (
          <div 
            style={{ 
              display: "flex", 
              flexDirection: "column", 
              gap: "12px",
              maxHeight: "500px",
              overflowY: "auto",
              paddingRight: "8px"
            }}
          >
            {displayedUsers.map((u, i) => renderUserCard(u, i, showDemo))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Scoreboard;


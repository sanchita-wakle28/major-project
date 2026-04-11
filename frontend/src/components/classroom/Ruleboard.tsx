import { useAppContext } from "../../context/AppContext";
import { XP_REWARDS, XP_PENALTIES, BADGE_DEFINITIONS } from "../../data/badges";
import { useState } from "react";
import { TIMER_OPTIONS } from "../../lib/xpUtils";

const Ruleboard = () => {
  const { theme } = useAppContext();
  const [activeTab, setActiveTab] = useState<'xp' | 'penalties' | 'badges'>('xp');

  const tabs = [
    { id: 'xp', label: '💰 XP Rewards' },
    { id: 'penalties', label: '⚠️ Penalties' },
    { id: 'badges', label: '🏅 All Badges' }
  ] as const;

  const standardBadges = BADGE_DEFINITIONS.filter(b => b.category === 'standard');
  const timeBadges = BADGE_DEFINITIONS.filter(b => b.category === 'time-locked');
  const impossibleBadges = BADGE_DEFINITIONS.filter(b => b.isImpossible);

  // XP Reward descriptions - NO Task Scheduler
  const xpCategories = [
    {
      title: "🎯 Task Grinder",
      desc: "Complete tasks (XP scales with duration)",
      items: TIMER_OPTIONS.map(opt => ({
        label: `${opt.minutes} min task`,
        value: opt.xp,
        extra: `${opt.breakMinutes}min break after`
      }))
    },
    {
      title: "💪 Deep Worker",
      desc: "Bonus for long-duration tasks (≥45 min)",
      items: [
        { label: "Deep Work Bonus", value: XP_REWARDS.DEEP_WORK_BONUS }
      ]
    },
    {
      title: "👑 Consistency King",
      desc: "Maintain study streak milestones",
      items: [
        { label: "7-Day Streak Bonus", value: XP_REWARDS.STREAK_BONUS_7 },
        { label: "30-Day Streak Bonus", value: XP_REWARDS.STREAK_BONUS_30 },
        { label: "100-Day Streak Bonus", value: XP_REWARDS.STREAK_BONUS_100 }
      ]
    },
    {
      title: "🌅 Daily Starter",
      desc: "Daily login milestones (6am, 3pm, 12am for 7 days - resets if missed)",
      items: [
        { label: "Daily Login", value: XP_REWARDS.DAILY_LOGIN },
        { label: "Login at 6 AM", value: XP_REWARDS.DAILY_LOGIN_6AM },
        { label: "Login at 3 PM", value: XP_REWARDS.DAILY_LOGIN_3PM },
        { label: "Login at 12 AM", value: XP_REWARDS.DAILY_LOGIN_12AM },
        { label: "7-Day Login Streak (repeatable)", value: XP_REWARDS.LOGIN_STREAK_7_DAYS }
      ]
    }
  ];

  // Penalty descriptions - all penalties restored
  const penaltyItems = [
    { label: "Cancelled Focus Session", value: "No XP", isZero: true },
    { label: "Invalid Session Duration", value: "No XP", isZero: true },
    { label: "Focus without Task Link", value: "No XP", isZero: true },
    { label: "Abandoned Scheduled Task", value: XP_PENALTIES.ABANDONED_SCHEDULED_TASK },
    { label: "Missed Scheduled Task", value: XP_PENALTIES.MISSED_SCHEDULED_TASK },
    { label: "Deleted Incomplete Task", value: XP_PENALTIES.TASK_DELETED_INCOMPLETE },
    { label: "Missed Daily Login", value: XP_PENALTIES.MISSED_DAILY_LOGIN },
    { label: "Low Completion Rate", value: XP_PENALTIES.LOW_COMPLETION_RATE }
  ];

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
      <h2 style={{ marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px", fontSize: "24px", fontWeight: "800" }}>
        📜 Rules & Rewards
      </h2>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              border: "none",
              cursor: "pointer",
              fontWeight: "700",
              fontSize: "14px",
              background: activeTab === tab.id
                ? "linear-gradient(135deg, var(--primary), var(--secondary))"
                : "color-mix(in srgb, var(--muted), transparent 85%)",
              color: activeTab === tab.id ? "var(--primary-foreground)" : "var(--foreground)",
              transition: "all 0.2s"
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ maxHeight: "500px", overflowY: "auto" }}>
        {/* XP Rewards Tab */}
        {activeTab === 'xp' && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {xpCategories.map((cat, idx) => (
              <div key={idx}>
                <h3 style={{ fontSize: "18px", fontWeight: "800", marginBottom: "8px" }}>{cat.title}</h3>
                <p style={{ fontSize: "13px", opacity: 0.7, marginBottom: "12px" }}>{cat.desc}</p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {cat.items.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "14px 16px",
                        borderRadius: "14px",
                        background: "color-mix(in srgb, var(--secondary), transparent 90%)",
                        border: "1px solid color-mix(in srgb, var(--secondary), transparent 70%)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px"
                      }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                        <span style={{ fontWeight: "600", fontSize: "15px" }}>{item.label}</span>
                        {'extra' in item && item.extra && (
                          <span style={{ fontSize: "12px", opacity: 0.7 }}>{item.extra}</span>
                        )}
                      </div>
                      <span style={{
                        padding: "6px 14px",
                        borderRadius: "8px",
                        background: "var(--secondary)",
                        color: "var(--secondary-foreground)",
                        fontWeight: "800",
                        fontSize: "14px"
                      }}>
                        +{item.value} XP
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Penalties Tab */}
        {activeTab === 'penalties' && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3 style={{ fontSize: "18px", fontWeight: "800", marginBottom: "8px" }}>XP Penalties</h3>
            {penaltyItems.map((item, idx) => (
              <div
                key={idx}
                style={{
                  padding: "14px 16px",
                  borderRadius: "14px",
                  background: "color-mix(in srgb, var(--destructive), transparent 90%)",
                  border: "1px solid color-mix(in srgb, var(--destructive), transparent 70%)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <span style={{ fontWeight: "600", fontSize: "15px" }}>{item.label}</span>
                <span style={{
                  padding: "6px 14px",
                  borderRadius: "8px",
                  background: "var(--destructive)",
                  color: "var(--destructive-foreground)",
                  fontWeight: "800",
                  fontSize: "14px"
                }}>
                  {item.isZero ? item.value : `-${item.value} XP`}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Badges Tab - ALL badges */}
        {activeTab === 'badges' && (
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {/* Standard Badges */}
            <div>
              <h3 style={{ fontSize: "18px", fontWeight: "800", marginBottom: "12px" }}>🎯 Standard Badges ({standardBadges.length})</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {standardBadges.map(badge => (
                  <div
                    key={badge.id}
                    style={{
                      padding: "14px",
                      borderRadius: "12px",
                      background: "color-mix(in srgb, var(--muted), transparent 85%)",
                      border: "1px solid color-mix(in srgb, var(--border), transparent 70%)"
                    }}
                  >
                    <div style={{ fontWeight: "700", marginBottom: "4px", fontSize: "15px" }}>{badge.name}</div>
                    <div style={{ fontSize: "13px", opacity: 0.7 }}>{badge.requirement}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Time-Locked Badges */}
            <div>
              <h3 style={{ fontSize: "18px", fontWeight: "800", marginBottom: "12px", color: "var(--secondary)" }}>⏰ Time-Locked Badges ({timeBadges.length})</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {timeBadges.map(badge => (
                  <div
                    key={badge.id}
                    style={{
                      padding: "14px",
                      borderRadius: "14px",
                      background: "color-mix(in srgb, var(--secondary), transparent 90%)",
                      border: "1px solid color-mix(in srgb, var(--secondary), transparent 70%)"
                    }}
                  >
                    <div style={{ fontWeight: "700", marginBottom: "4px", fontSize: "15px" }}>{badge.name}</div>
                    <div style={{ fontSize: "13px", opacity: 0.7 }}>{badge.requirement}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Impossible Badges */}
            <div>
              <h3 style={{ fontSize: "18px", fontWeight: "800", marginBottom: "12px", color: "var(--primary)" }}>💀 Impossible Badges ({impossibleBadges.length})</h3>
              <p style={{ fontSize: "12px", opacity: 0.7, marginBottom: "12px" }}>
                Nearly impossible to achieve. Only the most dedicated will unlock these!
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {impossibleBadges.map(badge => (
                  <div
                    key={badge.id}
                    style={{
                      padding: "14px",
                      borderRadius: "14px",
                      background: "color-mix(in srgb, var(--primary), transparent 90%)",
                      border: "1px solid color-mix(in srgb, var(--primary), transparent 70%)"
                    }}
                  >
                    <div style={{ fontWeight: "700", marginBottom: "4px", display: "flex", alignItems: "center", gap: "8px", fontSize: "15px" }}>
                      {badge.name}
                      <span style={{
                        padding: "2px 8px",
                        borderRadius: "4px",
                        background: "var(--primary)",
                        color: "var(--primary-foreground)",
                        fontSize: "10px",
                        fontWeight: "800"
                      }}>
                        LEGENDARY
                      </span>
                    </div>
                    <div style={{ fontSize: "13px", opacity: 0.7 }}>{badge.requirement}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Ruleboard;

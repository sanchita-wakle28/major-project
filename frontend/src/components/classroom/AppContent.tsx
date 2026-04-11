import { useAppContext } from "../../context/AppContext";
import Header from "./Header";
import Sidebar from "./Sidebar";
import Dashboard from "./Dashboard";
import CalendarWidget from "./CalendarWidget";
import CalendarPage from "./CalendarPage";
import Productivity from "./Productivity";
import Scoreboard from "./Scoreboard";
import BadgesPage from "./BadgesPage";
import PenaltyHistory from "./PenaltyHistory";
import Ruleboard from "./Ruleboard";
import LoginModal from "./LoginModal";
import UserProfileModal from "./UserProfileModal";
import Assignments from "./Assignments";
import Revision from "./Revision";
import Messages from "./Messages";

const AppContent = () => {
  const { currentPage, sidebarOpen, theme, showLogin, selectedUser } = useAppContext();

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--background)",
      backgroundImage: theme === "light"
        ? "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 88%) 0%, transparent 40%, color-mix(in srgb, var(--secondary), transparent 88%) 100%), linear-gradient(225deg, color-mix(in srgb, var(--accent), transparent 82%) 0%, transparent 40%)"
        : "linear-gradient(135deg, color-mix(in srgb, var(--primary), transparent 85%) 0%, transparent 40%, color-mix(in srgb, var(--secondary), transparent 85%) 100%), linear-gradient(225deg, color-mix(in srgb, var(--accent), transparent 92%) 0%, transparent 40%)",
      color: "var(--foreground)"
    }}>
      <Header />
      <Sidebar />
      <main style={{
        marginLeft: sidebarOpen ? "100px" : "0",
        marginTop: "70px",
        minHeight: "calc(100vh - 70px)",
        transition: "margin-left 0.3s",
        padding: "20px"
      }}>
        {currentPage === "dashboard" && <Dashboard />}
        {currentPage === "calendar" && <CalendarPage />}
        {currentPage === "assignments" && <Assignments />}
        {currentPage === "revision" && <Revision />}
        {currentPage === "messages" && <Messages />}
        {currentPage === "productivity" && <Productivity />}
        {currentPage === "scoreboard" && <Scoreboard />}
        {currentPage === "badges" && <BadgesPage />}
        {currentPage === "penalties" && <PenaltyHistory />}
        {currentPage === "rules" && <Ruleboard />}
      </main>
      {showLogin && <LoginModal />}
      {selectedUser && <UserProfileModal />}
    </div>
  );
};

export default AppContent;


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
      background: "hsl(var(--background))",
      backgroundImage: theme === "light"
        ? "linear-gradient(135deg, hsl(var(--primary) / 0.12) 0%, transparent 40%, hsl(var(--secondary) / 0.12) 100%), linear-gradient(225deg, hsl(var(--accent) / 0.18) 0%, transparent 40%)"
        : "linear-gradient(135deg, hsl(var(--primary) / 0.15) 0%, transparent 40%, hsl(var(--secondary) / 0.15) 100%), linear-gradient(225deg, hsl(var(--accent) / 0.08) 0%, transparent 40%)",
      color: "hsl(var(--foreground))"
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

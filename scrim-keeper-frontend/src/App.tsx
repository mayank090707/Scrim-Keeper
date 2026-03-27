import { useState, useEffect } from "react";
import { LoginPage } from "./components/LoginPage";
import { Dashboard } from "./components/Dashboard";
import { MatchDetails } from "./components/MatchDetails";
import { Navigation } from "./components/Navigation";
import { TeamPerformance } from "./components/TeamPerformance";
import { MapPerformance } from "./components/MapPerformance";
import { PlayerAnalytics } from "./components/PlayerAnalytics";

// NOTE: These will be implemented in subsequent steps
import { ScrimTracker } from "./components/ScrimTracker";
import { TeamRoster } from "./components/TeamRoster";
import { RankTracker } from "./components/RankTracker";

type Page = "dashboard" | "scrims" | "ranks" | "players" | "maps" | "roster" | "team";
type View = "login" | "main" | "match-details";

export default function App() {
  const [currentView, setCurrentView] = useState<View>("login");
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const [selectedScrimId, setSelectedScrimId] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        // Task 9: Auto-login with persisted role state
        setUser(parsedUser);
        setCurrentView("main");
        console.log(`[APP] Session restored for: ${parsedUser.email} (${parsedUser.role})`);
      } catch (e) {
        console.error("Failed to parse user from local storage", e);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }
    }
  }, []);

  const handleLogin = (userData: any) => {
    setUser(userData);
    setCurrentView("main");
    setCurrentPage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setCurrentView("login");
    setCurrentPage("dashboard");
    setSelectedScrimId(null);
  };

  const handleNavigate = (page: string) => {
    setCurrentPage(page as Page);
    setSelectedScrimId(null);
    if (currentView === "match-details") {
      setCurrentView("main");
    }
  };

  const handleSelectScrim = (scrimId: string) => {
    setSelectedScrimId(scrimId);
    setCurrentView("match-details");
  };

  const handleBackToDashboard = () => {
    setCurrentView("main");
    setSelectedScrimId(null);
  };

  if (currentView === "login") {
    return <LoginPage onLogin={handleLogin} />;
  }

  const isOwner = user?.role === 'owner';

  return (
    <div className="min-h-screen bg-[#0B0B0F] font-sans selection:bg-blue-500/30">
      <Navigation 
        currentPage={currentPage} 
        onNavigate={handleNavigate} 
        onLogout={handleLogout} 
        userName={user?.name}
        userRole={user?.role}
      />
      
      <main className="transition-all duration-300 pt-6">
        {currentView === "match-details" && selectedScrimId ? (
          <MatchDetails scrimId={selectedScrimId} onBack={handleBackToDashboard} />
        ) : (
          <>
            {currentPage === "dashboard" && <Dashboard onSelectScrim={handleSelectScrim} isOwner={isOwner} />}
            {currentPage === "scrims" && <ScrimTracker onSelectScrim={handleSelectScrim} isOwner={isOwner} />}
            {currentPage === "ranks" && <RankTracker />}
            {currentPage === "players" && <PlayerAnalytics />}
            {currentPage === "maps" && <MapPerformance />}
            {currentPage === "roster" && <TeamRoster isOwner={isOwner} />}
            
            {/* Kept for potential internal metrics or high-level analysis */}
            {currentPage === "team" && <TeamPerformance />}
          </>
        )}
      </main>
    </div>
  );
}

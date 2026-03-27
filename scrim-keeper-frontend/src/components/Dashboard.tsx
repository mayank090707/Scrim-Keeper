import { useEffect, useState } from "react";
import axios from "axios";

interface Stats {
  totalScrims: number;
  wins: number;
  losses: number;
  winRate: number;
  winStreak: number;
}

interface DashboardProps {
  onSelectScrim: (id: string) => void;
  isOwner: boolean;
}

export function Dashboard({ onSelectScrim, isOwner }: DashboardProps) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    const fetchStats = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await axios.get(`${API_URL}/stats/overview`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setStats(response.data);
       if (!token) {
        setLoading(false);
        return;
      }
      } catch (err: any) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [API_URL]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-16 gap-4">
        <div>
          <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic mb-2">Command Center</h2>
          <p className="text-gray-500 font-medium tracking-wide">High-level tactical overview and performance metrics</p>
        </div>
        {isOwner && (
          <div className="flex items-center gap-3 bg-blue-600/10 border border-blue-600/20 px-6 py-4 rounded-3xl">
             <span className="w-3 h-3 bg-blue-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.5)]"></span>
             <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest italic tracking-widest">Admin Authorization: GRANTED</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-16">
        <StatCard label="Total Scrims Played" value={stats?.totalScrims || 0} color="text-white" />
        <StatCard label="Win Rate" value={`${stats?.winRate || 0}%`} color="text-green-500" />
        <StatCard label="Total Wins" value={stats?.wins || 0} color="text-green-500" />
        <StatCard label="Losses" value={stats?.losses || 0} color="text-red-500" />
        <StatCard label="Current Streak" value={stats?.winStreak || 0} color="text-blue-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-[#15151A] border border-[#2A2A35] rounded-3xl p-10 relative overflow-hidden group">
           <div className="relative z-10">
              <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-4">Tactical Intelligence</h3>
              <p className="text-gray-500 font-bold text-sm mb-12 leading-relaxed">Cross-referencing telemetry from recent combat records to optimize operative loadouts and map control protocols.</p>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
                 <QuickLink label="Review Scrims" sub="Log History" />
                 <QuickLink label="Operative Ranks" sub="Progression" />
                 <QuickLink label="Team Roster" sub="Recruitment" />
              </div>
           </div>
           
           <div className="absolute -top-20 -right-20 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl group-hover:bg-blue-600/10 transition-all duration-700"></div>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl p-10 shadow-3xl shadow-blue-600/20 flex flex-col justify-between">
           <div>
              <h3 className="text-[10px] font-black text-blue-100 uppercase tracking-widest mb-2 italic">Session Directive</h3>
              <h2 className="text-3xl font-black text-white uppercase tracking-tighter leading-none italic mb-8">Maintain Command Baseline</h2>
           </div>
           <p className="text-blue-100/60 font-medium text-sm leading-relaxed mb-10 italic">Analyze recent match outcomes to determine primary areas of strategic improvement and operative assignment shifts.</p>
           <button 
              className="w-full bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-black py-4 rounded-2xl text-[10px] tracking-widest transition-all uppercase italic border border-white/10"
              onClick={() => onSelectScrim('')} // Use case to navigate/refresh
           >
              RE-SYNC DATASTREAM
           </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string, value: string | number, color: string }) {
  return (
    <div className="bg-[#15151A] border border-[#2A2A35] rounded-3xl p-8 relative overflow-hidden group hover:border-[#3A3A45] transition-all">
      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4 italic leading-none">{label}</p>
      <p className={`text-4xl font-black ${color} tracking-tighter italic leading-none transition-transform duration-500 group-hover:scale-110`}>{value}</p>
      <div className="absolute bottom-0 right-0 w-16 h-1 w-0 bg-blue-600 group-hover:w-full transition-all duration-500"></div>
    </div>
  );
}

function QuickLink({ label, sub }: { label: string, sub: string }) {
  return (
    <div className="cursor-pointer group">
       <p className="text-[9px] font-black text-gray-700 uppercase tracking-widest mb-1 group-hover:text-blue-500 transition-colors uppercase italic">{sub}</p>
       <p className="text-sm font-black text-white transition-colors group-hover:text-white uppercase italic tracking-tighter">{label}</p>
    </div>
  )
}

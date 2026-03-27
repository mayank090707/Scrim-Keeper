import { useEffect, useState } from "react";
import axios from "axios";

interface RankHistory {
  rank: string;
  date: string;
}

interface Player {
  _id: string;
  name: string;
  currentRank: string;
  rankHistory: RankHistory[];
}

export function RankTracker() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    const fetchPlayers = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await axios.get(`${API_URL}/players`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPlayers(response.data);
       if (!token) {
        setLoading(false);
        return;
      }
;
      } catch (err: any) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlayers();
  }, [API_URL]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="mb-12">
        <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Rank Tracker</h2>
        <p className="text-gray-500 font-medium tracking-wide">Historical progression of operative seniority</p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {players.length === 0 ? (
          <div className="py-20 text-center bg-[#15151A] rounded-3xl border border-[#2A2A35]">
             <p className="text-gray-500 font-black italic uppercase tracking-widest">No rank data available in current operative files.</p>
          </div>
        ) : (
          players.map((player) => (
            <div key={player._id} className="bg-[#15151A] border border-[#2A2A35] rounded-3xl p-8 shadow-xl overflow-hidden relative">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center border border-blue-600/20 shadow-inner">
                    <span className="text-3xl font-black text-blue-500 italic uppercase">{player.name.charAt(0)}</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-1">{player.name}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Current Authorized Status</span>
                      <span className="px-3 py-1 bg-yellow-500 text-black text-[10px] font-black rounded italic tracking-widest uppercase">{player.currentRank || "UNREPORTED"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex-1 w-full max-w-md">
                   <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-4 italic">Progression Timeline</p>
                   <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar">
                      {player.rankHistory && player.rankHistory.length > 0 ? (
                         player.rankHistory.map((history, idx) => (
                            <div key={idx} className="flex items-center gap-2 min-w-max">
                               <div className="bg-[#0B0B0F] border border-[#2A2A35] px-4 py-2 rounded-xl">
                                  <p className="text-[9px] font-black text-blue-500 opacity-60 uppercase mb-1">{new Date(history.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</p>
                                  <p className="text-xs font-black text-white uppercase italic tracking-widest">{history.rank}</p>
                               </div>
                               {idx < player.rankHistory.length - 1 && (
                                  <svg className="w-4 h-4 text-gray-700 mx-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                  </svg>
                               )}
                            </div>
                         ))
                      ) : (
                         <span className="text-xs font-bold text-gray-700 italic uppercase">Initial placement session pending.</span>
                      )}
                   </div>
                </div>
              </div>
              
              <div className="absolute top-0 right-0 w-1/3 h-full opacity-5 pointer-events-none overflow-hidden">
                 <span className="text-[12rem] font-black text-gray-400 absolute -right-20 -top-20 leading-none select-none tracking-tighter italic whitespace-nowrap">{player.currentRank}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import axios from "axios";

interface Player {
  _id: string;
  name: string;
  score: number;
  kills: number;
  deaths: number;
  assists: number;
  impact: number;
  isMVP: boolean;
  team: 'ally' | 'enemy';
}

interface Scrim {
  _id: string;
  dateTime: string;
  result: 'Victory' | 'Defeat';
  score: string;
  mode: string;
  map: string;
  players: Player[];
}

interface MatchDetailsProps {
  scrimId: string;
  onBack: () => void;
}

export function MatchDetails({ scrimId, onBack }: MatchDetailsProps) {
  const [match, setMatch] = useState<Scrim | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    const fetchMatch = async () => {
      const token = localStorage.getItem("token");
      try {
        const response = await axios.get(`${API_URL}/scrims/${scrimId}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setMatch(response.data);
      } catch (err: any) {
        console.error(err);
        setError(err.response?.data?.message || err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMatch();
  }, [scrimId, API_URL]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] text-center p-6">
        <p className="text-red-500 font-bold text-lg mb-4">{error || "Match not found."}</p>
        <button 
          onClick={onBack} 
          className="px-6 py-2 bg-[#2A2A35] text-white font-bold rounded-xl hover:bg-[#3A3A45] transition-colors uppercase tracking-widest text-xs"
        >
          RETURN TO DASHBOARD
        </button>
      </div>
    );
  }

  const allies = match.players.filter(p => p.team === 'ally').sort((a,b) => b.score - a.score);
  const enemies = match.players.filter(p => p.team === 'enemy').sort((a,b) => b.score - a.score);

  return (
    <div className="p-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-gray-400 hover:text-white mb-10 transition-colors font-bold uppercase tracking-widest text-xs group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        BACK TO DASHBOARD
      </button>

      {/* Match Header Card */}
      <div className="bg-[#15151A] border border-[#2A2A35] rounded-3xl p-10 mb-10 relative overflow-hidden shadow-2xl">
        <div className={`absolute top-0 left-0 w-2 h-full ${match.result === 'Victory' ? 'bg-green-500' : 'bg-red-500'}`}></div>
        <div className="flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left">
            <h2 className="text-5xl font-black text-white mb-2 italic tracking-tighter uppercase">{match.map}</h2>
            <p className="text-xl text-gray-500 font-black uppercase tracking-widest italic">{match.mode}</p>
          </div>
          <div className="text-center md:text-right">
            <p className={`text-5xl font-black mb-1 italic tracking-tighter uppercase ${match.result === 'Victory' ? 'text-green-500' : 'text-red-500'}`}>
              {match.result}
            </p>
            <p className="text-3xl font-black text-white tracking-[0.2em]">{match.score}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Allied Team */}
        <div className="bg-[#15151A] border border-[#2A2A35] rounded-2xl overflow-hidden shadow-xl">
          <div className="bg-blue-500/10 border-b border-blue-500/20 px-8 py-5">
            <h3 className="text-md font-black text-blue-500 uppercase italic tracking-widest">Strike Force (Allied)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] text-gray-600 font-black uppercase tracking-[0.2em] border-b border-[#2A2A35]/50 italic">
                  <th className="px-8 py-5">Operative</th>
                  <th className="px-8 py-5 text-right">Points</th>
                  <th className="px-8 py-5 text-center">K / D / A</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A35]/30">
                {allies.map(p => (
                  <tr key={p._id} className="hover:bg-[#1C1C22] transition-colors group">
                    <td className="px-8 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-white uppercase italic tracking-tighter group-hover:text-blue-500 transition-colors">{p.name}</span>
                        {p.isMVP && <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 text-[9px] font-black rounded uppercase tracking-widest border border-yellow-500/20 shadow-[0_0_10px_rgba(234,179,8,0.1)]">MVP</span>}
                      </div>
                    </td>
                    <td className="px-8 py-5 whitespace-nowrap text-right font-black text-gray-400 tracking-wider italic">{p.score}</td>
                    <td className="px-8 py-5 whitespace-nowrap text-center text-xs font-bold text-gray-500 tabular-nums">
                      {p.kills} <span className="text-gray-700">/</span> <span className="text-red-900">{p.deaths}</span> <span className="text-gray-700">/</span> {p.assists}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Enemy Team */}
        <div className="bg-[#15151A] border border-[#2A2A35] rounded-2xl overflow-hidden shadow-xl">
          <div className="bg-red-500/10 border-b border-red-500/20 px-8 py-5">
            <h3 className="text-md font-black text-red-500 uppercase italic tracking-widest">Enemy Hostiles</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] text-gray-600 font-black uppercase tracking-[0.2em] border-b border-[#2A2A35]/50 italic">
                  <th className="px-8 py-5">Identified</th>
                  <th className="px-8 py-5 text-right">Points</th>
                  <th className="px-8 py-5 text-center">K / D / A</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A35]/30">
                {enemies.map(p => (
                  <tr key={p._id} className="hover:bg-[#1C1C22] transition-colors group">
                    <td className="px-8 py-5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <span className="font-black text-white uppercase italic tracking-tighter group-hover:text-red-500 transition-colors">{p.name}</span>
                        {p.isMVP && <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 text-[9px] font-black rounded uppercase tracking-widest border border-yellow-500/20">MVP</span>}
                      </div>
                    </td>
                    <td className="px-8 py-5 whitespace-nowrap text-right font-black text-gray-400 tracking-wider italic">{p.score}</td>
                    <td className="px-8 py-5 whitespace-nowrap text-center text-xs font-bold text-gray-500 tabular-nums">
                      {p.kills} <span className="text-gray-700">/</span> <span className="text-red-900">{p.deaths}</span> <span className="text-gray-700">/</span> {p.assists}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

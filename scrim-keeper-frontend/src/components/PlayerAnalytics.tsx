import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from "recharts";

interface PlayerStat {
  player: string;
  kills: number;
  deaths: number;
  assists: number;
  score: number;
}

interface Match {
  _id: string;
  mode: string;
  map: string;
  result?: 'Victory' | 'Defeat';
  playerStats?: PlayerStat[];
}

interface Scrim {
  _id: string;
  dateTime: string;
  matches: Match[];
  status: 'Completed' | 'Scheduled';
}

interface RosterPlayer {
  _id: string;
  name: string;
  role: string;
  createdAt: string;
}

export function PlayerAnalytics() {
  const [scrims, setScrims] = useState<Scrim[]>([]);
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem("token");
      try {
        const [scrimsRes, rosterRes] = await Promise.all([
          axios.get(`${API_URL}/scrims`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/players`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setScrims(scrimsRes.data.filter((s: any) => s.status === 'Completed'));
        setRoster(rosterRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const playerAggregation = useMemo(() => {
    const aggregation: Record<string, any> = {};

    roster.forEach(p => {
      aggregation[p._id] = {
        name: p.name,
        role: p.role,
        joined: p.createdAt,
        totalKills: 0,
        totalDeaths: 0,
        totalAssists: 0,
        totalMatches: 0,
        kdHistory: [] as { date: string, kd: number }[]
      };
    });

    // Sort scrims chronologically for trend data
    const sortedScrims = [...scrims].sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

    sortedScrims.forEach(scrim => {
      scrim.matches.forEach(match => {
        match.playerStats?.forEach(ps => {
          if (aggregation[ps.player]) {
            aggregation[ps.player].totalKills += ps.kills;
            aggregation[ps.player].totalDeaths += ps.deaths;
            aggregation[ps.player].totalAssists += ps.assists;
            aggregation[ps.player].totalMatches += 1;
            
            const kd = ps.deaths === 0 ? ps.kills : Number((ps.kills / ps.deaths).toFixed(2));
            aggregation[ps.player].kdHistory.push({
              date: new Date(scrim.dateTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
              kd
            });
          }
        });
      });
    });

    return aggregation;
  }, [scrims, roster]);

  const selectedData = selectedPlayer ? playerAggregation[selectedPlayer] : null;

  if (loading) return <div className="flex justify-center items-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in duration-700">
      <div className="mb-12">
        <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic mb-2">Operative Analytics</h2>
        <p className="text-gray-500 font-bold tracking-widest text-xs uppercase underline decoration-blue-500 underline-offset-8">Comprehensive individual performance telemetry & trend metrics</p>
      </div>

      {!selectedPlayer ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {roster.map(player => {
            const data = playerAggregation[player._id];
            return (
              <div 
                key={player._id}
                onClick={() => setSelectedPlayer(player._id)}
                className="bg-[#15151A] border border-[#2A2A35] rounded-[32px] p-8 hover:border-blue-500/50 hover:shadow-[0_20px_50px_rgba(59,130,246,0.1)] transition-all cursor-pointer group transform hover:-translate-y-1"
              >
                <div className="flex justify-between items-start mb-10">
                  <div>
                    <h4 className="text-3xl font-black text-white uppercase italic tracking-tighter group-hover:text-blue-500 transition-colors">{player.name}</h4>
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest italic">{player.role}</p>
                  </div>
                  <div className="bg-blue-600/10 px-4 py-2 rounded-xl">
                    <span className="text-blue-500 font-black text-xl italic">{data.totalMatches}</span>
                    <p className="text-[8px] font-black text-blue-500/60 uppercase tracking-widest italic">Matches Played</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 pt-6 border-t border-white/5 opacity-40 group-hover:opacity-100 transition-opacity">
                   <div className="text-center">
                      <p className="text-white font-black text-xl italic">{data.totalDeaths > 0 ? (data.totalKills / data.totalDeaths).toFixed(2) : data.totalKills}</p>
                      <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest italic">K/D Ratio</p>
                   </div>
                   <div className="ml-auto flex items-center gap-2">
                       <span className="h-1 w-1 bg-blue-500 rounded-full animate-ping"></span>
                       <span className="text-[8px] font-black text-gray-500 uppercase tracking-widest italic">ANALYZE TELEMETRY →</span>
                   </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-500">
           {/* Detailed View Header */}
           <div className="bg-[#15151A] border border-[#2A2A35] rounded-[40px] p-10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
              
              <button onClick={() => setSelectedPlayer(null)} className="mb-8 text-gray-500 hover:text-white transition-colors flex items-center gap-2 uppercase font-black text-[10px] tracking-widest italic">
                ← BACK TO LIST
              </button>

              <div className="flex flex-col md:flex-row justify-between items-end gap-6 relative z-10">
                 <div>
                    <p className="text-blue-500 font-black uppercase text-[10px] tracking-widest italic mb-2">OPERATIONAL DOSSIER</p>
                    <h3 className="text-6xl font-black text-white uppercase italic tracking-tighter leading-none">{selectedData?.name}</h3>
                    <div className="flex items-center gap-4 mt-4">
                       <span className="bg-blue-600 px-3 py-1 rounded-md text-[10px] font-black text-white italic uppercase tracking-widest">{selectedData?.role}</span>
                       <span className="text-gray-500 font-black text-[10px] uppercase tracking-widest italic">
                          JOINED: {new Date(selectedData?.joined).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                       </span>
                    </div>
                 </div>

                 <div className="grid grid-cols-3 gap-10">
                    <div className="text-right">
                       <p className="text-4xl font-black text-white italic">{selectedData?.totalKills}</p>
                       <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest">TOTAL KILLS</p>
                    </div>
                    <div className="text-right">
                       <p className="text-4xl font-black text-white italic">{selectedData?.totalDeaths}</p>
                       <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest">TOTAL DEATHS</p>
                    </div>
                    <div className="text-right">
                       <p className="text-4xl font-black text-blue-500 italic">{(selectedData?.totalKills / Math.max(1, selectedData?.totalDeaths)).toFixed(2)}</p>
                       <p className="text-[8px] font-black text-blue-500 uppercase tracking-widest">LIFETIME K/D</p>
                    </div>
                 </div>
              </div>
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* K/D Progression Chart */}
              <div className="bg-[#15151A] border border-[#2A2A35] rounded-[40px] p-8">
                 <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-10 italic underline decoration-blue-500 underline-offset-8">Engagement Trend (Last 15 Matches)</h4>
                 <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={selectedData?.kdHistory.slice(-15)}>
                          <XAxis dataKey="date" stroke="#2A2A35" fontSize={9} axisLine={false} tickLine={false} />
                          <YAxis stroke="#2A2A35" fontSize={9} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0B0B0F', border: '1px solid #2A2A35', borderRadius: '16px', fontSize: '10px' }}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="kd" 
                            stroke="#3B82F6" 
                            strokeWidth={4} 
                            dot={{ fill: '#3B82F6', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 8, fill: '#60A5FA' }}
                          />
                       </LineChart>
                    </ResponsiveContainer>
                 </div>
              </div>

              {/* Combat Contribution */}
              <div className="bg-[#15151A] border border-[#2A2A35] rounded-[40px] p-8">
                 <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-10 italic underline decoration-blue-500 underline-offset-8">Combat Summary</h4>
                 <div className="space-y-6">
                    <div className="flex justify-between items-center p-6 bg-black/20 rounded-3xl border border-white/5">
                        <span className="text-xs font-black text-gray-500 uppercase italic">Support Assists</span>
                        <span className="text-2xl font-black text-white italic">{selectedData?.totalAssists}</span>
                    </div>
                    <div className="flex justify-between items-center p-6 bg-black/20 rounded-3xl border border-white/5">
                        <span className="text-xs font-black text-gray-500 uppercase italic">Operational Impact Score</span>
                        <span className="text-2xl font-black text-blue-500 italic">
                           {((selectedData?.totalKills + selectedData?.totalAssists * 0.5) / Math.max(1, selectedData?.totalMatches)).toFixed(0)}
                        </span>
                    </div>
                    <div className="bg-blue-600/5 p-8 rounded-3xl border border-blue-500/10 border-dashed text-center">
                       <p className="text-[9px] font-black text-blue-500/60 uppercase tracking-widest italic mb-2">Operational Insight</p>
                       <p className="text-xs text-blue-100 font-medium">
                          {selectedData?.totalKills > selectedData?.totalDeaths * 1.5 
                            ? "Operative is performing at ELITE combat effectiveness." 
                            : "Operative tactical consistency remains within standard parameters."}
                       </p>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}

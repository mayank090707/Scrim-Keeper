import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, Tooltip
} from "recharts";

interface PlayerStat {
  player: string;
  kills: number;
  deaths: number;
  assists: number;
  score: number;
}

interface Match {
  mode: string;
  map: string;
  result?: 'Victory' | 'Defeat';
  score?: string;
  mvp?: string;
  playerStats?: PlayerStat[];
}

interface Scrim {
  _id: string;
  matches: Match[];
  status: 'Completed' | 'Scheduled';
}

interface RosterPlayer {
  _id: string;
  name: string;
}

const ALL_MAPS = [
  "Takeoff", "Summit", "Arsenal", 
  "Meltdown", "Firing Range", "Slums", "Coastal", "Tunisia",
  "Raid", "Standoff", "Crossroads Strike"
];

const MODES = ["Hardpoint", "Search and Destroy", "Control"];

const COLORS = ['#10B981', '#EF4444']; // Green for Win, Red for Loss

export function MapPerformance() {
  const [scrims, setScrims] = useState<Scrim[]>([]);
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMap, setSelectedMap] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<string | null>(null);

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

  const stats = useMemo(() => {
    if (!selectedMap || !selectedMode) return null;

    let wins = 0;
    let losses = 0;
    const playerKills: Record<string, { total: number, matches: number, name: string }> = {};

    scrims.forEach(scrim => {
      scrim.matches.forEach(match => {
        if (match.map === selectedMap && match.mode === selectedMode) {
          if (match.result === 'Victory') wins++;
          else if (match.result === 'Defeat') losses++;

          match.playerStats?.forEach(pStat => {
            if (!playerKills[pStat.player]) {
              const pName = roster.find(p => p._id === pStat.player)?.name || "Unknown";
              playerKills[pStat.player] = { total: 0, matches: 0, name: pName };
            }
            playerKills[pStat.player].total += pStat.kills;
            playerKills[pStat.player].matches += 1;
          });
        }
      });
    });

    const topPlayers = Object.values(playerKills)
      .map(p => ({ 
        name: p.name, 
        avgKills: p.matches > 0 ? (p.total / p.matches).toFixed(1) : 0,
        totalKills: p.total
      }))
      .sort((a, b) => Number(b.avgKills) - Number(a.avgKills))
      .slice(0, 5);

    return {
      wins,
      losses,
      total: wins + losses,
      winRate: wins + losses > 0 ? ((wins / (wins + losses)) * 100).toFixed(1) : 0,
      topPlayers,
      pieData: [
        { name: 'Victory', value: wins },
        { name: 'Defeat', value: losses }
      ]
    };
  }, [scrims, selectedMap, selectedMode, roster]);

  if (loading) return <div className="flex justify-center items-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div></div>;

  return (
    <div className="p-8 max-w-7xl mx-auto animate-in fade-in duration-700">
      <div className="mb-12">
        <h2 className="text-5xl font-black text-white tracking-tighter uppercase italic mb-2">Map Analytics</h2>
        <p className="text-gray-500 font-bold tracking-widest text-xs uppercase">Tactical performance breakdown by environment and engagement mode</p>
      </div>

      {!selectedMap ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {ALL_MAPS.map(map => (
            <div 
              key={map}
              onClick={() => setSelectedMap(map)}
              className="group relative h-48 rounded-3xl overflow-hidden cursor-pointer border border-[#2A2A35] hover:border-blue-500/50 transition-all shadow-xl"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
              <div className="absolute inset-0 bg-blue-600/0 group-hover:bg-blue-600/10 transition-all z-20" />
              <div className="absolute bottom-6 left-6 z-30">
                <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1 italic">Environment</p>
                <h4 className="text-xl font-black text-white uppercase italic tracking-tighter group-hover:translate-x-2 transition-transform">{map}</h4>
              </div>
            </div>
          ))}
        </div>
      ) : !selectedMode ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <button onClick={() => setSelectedMap(null)} className="mb-8 text-gray-500 hover:text-white transition-colors flex items-center gap-2 uppercase font-black text-[10px] tracking-widest italic group">
             <span className="group-hover:-translate-x-1 transition-transform">←</span> BACK TO MAPS
          </button>
          <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-8">SELECT ENGAGEMENT MODE: <span className="text-blue-500">{selectedMap}</span></h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl">
            {MODES.map(mode => (
              <button 
                key={mode}
                onClick={() => setSelectedMode(mode)}
                className="bg-[#15151A] border border-[#2A2A35] text-white py-12 rounded-3xl font-black text-xs tracking-widest uppercase italic hover:bg-blue-600 hover:border-blue-600 transition-all shadow-xl hover:-translate-y-2 hover:shadow-blue-600/20"
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex justify-between items-center bg-[#15151A] p-8 rounded-[40px] border border-[#2A2A35] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="z-10">
              <button onClick={() => setSelectedMode(null)} className="mb-4 text-gray-500 hover:text-white transition-colors flex items-center gap-2 uppercase font-black text-[10px] tracking-widest italic">
                ← CHANGE MODE
              </button>
              <h3 className="text-6xl font-black text-white uppercase italic tracking-tighter">{selectedMap}</h3>
              <p className="text-blue-500 font-black uppercase italic tracking-[0.3em] text-sm mt-2">{selectedMode} ARCHIVE</p>
            </div>
            <div className="text-right z-10">
              <span className="text-[60px] font-black text-white leading-tight italic">{stats?.winRate}%</span>
              <p className="text-gray-500 font-black uppercase text-[10px] tracking-widest italic">Success Probability</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Win Rate Pie Chart */}
            <div className="bg-[#15151A] p-8 rounded-[40px] border border-[#2A2A35] flex flex-col items-center">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-8 italic self-start underline decoration-blue-500 underline-offset-8">Engagement Outcome</h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats?.pieData}
                      cx="50%" cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={10}
                      dataKey="value"
                    >
                      {stats?.pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0B0B0F', border: '1px solid #2A2A35', borderRadius: '12px', fontSize: '10px', color: '#fff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex gap-10 mt-6">
                <div className="text-center">
                  <p className="text-green-500 font-black text-2xl italic tracking-tighter">{stats?.wins}</p>
                  <p className="text-gray-600 text-[8px] font-black uppercase tracking-widest">Victory</p>
                </div>
                <div className="text-center">
                  <p className="text-red-500 font-black text-2xl italic tracking-tighter">{stats?.losses}</p>
                  <p className="text-gray-600 text-[8px] font-black uppercase tracking-widest">Defeat</p>
                </div>
              </div>
            </div>

            {/* Top Players Table/Chart */}
            <div className="lg:col-span-2 bg-[#15151A] p-8 rounded-[40px] border border-[#2A2A35]">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-8 italic underline decoration-blue-500 underline-offset-8">Operative Performance Metrics</h4>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.topPlayers}>
                    <XAxis dataKey="name" stroke="#52525B" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#52525B" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                      cursor={{fill: 'rgba(59, 130, 246, 0.05)'}}
                      contentStyle={{ backgroundColor: '#0B0B0F', border: '1px solid #2A2A35', borderRadius: '12px', fontSize: '10px' }}
                    />
                    <Bar dataKey="avgKills" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                 {stats?.topPlayers.map((p, i) => (
                   <div key={i} className="flex items-center justify-between p-4 bg-black/20 rounded-2xl border border-white/5">
                      <div className="flex items-center gap-3">
                        <span className="text-blue-500 font-black italic text-xs">#{i+1}</span>
                        <span className="text-white font-bold text-sm">{p.name}</span>
                      </div>
                      <span className="text-[10px] font-black text-gray-500 uppercase italic">{p.avgKills} Kills/Map</span>
                   </div>
                 ))}
                 {stats?.topPlayers.length === 0 && <p className="text-gray-600 text-xs italic">No operational data recorded for this map/mode combination.</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

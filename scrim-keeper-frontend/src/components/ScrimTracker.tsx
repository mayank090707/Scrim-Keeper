import { useEffect, useState } from "react";
import axios from "axios";
import { createWorker } from "tesseract.js";

interface RosterPlayer {
  _id: string;
  name: string;
}

interface PlayerStat {
  player: string; // ID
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
  mvp?: string; // Player ID
  playerStats?: PlayerStat[];
}

interface Scrim {
  _id: string;
  dateTime: string;
  opponent: string;
  seriesType: 'BO3' | 'BO5';
  status: 'Scheduled' | 'Completed';
  seriesResult?: string;
  overallResult?: 'Victory' | 'Defeat';
  matches: Match[];
  participatingPlayers: string[]; // Array of Player IDs
}

const MODES = ["Hardpoint", "Search and Destroy", "Control"];

function TimeRemaining({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const target = new Date(targetDate);
      const diff = target.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeLeft("Starting Now");
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m`);
      } else {
        setTimeLeft(`${minutes}m`);
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [targetDate]);

  return <span className="ml-2 text-[9px] font-bold opacity-80">{timeLeft}</span>;
}

const MAPS_BY_MODE: Record<string, string[]> = {
  "Hardpoint": ["Takeoff", "Summit", "Arsenal"],
  "Search and Destroy": ["Meltdown", "Firing Range", "Slums", "Coastal", "Tunisia"],
  "Control": ["Raid", "Standoff", "Crossroads Strike"]
};

interface ScrimTrackerProps {
  isOwner: boolean;
  onSelectScrim: (id: string) => void;
}

export function ScrimTracker({ isOwner }: ScrimTrackerProps) {
  const [scrims, setScrims] = useState<Scrim[]>([]);
  const [roster, setRoster] = useState<RosterPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFinalizeModalOpen, setIsFinalizeModalOpen] = useState(false);
  const [selectedScrim, setSelectedScrim] = useState<Scrim | null>(null);
  const [errorPrompt, setErrorPrompt] = useState("");

  // Form State
  const [opponent, setOpponent] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [seriesType, setSeriesType] = useState<'BO3' | 'BO5'>('BO3');
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [scheduledMatches, setScheduledMatches] = useState<Match[]>([
    { mode: MODES[0], map: MAPS_BY_MODE[MODES[0]][0] },
    { mode: MODES[1], map: MAPS_BY_MODE[MODES[1]][0] },
    { mode: MODES[2], map: MAPS_BY_MODE[MODES[2]][0] }
  ]);

  // Finalize State
  const [finalizeMatches, setFinalizeMatches] = useState<Match[]>([]);
  const [isScanning, setIsScanning] = useState<number | null>(null);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const handleScanScoreboard = async (matchIndex: number, blob: Blob | File) => {
    setIsScanning(matchIndex);
    try {
      const worker = await createWorker('eng');
      const { data: { text } } = await worker.recognize(blob);
      await worker.terminate();

      console.log("TACTICAL SCAN RAW:", text);

      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 5);
      const newMatches = [...finalizeMatches];
      const match = { ...newMatches[matchIndex] };
      const stats = [...(match.playerStats || [])];

      lines.forEach(line => {
        // 1. Identify K/D/A Block (e.g. 25/7/2)
        const kdaMatch = line.match(/(\d+)\/(\d+)\/(\d+)/);
        if (kdaMatch) {
          const [fullKda, k, d, a] = kdaMatch;
          
          // 2. Identify likely Score (3-4 digit number, usually before the KDA)
          // We look at the line segment BEFORE the KDA
          const segmentBeforeKda = line.split(fullKda)[0];
          const scores = segmentBeforeKda.match(/\b\d{3,4}\b/g);
          const score = scores ? parseInt(scores[scores.length - 1]) : 0;

          // 4. Aggressive Fuzzy Mapper
          const bestPlayerIdx = stats.findIndex(ps => {
            const rosterName = getPlayerName(ps.player).toLowerCase().trim();
            const scannedLower = line.toLowerCase();
            // Check if roster name is a fragment of the scanned text
            return scannedLower.includes(rosterName) || rosterName.split(' ').some(part => scannedLower.includes(part));
          });

          if (bestPlayerIdx !== -1) {
            stats[bestPlayerIdx] = {
              ...stats[bestPlayerIdx],
              kills: parseInt(k) || 0,
              deaths: parseInt(d) || 0,
              assists: parseInt(a) || 0,
              score: score || stats[bestPlayerIdx].score
            };
          }
        }
      });

      match.playerStats = stats;
      newMatches[matchIndex] = match;
      setFinalizeMatches(newMatches);
    } catch (err) {
      console.error("Tactical Scan Failure:", err);
    } finally {
      setIsScanning(null);
    }
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!isFinalizeModalOpen) return;
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            // Target the first match that doesn't have score for the first player yet
            const targetIdx = finalizeMatches.findIndex(m => m.playerStats?.[0]?.score === 0);
            handleScanScoreboard(targetIdx !== -1 ? targetIdx : 0, blob);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isFinalizeModalOpen, finalizeMatches]);

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const [scrimsRes, rosterRes] = await Promise.all([
        axios.get(`${API_URL}/scrims`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/players`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setScrims(scrimsRes.data);
      setRoster(rosterRes.data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const count = seriesType === 'BO3' ? 3 : 5;
    const newMatches = [...scheduledMatches];
    if (newMatches.length < count) {
      for (let i = newMatches.length; i < count; i++) {
        const mode = MODES[i % MODES.length];
        newMatches.push({ mode, map: MAPS_BY_MODE[mode][0] });
      }
    } else {
      newMatches.splice(count);
    }
    setScheduledMatches(newMatches);
  }, [seriesType]);

  const handleMatchChange = (index: number, field: keyof Match, value: string) => {
    const newMatches = [...scheduledMatches];
    newMatches[index] = { ...newMatches[index], [field]: value } as Match;
    if (field === 'mode') {
      newMatches[index].map = MAPS_BY_MODE[value][0];
    }
    setScheduledMatches(newMatches);
  };

  const handleFinalizeMatchChange = (index: number, field: keyof Match, value: string) => {
    const newMatches = [...finalizeMatches];
    newMatches[index] = { ...newMatches[index], [field]: value } as Match;
    setFinalizeMatches(newMatches);
  };

  const handlePlayerStatChange = (matchIndex: number, playerIndex: number, field: keyof PlayerStat, value: number) => {
    const newMatches = [...finalizeMatches];
    const match = { ...newMatches[matchIndex] };
    const stats = [...(match.playerStats || [])];
    stats[playerIndex] = { ...stats[playerIndex], [field]: value };
    match.playerStats = stats;
    newMatches[matchIndex] = match;
    setFinalizeMatches(newMatches);
  };

  const togglePlayerSelection = (playerId: string) => {
    setSelectedPlayers(prev => 
      prev.includes(playerId) 
        ? prev.filter(id => id !== playerId) 
        : [...prev, playerId]
    );
  };

  const handleScheduleScrim = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPrompt("");
    const token = localStorage.getItem("token");
    try {
      await axios.post(`${API_URL}/scrims`, {
        opponent,
        dateTime,
        seriesType,
        matches: scheduledMatches,
        participatingPlayers: selectedPlayers,
        status: 'Scheduled'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsModalOpen(false);
      fetchData();
      resetForm();
    } catch (err: any) {
      setErrorPrompt(err.response?.data?.message || "Failed to schedule scrim. Check console.");
      console.error(err);
    }
  };

  const resetForm = () => {
    setOpponent(""); setDateTime(""); setSeriesType('BO3'); setSelectedPlayers([]);
    setScheduledMatches([
      { mode: MODES[0], map: MAPS_BY_MODE[MODES[0]][0] },
      { mode: MODES[1], map: MAPS_BY_MODE[MODES[1]][0] },
      { mode: MODES[2], map: MAPS_BY_MODE[MODES[2]][0] }
    ]);
  };

  const openFinalizeModal = (scrim: Scrim) => {
    setSelectedScrim(scrim);
    setFinalizeMatches(scrim.matches.map(m => ({ 
      ...m, 
      result: m.result || 'Victory', 
      score: m.score || '',
      mvp: m.mvp || '',
      playerStats: scrim.participatingPlayers.map(pId => ({
        player: pId,
        kills: 0,
        deaths: 0,
        assists: 0,
        score: 0
      }))
    })));
    setIsFinalizeModalOpen(true);
  };

  const handleFinalizeScrim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedScrim) return;
    const token = localStorage.getItem("token");
    try {
      await axios.put(`${API_URL}/scrims/${selectedScrim._id}`, {
        matches: finalizeMatches,
        status: 'Completed'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsFinalizeModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleDeleteScrim = async (id: string) => {
    if (!window.confirm("Are you sure you want to remove this record from tactical history?")) return;
    const token = localStorage.getItem("token");
    try {
      await axios.delete(`${API_URL}/scrims/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const [expandedScrims, setExpandedScrims] = useState<string[]>([]);

  const toggleScrimExpansion = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedScrims(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const getPlayerName = (id: string) => roster.find(p => p._id === id)?.name || "Unknown";

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[80vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Scrim Command</h2>
          <p className="text-gray-500 font-medium tracking-wide">Orchestrate series schedules and finalize multi-map results</p>
        </div>
        <div className="flex items-center gap-4">
          {isOwner && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="relative z-10 bg-blue-600 hover:bg-blue-500 text-white px-6 py-4 rounded-2xl font-black text-xs tracking-widest uppercase italic shadow-lg shadow-blue-600/20 transition-all transform active:scale-95"
            >
              + SCHEDULE SCRIM
            </button>
          )}
          <div className="bg-[#15151A] px-6 py-4 rounded-2xl border border-[#2A2A35] shadow-xl">
            <span className="text-gray-500 font-bold text-[10px] uppercase tracking-widest block mb-1">Total Series</span>
            <span className="text-blue-500 font-black text-2xl">{scrims.length}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
        {scrims.map((scrim) => (
          <div 
            key={scrim._id} 
            onClick={(e) => toggleScrimExpansion(scrim._id, e)}
            className={`bg-[#15151A] border border-[#2A2A35] rounded-3xl p-8 hover:border-blue-500/50 hover:shadow-[0_20px_50px_rgba(59,130,246,0.1)] transition-all cursor-pointer group transform relative ${expandedScrims.includes(scrim._id) ? 'lg:col-span-2' : ''}`}
          >
            <div className="flex justify-between items-start mb-8">
              <div>
                <h3 className="text-3xl font-black text-white group-hover:text-blue-500 transition-colors uppercase italic tracking-tighter">{scrim.opponent}</h3>
                <div className="flex gap-4 mt-1">
                   <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest italic">{scrim.seriesType} Series</p>
                   {expandedScrims.includes(scrim._id) && <span className="text-blue-500 text-[10px] font-black uppercase tracking-widest italic">Tactical View Enabled</span>}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {scrim.status === 'Completed' ? (
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                    scrim.overallResult === 'Victory' 
                      ? 'bg-green-500/10 text-green-500 border-green-500/20' 
                      : 'bg-red-500/10 text-red-500 border-red-500/20'
                  }`}>
                    {scrim.overallResult} ({scrim.seriesResult})
                  </span>
                ) : (
                  <div className="flex flex-col items-end">
                    <span className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse">
                      UPCOMING
                    </span>
                    <div className="mt-1 flex items-center justify-end text-blue-400">
                       <span className="text-[8px] font-black tracking-widest uppercase italic">Starts in:</span>
                       <TimeRemaining targetDate={scrim.dateTime} />
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className={`grid gap-6 ${expandedScrims.includes(scrim._id) ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
               {scrim.matches.map((m, idx) => (
                 <div key={idx} className="bg-black/20 p-6 rounded-2xl border border-white/5 space-y-4">
                    <div className="flex justify-between items-center text-xs font-black">
                      <span className="text-gray-400 uppercase italic">G{idx+1} {m.mode} ({m.map})</span>
                      <span className={m.result === 'Victory' ? 'text-green-500' : m.result === 'Defeat' ? 'text-red-500' : 'text-gray-600'}>
                         {m.score || "TBD"}
                      </span>
                    </div>

                    {expandedScrims.includes(scrim._id) && m.playerStats && m.playerStats.length > 0 && (
                      <div className="pt-4 border-t border-white/5 space-y-2">
                        <div className="grid grid-cols-5 gap-2 px-2 text-[8px] font-black text-gray-600 uppercase tracking-tighter italic">
                          <span className="col-span-1">Operative</span>
                          <span className="text-center">K</span>
                          <span className="text-center">D</span>
                          <span className="text-center">A</span>
                          <span className="text-center">Pts</span>
                        </div>
                        {m.playerStats.map((st, sIdx) => (
                          <div key={sIdx} className="grid grid-cols-5 gap-2 px-2 py-1.5 bg-white/5 rounded-lg text-[9px] font-bold">
                            <span className="text-white truncate">{getPlayerName(st.player)}</span>
                            <span className="text-center text-blue-400">{st.kills}</span>
                            <span className="text-center text-red-400">{st.deaths}</span>
                            <span className="text-center text-gray-400">{st.assists}</span>
                            <span className="text-center text-green-400">{st.score}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.mvp && !expandedScrims.includes(scrim._id) && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-blue-500 font-black tracking-tighter italic uppercase">MVP:</span>
                        <span className="text-[9px] text-gray-400 font-bold uppercase">{getPlayerName(m.mvp)}</span>
                      </div>
                    )}
                 </div>
               ))}
            </div>

            <div className="flex items-center justify-between mt-8 pt-6 border-t border-[#2A2A35]/50">
              <div className="text-right w-full">
                <p className="text-[10px] text-gray-600 uppercase font-black tracking-widest mb-1 italic">Tactical Date</p>
                <p className="text-sm font-bold text-gray-400 italic">
                  {new Date(scrim.dateTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

            {isOwner && (
              <div className="mt-6 flex flex-col gap-3">
                {scrim.status === 'Scheduled' && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      openFinalizeModal(scrim);
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-3 rounded-xl text-[10px] tracking-widest uppercase italic shadow-lg shadow-blue-600/20 transition-all"
                  >
                    END SCRIM & LOG SCORES
                  </button>
                )}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteScrim(scrim._id);
                  }}
                  className="w-full bg-red-900/10 hover:bg-red-500/20 text-red-500/60 hover:text-red-500 font-black py-3 rounded-xl text-[10px] tracking-widest uppercase italic border border-red-500/10 hover:border-red-500/30 transition-all"
                >
                  REMOVE FROM HISTORY
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Schedule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 lg:p-12 overflow-y-auto">
          <div className="bg-[#111116] border border-[#2A2A35] w-full max-w-4xl rounded-3xl p-10 relative animate-in zoom-in duration-300 my-auto">
            <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-1">Schedule New Series</h3>
            <p className="text-[10px] text-blue-500 font-black uppercase tracking-widest italic mb-8">VS {opponent || "???"}</p>
            
            {errorPrompt && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-xs font-bold mb-6 italic uppercase tracking-wider">
                TACTICAL ERROR: {errorPrompt}
              </div>
            )}

            <form onSubmit={handleScheduleScrim} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">Opponent Operatives</label>
                      <input 
                        type="text" required value={opponent} onChange={e => setOpponent(e.target.value)}
                        className="w-full bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all font-bold"
                        placeholder="TEAM NAME"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">Series Format</label>
                      <div className="flex gap-4">
                        {['BO3', 'BO5'].map(type => (
                          <button 
                            key={type} type="button" 
                            onClick={() => setSeriesType(type as any)}
                            className={`flex-1 py-3 rounded-xl font-black text-[10px] tracking-widest uppercase italic border transition-all ${seriesType === type ? 'bg-blue-600 border-blue-600 text-white' : 'bg-[#15151A] border-[#2A2A35] text-gray-500'}`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">Scrim Duration/Time</label>
                    <input 
                      type="datetime-local" required value={dateTime} onChange={e => setDateTime(e.target.value)}
                      className="w-full bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all font-bold"
                    />
                  </div>

                  <div className="space-y-4 bg-[#0B0B0F]/50 p-6 rounded-2xl border border-[#2A2A35]">
                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest italic mb-4">Tactical Blueprint (Map Pool)</p>
                    {scheduledMatches.map((match, idx) => (
                      <div key={idx} className="grid grid-cols-2 gap-4">
                        <select 
                          value={match.mode} 
                          onChange={e => handleMatchChange(idx, 'mode', e.target.value)}
                          className="bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-2 text-white text-[11px] font-bold uppercase italic focus:border-blue-500 outline-none"
                        >
                          {MODES.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <select 
                          value={match.map} 
                          onChange={e => handleMatchChange(idx, 'map', e.target.value)}
                          className="bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-2 text-white text-[11px] font-bold uppercase italic focus:border-blue-500 outline-none"
                        >
                          {MAPS_BY_MODE[match.mode].map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">Select Participating Operatives</label>
                  <div className="bg-[#0B0B0F]/50 p-6 rounded-2xl border border-[#2A2A35] grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
                    {roster.map(player => (
                      <button
                        key={player._id} type="button"
                        onClick={() => togglePlayerSelection(player._id)}
                        className={`text-left px-4 py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                          selectedPlayers.includes(player._id)
                            ? 'bg-blue-600/10 border-blue-600 text-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.1)]'
                            : 'bg-[#15151A] border-[#2A2A35] text-gray-600 hover:border-gray-500'
                        }`}
                      >
                         {player.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-[#2A2A35]">
                <button 
                  type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-white/5 text-white font-black py-4 rounded-2xl text-[10px] tracking-widest uppercase italic border border-white/10 hover:bg-white/10 transition-all"
                >
                  ABORT
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 text-white font-black py-4 rounded-2xl text-[10px] tracking-widest uppercase italic shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all"
                >
                  CONFIRM SCRIM
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Finalize Modal */}
      {isFinalizeModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[101] flex items-center justify-center p-6 lg:p-12 overflow-y-auto">
          <div className="bg-[#111116] border border-[#2A2A35] w-full max-w-5xl rounded-3xl p-10 relative animate-in zoom-in duration-300 my-auto">
            <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-2">Log Final Scores & Stats</h3>
            <p className="text-gray-500 text-sm font-bold uppercase tracking-widest mb-8">VS {selectedScrim?.opponent} ({selectedScrim?.seriesType})</p>
            <form onSubmit={handleFinalizeScrim} className="space-y-6">
              <div className="max-h-[60vh] overflow-y-auto space-y-8 pr-4 custom-scrollbar">
                {finalizeMatches.map((match, mIdx) => (
                  <div key={mIdx} className="bg-[#15151A] p-8 rounded-2xl border border-[#2A2A35] space-y-8">
                     <div className="flex justify-between items-center border-b border-white/5 pb-4">
                        <div className="flex items-center gap-4">
                          <p className="text-xs font-black text-blue-500 uppercase tracking-widest italic">{mIdx+1}. {match.mode} — {match.map}</p>
                          <div className="relative">
                            <input 
                              type="file" accept="image/*" className="hidden" id={`scan-${mIdx}`}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleScanScoreboard(mIdx, file);
                              }}
                            />
                            <label 
                              htmlFor={`scan-${mIdx}`}
                              className={`px-3 py-1.5 rounded-lg border border-blue-500/30 text-blue-500 text-[8px] font-black uppercase tracking-widest cursor-pointer hover:bg-blue-500/10 transition-all flex items-center gap-2 ${isScanning === mIdx ? 'animate-pulse opacity-50 pointer-events-none' : ''}`}
                            >
                              {isScanning === mIdx ? '🔍 ANALYZING...' : '📷 SCAN SCOREBOARD'}
                            </label>
                          </div>
                        </div>
                        <div className="flex gap-4 items-center">
                           <div className="grid grid-cols-2 gap-2">
                             <button 
                              type="button" onClick={() => handleFinalizeMatchChange(mIdx, 'result', 'Victory')}
                              className={`px-4 py-2 rounded-lg font-black text-[9px] tracking-widest uppercase italic border transition-all ${match.result === 'Victory' ? 'bg-green-500 border-green-500 text-white' : 'bg-black border-[#2A2A35] text-gray-500'}`}
                             >VICTORY</button>
                             <button 
                              type="button" onClick={() => handleFinalizeMatchChange(mIdx, 'result', 'Defeat')}
                              className={`px-4 py-2 rounded-lg font-black text-[9px] tracking-widest uppercase italic border transition-all ${match.result === 'Defeat' ? 'bg-red-500 border-red-500 text-white' : 'bg-black border-[#2A2A35] text-gray-500'}`}
                             >DEFEAT</button>
                           </div>
                           <input 
                            type="text" required placeholder="Score (250-100)"
                            value={match.score} onChange={e => handleFinalizeMatchChange(mIdx, 'score', e.target.value)}
                            className="bg-black border border-[#2A2A35] rounded-lg px-4 py-2 text-white focus:border-blue-500 transition-all text-center font-black tracking-widest text-[11px] w-32"
                           />
                        </div>
                     </div>

                     <div className="space-y-4">
                        <div className="grid grid-cols-5 gap-4 px-4">
                           <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest italic col-span-1">Operative</span>
                           <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest italic text-center">Kills</span>
                           <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest italic text-center">Deaths</span>
                           <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest italic text-center">Assists</span>
                           <span className="text-[9px] font-black text-gray-600 uppercase tracking-widest italic text-center">Score</span>
                        </div>
                        {match.playerStats?.map((stat, pIdx) => (
                          <div key={pIdx} className="grid grid-cols-5 gap-4 bg-black/20 p-3 rounded-xl border border-white/5 items-center">
                            <span className="text-[10px] font-bold text-gray-400 uppercase truncate">{getPlayerName(stat.player)}</span>
                            <input 
                              type="number" value={stat.kills} onChange={e => handlePlayerStatChange(mIdx, pIdx, 'kills', parseInt(e.target.value) || 0)}
                              className="bg-transparent border-b border-[#2A2A35] focus:border-blue-500 outline-none text-center text-white text-xs font-bold py-1"
                            />
                            <input 
                              type="number" value={stat.deaths} onChange={e => handlePlayerStatChange(mIdx, pIdx, 'deaths', parseInt(e.target.value) || 0)}
                              className="bg-transparent border-b border-[#2A2A35] focus:border-blue-500 outline-none text-center text-white text-xs font-bold py-1"
                            />
                            <input 
                              type="number" value={stat.assists} onChange={e => handlePlayerStatChange(mIdx, pIdx, 'assists', parseInt(e.target.value) || 0)}
                              className="bg-transparent border-b border-[#2A2A35] focus:border-blue-500 outline-none text-center text-white text-xs font-bold py-1"
                            />
                            <input 
                              type="number" value={stat.score} onChange={e => handlePlayerStatChange(mIdx, pIdx, 'score', parseInt(e.target.value) || 0)}
                              className="bg-transparent border-b border-[#2A2A35] focus:border-blue-500 outline-none text-center text-white text-xs font-bold py-1"
                            />
                          </div>
                        ))}
                     </div>

                     <div className="flex justify-end pt-4">
                        <div className="w-1/3">
                          <label className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-2 block italic text-right">Game MVP</label>
                          <select 
                            value={match.mvp} 
                            onChange={e => handleFinalizeMatchChange(mIdx, 'mvp', e.target.value)}
                            className="w-full bg-black border border-[#2A2A35] rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all font-bold uppercase italic text-[11px] outline-none"
                          >
                            <option value="">SELECT MVP</option>
                            {selectedScrim?.participatingPlayers.map(pId => (
                              <option key={pId} value={pId}>{getPlayerName(pId)}</option>
                            ))}
                          </select>
                        </div>
                     </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-4 pt-4 border-t border-[#2A2A35]">
                <button 
                  type="button" onClick={() => setIsFinalizeModalOpen(false)}
                  className="flex-1 bg-white/5 text-white font-black py-4 rounded-2xl text-[10px] tracking-widest uppercase italic"
                >
                  ABORT
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-green-600 text-white font-black py-4 rounded-2xl text-[10px] tracking-widest uppercase italic shadow-lg shadow-green-600/20"
                >
                   COMMIT OPERATIONAL DATA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

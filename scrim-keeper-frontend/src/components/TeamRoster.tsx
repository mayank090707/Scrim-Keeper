import { useEffect, useState } from "react";
import axios from "axios";

interface ModeEntry {
  weaponRole: string;
  operator: string;
}

interface Modes {
  hardpoint: ModeEntry;
  snd: ModeEntry;
  control: ModeEntry;
}

interface Player {
  _id: string;
  name: string;
  role: string;
  modes: Modes;
  preferredWeapon?: string;
  notes?: string;
  currentRank?: string;
}

interface TeamRosterProps {
  isOwner: boolean;
}

const MODES_LIST = [
  { id: 'hardpoint', name: 'Hardpoint' },
  { id: 'snd', name: 'Search & Destroy' },
  { id: 'control', name: 'Control' }
] as const;

export function TeamRoster({ isOwner }: TeamRosterProps) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");
  
  // Form State
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [notes, setNotes] = useState("");
  const [hardpoint, setHardpoint] = useState<ModeEntry>({ weaponRole: "", operator: "" });
  const [snd, setSnd] = useState<ModeEntry>({ weaponRole: "", operator: "" });
  const [control, setControl] = useState<ModeEntry>({ weaponRole: "", operator: "" });

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const fetchPlayers = async () => {
    const token = localStorage.getItem("token");
    try {
      const response = await axios.get(`${API_URL}/players`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlayers(response.data);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlayers();
  }, [API_URL]);

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccessMessage("");
    
    const token = localStorage.getItem("token");
    const payload = {
      name,
      role,
      notes,
      modes: { hardpoint, snd, control }
    };

    console.log('[FRONTEND] Attempting recruitment for:', name);
    console.log('[FRONTEND] Payload:', JSON.stringify(payload, null, 2));

    try {
      const response = await axios.post(`${API_URL}/players`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('[FRONTEND] Recruitment Success:', response.data);
      setSuccessMessage("Player drafted successfully! Operative is now in the database.");
      
      // Auto-close and refresh after a short delay for feedback
      setTimeout(() => {
        setIsModalOpen(false);
        resetForm();
        setSuccessMessage("");
        fetchPlayers();
      }, 1500);
    } catch (err: any) {
      console.error('[FRONTEND] Recruitment Failure:', err);
      setError(err.response?.data?.message || "Recruitment protocol interrupted. Backend out of alignment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePlayer = async (id: string) => {
    if (!window.confirm("Are you sure you want to discharge this operative?")) return;
    const token = localStorage.getItem("token");
    try {
      await axios.delete(`${API_URL}/players/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchPlayers();
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setName(""); setRole(""); setNotes("");
    setHardpoint({ weaponRole: "", operator: "" });
    setSnd({ weaponRole: "", operator: "" });
    setControl({ weaponRole: "" , operator: "" });
    setError("");
    setSuccessMessage("");
  };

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
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase italic">Team Roster</h2>
          <p className="text-gray-500 font-medium tracking-wide">Primary operative database and tactical assignments</p>
        </div>
        {isOwner && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="relative z-10 bg-blue-600 hover:bg-blue-500 text-white px-6 py-4 rounded-2xl font-black text-xs tracking-widest uppercase italic shadow-lg shadow-blue-600/20 transition-all transform active:scale-95"
          >
            + RECRUIT OPERATIVE
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {players.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-[#15151A] rounded-3xl border border-[#2A2A35]">
             <p className="text-gray-500 font-black italic uppercase tracking-widest">No operatives recorded in current database.</p>
          </div>
        ) : (
          players.map((player) => (
            <div key={player._id} className="bg-[#15151A] border border-[#2A2A35] rounded-3xl p-8 relative overflow-hidden group hover:border-blue-500/30 transition-all">
              <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
                <svg className="w-20 h-20 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </div>
              
              <div className="mb-6">
                <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-1">{player.name}</h3>
                <span className="bg-blue-500/10 text-blue-500 px-3 py-1 rounded text-[10px] font-black tracking-widest uppercase border border-blue-500/20">{player.role}</span>
              </div>

              <div className="space-y-6 relative z-10">
                <div className="grid grid-cols-1 gap-4">
                  {MODES_LIST.map(mode => (
                    <div key={mode.id} className="bg-black/20 p-3 rounded-xl border border-white/5">
                      <p className="text-[9px] text-blue-500 font-black uppercase tracking-widest mb-2 italic border-b border-blue-500/10 pb-1">{mode.name} Assignment</p>
                      <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="text-gray-500 uppercase">Weapon Role:</span>
                        <span className="text-gray-300 italic">{player.modes?.[mode.id as keyof Modes]?.weaponRole || "TBD"}</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-bold mt-1">
                        <span className="text-gray-500 uppercase">Operator:</span>
                        <span className="text-gray-300 italic">{player.modes?.[mode.id as keyof Modes]?.operator || "TBD"}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest mb-1 italic">Operative Notes</p>
                  <p className="text-xs text-gray-400 leading-relaxed italic">{player.notes || "No strategic intel available."}</p>
                </div>
              </div>

              {isOwner && (
                <div className="mt-8 pt-6 border-t border-gray-800 flex gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="text-[10px] font-black text-gray-500 hover:text-white uppercase tracking-widest transition-colors">EDIT PROFILE</button>
                  <button 
                    onClick={() => handleDeletePlayer(player._id)}
                    className="text-[10px] font-black text-red-900 hover:text-red-500 uppercase tracking-widest transition-colors"
                  >
                    DISCHARGE
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Recruit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-6 overflow-y-auto">
          <div className="bg-[#111116] border border-[#2A2A35] w-full max-w-4xl rounded-3xl p-10 relative animate-in zoom-in duration-300">
            <h3 className="text-3xl font-black text-white uppercase italic tracking-tighter mb-8">Recruit New Operative</h3>
            
            {successMessage && (
              <div className="bg-green-500/10 border border-green-500/20 text-green-500 p-4 rounded-xl text-xs font-bold mb-6 italic uppercase tracking-wider text-center animate-pulse">
                TACTICAL SUCCESS: {successMessage}
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-xs font-bold mb-6 italic uppercase tracking-wider text-center">
                OPERATIONAL FAILURE: {error}
              </div>
            )}

            <form onSubmit={handleAddPlayer} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="space-y-6">
                    <div>
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">In-Game Name</label>
                      <input 
                        type="text" required value={name} onChange={e => setName(e.target.value)}
                        className="w-full bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">Primary Tactical Role</label>
                      <input 
                        type="text" required value={role} onChange={e => setRole(e.target.value)}
                        className="w-full bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all font-bold placeholder:text-gray-700"
                        placeholder="e.g. Slayer / IGL"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 block italic">Strategical Intel (Notes)</label>
                      <textarea 
                        value={notes} onChange={e => setNotes(e.target.value)}
                        rows={5}
                        className="w-full bg-[#15151A] border border-[#2A2A35] rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all font-bold italic text-sm"
                      />
                    </div>
                 </div>

                 <div className="space-y-6">
                   <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest italic border-b border-white/5 pb-2">Mode-Specific Tactical Assignments</p>
                   <div className="space-y-4 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                      {MODES_LIST.map(mode => (
                        <div key={mode.id} className="bg-black/20 p-5 rounded-2xl border border-white/5 space-y-4">
                          <p className="text-xs font-black text-white uppercase italic tracking-widest">{mode.name}</p>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-2 block italic">Weapon Role</label>
                              <input 
                                type="text" placeholder="e.g AR Slayer"
                                value={mode.id === 'hardpoint' ? hardpoint.weaponRole : mode.id === 'snd' ? snd.weaponRole : control.weaponRole}
                                onChange={e => {
                                  if (mode.id === 'hardpoint') setHardpoint({ ...hardpoint, weaponRole: e.target.value });
                                  else if (mode.id === 'snd') setSnd({ ...snd, weaponRole: e.target.value });
                                  else if (mode.id === 'control') setControl({ ...control, weaponRole: e.target.value });
                                }}
                                className="w-full bg-[#15151A] border border-[#2A2A35] rounded-lg px-3 py-2 text-white text-[11px] font-bold italic"
                              />
                            </div>
                            <div>
                              <label className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-2 block italic">Operator</label>
                              <input 
                                type="text" placeholder="e.g Kinetic Armour"
                                value={mode.id === 'hardpoint' ? hardpoint.operator : mode.id === 'snd' ? snd.operator : control.operator}
                                onChange={e => {
                                  if (mode.id === 'hardpoint') setHardpoint({ ...hardpoint, operator: e.target.value });
                                  else if (mode.id === 'snd') setSnd({ ...snd, operator: e.target.value });
                                  else if (mode.id === 'control') setControl({ ...control, operator: e.target.value });
                                }}
                                className="w-full bg-[#15151A] border border-[#2A2A35] rounded-lg px-3 py-2 text-white text-[11px] font-bold italic"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                   </div>
                 </div>
              </div>

              <div className="flex gap-4 pt-8 border-t border-[#2A2A35]">
                <button 
                  type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-white/5 text-white font-black py-4 rounded-2xl text-[10px] tracking-widest uppercase italic border border-white/10 hover:bg-white/10 transition-all"
                >
                  ABORT RECRUITMENT
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-blue-600 text-white font-black py-4 rounded-2xl text-[10px] tracking-widest uppercase italic shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all disabled:opacity-50 disabled:cursor-wait"
                >
                  {isSubmitting ? "RECRUITING..." : "FINALIZE RECRUITMENT"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

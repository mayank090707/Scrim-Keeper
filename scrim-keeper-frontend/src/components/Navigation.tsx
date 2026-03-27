interface NavigationProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
  userName?: string;
  userRole?: string;
}

export function Navigation({ currentPage, onNavigate, onLogout, userName, userRole }: NavigationProps) {
  const isOwner = userRole === 'owner';

  const navItems = [
    { id: 'dashboard', label: 'DASHBOARD' },
    { id: 'scrims', label: 'SCRIM TRACKER' },
    { id: 'ranks', label: 'RANK TRACKER' },
    { id: 'players', label: 'PLAYER STATS' }, // Renamed from OPERATIVES
    { id: 'maps', label: 'MAP PERFORMANCE' }, // Renamed from GEOGRAPHY
    { id: 'roster', label: 'TEAM ROSTER' },
  ];

  return (
    <nav className="bg-[#15151A] w-full border-b border-[#2A2A35] flex items-center justify-between px-8 py-5 sticky top-0 z-50 shadow-xl overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-12 min-w-max">
        <h1 className="text-2xl font-black tracking-tighter text-blue-500 italic">SCRIM KEEPER</h1>
        <div className="flex gap-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`px-4 py-2 rounded-lg text-[10px] font-black tracking-[0.2em] transition-all whitespace-nowrap ${
                currentPage === item.id 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                  : 'text-gray-500 hover:text-gray-300 hover:bg-[#2A2A35]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="flex items-center gap-6 ml-8 min-w-max">
        {userName && (
          <div className="hidden sm:flex flex-col items-end">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-gray-600 tracking-widest uppercase italic leading-none mb-1">Authenticated As</span>
              {isOwner && (
                <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 text-[8px] font-black rounded uppercase tracking-widest border border-yellow-500/20">OWNER</span>
              )}
            </div>
            <span className="text-xs font-black text-blue-400 tracking-tight uppercase italic">{userName}</span>
          </div>
        )}
        <button 
          onClick={onLogout}
          className="bg-red-950/30 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20 hover:border-red-600 px-5 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all duration-300 uppercase italic"
        >
          TERMINATE SESSION
        </button>
      </div>
    </nav>
  );
}

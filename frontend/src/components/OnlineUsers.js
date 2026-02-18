import { useSocket } from "./SocketProvider";

export default function OnlineUsers() {
    const socketCtx = useSocket();
    const onlineUsers = socketCtx?.onlineUsers || [];

    if (onlineUsers.length === 0) return null;

    const roleColor = {
        admin: "from-purple-500 to-pink-500",
        approver: "from-blue-500 to-cyan-500",
        user: "from-emerald-500 to-green-500"
    };

    return (
        <div className="px-4 py-3">
            <p className="px-2 pb-2 text-[10px] font-semibold text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Online — {onlineUsers.length}
            </p>
            <div className="flex flex-wrap gap-1.5 px-2">
                {onlineUsers.slice(0, 8).map((u) => (
                    <div
                        key={u.id}
                        className="relative group"
                    >
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${roleColor[u.role] || roleColor.user} flex items-center justify-center text-xs font-bold text-white shadow-md cursor-default transition-transform group-hover:scale-110`}>
                            {u.name?.charAt(0)?.toUpperCase() || "?"}
                        </div>
                        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#1e293b] shadow-sm shadow-emerald-400/50"></div>
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-gray-700/50 shadow-lg z-50">
                            {u.name}
                            <span className="text-gray-400 ml-1 capitalize">({u.role})</span>
                        </div>
                    </div>
                ))}
                {onlineUsers.length > 8 && (
                    <div className="w-8 h-8 rounded-lg bg-gray-700/50 border border-gray-600/50 flex items-center justify-center text-[10px] text-gray-400 font-semibold">
                        +{onlineUsers.length - 8}
                    </div>
                )}
            </div>
        </div>
    );
}

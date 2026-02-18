import { Link, useLocation } from "react-router-dom";
import { getUser, logout } from "../api";
import ToastNotification from "./ToastNotification";
import CommandPalette from "./CommandPalette";
import OnlineUsers from "./OnlineUsers";
import { useSocket } from "./SocketProvider";

function Layout({ children }) {
  const user = getUser();
  const location = useLocation();
  const socketCtx = useSocket();
  const onlineCount = socketCtx?.onlineUsers?.length || 0;

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: "📊", roles: ["user", "approver", "admin"] },
    { path: "/submit", label: "Submit Request", icon: "📝", roles: ["user", "approver", "admin"] },
    { path: "/my-requests", label: "My Requests", icon: "📋", roles: ["user", "approver", "admin"] },
    { path: "/approvals", label: "Approvals", icon: "✅", roles: ["approver", "admin"] },
    { path: "/workflows", label: "Workflows", icon: "⚙️", roles: ["approver", "admin"] },
    { path: "/employees", label: "Employees", icon: "🏢", roles: ["approver", "admin"] },
  ];

  const adminItems = [
    { path: "/admin/users", label: "User Management", icon: "👥" },
    { path: "/admin/audit-logs", label: "Audit Logs", icon: "📜" },
  ];

  return (
    <div className="flex h-screen bg-[#0f172a]">
      {/* Toast Notifications */}
      <ToastNotification />

      {/* Command Palette */}
      <CommandPalette />

      {/* Sidebar */}
      <div className="w-72 bg-gradient-to-b from-[#1e293b] to-[#0f172a] text-white flex flex-col border-r border-gray-800/50 relative overflow-hidden">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-b from-blue-600/5 to-transparent pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-purple-600/5 to-transparent pointer-events-none"></div>

        {/* Brand */}
        <div className="p-6 border-b border-gray-700/50 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <span className="text-lg">⚡</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-gradient">WorkflowPro</h2>
              <p className="text-gray-500 text-[10px] tracking-wider uppercase">Automation System</p>
            </div>
          </div>
          {/* Ctrl+K hint */}
          <button
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
            className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800/50 border border-gray-700/50 text-gray-500 text-xs hover:border-gray-600 hover:text-gray-400 transition-all group"
          >
            <span>🔍</span>
            <span className="flex-1 text-left">Search...</span>
            <kbd className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-gray-700/50 border border-gray-600/50 group-hover:text-gray-300 transition-colors">Ctrl+K</kbd>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto relative z-10">
          <p className="px-3 pt-2 pb-2 text-[10px] font-semibold text-gray-500 uppercase tracking-widest">Main Menu</p>
          {navItems
            .filter(item => !user || item.roles.includes(user.role))
            .map((item, i) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 group ${isActive(item.path)
                  ? "bg-gradient-to-r from-blue-600/20 to-purple-600/20 text-white shadow-lg shadow-blue-500/10 border border-blue-500/20"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                  }`}
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <span className={`text-lg transition-transform duration-300 ${isActive(item.path) ? 'scale-110' : 'group-hover:scale-110'}`}>{item.icon}</span>
                <span>{item.label}</span>
                {isActive(item.path) && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400 shadow-lg shadow-blue-400/50"></div>
                )}
              </Link>
            ))}

          {/* Admin Section */}
          {user && user.role === "admin" && (
            <>
              <p className="px-3 pt-5 pb-2 text-[10px] font-semibold text-gray-500 uppercase tracking-widest">Administration</p>
              {adminItems.map(item => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 group ${isActive(item.path)
                    ? "bg-gradient-to-r from-purple-600/20 to-pink-600/20 text-white shadow-lg shadow-purple-500/10 border border-purple-500/20"
                    : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                    }`}
                >
                  <span className={`text-lg transition-transform duration-300 ${isActive(item.path) ? 'scale-110' : 'group-hover:scale-110'}`}>{item.icon}</span>
                  <span>{item.label}</span>
                  {isActive(item.path) && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400 shadow-lg shadow-purple-400/50"></div>
                  )}
                </Link>
              ))}
            </>
          )}
        </nav>

        {/* Online Users */}
        <div className="border-t border-gray-700/50">
          <OnlineUsers />
        </div>

        {/* User Info */}
        <div className="p-4 border-t border-gray-700/50 relative z-10">
          {user && (
            <div className="glass-light rounded-xl p-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold shadow-md">
                  {user.name?.charAt(0)?.toUpperCase() || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                  <p className="text-[10px] text-gray-400 capitalize flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${user.role === 'admin' ? 'bg-purple-400' : user.role === 'approver' ? 'bg-blue-400' : 'bg-green-400'
                      }`}></span>
                    {user.role}
                  </p>
                </div>
                <button
                  onClick={logout}
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all tooltip"
                  data-tip="Logout"
                >
                  <span className="text-sm">🚪</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-[#0f172a] relative">
        {/* Subtle top gradient */}
        <div className="absolute top-0 left-0 w-full h-40 bg-gradient-to-b from-blue-600/[0.02] to-transparent pointer-events-none"></div>
        <div className="p-8 relative z-10">{children}</div>
      </div>
    </div>
  );
}

export default Layout;

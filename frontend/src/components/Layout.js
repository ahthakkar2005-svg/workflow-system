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

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: "/dashboard", label: "Dashboard", icon: "📊", roles: ["user", "approver", "admin"] },
    { path: "/submit", label: "Submit Request", icon: "📝", roles: ["user", "approver", "admin"] },
    { path: "/my-requests", label: "My Requests", icon: "📋", roles: ["user", "approver", "admin"] },
    { path: "/approvals", label: "Approvals", icon: "✅", roles: ["approver", "admin"] },
    { path: "/team-calendar", label: "Team Calendar", icon: "📅", roles: ["approver", "admin"] },
    { path: "/analytics", label: "Analytics", icon: "📈", roles: ["approver", "admin"] },
    { path: "/holidays", label: "Holidays", icon: "🎉", roles: ["user", "approver", "admin"] },
    { path: "/workflows", label: "Workflows", icon: "⚙️", roles: ["approver", "admin"] },
    { path: "/employees", label: "Employees", icon: "🏢", roles: ["approver", "admin"] },
    { path: "/feedback", label: "Feedback", icon: "💬", roles: ["user", "approver", "admin"] },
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
      <div className="w-64 bg-[#1e293b] text-white flex flex-col border-r border-gray-700/50">
        {/* Brand */}
        <div className="p-5 border-b border-gray-700/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-md">
              <span className="text-base">⚡</span>
            </div>
            <div>
              <h2 className="text-base font-bold text-white">WorkflowPro</h2>
              <p className="text-gray-500 text-[10px] tracking-wider uppercase">Automation System</p>
            </div>
          </div>
          {/* Search hint */}
          <button
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
            className="mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800/50 border border-gray-700/50 text-gray-500 text-xs hover:border-gray-600 transition-all"
          >
            <span>🔍</span>
            <span className="flex-1 text-left">Search...</span>
            <kbd className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-gray-700/50 border border-gray-600/50">Ctrl+K</kbd>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <p className="px-3 pt-2 pb-2 text-[10px] font-semibold text-gray-500 uppercase tracking-widest">Main Menu</p>
          {navItems
            .filter(item => !user || item.roles.includes(user.role))
            .map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive(item.path)
                  ? "bg-blue-600/15 text-white border border-blue-500/20"
                  : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                  }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
                {isActive(item.path) && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400"></div>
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
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive(item.path)
                    ? "bg-purple-600/15 text-white border border-purple-500/20"
                    : "text-gray-400 hover:text-white hover:bg-gray-800/50"
                    }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                  {isActive(item.path) && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400"></div>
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
        <div className="p-4 border-t border-gray-700/50">
          {user && (
            <div className="bg-gray-800/50 rounded-xl p-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold">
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
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
                  title="Logout"
                >
                  <span className="text-sm">🚪</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto bg-[#0f172a]">
        <div className="p-8">{children}</div>
      </div>
    </div>
  );
}

export default Layout;

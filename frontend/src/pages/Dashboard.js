import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api, { getUser } from "../api";
import ActivityFeed from "../components/ActivityFeed";
import { useSocket } from "../components/SocketProvider";

function Dashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const user = getUser();
  const socketCtx = useSocket();

  const fetchData = () => {
    api.get("/request").then(res => {
      setRequests(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  // Fetch user profile for leave balance
  useEffect(() => {
    api.get("/auth/me").then(res => setUserProfile(res.data)).catch(() => { });
  }, []);

  useEffect(() => { fetchData(); }, []);

  // Refresh on socket events
  useEffect(() => {
    if (!socketCtx) return;
    const { activities } = socketCtx;
    if (activities.length > 0) {
      const timer = setTimeout(fetchData, 1000);
      return () => clearTimeout(timer);
    }
  }, [socketCtx?.activities?.length]); // eslint-disable-line

  const pending = requests.filter(r => r.status === "Pending").length;
  const approved = requests.filter(r => r.status === "Approved").length;
  const rejected = requests.filter(r => r.status === "Rejected").length;
  const inReview = requests.filter(r => r.status === "In Review").length;

  // Count leave stats from requests
  const leaveRequests = requests.filter(r => r.requestType === "Leave");
  const approvedLeaves = leaveRequests.filter(r => r.status === "Approved");
  const totalLeaveDaysTaken = approvedLeaves.reduce((sum, r) => sum + (r.leaveDays || 0), 0);

  const statCards = [
    { label: "Total Requests", value: requests.length, icon: "📊", gradient: "from-blue-600 to-indigo-700" },
    { label: "Pending", value: pending, icon: "⏳", gradient: "from-amber-500 to-orange-600" },
    { label: "In Review", value: inReview, icon: "🔍", gradient: "from-violet-600 to-purple-700" },
    { label: "Approved", value: approved, icon: "✅", gradient: "from-emerald-500 to-green-700" },
    { label: "Rejected", value: rejected, icon: "❌", gradient: "from-rose-500 to-red-700" },
  ];

  const statusIcon = (status) => {
    switch (status) {
      case "Approved": return "🟢";
      case "Rejected": return "🔴";
      case "In Review": return "🟣";
      default: return "🟡";
    }
  };

  return (
    <Layout>
      {/* Welcome Section */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-3xl font-bold text-white">
            Welcome back, <span className="text-blue-400">{user?.name || "User"}</span>
          </h1>
        </div>
        <p className="text-gray-400">Here's what's happening with your workflow today</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-gray-800/50 animate-pulse"></div>
          ))}
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            {statCards.map((card, i) => (
              <div
                key={i}
                className={`bg-gradient-to-br ${card.gradient} p-5 rounded-2xl shadow-lg`}
              >
                <span className="text-2xl">{card.icon}</span>
                <p className="text-3xl font-bold text-white mt-2">{card.value}</p>
                <p className="text-white/60 text-sm mt-1">{card.label}</p>
              </div>
            ))}
          </div>

          {/* Leave Balance + Quick Actions Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Leave Balance Card — visible to all users */}
            <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>🏖️</span> My Leave Balance
              </h2>
              {userProfile?.leaveBalance ? (
                <div className="space-y-4">
                  {[
                    { key: "casual", label: "Casual Leave", icon: "🌴", max: 12, color: "bg-cyan-500" },
                    { key: "sick", label: "Sick Leave", icon: "🏥", max: 10, color: "bg-orange-500" },
                    { key: "earned", label: "Earned Leave", icon: "⭐", max: 15, color: "bg-purple-500" },
                  ].map(lt => {
                    const bal = userProfile.leaveBalance[lt.key] ?? lt.max;
                    const used = lt.max - bal;
                    const pct = Math.round((bal / lt.max) * 100);
                    return (
                      <div key={lt.key}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm text-gray-300 flex items-center gap-2">
                            <span>{lt.icon}</span> {lt.label}
                          </span>
                          <span className={`text-sm font-bold ${bal <= 2 ? "text-red-400" : "text-white"}`}>
                            {bal} / {lt.max}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-700/50 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${lt.color} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-1">{used} used • {bal} remaining</p>
                      </div>
                    );
                  })}
                  <div className="pt-3 border-t border-gray-700/50">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">Total Leaves Taken</span>
                      <span className="text-lg font-bold text-white">{totalLeaveDaysTaken} days</span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500 text-sm">Loading leave balance...</p>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>🚀</span> Quick Actions
              </h2>
              <div className="space-y-3">
                <a href="/submit" className="flex items-center gap-3 p-3 rounded-xl bg-blue-600/10 border border-blue-500/20 hover:bg-blue-600/20 transition-all group">
                  <span className="text-xl">📝</span>
                  <div>
                    <p className="text-sm font-semibold text-white">New Request</p>
                    <p className="text-xs text-gray-400">Submit a new approval</p>
                  </div>
                  <span className="ml-auto text-gray-500 group-hover:text-white transition-all">→</span>
                </a>
                <a href="/my-requests" className="flex items-center gap-3 p-3 rounded-xl bg-purple-600/10 border border-purple-500/20 hover:bg-purple-600/20 transition-all group">
                  <span className="text-xl">📋</span>
                  <div>
                    <p className="text-sm font-semibold text-white">Track Requests</p>
                    <p className="text-xs text-gray-400">View your submissions</p>
                  </div>
                  <span className="ml-auto text-gray-500 group-hover:text-white transition-all">→</span>
                </a>
                {(user?.role === "approver" || user?.role === "admin") && (
                  <a href="/approvals" className="flex items-center gap-3 p-3 rounded-xl bg-green-600/10 border border-green-500/20 hover:bg-green-600/20 transition-all group">
                    <span className="text-xl">✅</span>
                    <div>
                      <p className="text-sm font-semibold text-white">Approvals</p>
                      <p className="text-xs text-gray-400">Review pending items</p>
                    </div>
                    <span className="ml-auto text-gray-500 group-hover:text-white transition-all">→</span>
                  </a>
                )}
              </div>
            </div>

            {/* Live Activity Feed — approver/admin only */}
            {(user?.role === "approver" || user?.role === "admin") && (
              <div>
                <ActivityFeed />
              </div>
            )}
          </div>

          {/* Recent Requests Table */}
          <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <span>📄</span> Recent Requests
            </h2>
            {requests.length === 0 ? (
              <div className="text-center py-12">
                <span className="text-5xl mb-4 block">📭</span>
                <p className="text-gray-300 font-medium">No requests yet</p>
                <p className="text-gray-500 text-sm mt-1">Create your first request to see it here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-700/50">
                      <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Ticket</th>
                      <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Title</th>
                      <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Type</th>
                      <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Priority</th>
                      <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Status</th>
                      <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.slice(0, 8).map((r) => (
                      <tr
                        key={r._id}
                        className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-all"
                      >
                        <td className="py-3.5 px-4">
                          <span className="text-blue-400 font-mono text-xs font-semibold bg-blue-500/10 border border-blue-500/20 px-2 py-1 rounded-lg">
                            {r.ticketNumber || "—"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span>{statusIcon(r.status)}</span>
                            <span className="text-white font-medium text-sm">{r.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-gray-400 text-xs">{r.requestType || "General"}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${r.priority === "Critical" ? "bg-red-500/15 text-red-400 border border-red-500/20" :
                            r.priority === "High" ? "bg-orange-500/15 text-orange-400 border border-orange-500/20" :
                              r.priority === "Medium" ? "bg-amber-500/15 text-amber-400 border border-amber-500/20" :
                                "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                            }`}>
                            {r.priority}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${r.status === "Approved" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" :
                            r.status === "Rejected" ? "bg-red-500/15 text-red-400 border border-red-500/20" :
                              r.status === "In Review" ? "bg-violet-500/15 text-violet-400 border border-violet-500/20" :
                                "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                            }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-500 text-sm">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </Layout>
  );
}

export default Dashboard;

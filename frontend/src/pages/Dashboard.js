import Layout from "../components/Layout";
import { useEffect, useState, useRef } from "react";
import api, { getUser } from "../api";
import ActivityFeed from "../components/ActivityFeed";
import { useSocket } from "../components/SocketProvider";
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip as RTooltip, CartesianGrid } from "recharts";

// Animated counter hook
function useAnimatedCount(target, duration = 1000) {
  const [count, setCount] = useState(0);
  const prevTarget = useRef(0);

  useEffect(() => {
    if (target === prevTarget.current) return;
    const start = prevTarget.current;
    const diff = target - start;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      setCount(Math.round(start + diff * eased));
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
    prevTarget.current = target;
  }, [target, duration]);

  return count;
}

function StatCard({ icon, label, value, gradient, shadow, delay }) {
  const animatedValue = useAnimatedCount(value, 1200);

  return (
    <div
      className={`bg-gradient-to-br ${gradient} p-5 rounded-2xl shadow-xl ${shadow} card-hover anim-hidden animate-fade-in-up relative overflow-hidden group`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Decorative circle */}
      <div className="absolute -top-4 -right-4 w-24 h-24 bg-white/[0.06] rounded-full group-hover:scale-150 transition-transform duration-700"></div>
      <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-white/[0.04] rounded-full"></div>

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <span className="text-2xl group-hover:scale-125 transition-transform duration-300">{icon}</span>
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-white/60"></div>
          </div>
        </div>
        <p className="text-4xl font-bold text-white tracking-tight">{animatedValue}</p>
        <p className="text-white/60 text-sm mt-1 font-medium">{label}</p>
      </div>
    </div>
  );
}

// Donut chart colors
const CHART_COLORS = ["#22c55e", "#f59e0b", "#8b5cf6", "#ef4444"];

function Dashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const user = getUser();
  const socketCtx = useSocket();

  const fetchData = () => {
    api.get("/request").then(res => {
      setRequests(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  // Refresh on socket events
  useEffect(() => {
    if (!socketCtx) return;
    const { activities } = socketCtx;
    if (activities.length > 0) {
      // Debounced refresh
      const timer = setTimeout(fetchData, 1000);
      return () => clearTimeout(timer);
    }
  }, [socketCtx?.activities?.length]); // eslint-disable-line

  const pending = requests.filter(r => r.status === "Pending").length;
  const approved = requests.filter(r => r.status === "Approved").length;
  const rejected = requests.filter(r => r.status === "Rejected").length;
  const inReview = requests.filter(r => r.status === "In Review").length;

  const statCards = [
    { label: "Total Requests", value: requests.length, icon: "📊", gradient: "from-blue-600 to-indigo-700", shadow: "shadow-blue-600/20" },
    { label: "Pending", value: pending, icon: "⏳", gradient: "from-amber-500 to-orange-600", shadow: "shadow-amber-500/20" },
    { label: "In Review", value: inReview, icon: "🔍", gradient: "from-violet-600 to-purple-700", shadow: "shadow-violet-600/20" },
    { label: "Approved", value: approved, icon: "✅", gradient: "from-emerald-500 to-green-700", shadow: "shadow-emerald-500/20" },
    { label: "Rejected", value: rejected, icon: "❌", gradient: "from-rose-500 to-red-700", shadow: "shadow-rose-500/20" },
  ];

  const statusIcon = (status) => {
    switch (status) {
      case "Approved": return "🟢";
      case "Rejected": return "🔴";
      case "In Review": return "🟣";
      default: return "🟡";
    }
  };

  // Donut chart data
  const donutData = [
    { name: "Approved", value: approved },
    { name: "Pending", value: pending },
    { name: "In Review", value: inReview },
    { name: "Rejected", value: rejected },
  ].filter(d => d.value > 0);

  // Trend chart: requests by day (last 7 days)
  const trendData = (() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dateStr = d.toISOString().slice(0, 10);
      const count = requests.filter(r => r.createdAt?.slice(0, 10) === dateStr).length;
      days.push({ day: dayStr, count });
    }
    return days;
  })();

  return (
    <Layout>
      {/* Welcome Section */}
      <div className="mb-8 animate-fade-in-up">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-2xl animate-float" style={{ animationDuration: '3s' }}>👋</span>
          <h1 className="text-3xl font-bold text-white">
            Welcome back, <span className="text-gradient">{user?.name || "User"}</span>
          </h1>
          <span className="ml-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400/50"></span>
            <span className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Live</span>
          </span>
        </div>
        <p className="text-gray-400 ml-10">Here's what's happening with your workflow today</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-36 rounded-2xl"></div>
          ))}
        </div>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            {statCards.map((card, i) => (
              <StatCard key={i} {...card} delay={i * 100} />
            ))}
          </div>

          {/* Analytics Charts + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Donut Chart */}
            <div className="glass rounded-2xl p-6 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.55s' }}>
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>🍩</span> Status Breakdown
              </h2>
              {requests.length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-8">No data yet</p>
              ) : (
                <div className="flex flex-col items-center">
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie
                        data={donutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="none"
                      >
                        {donutData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap gap-3 mt-2 justify-center">
                    {donutData.map((d, i) => (
                      <div key={d.name} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}></div>
                        <span className="text-xs text-gray-400">{d.name} ({d.value})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Trend Chart */}
            <div className="glass rounded-2xl p-6 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>📈</span> Request Trends (7 days)
              </h2>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <RTooltip
                    contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', fontSize: 12 }}
                    labelStyle={{ color: '#94a3b8' }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} fill="url(#trendGrad)" dot={{ fill: '#3b82f6', r: 3 }} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Quick Actions */}
            <div className="glass rounded-2xl p-6 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.65s' }}>
              <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <span>🚀</span> Quick Actions
              </h2>
              <div className="space-y-3">
                <a href="/submit" className="flex items-center gap-3 p-3 rounded-xl bg-blue-600/10 border border-blue-500/20 hover:bg-blue-600/20 transition-all group">
                  <span className="text-xl group-hover:scale-110 transition-transform">📝</span>
                  <div>
                    <p className="text-sm font-semibold text-white">New Request</p>
                    <p className="text-xs text-gray-400">Submit a new approval</p>
                  </div>
                  <span className="ml-auto text-gray-500 group-hover:text-white group-hover:translate-x-1 transition-all">→</span>
                </a>
                <a href="/my-requests" className="flex items-center gap-3 p-3 rounded-xl bg-purple-600/10 border border-purple-500/20 hover:bg-purple-600/20 transition-all group">
                  <span className="text-xl group-hover:scale-110 transition-transform">📋</span>
                  <div>
                    <p className="text-sm font-semibold text-white">Track Requests</p>
                    <p className="text-xs text-gray-400">View your submissions</p>
                  </div>
                  <span className="ml-auto text-gray-500 group-hover:text-white group-hover:translate-x-1 transition-all">→</span>
                </a>
                <a href="/approvals" className="flex items-center gap-3 p-3 rounded-xl bg-green-600/10 border border-green-500/20 hover:bg-green-600/20 transition-all group">
                  <span className="text-xl group-hover:scale-110 transition-transform">✅</span>
                  <div>
                    <p className="text-sm font-semibold text-white">Approvals</p>
                    <p className="text-xs text-gray-400">Review pending items</p>
                  </div>
                  <span className="ml-auto text-gray-500 group-hover:text-white group-hover:translate-x-1 transition-all">→</span>
                </a>
              </div>
            </div>
          </div>

          {/* Activity Feed + Recent Requests */}
          <div className={`grid grid-cols-1 ${(user?.role === "approver" || user?.role === "admin") ? "lg:grid-cols-2" : ""} gap-6 mb-8`}>
            {/* Live Activity Feed — approver/admin only */}
            {(user?.role === "approver" || user?.role === "admin") && (
              <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.7s' }}>
                <ActivityFeed />
              </div>
            )}

            {/* Recent Requests Table */}
            <div className="glass rounded-2xl p-6 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.75s' }}>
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
                        <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Title</th>
                        <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Priority</th>
                        <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Status</th>
                        <th className="py-3 px-4 text-gray-500 text-xs font-semibold uppercase tracking-wider">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requests.slice(0, 6).map((r, i) => (
                        <tr
                          key={r._id}
                          className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-all duration-200 anim-hidden animate-fade-in-up"
                          style={{ animationDelay: `${800 + i * 50}ms` }}
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span>{statusIcon(r.status)}</span>
                              <span className="text-white font-medium text-sm">{r.title}</span>
                            </div>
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
          </div>
        </>
      )}
    </Layout>
  );
}

export default Dashboard;

import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from "recharts";

const COLORS = ["#22c55e", "#ef4444", "#f59e0b", "#8b5cf6", "#06b6d4", "#ec4899"];

export default function Analytics() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get("/reports/analytics").then(res => {
            setData(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <Layout>
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <span className="text-2xl">📈</span> Analytics Dashboard
                    </h1>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {[...Array(4)].map((_, i) => <div key={i} className="h-28 rounded-2xl bg-gray-800/50 animate-pulse"></div>)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {[...Array(4)].map((_, i) => <div key={i} className="h-72 rounded-2xl bg-gray-800/50 animate-pulse"></div>)}
                </div>
            </Layout>
        );
    }

    if (!data) return <Layout><p className="text-gray-400">No data available</p></Layout>;

    const statusPieData = Object.entries(data.statusCounts).map(([name, value]) => ({ name, value }));
    const leaveTypePieData = Object.entries(data.leaveTypeCounts).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
    const deptData = Object.entries(data.deptStats).map(([name, stats]) => ({ name, ...stats }));

    const statusColors = { Approved: "#22c55e", Rejected: "#ef4444", Pending: "#f59e0b", "In Review": "#8b5cf6" };

    return (
        <Layout>
            <div className="mb-6">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">📈</span> Analytics Dashboard
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Overview of request trends, approval rates, and leave statistics</p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <p className="text-gray-400 text-xs">Total Requests</p>
                    <p className="text-3xl font-bold text-white mt-1">{data.totalRequests}</p>
                    <p className="text-[10px] text-gray-500 mt-1">All time</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <p className="text-gray-400 text-xs">Approval Rate</p>
                    <p className={`text-3xl font-bold mt-1 ${data.approvalRate >= 70 ? "text-emerald-400" : data.approvalRate >= 40 ? "text-amber-400" : "text-red-400"}`}>
                        {data.approvalRate}%
                    </p>
                    <p className="text-[10px] text-gray-500 mt-1">{data.statusCounts?.Approved || 0} approved</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <p className="text-gray-400 text-xs">Avg Approval Time</p>
                    <p className="text-3xl font-bold text-cyan-400 mt-1">{data.avgApprovalTime}h</p>
                    <p className="text-[10px] text-gray-500 mt-1">Hours to approve</p>
                </div>
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <p className="text-gray-400 text-xs">Pending Now</p>
                    <p className="text-3xl font-bold text-amber-400 mt-1">{(data.statusCounts?.Pending || 0) + (data.statusCounts?.["In Review"] || 0)}</p>
                    <p className="text-[10px] text-gray-500 mt-1">Awaiting action</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Monthly Trends */}
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <span>📊</span> Monthly Request Trends
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={data.monthlyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                            <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                            <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #374151", borderRadius: "12px", fontSize: "12px", color: "#fff" }} />
                            <Legend wrapperStyle={{ fontSize: "11px" }} />
                            <Line type="monotone" dataKey="submitted" stroke="#60a5fa" strokeWidth={2} dot={{ r: 3 }} name="Submitted" />
                            <Line type="monotone" dataKey="approved" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} name="Approved" />
                            <Line type="monotone" dataKey="rejected" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} name="Rejected" />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Status Distribution Pie */}
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <span>🎯</span> Request Status Distribution
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie data={statusPieData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                                {statusPieData.map((entry, i) => (
                                    <Cell key={i} fill={statusColors[entry.name] || COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #374151", borderRadius: "12px", fontSize: "12px", color: "#fff" }} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Department-wise Bar */}
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <span>🏢</span> Department-wise Requests
                    </h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={deptData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                            <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                            <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #374151", borderRadius: "12px", fontSize: "12px", color: "#fff" }} />
                            <Bar dataKey="approved" fill="#22c55e" name="Approved" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="rejected" fill="#ef4444" name="Rejected" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Leave Type Distribution */}
                <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                        <span>🏖️</span> Leave Days by Type
                    </h3>
                    {leaveTypePieData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie data={leaveTypePieData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" label={({ name, value }) => `${name}: ${value}d`}>
                                    {leaveTypePieData.map((_, i) => (
                                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #374151", borderRadius: "12px", fontSize: "12px", color: "#fff" }} />
                            </PieChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="h-[250px] flex items-center justify-center text-gray-500 text-sm">No leave data yet</div>
                    )}
                </div>
            </div>
        </Layout>
    );
}

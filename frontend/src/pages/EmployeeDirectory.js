import Layout from "../components/Layout";
import { useEffect, useState } from "react";
import api from "../api";

export default function EmployeeDirectory() {
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [leaveDetail, setLeaveDetail] = useState(null);
    const [salaryDetail, setSalaryDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    const fetchEmployees = (q = "") => {
        setLoading(true);
        const url = q ? `/employee/search?q=${encodeURIComponent(q)}` : "/employee";
        api.get(url).then(res => {
            setEmployees(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    };

    useEffect(() => { fetchEmployees(); }, []);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => fetchEmployees(searchQuery), 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const viewDetails = async (emp) => {
        setSelectedEmployee(emp);
        setDetailLoading(true);
        setLeaveDetail(null);
        setSalaryDetail(null);
        try {
            const [leaveRes, salaryRes] = await Promise.all([
                api.get(`/employee/${emp._id}/leave-summary`),
                api.get(`/employee/${emp._id}/salary`)
            ]);
            setLeaveDetail(leaveRes.data);
            setSalaryDetail(salaryRes.data);
        } catch (err) {
            console.error("Failed to load details:", err);
        } finally {
            setDetailLoading(false);
        }
    };

    const roleConfig = {
        admin: { color: "from-purple-500 to-pink-500", badge: "bg-purple-500/15 text-purple-400 border-purple-500/20", icon: "👑" },
        approver: { color: "from-blue-500 to-cyan-500", badge: "bg-blue-500/15 text-blue-400 border-blue-500/20", icon: "✅" },
        user: { color: "from-emerald-500 to-green-500", badge: "bg-gray-500/15 text-gray-400 border-gray-500/20", icon: "👤" },
    };

    return (
        <Layout>
            <div className="mb-8 animate-fade-in-up">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <span className="text-2xl">🏢</span> Employee Directory
                </h1>
                <p className="text-gray-400 mt-1 ml-10">Search employees and view leave & salary information</p>
            </div>

            {/* Search Bar */}
            <div className="glass rounded-2xl p-4 mb-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                <div className="flex items-center gap-3">
                    <span className="text-gray-400 text-lg">🔍</span>
                    <input
                        className="flex-1 bg-transparent text-white placeholder-gray-500 text-sm focus:outline-none"
                        placeholder="Search by name, email, department, designation..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="text-gray-500 hover:text-white transition-colors text-sm"
                        >
                            ✕ Clear
                        </button>
                    )}
                    <span className="text-xs text-gray-500">{employees.length} found</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Employee List */}
                <div className="lg:col-span-2">
                    {loading ? (
                        <div className="space-y-3">
                            {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-20 rounded-2xl"></div>)}
                        </div>
                    ) : employees.length === 0 ? (
                        <div className="glass rounded-2xl p-12 text-center">
                            <span className="text-4xl block mb-3">🔍</span>
                            <p className="text-gray-400">No employees found matching "{searchQuery}"</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {employees.map((emp, i) => {
                                const rc = roleConfig[emp.role] || roleConfig.user;
                                return (
                                    <div
                                        key={emp._id}
                                        className={`glass rounded-2xl p-5 cursor-pointer transition-all duration-300 group anim-hidden animate-fade-in-up ${selectedEmployee?._id === emp._id
                                            ? "ring-2 ring-blue-500/40 shadow-lg shadow-blue-500/10"
                                            : "hover:bg-gray-800/30 card-hover"
                                            }`}
                                        style={{ animationDelay: `${i * 60}ms` }}
                                        onClick={() => viewDetails(emp)}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${rc.color} flex items-center justify-center text-lg font-bold text-white shadow-lg`}>
                                                {emp.name?.charAt(0)?.toUpperCase() || "E"}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <p className="text-white font-semibold truncate">{emp.name}</p>
                                                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border capitalize ${rc.badge}`}>
                                                        {rc.icon} {emp.role}
                                                    </span>
                                                </div>
                                                <p className="text-gray-500 text-xs truncate">{emp.email}</p>
                                                <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-500">
                                                    <span>🏢 {emp.department || "General"}</span>
                                                    <span>💼 {emp.designation || "Employee"}</span>
                                                </div>
                                            </div>
                                            <div className="text-right flex-shrink-0">
                                                <p className="text-xs text-gray-500">Leaves Used</p>
                                                <p className="text-lg font-bold text-white">{emp.leavesUsed || 0}</p>
                                                <p className="text-[10px] text-gray-500">{emp.leaveCount || 0} request(s)</p>
                                            </div>
                                            <span className="text-gray-600 group-hover:text-white group-hover:translate-x-1 transition-all">→</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Detail Panel */}
                <div>
                    {!selectedEmployee ? (
                        <div className="glass rounded-2xl p-8 text-center sticky top-8">
                            <span className="text-4xl block mb-3">👆</span>
                            <p className="text-gray-400 text-sm">Select an employee to view leave & salary details</p>
                        </div>
                    ) : detailLoading ? (
                        <div className="glass rounded-2xl p-8 space-y-4 sticky top-8">
                            {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-12 rounded-xl"></div>)}
                        </div>
                    ) : (
                        <div className="space-y-4 sticky top-8">
                            {/* Employee Card */}
                            <div className="glass rounded-2xl p-5 animate-scale-in">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${(roleConfig[selectedEmployee.role] || roleConfig.user).color} flex items-center justify-center font-bold text-white`}>
                                        {selectedEmployee.name?.charAt(0)?.toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="text-white font-bold">{selectedEmployee.name}</p>
                                        <p className="text-gray-500 text-xs">{selectedEmployee.designation} • {selectedEmployee.department}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => {
                                        const token = localStorage.getItem("token");
                                        window.open(`${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/reports/leave-report/${selectedEmployee._id}?token=${token}`, "_blank");
                                    }}
                                    className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold hover:bg-red-500/20 transition-all"
                                >
                                    <span>📄</span> Download Leave Report (PDF)
                                </button>
                            </div>

                            {/* Attendance Overview */}
                            {leaveDetail && (
                                <div className="glass rounded-2xl p-5 animate-scale-in" style={{ animationDelay: '0.05s' }}>
                                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                                        <span>📊</span> Attendance Overview
                                    </h3>
                                    {(() => {
                                        const totalUsed = leaveDetail.usedLeaves?.total || 0;
                                        // Assume 22 working days per month, 12 months = 264 working days/year
                                        const now = new Date();
                                        const startOfYear = new Date(now.getFullYear(), 0, 1);
                                        let workingDaysSoFar = 0;
                                        const d = new Date(startOfYear);
                                        while (d <= now) {
                                            const day = d.getDay();
                                            if (day !== 0 && day !== 6) workingDaysSoFar++;
                                            d.setDate(d.getDate() + 1);
                                        }
                                        const presentDays = Math.max(0, workingDaysSoFar - totalUsed);
                                        const attendancePct = workingDaysSoFar > 0 ? Math.round((presentDays / workingDaysSoFar) * 100) : 100;
                                        const pendingDays = leaveDetail.pendingDays || 0;

                                        return (
                                            <div className="space-y-4">
                                                {/* Attendance Ring */}
                                                <div className="flex items-center gap-5">
                                                    <div className="relative w-20 h-20">
                                                        <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                                                            <path className="text-gray-700" stroke="currentColor" strokeWidth="3" fill="none" d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831" />
                                                            <path className={attendancePct >= 80 ? "text-emerald-400" : attendancePct >= 60 ? "text-amber-400" : "text-red-400"} stroke="currentColor" strokeWidth="3" strokeDasharray={`${attendancePct}, 100`} strokeLinecap="round" fill="none" d="M18 2.0845a 15.9155 15.9155 0 0 1 0 31.831a 15.9155 15.9155 0 0 1 0 -31.831" />
                                                        </svg>
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                            <span className={`text-sm font-bold ${attendancePct >= 80 ? "text-emerald-400" : attendancePct >= 60 ? "text-amber-400" : "text-red-400"}`}>{attendancePct}%</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <p className="text-xs text-gray-400">Year to Date</p>
                                                        <div className="flex items-center gap-2">
                                                            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                                                            <span className="text-xs text-gray-300">Present: <strong className="text-white">{presentDays}</strong> days</span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="w-2 h-2 rounded-full bg-red-400"></span>
                                                            <span className="text-xs text-gray-300">Absent: <strong className="text-white">{totalUsed}</strong> days</span>
                                                        </div>
                                                        {pendingDays > 0 && (
                                                            <div className="flex items-center gap-2">
                                                                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                                                                <span className="text-xs text-gray-300">Pending: <strong className="text-amber-400">{pendingDays}</strong> days</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Per-type breakdown */}
                                                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-700/50">
                                                    {[
                                                        { key: "casual", label: "Casual", icon: "🌴", color: "text-cyan-400" },
                                                        { key: "sick", label: "Sick", icon: "🏥", color: "text-orange-400" },
                                                        { key: "earned", label: "Earned", icon: "⭐", color: "text-purple-400" },
                                                    ].map(lt => (
                                                        <div key={lt.key} className="text-center p-2 rounded-lg bg-gray-800/30">
                                                            <span className="text-sm block">{lt.icon}</span>
                                                            <p className={`text-lg font-bold ${lt.color}`}>{leaveDetail.usedLeaves?.[lt.key] || 0}</p>
                                                            <p className="text-[10px] text-gray-500">{lt.label} Used</p>
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Working days info */}
                                                <div className="text-[10px] text-gray-500 text-center">
                                                    {workingDaysSoFar} working days elapsed this year
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}

                            {/* Leave Balance */}
                            {leaveDetail && (
                                <div className="glass rounded-2xl p-5 animate-scale-in" style={{ animationDelay: '0.1s' }}>
                                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                                        <span>📊</span> Leave Balance
                                    </h3>
                                    <div className="space-y-3">
                                        {[
                                            { key: "casual", label: "Casual", icon: "🌴", max: 12, color: "bg-cyan-500" },
                                            { key: "sick", label: "Sick", icon: "🏥", max: 10, color: "bg-orange-500" },
                                            { key: "earned", label: "Earned", icon: "⭐", max: 15, color: "bg-purple-500" },
                                        ].map(lt => {
                                            const bal = leaveDetail.leaveBalance?.[lt.key] ?? lt.max;
                                            const used = leaveDetail.usedLeaves?.[lt.key] ?? 0;
                                            const pct = Math.round((bal / lt.max) * 100);
                                            return (
                                                <div key={lt.key}>
                                                    <div className="flex justify-between mb-1">
                                                        <span className="text-xs text-gray-400">{lt.icon} {lt.label}</span>
                                                        <span className={`text-xs font-bold ${bal <= 2 ? "text-red-400" : "text-white"}`}>
                                                            {bal} left / {used} used
                                                        </span>
                                                    </div>
                                                    <div className="h-2 rounded-full bg-gray-700/50 overflow-hidden">
                                                        <div className={`h-full rounded-full ${lt.color} transition-all`} style={{ width: `${pct}%` }}></div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        <div className="flex justify-between pt-2 border-t border-gray-700/50">
                                            <span className="text-xs text-gray-500">Total Used</span>
                                            <span className="text-sm font-bold text-white">{leaveDetail.usedLeaves?.total || 0} of 37</span>
                                        </div>
                                        {leaveDetail.pendingDays > 0 && (
                                            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 text-xs text-amber-400">
                                                ⏳ {leaveDetail.pendingDays} days pending approval
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Salary Info */}
                            {salaryDetail && (
                                <div className="glass rounded-2xl p-5 animate-scale-in" style={{ animationDelay: '0.2s' }}>
                                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                                        <span>💰</span> Salary — {salaryDetail.month}
                                    </h3>
                                    <div className="space-y-2.5">
                                        <div className="flex justify-between">
                                            <span className="text-xs text-gray-400">Monthly Salary</span>
                                            <span className="text-sm font-semibold text-white">₹{salaryDetail.monthlySalary?.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs text-gray-400">Per Day</span>
                                            <span className="text-xs text-gray-300">₹{salaryDetail.perDaySalary?.toLocaleString()}</span>
                                        </div>
                                        {salaryDetail.unpaidLeaveDays > 0 && (
                                            <div className="flex justify-between text-red-400">
                                                <span className="text-xs">Unpaid Leave ({salaryDetail.unpaidLeaveDays}d)</span>
                                                <span className="text-sm font-semibold">-₹{salaryDetail.totalDeduction?.toLocaleString()}</span>
                                            </div>
                                        )}
                                        <div className="flex justify-between pt-2 border-t border-gray-700/50">
                                            <span className="text-xs text-gray-400 font-semibold">Net Salary</span>
                                            <span className="text-lg font-bold text-gradient">₹{salaryDetail.netSalary?.toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Recent Leave History */}
                            {leaveDetail?.leaveHistory?.length > 0 && (
                                <div className="glass rounded-2xl p-5 animate-scale-in" style={{ animationDelay: '0.3s' }}>
                                    <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                                        <span>📋</span> Leave History
                                    </h3>
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                        {leaveDetail.leaveHistory.slice(0, 10).map((leave, i) => (
                                            <div key={leave._id || i} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-800/30 transition-all">
                                                <div className="flex items-center gap-2">
                                                    <span className={`w-2 h-2 rounded-full ${leave.status === "Approved" ? "bg-emerald-400" :
                                                        leave.status === "Rejected" ? "bg-red-400" : "bg-amber-400"
                                                        }`}></span>
                                                    <div>
                                                        <p className="text-xs text-white truncate max-w-[140px]">{leave.title}</p>
                                                        <p className="text-[10px] text-gray-500">{leave.leaveType} • {leave.leaveDays}d</p>
                                                    </div>
                                                </div>
                                                <span className={`text-[10px] font-semibold ${leave.status === "Approved" ? "text-emerald-400" :
                                                    leave.status === "Rejected" ? "text-red-400" : "text-amber-400"
                                                    }`}>{leave.status}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Layout>
    );
}

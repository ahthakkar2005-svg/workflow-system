import Layout from "../../components/Layout";
import { useEffect, useState } from "react";
import api from "../../api";
import { getSocket } from "../../socket";

export default function Approvals() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [commentModal, setCommentModal] = useState(null);
  const [comment, setComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [newRequestIds, setNewRequestIds] = useState(new Set());
  const [employeeLeaveInfo, setEmployeeLeaveInfo] = useState({});

  const fetchRequests = () => {
    setLoading(true);
    api.get("/request").then(res => {
      const actionable = res.data.filter(r => r.status === "Pending" || r.status === "In Review");
      setRequests(actionable);
      setLoading(false);

      // Fetch leave info for leave request users
      const leaveReqs = actionable.filter(r => r.requestType === "Leave");
      leaveReqs.forEach(r => {
        const uid = r.userId?._id;
        if (uid && !employeeLeaveInfo[uid]) {
          api.get(`/employee/${uid}/leave-summary`).then(res2 => {
            setEmployeeLeaveInfo(prev => ({ ...prev, [uid]: res2.data }));
          }).catch(() => { });
        }
      });
    }).catch(() => setLoading(false));
  };

  useEffect(() => { fetchRequests(); }, []); // eslint-disable-line

  // Listen for new requests in real-time
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onNewRequest = (data) => {
      setRequests(prev => {
        if (prev.some(r => r._id === data._id)) return prev;
        return [data, ...prev];
      });
      setNewRequestIds(prev => new Set([...prev, data._id]));
      setTimeout(() => {
        setNewRequestIds(prev => {
          const next = new Set(prev);
          next.delete(data._id);
          return next;
        });
      }, 3000);
    };

    const onUpdated = (data) => {
      setRequests(prev => {
        return prev
          .map(r => r._id === data._id ? { ...r, status: data.status, currentLevel: data.currentLevel || r.currentLevel } : r)
          .filter(r => r.status === "Pending" || r.status === "In Review");
      });
    };

    socket.on("request:new", onNewRequest);
    socket.on("request:updated", onUpdated);

    return () => {
      socket.off("request:new", onNewRequest);
      socket.off("request:updated", onUpdated);
    };
  }, []);

  const handleAction = async () => {
    if (!commentModal) return;
    setActionLoading(true);
    try {
      await api.put(`/request/${commentModal.id}/${commentModal.action}`, { comment });
      setCommentModal(null);
      setComment("");
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || "Action failed.");
    } finally {
      setActionLoading(false);
    }
  };

  const typeConfig = {
    Leave: { icon: "🏖️", color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/20" },
    Expense: { icon: "💰", color: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
    Travel: { icon: "✈️", color: "bg-blue-500/15 text-blue-400 border-blue-500/20" },
    Access: { icon: "🔑", color: "bg-purple-500/15 text-purple-400 border-purple-500/20" },
    General: { icon: "📄", color: "bg-gray-500/15 text-gray-400 border-gray-500/20" },
  };

  return (
    <Layout>
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <span className="text-2xl">✅</span> Approvals
          {requests.length > 0 && (
            <span className="ml-2 px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/20 text-blue-400 text-sm font-semibold">
              {requests.length}
            </span>
          )}
        </h1>
        <p className="text-gray-400 mt-1 ml-10">Review and process pending requests</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl"></div>)}
        </div>
      ) : requests.length === 0 ? (
        <div className="glass rounded-2xl p-16 text-center animate-scale-in">
          <span className="text-6xl block mb-4 animate-float" style={{ animationDuration: '3s' }}>🎉</span>
          <p className="text-2xl text-white font-bold mb-2">All caught up!</p>
          <p className="text-gray-400">No pending requests to review right now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((r, i) => {
            const tc = typeConfig[r.requestType] || typeConfig.General;
            const leaveInfo = employeeLeaveInfo[r.userId?._id];

            return (
              <div
                key={r._id}
                className={`glass rounded-2xl p-6 card-hover anim-hidden animate-fade-in-up group transition-all duration-500 ${newRequestIds.has(r._id) ? "ring-2 ring-blue-500/50 shadow-lg shadow-blue-500/10 new-request-flash" : ""
                  }`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      {newRequestIds.has(r._id) && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/30 text-blue-400 text-[10px] font-bold uppercase tracking-wider animate-pulse">
                          New
                        </span>
                      )}
                      {/* Ticket Number */}
                      <span className="text-blue-400 font-mono text-xs font-semibold bg-blue-500/10 border border-blue-500/20 px-2 py-1 rounded-lg">
                        {r.ticketNumber || "—"}
                      </span>
                      {/* Request Type Badge */}
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 ${tc.color}`}>
                        <span>{tc.icon}</span> {r.requestType || "General"}
                      </span>
                      <h3 className="text-lg font-bold text-white">{r.title}</h3>
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${r.priority === "Critical" ? "bg-red-500/15 text-red-400 border-red-500/20" :
                        r.priority === "High" ? "bg-orange-500/15 text-orange-400 border-orange-500/20" :
                          r.priority === "Medium" ? "bg-amber-500/15 text-amber-400 border-amber-500/20" :
                            "bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                        }`}>
                        {r.priority}
                      </span>
                    </div>

                    {r.description && <p className="text-gray-400 text-sm mb-3">{r.description}</p>}

                    {/* Leave Details */}
                    {r.requestType === "Leave" && (
                      <div className="mb-3 p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/15 space-y-2">
                        <div className="flex items-center gap-4 text-xs flex-wrap">
                          <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                            🏖️ {r.leaveType || "Leave"} — {r.leaveDays} day(s)
                          </span>
                          {r.leaveStartDate && (
                            <span className="text-gray-400">
                              📅 {new Date(r.leaveStartDate).toLocaleDateString()} → {new Date(r.leaveEndDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        {/* Employee Leave Balance (for approver insight) */}
                        {leaveInfo && (
                          <div className="pt-2 border-t border-cyan-500/10">
                            <p className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold mb-2">Employee Leave Balance</p>
                            <div className="grid grid-cols-3 gap-2">
                              {[
                                { key: "casual", label: "Casual", icon: "🌴", max: 12 },
                                { key: "sick", label: "Sick", icon: "🏥", max: 10 },
                                { key: "earned", label: "Earned", icon: "⭐", max: 15 },
                              ].map(lt => {
                                const bal = leaveInfo.leaveBalance?.[lt.key] ?? lt.max;
                                const used = leaveInfo.usedLeaves?.[lt.key] ?? 0;
                                return (
                                  <div key={lt.key} className="text-center p-2 rounded-lg bg-gray-800/30">
                                    <span className="text-sm">{lt.icon}</span>
                                    <p className={`text-sm font-bold ${bal <= 2 ? "text-red-400" : "text-white"}`}>{bal}</p>
                                    <p className="text-[10px] text-gray-500">{lt.label} ({used} used)</p>
                                  </div>
                                );
                              })}
                            </div>
                            {leaveInfo.usedLeaves?.total > 0 && (
                              <p className="text-[10px] text-gray-500 mt-2">
                                📊 Total leaves taken: <span className="text-white font-semibold">{leaveInfo.usedLeaves.total} days</span>
                                {leaveInfo.pendingDays > 0 && <> • Pending: <span className="text-amber-400 font-semibold">{leaveInfo.pendingDays} days</span></>}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">👤 {r.userId?.name || "Unknown"}</span>
                      {r.userId?.department && <span className="flex items-center gap-1">🏢 {r.userId.department}</span>}
                      <span className="flex items-center gap-1">📊 Level {r.currentLevel}/{r.totalLevels}</span>
                      <span className="flex items-center gap-1">📅 {new Date(r.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => setCommentModal({ id: r._id, action: "approve" })}
                      className="bg-emerald-600/20 border border-emerald-500/30 hover:bg-emerald-600/30 text-emerald-400 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg hover:shadow-emerald-500/10 flex items-center gap-2"
                    >
                      <span>✓</span> Approve
                    </button>
                    <button
                      onClick={() => setCommentModal({ id: r._id, action: "reject" })}
                      className="bg-red-600/20 border border-red-500/30 hover:bg-red-600/30 text-red-400 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg hover:shadow-red-500/10 flex items-center gap-2"
                    >
                      <span>✕</span> Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Comment Modal */}
      {commentModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 animate-scale-in">
          <div className="glass rounded-2xl p-8 w-full max-w-md shadow-2xl glow-blue">
            <div className="flex items-center gap-3 mb-6">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${commentModal.action === "approve" ? "bg-emerald-500/20" : "bg-red-500/20"
                }`}>
                <span className="text-xl">{commentModal.action === "approve" ? "✅" : "❌"}</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">
                  {commentModal.action === "approve" ? "Approve Request" : "Reject Request"}
                </h3>
                <p className="text-gray-400 text-sm">Add an optional comment below</p>
              </div>
            </div>
            <textarea
              className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder-gray-500 resize-none"
              placeholder="Your comment..."
              rows={3}
              value={comment}
              onChange={e => setComment(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => { setCommentModal(null); setComment(""); }}
                className="px-5 py-2.5 rounded-xl text-gray-300 hover:bg-gray-700/50 transition-all text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAction}
                disabled={actionLoading}
                className={`px-6 py-2.5 rounded-xl font-semibold text-white transition-all disabled:opacity-50 text-sm ${commentModal.action === "approve"
                  ? "bg-gradient-to-r from-emerald-600 to-green-600 hover:shadow-lg hover:shadow-emerald-500/25"
                  : "bg-gradient-to-r from-red-600 to-rose-600 hover:shadow-lg hover:shadow-red-500/25"
                  }`}
              >
                {actionLoading ? "Processing..." : commentModal.action === "approve" ? "Confirm Approve" : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

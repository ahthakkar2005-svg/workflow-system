import Layout from "../../components/Layout";
import { useState, useEffect, useCallback } from "react";
import api from "../../api";

export default function SubmitRequest() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("");
  const [workflowId, setWorkflowId] = useState("");
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Leave specific
  const [leaveType, setLeaveType] = useState("");
  const [leaveStartDate, setLeaveStartDate] = useState("");
  const [leaveEndDate, setLeaveEndDate] = useState("");
  const [leaveDays, setLeaveDays] = useState(0);

  // AI Detection state
  const [aiDetection, setAiDetection] = useState(null);
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    api.get("/workflow").then(res => setWorkflows(res.data)).catch(() => { });
  }, []);

  // Calculate leave days when dates change
  useEffect(() => {
    if (leaveStartDate && leaveEndDate) {
      const start = new Date(leaveStartDate);
      const end = new Date(leaveEndDate);
      if (end >= start) {
        let count = 0;
        const d = new Date(start);
        while (d <= end) {
          const day = d.getDay();
          if (day !== 0 && day !== 6) count++; // skip weekends
          d.setDate(d.getDate() + 1);
        }
        setLeaveDays(count);
      } else {
        setLeaveDays(0);
      }
    } else {
      setLeaveDays(0);
    }
  }, [leaveStartDate, leaveEndDate]);

  // AI Detection — debounced
  const runDetection = useCallback(async (t, d) => {
    if (!t || t.length < 3) {
      setAiDetection(null);
      return;
    }
    setDetecting(true);
    try {
      const res = await api.post("/request/ai-detect", { title: t, description: d });
      setAiDetection(res.data);

      // Auto-set priority if not manually set
      if (!priority && res.data.priority) {
        setPriority(res.data.priority);
      }

      // Auto-set leave type
      if (res.data.requestType === "Leave" && res.data.leaveType && !leaveType) {
        setLeaveType(res.data.leaveType);
      }

      // Auto-select workflow
      if (res.data.suggestedWorkflow && !workflowId) {
        setWorkflowId(res.data.suggestedWorkflow._id);
      }
    } catch {
      // silent fail
    } finally {
      setDetecting(false);
    }
  }, [priority, leaveType, workflowId]);

  // Debounce detection on title/description change
  useEffect(() => {
    const timer = setTimeout(() => runDetection(title, description), 500);
    return () => clearTimeout(timer);
  }, [title, description]); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const payload = {
        title,
        description,
        priority: priority || undefined,
        workflowId: workflowId || undefined,
      };

      // Add leave fields if it's a leave request
      if (aiDetection?.requestType === "Leave" || leaveType) {
        payload.leaveType = leaveType;
        payload.leaveDays = leaveDays;
        payload.leaveStartDate = leaveStartDate;
        payload.leaveEndDate = leaveEndDate;
      }

      await api.post("/request", payload);
      setSuccess("Request submitted successfully! 🎉");
      setTitle("");
      setDescription("");
      setPriority("");
      setWorkflowId("");
      setLeaveType("");
      setLeaveStartDate("");
      setLeaveEndDate("");
      setLeaveDays(0);
      setAiDetection(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit request.");
    } finally {
      setLoading(false);
    }
  };

  const priorities = [
    { value: "Low", icon: "🟢", color: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" },
    { value: "Medium", icon: "🟡", color: "border-amber-500/30 bg-amber-500/10 text-amber-400" },
    { value: "High", icon: "🟠", color: "border-orange-500/30 bg-orange-500/10 text-orange-400" },
    { value: "Critical", icon: "🔴", color: "border-red-500/30 bg-red-500/10 text-red-400" },
  ];

  const leaveTypes = [
    { value: "Casual", icon: "🌴", label: "Casual Leave", desc: "Personal days" },
    { value: "Sick", icon: "🏥", label: "Sick Leave", desc: "Medical reasons" },
    { value: "Earned", icon: "⭐", label: "Earned Leave", desc: "Annual/vacation" },
    { value: "Unpaid", icon: "💸", label: "Unpaid Leave", desc: "No salary" },
  ];

  const typeConfig = {
    Leave: { icon: "🏖️", color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30" },
    Expense: { icon: "💰", color: "text-amber-400 bg-amber-500/10 border-amber-500/30" },
    Travel: { icon: "✈️", color: "text-blue-400 bg-blue-500/10 border-blue-500/30" },
    Access: { icon: "🔑", color: "text-purple-400 bg-purple-500/10 border-purple-500/30" },
    General: { icon: "📄", color: "text-gray-400 bg-gray-500/10 border-gray-500/30" },
  };

  const isLeaveRequest = aiDetection?.requestType === "Leave" || leaveType;

  return (
    <Layout>
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <span className="text-2xl">📝</span> Submit Request
        </h1>
        <p className="text-gray-400 mt-1 ml-10">AI will auto-detect the request type and set priority</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 glass rounded-2xl p-8 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-5 py-4 rounded-xl mb-6 text-sm font-medium animate-scale-in flex items-center gap-2">
              <span>✅</span> {success}
            </div>
          )}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-5 py-4 rounded-xl mb-6 text-sm font-medium animate-scale-in flex items-center gap-2">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-6">
            {/* Title */}
            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
              <label className="block text-sm font-semibold text-gray-300 mb-2">Request Title *</label>
              <input
                className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder-gray-500"
                placeholder="e.g. Sick leave for 3 days, Expense reimbursement..."
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
            </div>

            {/* Description */}
            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.35s' }}>
              <label className="block text-sm font-semibold text-gray-300 mb-2">Description</label>
              <textarea
                className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder-gray-500 resize-none"
                placeholder="Provide details about your request..."
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            {/* AI Detection Badge */}
            {(aiDetection || detecting) && (
              <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.37s' }}>
                <div className="flex items-center gap-3 flex-wrap">
                  {detecting ? (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800/50 border border-gray-700 text-gray-400 text-xs">
                      <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                      AI analyzing...
                    </div>
                  ) : aiDetection && (
                    <>
                      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold ${typeConfig[aiDetection.requestType]?.color || typeConfig.General.color}`}>
                        <span>🤖</span>
                        <span>{typeConfig[aiDetection.requestType]?.icon}</span>
                        <span>Detected: {aiDetection.requestType}</span>
                      </div>
                      {aiDetection.priority && (
                        <div className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold ${priorities.find(p => p.value === aiDetection.priority)?.color || "bg-gray-500/10 border-gray-500/30 text-gray-400"
                          }`}>
                          <span>⚡</span> Suggested Priority: {aiDetection.priority}
                        </div>
                      )}
                      {aiDetection.confidence > 0 && (
                        <div className="text-[10px] text-gray-500">
                          Confidence: {Math.round(aiDetection.confidence * 100)}%
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Leave-specific fields */}
            {isLeaveRequest && (
              <div className="space-y-5 p-5 rounded-2xl bg-cyan-500/5 border border-cyan-500/15 anim-hidden animate-fade-in-up" style={{ animationDelay: '0.38s' }}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">🏖️</span>
                  <h3 className="text-sm font-bold text-cyan-400">Leave Details</h3>
                </div>

                {/* Leave Type */}
                <div>
                  <label className="block text-sm font-semibold text-gray-300 mb-3">Leave Type</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {leaveTypes.map(lt => (
                      <button
                        key={lt.value}
                        type="button"
                        onClick={() => setLeaveType(lt.value)}
                        className={`p-3 rounded-xl border text-center transition-all duration-300 ${leaveType === lt.value
                            ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-400 shadow-lg shadow-cyan-500/5"
                            : "border-gray-700 bg-gray-800/30 text-gray-400 hover:border-gray-600"
                          }`}
                      >
                        <span className="text-lg block mb-1">{lt.icon}</span>
                        <span className="text-xs font-semibold block">{lt.label}</span>
                        <span className="text-[10px] text-gray-500 block mt-0.5">{lt.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date Range */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">Start Date</label>
                    <input
                      type="date"
                      className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                      value={leaveStartDate}
                      onChange={e => setLeaveStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">End Date</label>
                    <input
                      type="date"
                      className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                      value={leaveEndDate}
                      onChange={e => setLeaveEndDate(e.target.value)}
                      min={leaveStartDate}
                    />
                  </div>
                </div>

                {/* Days Display */}
                {leaveDays > 0 && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                    <span className="text-2xl font-bold text-cyan-400">{leaveDays}</span>
                    <div>
                      <p className="text-sm font-semibold text-white">Working Day{leaveDays > 1 ? "s" : ""}</p>
                      <p className="text-[10px] text-gray-400">Weekends excluded</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Priority Selector */}
            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Priority Level
                {aiDetection?.priority && !priority && (
                  <span className="text-xs text-gray-500 font-normal ml-2">(auto-set by AI)</span>
                )}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {priorities.map(p => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`p-3 rounded-xl border text-center transition-all duration-300 ${(priority || aiDetection?.priority) === p.value
                      ? `${p.color} shadow-lg`
                      : "border-gray-700 bg-gray-800/30 text-gray-400 hover:border-gray-600"
                      }`}
                  >
                    <span className="text-lg block mb-1">{p.icon}</span>
                    <span className="text-xs font-semibold block">{p.value}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Workflow Selector */}
            <div className="anim-hidden animate-fade-in-up" style={{ animationDelay: '0.45s' }}>
              <label className="block text-sm font-semibold text-gray-300 mb-2">
                Approval Workflow
                {aiDetection?.suggestedWorkflow && (
                  <span className="text-xs text-cyan-400 font-normal ml-2">✨ Auto-selected for {aiDetection.requestType}</span>
                )}
              </label>
              <select
                className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all"
                value={workflowId}
                onChange={e => setWorkflowId(e.target.value)}
              >
                <option value="">Default — Single Level Approval</option>
                {workflows.map(w => (
                  <option key={w._id} value={w._id}>
                    {w.name} ({w.steps?.length || 0} approval steps)
                  </option>
                ))}
              </select>
            </div>

            <div className="anim-hidden animate-fade-in-up pt-2" style={{ animationDelay: '0.5s' }}>
              <button
                type="submit"
                disabled={loading}
                className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-[length:200%_100%] text-white px-8 py-3.5 rounded-xl font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all duration-500 disabled:opacity-50 animate-gradient group"
              >
                <span className="flex items-center gap-2">
                  {loading ? (
                    <><div className="dot-pulse"><span></span><span></span><span></span></div> Submitting...</>
                  ) : (
                    <>Submit Request <span className="group-hover:translate-x-1 transition-transform">→</span></>
                  )}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Side Panel — Leave Balance */}
        <div className="space-y-5 animate-fade-in-up" style={{ animationDelay: '0.55s' }}>
          {/* AI Info Card */}
          <div className="glass rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <span>🤖</span> AI Auto-Detection
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Our AI analyzes your request title and description in real-time to automatically detect the type (Leave, Expense, Travel, Access) and set the appropriate priority level.
            </p>
            <div className="mt-4 space-y-2">
              {Object.entries(typeConfig).map(([type, cfg]) => (
                <div key={type} className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${aiDetection?.requestType === type ? cfg.color + " font-semibold" : "border-gray-800 text-gray-500"
                  }`}>
                  <span>{cfg.icon}</span> {type}
                  {aiDetection?.requestType === type && <span className="ml-auto">✓</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Leave Balance Card */}
          {aiDetection?.leaveBalance && (
            <div className="glass rounded-2xl p-6 animate-scale-in">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                <span>📊</span> Your Leave Balance
              </h3>
              <div className="space-y-3">
                {[
                  { key: "casual", label: "Casual", icon: "🌴", max: 12, color: "bg-cyan-500" },
                  { key: "sick", label: "Sick", icon: "🏥", max: 10, color: "bg-orange-500" },
                  { key: "earned", label: "Earned", icon: "⭐", max: 15, color: "bg-purple-500" },
                ].map(lt => {
                  const bal = aiDetection.leaveBalance[lt.key] ?? lt.max;
                  const pct = Math.round((bal / lt.max) * 100);
                  return (
                    <div key={lt.key}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-400 flex items-center gap-1.5">
                          <span>{lt.icon}</span> {lt.label}
                        </span>
                        <span className={`text-xs font-bold ${bal <= 2 ? "text-red-400" : "text-white"}`}>
                          {bal} / {lt.max}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-700/50 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${lt.color} transition-all duration-700`}
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-gray-700/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Total Remaining</span>
                    <span className="text-sm font-bold text-white">
                      {(aiDetection.leaveBalance.casual ?? 12) + (aiDetection.leaveBalance.sick ?? 10) + (aiDetection.leaveBalance.earned ?? 15)} days
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Leave Warning */}
          {isLeaveRequest && leaveType && leaveDays > 0 && aiDetection?.leaveBalance && (
            (() => {
              const balKey = leaveType.toLowerCase();
              const available = aiDetection.leaveBalance[balKey] ?? 0;
              const overuse = leaveDays > available;
              return overuse ? (
                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 animate-scale-in">
                  <p className="text-amber-400 text-xs font-semibold flex items-center gap-2 mb-1">
                    <span>⚠️</span> Insufficient {leaveType} Balance
                  </p>
                  <p className="text-amber-300/70 text-xs">
                    You have {available} {leaveType.toLowerCase()} leave(s) remaining but requesting {leaveDays} day(s).
                    {leaveDays - available} day(s) will be marked as unpaid with salary deduction.
                  </p>
                </div>
              ) : null;
            })()
          )}
        </div>
      </div>
    </Layout>
  );
}

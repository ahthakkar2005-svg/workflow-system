import Layout from "../../components/Layout";
import { useState, useEffect } from "react";
import api from "../../api";

export default function SubmitRequest() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Leave specific
  const [leaveType, setLeaveType] = useState("");
  const [leaveStartDate, setLeaveStartDate] = useState("");
  const [leaveEndDate, setLeaveEndDate] = useState("");
  const [leaveDays, setLeaveDays] = useState(0);

  // File upload
  const [files, setFiles] = useState([]);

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

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => [...prev, ...selectedFiles].slice(0, 5));
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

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
      };

      // Add leave fields if it's a leave request
      if (leaveType) {
        payload.leaveType = leaveType;
        payload.leaveDays = leaveDays;
        payload.leaveStartDate = leaveStartDate;
        payload.leaveEndDate = leaveEndDate;
      }

      const res = await api.post("/request", payload);

      // Upload files if any
      if (files.length > 0 && res.data._id) {
        const formData = new FormData();
        files.forEach(f => formData.append("files", f));
        await api.post(`/request/${res.data._id}/upload`, formData, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }

      setSuccess("Request submitted successfully! 🎉 Your approver will be notified via email.");
      setTitle("");
      setDescription("");
      setPriority("");
      setLeaveType("");
      setLeaveStartDate("");
      setLeaveEndDate("");
      setLeaveDays(0);
      setFiles([]);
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
    { value: "Sick", icon: "🏥", label: "Sick Leave", desc: "Can apply retroactively" },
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

  const isLeaveRequest = leaveType !== "";

  // Check if sick leave (allows past dates)
  const isSickLeave = leaveType === "Sick";
  const today = new Date().toISOString().split("T")[0];

  // Check if dates are in the past (retroactive)
  const isRetroactive = leaveStartDate && new Date(leaveStartDate) < new Date(today);

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <span className="text-2xl">📝</span> Submit Request
        </h1>
        <p className="text-gray-400 mt-1 ml-10">Fill in the details and attach any supporting documents</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-8">
          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-5 py-4 rounded-xl mb-6 text-sm font-medium flex items-center gap-2">
              <span>✅</span> {success}
            </div>
          )}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-5 py-4 rounded-xl mb-6 text-sm font-medium flex items-center gap-2">
              <span>⚠️</span> {error}
            </div>
          )}

          <form onSubmit={submit} className="space-y-6">
            {/* Title */}
            <div>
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
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">Description</label>
              <textarea
                className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all placeholder-gray-500 resize-none"
                placeholder="Provide details about your request..."
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            {/* File Upload */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">📎 Attachments</label>
              <div className="border-2 border-dashed border-gray-700 rounded-xl p-5 text-center hover:border-gray-600 transition-all">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <span className="text-3xl block mb-2">📂</span>
                  <p className="text-sm text-gray-400">Click to upload files</p>
                  <p className="text-[10px] text-gray-600 mt-1">PDF, Images, DOC — max 5 files, 5MB each</p>
                </label>
              </div>
              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center justify-between bg-gray-800/50 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2 text-xs text-gray-300">
                        <span>{f.name.endsWith('.pdf') ? '📄' : f.name.match(/\.(jpg|jpeg|png)$/i) ? '🖼️' : '📎'}</span>
                        <span className="truncate max-w-[200px]">{f.name}</span>
                        <span className="text-gray-600">({(f.size / 1024).toFixed(0)} KB)</span>
                      </div>
                      <button type="button" onClick={() => removeFile(i)} className="text-red-400 hover:text-red-300 text-xs">✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Leave Type Selector — always visible */}
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">Leave Type <span className="text-gray-600 font-normal text-xs">(select if this is a leave request)</span></label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {leaveTypes.map(lt => (
                  <button
                    key={lt.value}
                    type="button"
                    onClick={() => setLeaveType(leaveType === lt.value ? "" : lt.value)}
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

            {/* Leave-specific fields (dates, retroactive, days) — only shown after type selected */}
            {isLeaveRequest && (
              <div className="space-y-5 p-5 rounded-2xl bg-cyan-500/5 border border-cyan-500/15">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">🏖️</span>
                  <h3 className="text-sm font-bold text-cyan-400">Leave Details — {leaveType} Leave</h3>
                </div>

                {/* Retroactive Sick Leave Badge */}
                {isSickLeave && (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20">
                    <span>📋</span>
                    <div>
                      <p className="text-xs font-semibold text-orange-400">Retroactive Sick Leave Allowed</p>
                      <p className="text-[10px] text-orange-300/60">You can apply for sick leave after the leave is already taken</p>
                    </div>
                  </div>
                )}

                {/* Date Range */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">Start Date</label>
                    <input
                      type="date"
                      className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                      value={leaveStartDate}
                      onChange={e => setLeaveStartDate(e.target.value)}
                      min={isSickLeave ? undefined : today}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-300 mb-2">End Date</label>
                    <input
                      type="date"
                      className="w-full bg-gray-800/50 border border-gray-700 text-white px-4 py-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                      value={leaveEndDate}
                      onChange={e => setLeaveEndDate(e.target.value)}
                      min={leaveStartDate || (isSickLeave ? undefined : today)}
                    />
                  </div>
                </div>

                {/* Retroactive indicator */}
                {isRetroactive && (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <span>🕐</span>
                    <p className="text-xs font-semibold text-purple-400">
                      Retroactive Application — Leave dates are in the past
                    </p>
                  </div>
                )}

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
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-3">
                Priority Level
              </label>
              <div className="grid grid-cols-4 gap-2">
                {priorities.map(p => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`p-3 rounded-xl border text-center transition-all duration-300 ${priority === p.value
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

            {/* No workflow selector — auto-assigned by backend */}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3.5 rounded-xl font-semibold hover:shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-50"
              >
                {loading ? "Submitting..." : "Submit Request →"}
              </button>
            </div>
          </form>
        </div>

        {/* Side Panel */}
        <div className="space-y-5">
          {/* Tips Card */}
          <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <span>💡</span> Quick Tips
            </h3>
            <div className="space-y-3 text-xs text-gray-400 leading-relaxed">
              <p>📌 Select a leave type to see leave-specific fields</p>
              <p>📎 Attach medical certificates for sick leave</p>
              <p>📅 Sick leave can be applied retroactively</p>
              <p>⚡ Approvers are notified by email instantly</p>
              <p>⏰ Requests auto-escalate after 24h without action</p>
            </div>
          </div>

          {/* Request Type Guide */}
          <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <span>📋</span> Request Types
            </h3>
            <div className="space-y-2">
              {Object.entries(typeConfig).map(([type, cfg]) => (
                <div key={type} className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-800 text-xs text-gray-400">
                  <span>{cfg.icon}</span> {type}
                </div>
              ))}
            </div>
          </div>

          {/* File size info */}
          {files.length > 0 && (
            <div className="bg-[#1e293b]/80 border border-gray-700/50 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                <span>📎</span> Attachments
              </h3>
              <p className="text-xs text-gray-400">{files.length} file(s) selected</p>
              <p className="text-xs text-gray-500 mt-1">
                Total: {(files.reduce((s, f) => s + f.size, 0) / 1024).toFixed(0)} KB
              </p>
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
}

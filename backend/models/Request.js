const mongoose = require("mongoose");

const ApprovalEntrySchema = new mongoose.Schema({
  level: { type: Number, required: true },
  approver: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: { type: String, enum: ["approved", "rejected"] },
  comment: { type: String, default: "" },
  date: { type: Date, default: Date.now }
}, { _id: false });

const RequestSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  requestType: {
    type: String,
    enum: ["Leave", "Expense", "Travel", "Access", "General"],
    default: "General"
  },
  priority: {
    type: String,
    enum: ["Low", "Medium", "High", "Critical"],
    default: "Medium"
  },
  // Leave-specific fields
  leaveType: {
    type: String,
    enum: ["Casual", "Sick", "Earned", "Unpaid", ""],
    default: ""
  },
  leaveDays: { type: Number, default: 0 },
  leaveStartDate: { type: Date },
  leaveEndDate: { type: Date },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  workflowId: { type: mongoose.Schema.Types.ObjectId, ref: "Workflow" },
  status: {
    type: String,
    enum: ["Pending", "In Review", "Approved", "Rejected"],
    default: "Pending"
  },
  currentLevel: { type: Number, default: 1 },
  totalLevels: { type: Number, default: 1 },
  approvals: [ApprovalEntrySchema],
  rejectionReason: { type: String, default: "" },
  salaryDeduction: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model("Request", RequestSchema);

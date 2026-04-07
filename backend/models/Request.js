const mongoose = require("mongoose");

const ApprovalEntrySchema = new mongoose.Schema({
  level: { type: Number, required: true },
  approver: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  action: { type: String, enum: ["approved", "rejected", "escalated"] },
  comment: { type: String, default: "" },
  date: { type: Date, default: Date.now }
}, { _id: false });

// Counter schema for auto-incrementing ticket numbers
const CounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

const Counter = mongoose.model("Counter", CounterSchema);

const RequestSchema = new mongoose.Schema({
  ticketNumber: { type: String, unique: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  requestType: {
    type: String,
    enum: ["Leave", "Expense", "Travel", "Access", "General", "Suggestion", "Complaint"],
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
  attachments: [{
    filename: String,
    originalName: String,
    path: String,
    size: Number,
    uploadedAt: { type: Date, default: Date.now }
  }],
  salaryDeduction: { type: Number, default: 0 }
}, { timestamps: true });

// Auto-generate ticket number before saving
RequestSchema.pre("save", async function () {
  if (this.isNew && !this.ticketNumber) {
    const counter = await Counter.findByIdAndUpdate(
      "ticketNumber",
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.ticketNumber = "TKT-" + String(counter.seq).padStart(5, "0");
  }
});

const Request = mongoose.model("Request", RequestSchema);

module.exports = Request;

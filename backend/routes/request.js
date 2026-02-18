const express = require("express");
const router = express.Router();
const Request = require("../models/Request");
const Workflow = require("../models/Workflow");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const auth = require("../middleware/auth");
const { emitToUser, emitActivity } = require("../socket");
const { detectRequestType } = require("../utils/aiDetector");

// AI DETECT ENDPOINT (for live frontend preview)
router.post("/ai-detect", auth, async (req, res) => {
  try {
    const { title, description } = req.body;
    const detection = detectRequestType(title || "", description || "");

    // If leave detected, get user's current balance
    let leaveBalance = null;
    if (detection.requestType === "Leave") {
      const user = await User.findById(req.user.id).select("leaveBalance");
      if (user) leaveBalance = user.leaveBalance;
    }

    // Find default leave workflow if leave type
    let suggestedWorkflow = null;
    if (detection.requestType === "Leave") {
      const wf = await Workflow.findOne({ name: "Leave Approval Workflow" });
      if (wf) suggestedWorkflow = { _id: wf._id, name: wf.name, steps: wf.steps.length };
    }

    res.json({ ...detection, leaveBalance, suggestedWorkflow });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE REQUEST
router.post("/", auth, async (req, res) => {
  try {
    const { title, description, priority, workflowId, leaveType, leaveDays, leaveStartDate, leaveEndDate } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required." });
    }

    // AI Detection
    const detection = detectRequestType(title, description || "");
    const finalPriority = priority || detection.priority;
    const finalRequestType = detection.requestType;
    const finalLeaveType = leaveType || detection.leaveType || "";

    // Determine workflow
    let finalWorkflowId = workflowId;
    if (!finalWorkflowId && finalRequestType === "Leave") {
      const defaultWf = await Workflow.findOne({ name: "Leave Approval Workflow" });
      if (defaultWf) finalWorkflowId = defaultWf._id;
    }

    let totalLevels = 1;
    if (finalWorkflowId) {
      const workflow = await Workflow.findById(finalWorkflowId);
      if (workflow) {
        totalLevels = workflow.steps.length;
      }
    }

    // Validate leave balance
    if (finalRequestType === "Leave" && finalLeaveType && leaveDays > 0) {
      const user = await User.findById(req.user.id);
      const balanceKey = finalLeaveType.toLowerCase();
      if (user.leaveBalance && user.leaveBalance[balanceKey] !== undefined) {
        if (leaveDays > user.leaveBalance[balanceKey] && balanceKey !== "unpaid") {
          // Allow but mark what will be unpaid
          const available = user.leaveBalance[balanceKey];
          if (available <= 0 && balanceKey !== "unpaid") {
            // All days will be unpaid — warn but still allow
          }
        }
      }
    }

    const r = new Request({
      title,
      description: description || "",
      requestType: finalRequestType,
      priority: finalPriority,
      leaveType: finalRequestType === "Leave" ? finalLeaveType : "",
      leaveDays: finalRequestType === "Leave" ? (leaveDays || 0) : 0,
      leaveStartDate: finalRequestType === "Leave" ? leaveStartDate : undefined,
      leaveEndDate: finalRequestType === "Leave" ? leaveEndDate : undefined,
      userId: req.user.id,
      workflowId: finalWorkflowId || undefined,
      status: "Pending",
      currentLevel: 1,
      totalLevels
    });

    await r.save();

    await AuditLog.log({
      action: "REQUEST_CREATE",
      performedBy: req.user.id,
      targetType: "Request",
      targetId: r._id,
      details: `${finalRequestType} request "${title}" created` +
        (finalRequestType === "Leave" ? ` — ${finalLeaveType} leave, ${leaveDays} day(s)` : "")
    });

    // Socket.IO
    const io = req.app.get("io");
    if (io) {
      io.emit("request:new", {
        _id: r._id,
        title: r.title,
        priority: r.priority,
        status: r.status,
        requestType: r.requestType,
        leaveType: r.leaveType,
        leaveDays: r.leaveDays,
        userId: { _id: req.user.id, name: req.user.name },
        currentLevel: r.currentLevel,
        totalLevels: r.totalLevels,
        createdAt: r.createdAt
      });
      emitActivity(io, {
        action: "REQUEST_CREATE",
        performedBy: { name: req.user.name },
        details: `created ${finalRequestType.toLowerCase()} request "${title}"`,
        createdAt: new Date()
      });
    }

    res.json(r);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET ALL REQUESTS (role-filtered)
router.get("/", auth, async (req, res) => {
  try {
    let query = {};

    if (req.user.role === "user") {
      query.userId = req.user.id;
    } else if (req.user.role === "approver") {
      query = {
        $or: [
          { status: { $in: ["Pending", "In Review"] } },
          { userId: req.user.id }
        ]
      };
    }

    const data = await Request.find(query)
      .populate("userId", "name email department designation leaveBalance")
      .populate("workflowId", "name")
      .sort({ createdAt: -1 });

    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET SINGLE REQUEST
router.get("/:id", auth, async (req, res) => {
  try {
    const r = await Request.findById(req.params.id)
      .populate("userId", "name email department designation leaveBalance salary")
      .populate("workflowId", "name steps")
      .populate("approvals.approver", "name email");

    if (!r) return res.status(404).json({ message: "Request not found." });
    res.json(r);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// APPROVE REQUEST
router.put("/:id/approve", auth, async (req, res) => {
  try {
    const r = await Request.findById(req.params.id);
    if (!r) return res.status(404).json({ message: "Request not found." });

    if (r.status === "Approved" || r.status === "Rejected") {
      return res.status(400).json({ message: "Request already finalized." });
    }

    r.approvals.push({
      level: r.currentLevel,
      approver: req.user.id,
      action: "approved",
      comment: req.body.comment || "",
      date: new Date()
    });

    if (r.currentLevel >= r.totalLevels) {
      r.status = "Approved";

      // === LEAVE BALANCE DEDUCTION ON FINAL APPROVAL ===
      if (r.requestType === "Leave" && r.leaveDays > 0) {
        const employee = await User.findById(r.userId);
        if (employee) {
          const balanceKey = r.leaveType?.toLowerCase() || "casual";
          const available = employee.leaveBalance?.[balanceKey] ?? 0;
          let paidDays = 0;
          let unpaidDays = 0;

          if (balanceKey === "unpaid") {
            unpaidDays = r.leaveDays;
          } else if (available >= r.leaveDays) {
            paidDays = r.leaveDays;
            employee.leaveBalance[balanceKey] = available - r.leaveDays;
          } else {
            paidDays = available;
            unpaidDays = r.leaveDays - available;
            employee.leaveBalance[balanceKey] = 0;
          }

          // Calculate salary deduction for unpaid days
          if (unpaidDays > 0) {
            const perDay = Math.round((employee.salary || 50000) / 22);
            r.salaryDeduction = unpaidDays * perDay;
          }

          employee.markModified('leaveBalance');
          await employee.save();
        }
      }
    } else {
      r.currentLevel += 1;
      r.status = "In Review";
    }

    await r.save();

    await AuditLog.log({
      action: "REQUEST_APPROVE",
      performedBy: req.user.id,
      targetType: "Request",
      targetId: r._id,
      details: `Approved at level ${r.approvals[r.approvals.length - 1].level}/${r.totalLevels}` +
        (r.requestType === "Leave" ? ` — ${r.leaveType} leave (${r.leaveDays} days)` : "")
    });

    // Socket.IO
    const io = req.app.get("io");
    if (io) {
      emitToUser(io, r.userId.toString(), "request:approved", {
        _id: r._id,
        title: r.title,
        status: r.status,
        approvedBy: req.user.name,
        level: r.approvals[r.approvals.length - 1].level,
        totalLevels: r.totalLevels,
        fullyApproved: r.status === "Approved"
      });
      io.emit("request:updated", { _id: r._id, status: r.status, currentLevel: r.currentLevel });
      emitActivity(io, {
        action: "REQUEST_APPROVE",
        performedBy: { name: req.user.name },
        details: `approved "${r.title}" (level ${r.approvals[r.approvals.length - 1].level}/${r.totalLevels})`,
        createdAt: new Date()
      });
    }

    res.json(r);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// REJECT REQUEST
router.put("/:id/reject", auth, async (req, res) => {
  try {
    const r = await Request.findById(req.params.id);
    if (!r) return res.status(404).json({ message: "Request not found." });

    if (r.status === "Approved" || r.status === "Rejected") {
      return res.status(400).json({ message: "Request already finalized." });
    }

    r.approvals.push({
      level: r.currentLevel,
      approver: req.user.id,
      action: "rejected",
      comment: req.body.comment || "",
      date: new Date()
    });

    r.status = "Rejected";
    r.rejectionReason = req.body.comment || "Rejected by approver";

    await r.save();

    await AuditLog.log({
      action: "REQUEST_REJECT",
      performedBy: req.user.id,
      targetType: "Request",
      targetId: r._id,
      details: `Rejected at level ${r.currentLevel}. Reason: ${r.rejectionReason}`
    });

    // Socket.IO
    const io = req.app.get("io");
    if (io) {
      emitToUser(io, r.userId.toString(), "request:rejected", {
        _id: r._id,
        title: r.title,
        status: r.status,
        rejectedBy: req.user.name,
        reason: r.rejectionReason
      });
      io.emit("request:updated", { _id: r._id, status: r.status });
      emitActivity(io, {
        action: "REQUEST_REJECT",
        performedBy: { name: req.user.name },
        details: `rejected "${r.title}"`,
        createdAt: new Date()
      });
    }

    res.json(r);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

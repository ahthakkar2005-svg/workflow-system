const express = require("express");
const router = express.Router();
const Request = require("../models/Request");
const Workflow = require("../models/Workflow");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const auth = require("../middleware/auth");
const { emitToUser, emitActivity } = require("../socket");
const { detectRequestType } = require("../utils/aiDetector");
const { notifyApproverNewRequest, notifyUserRequestStatus } = require("../utils/notifier");
const { sendWebhookNotification } = require("../utils/webhook");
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
        ticketNumber: r.ticketNumber,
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

    // Email notify all approvers
    try {
      const requester = await User.findById(req.user.id).select("name email");
      const approvers = await User.find({ role: { $in: ["approver", "admin"] } }).select("name email");
      for (const approver of approvers) {
        notifyApproverNewRequest({
          approverEmail: approver.email,
          approverName: approver.name,
          approverId: approver._id.toString(),
          requesterName: requester?.name || req.user.name,
          requesterEmail: requester?.email || "",
          ticketNumber: r.ticketNumber,
          title: r.title,
          requestType: finalRequestType,
          leaveType: finalLeaveType,
          leaveDays: leaveDays || 0,
          requestId: r._id.toString()
        });
      }
    } catch (emailErr) {
      console.error("Email notification error:", emailErr.message);
    }

    // Fire webhook (non-blocking so user doesn't wait)
    sendWebhookNotification(r).catch(e => console.error("Webhook dispatcher error:", e));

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

// ====== EMAIL ACTION — Approve/Reject directly from email ======
const jwt = require("jsonwebtoken");

// Helper to generate email action token
function generateEmailActionToken(requestId, approverId, action) {
  return jwt.sign(
    { requestId, approverId, action },
    process.env.JWT_SECRET || "secret",
    { expiresIn: "48h" }
  );
}

// Render styled HTML result page for email actions
function renderEmailResultPage(emoji, title, message, color) {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title} — WorkflowPro</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
  .card { background: #1e293b; border: 1px solid #334155; border-radius: 20px; padding: 48px; text-align: center; max-width: 440px; width: 90%; box-shadow: 0 25px 50px rgba(0,0,0,0.4); }
  .emoji { font-size: 56px; margin-bottom: 16px; }
  h1 { color: ${color}; font-size: 24px; margin-bottom: 12px; }
  p { color: #94a3b8; font-size: 14px; line-height: 1.6; margin-bottom: 24px; }
  .btn { display: inline-block; background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: white; padding: 12px 28px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 14px; transition: all 0.3s; }
  .btn:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(59,130,246,0.3); }
  .footer { color: #475569; font-size: 11px; margin-top: 20px; }
</style></head>
<body><div class="card">
  <div class="emoji">${emoji}</div>
  <h1>${title}</h1>
  <p>${message}</p>
  <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/approvals" class="btn">Open WorkflowPro →</a>
  <p class="footer">WorkflowPro Automation System</p>
</div></body></html>`;
}

// GET endpoint for email action buttons
router.get("/email-action", async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.send(renderEmailResultPage("❌", "Missing Token", "No action token provided.", "#ef4444"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    const { requestId, approverId, action } = decoded;

    const r = await Request.findById(requestId);
    if (!r) {
      return res.send(renderEmailResultPage("❌", "Not Found", "This request no longer exists.", "#ef4444"));
    }

    if (r.status === "Approved" || r.status === "Rejected") {
      return res.send(renderEmailResultPage("ℹ️", "Already Processed", `This request was already ${r.status.toLowerCase()}.`, "#3b82f6"));
    }

    const approver = await User.findById(approverId).select("name email");
    if (!approver) {
      return res.send(renderEmailResultPage("❌", "Invalid Approver", "Approver account not found.", "#ef4444"));
    }

    if (action === "approve") {
      r.approvals.push({
        level: r.currentLevel,
        approver: approverId,
        action: "approved",
        comment: "Approved via email",
        date: new Date()
      });

      if (r.currentLevel >= r.totalLevels) {
        r.status = "Approved";

        if (r.requestType === "Leave" && r.leaveDays > 0) {
          const employee = await User.findById(r.userId);
          if (employee) {
            const balanceKey = r.leaveType?.toLowerCase() || "casual";
            const available = employee.leaveBalance?.[balanceKey] ?? 0;
            let unpaidDays = 0;

            if (balanceKey === "unpaid") {
              unpaidDays = r.leaveDays;
            } else if (available >= r.leaveDays) {
              employee.leaveBalance[balanceKey] = available - r.leaveDays;
            } else {
              unpaidDays = r.leaveDays - available;
              employee.leaveBalance[balanceKey] = 0;
            }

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
        performedBy: approverId,
        targetType: "Request",
        targetId: r._id,
        details: `Approved via email by ${approver.name} at level ${r.approvals[r.approvals.length - 1].level}/${r.totalLevels}`
      });

      const io = req.app.get("io");
      if (io) {
        emitToUser(io, r.userId.toString(), "request:approved", {
          _id: r._id, title: r.title, status: r.status,
          approvedBy: approver.name, fullyApproved: r.status === "Approved"
        });
      }

      if (r.status === "Approved") {
        const requestUser = await User.findById(r.userId).select("name email");
        if (requestUser) {
          const { notifyUserRequestStatus } = require("../utils/notifier");
          notifyUserRequestStatus({
            userEmail: requestUser.email, userName: requestUser.name,
            ticketNumber: r.ticketNumber, title: r.title, status: "Approved",
            comment: "Approved via email",
            actionByName: approver.name, actionByEmail: approver.email
          });
        }
      }

      return res.send(renderEmailResultPage("✅", "Request Approved!",
        `You approved "${r.title}" (${r.ticketNumber}).${r.status === "Approved" ? " The request is now fully approved." : ` Moved to level ${r.currentLevel}.`}`,
        "#22c55e"));

    } else if (action === "reject") {
      r.status = "Rejected";
      r.rejectionReason = "Rejected via email";
      r.approvals.push({
        level: r.currentLevel,
        approver: approverId,
        action: "rejected",
        comment: "Rejected via email",
        date: new Date()
      });

      await r.save();

      await AuditLog.log({
        action: "REQUEST_REJECT",
        performedBy: approverId,
        targetType: "Request",
        targetId: r._id,
        details: `Rejected via email by ${approver.name}`
      });

      const io = req.app.get("io");
      if (io) {
        emitToUser(io, r.userId.toString(), "request:rejected", {
          _id: r._id, title: r.title, status: "Rejected",
          rejectedBy: approver.name, reason: "Rejected via email"
        });
      }

      const requestUser = await User.findById(r.userId).select("name email");
      if (requestUser) {
        const { notifyUserRequestStatus } = require("../utils/notifier");
        notifyUserRequestStatus({
          userEmail: requestUser.email, userName: requestUser.name,
          ticketNumber: r.ticketNumber, title: r.title, status: "Rejected",
          comment: "Rejected via email",
          actionByName: approver.name, actionByEmail: approver.email
        });
      }

      return res.send(renderEmailResultPage("❌", "Request Rejected",
        `You rejected "${r.title}" (${r.ticketNumber}).`,
        "#ef4444"));
    } else {
      return res.send(renderEmailResultPage("❌", "Invalid Action", "Unknown action specified.", "#ef4444"));
    }
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.send(renderEmailResultPage("⏰", "Link Expired", "This action link has expired (48h). Please log in to WorkflowPro to take action.", "#f59e0b"));
    }
    return res.send(renderEmailResultPage("❌", "Error", err.message, "#ef4444"));
  }
});

router.generateEmailActionToken = generateEmailActionToken;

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

    // Email notify user on approval
    if (r.status === "Approved") {
      try {
        const requestUser = await User.findById(r.userId).select("name email");
        const adminUser = await User.findById(req.user.id).select("name email");
        if (requestUser) {
          notifyUserRequestStatus({
            userEmail: requestUser.email,
            userName: requestUser.name,
            ticketNumber: r.ticketNumber,
            title: r.title,
            status: "Approved",
            comment: req.body.comment || "",
            actionByName: adminUser?.name || req.user.name,
            actionByEmail: adminUser?.email || ""
          });
        }
      } catch (emailErr) {
        console.error("Email notification error:", emailErr.message);
      }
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

    // Email notify user on rejection
    try {
      const requestUser = await User.findById(r.userId).select("name email");
      const adminUser = await User.findById(req.user.id).select("name email");
      if (requestUser) {
        notifyUserRequestStatus({
          userEmail: requestUser.email,
          userName: requestUser.name,
          ticketNumber: r.ticketNumber,
          title: r.title,
          status: "Rejected",
          comment: r.rejectionReason,
          actionByName: adminUser?.name || req.user.name,
          actionByEmail: adminUser?.email || ""
        });
      }
    } catch (emailErr) {
      console.error("Email notification error:", emailErr.message);
    }

    res.json(r);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// UPLOAD ATTACHMENTS to a request
const upload = require("../middleware/upload");
router.post("/:id/upload", auth, upload.array("files", 5), async (req, res) => {
  try {
    const r = await Request.findById(req.params.id);
    if (!r) return res.status(404).json({ message: "Request not found." });

    // Only owner can upload
    if (r.userId.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    const newAttachments = (req.files || []).map(f => ({
      filename: f.filename,
      originalName: f.originalname,
      path: `/uploads/${f.filename}`,
      size: f.size,
      uploadedAt: new Date()
    }));

    r.attachments = [...(r.attachments || []), ...newAttachments];
    await r.save();

    res.json({ message: `${newAttachments.length} file(s) uploaded`, attachments: r.attachments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

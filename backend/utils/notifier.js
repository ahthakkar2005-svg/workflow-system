const nodemailer = require("nodemailer");
const jwt = require("jsonwebtoken");

// Create reusable transporter
let transporter = null;

function getTransporter() {
  if (!transporter) {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;

    if (!user || !pass || user === "your_email@gmail.com") {
      console.log("⚠️  EMAIL_USER or EMAIL_PASS not set in .env — email notifications disabled");
      return null;
    }

    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass }
    });
  }
  return transporter;
}

// Generate signed action token for email buttons 
function generateActionToken(requestId, approverId, action) {
  return jwt.sign(
    { requestId, approverId, action },
    process.env.JWT_SECRET || "secret",
    { expiresIn: "48h" }
  );
}

// Build action URL
function getActionUrl(requestId, approverId, action) {
  const token = generateActionToken(requestId, approverId, action);
  const baseUrl = process.env.BACKEND_URL || "http://localhost:5000";
  return `${baseUrl}/api/request/email-action?token=${encodeURIComponent(token)}`;
}

// Send email to approver when new request is submitted
async function notifyApproverNewRequest({ approverEmail, approverName, approverId, requesterName, requesterEmail, ticketNumber, title, requestType, leaveType, leaveDays, requestId }) {
  const t = getTransporter();
  if (!t) return;

  // Generate action URLs
  const approveUrl = requestId && approverId ? getActionUrl(requestId, approverId, "approve") : "";
  const rejectUrl = requestId && approverId ? getActionUrl(requestId, approverId, "reject") : "";

  const actionButtons = approveUrl ? `
          <div style="text-align: center; margin: 20px 0;">
            <p style="color: #64748b; font-size: 11px; margin-bottom: 12px;">Quick Actions — respond directly from your inbox:</p>
            <a href="${approveUrl}" style="display: inline-block; background: linear-gradient(135deg, #22c55e, #16a34a); color: white; padding: 12px 28px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; margin: 0 6px; letter-spacing: 0.3px;">✅ Approve</a>
            <a href="${rejectUrl}" style="display: inline-block; background: linear-gradient(135deg, #ef4444, #dc2626); color: white; padding: 12px 28px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 14px; margin: 0 6px; letter-spacing: 0.3px;">❌ Reject</a>
          </div>
          <p style="color: #475569; font-size: 10px; text-align: center; margin-top: 4px;">⏰ Links expire in 48 hours</p>
    ` : "";

  try {
    await t.sendMail({
      from: `"${requesterName} via WorkflowPro" <${process.env.EMAIL_USER}>`,
      replyTo: requesterEmail || process.env.EMAIL_USER,
      to: approverEmail,
      subject: `[${ticketNumber}] New ${requestType} Request — ${title}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; background: #1e293b; color: #e2e8f0; padding: 30px; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <span style="font-size: 28px;">📋</span>
            <h2 style="color: #60a5fa; margin: 8px 0 4px;">New Request Awaiting Approval</h2>
            <p style="color: #94a3b8; font-size: 13px; margin: 0;">WorkflowPro Notification</p>
          </div>
          <div style="background: #0f172a; padding: 20px; border-radius: 12px; margin-bottom: 16px;">
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Ticket:</strong> <span style="color: #38bdf8; font-family: monospace;">${ticketNumber}</span></p>
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">From:</strong> ${requesterName}${requesterEmail ? ` (${requesterEmail})` : ""}</p>
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Title:</strong> ${title}</p>
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Type:</strong> ${requestType}</p>
            ${requestType === "Leave" ? `
              <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Leave Type:</strong> ${leaveType}</p>
              <p style="margin: 0;"><strong style="color: #60a5fa;">Days:</strong> ${leaveDays}</p>
            ` : ""}
          </div>
          ${actionButtons}
          <p style="color: #94a3b8; font-size: 12px; text-align: center; margin-top: 16px;">
            Hi ${approverName}, please review this request on <strong>WorkflowPro</strong>.
          </p>
        </div>
      `
    });
    console.log(`📧 Email sent to approver: ${approverEmail} for ${ticketNumber} (from ${requesterName})`);
  } catch (err) {
    console.error("Email send error (approver):", err.message);
  }
}

// Send email to user when request is approved/rejected
async function notifyUserRequestStatus({ userEmail, userName, ticketNumber, title, status, comment, actionByName, actionByEmail }) {
  const t = getTransporter();
  if (!t) return;

  const isApproved = status === "Approved";
  const emoji = isApproved ? "✅" : "❌";
  const color = isApproved ? "#22c55e" : "#ef4444";
  const statusLabel = isApproved ? "Approved" : "Rejected";
  const actionVerb = isApproved ? "approved" : "rejected";

  try {
    await t.sendMail({
      from: `"${actionByName || "WorkflowPro"} via WorkflowPro" <${process.env.EMAIL_USER}>`,
      replyTo: actionByEmail || process.env.EMAIL_USER,
      to: userEmail,
      subject: `${emoji} [${ticketNumber}] Your request has been ${statusLabel} by ${actionByName || "an admin"}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; background: #1e293b; color: #e2e8f0; padding: 30px; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 20px;">
            <span style="font-size: 40px;">${emoji}</span>
            <h2 style="color: ${color}; margin: 8px 0 4px;">Request ${statusLabel}</h2>
            <p style="color: #94a3b8; font-size: 13px; margin: 0;">WorkflowPro Notification</p>
          </div>
          <div style="background: #0f172a; padding: 20px; border-radius: 12px; margin-bottom: 16px;">
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Ticket:</strong> <span style="color: #38bdf8; font-family: monospace;">${ticketNumber}</span></p>
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Title:</strong> ${title}</p>
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">Status:</strong> <span style="color: ${color}; font-weight: bold;">${statusLabel}</span></p>
            <p style="margin: 0 0 8px;"><strong style="color: #60a5fa;">${statusLabel} By:</strong> ${actionByName || "System"}${actionByEmail ? ` (${actionByEmail})` : ""}</p>
            ${comment ? `<p style="margin: 0;"><strong style="color: #60a5fa;">Comment:</strong> <em>${comment}</em></p>` : ""}
          </div>
          <div style="text-align: center; margin: 16px 0;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/my-requests" style="display: inline-block; background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: white; padding: 12px 28px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 14px;">View Details →</a>
          </div>
          <p style="color: #94a3b8; font-size: 12px; text-align: center;">
            Hi ${userName}, your request has been ${actionVerb} by <strong>${actionByName || "an admin"}</strong>.
          </p>
        </div>
      `
    });
    console.log(`📧 Email sent to user: ${userEmail} — ${ticketNumber} ${statusLabel} by ${actionByName}`);
  } catch (err) {
    console.error("Email send error (user):", err.message);
  }
}

module.exports = { notifyApproverNewRequest, notifyUserRequestStatus };

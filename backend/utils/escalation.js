const cron = require("node-cron");
const Request = require("../models/Request");
const User = require("../models/User");
const { notifyApproverNewRequest } = require("../utils/notifier");

function startEscalationCron() {
    // Run every hour
    cron.schedule("0 * * * *", async () => {
        try {
            const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

            // Find requests that are Pending/In Review and were last updated > 24h ago
            const staleRequests = await Request.find({
                status: { $in: ["Pending", "In Review"] },
                updatedAt: { $lt: twentyFourHoursAgo }
            }).populate("userId", "name email");

            if (staleRequests.length === 0) return;

            console.log(`⏰ Auto-escalation: Found ${staleRequests.length} stale request(s)`);

            // Get all admins for escalation
            const admins = await User.find({ role: "admin" }).select("name email");

            for (const req of staleRequests) {
                // If it can be escalated (not at max level yet)
                if (req.currentLevel < req.totalLevels) {
                    req.currentLevel += 1;
                    req.status = "In Review";
                    req.approvals.push({
                        level: req.currentLevel - 1,
                        approver: null,
                        action: "escalated",
                        comment: "Auto-escalated after 24 hours of inactivity",
                        date: new Date()
                    });
                    await req.save();
                    console.log(`  ↗️ Escalated ${req.ticketNumber} to level ${req.currentLevel}`);
                }

                // Notify admins about stale requests
                for (const admin of admins) {
                    notifyApproverNewRequest({
                        approverEmail: admin.email,
                        approverName: admin.name,
                        requesterName: req.userId?.name || "Unknown",
                        ticketNumber: req.ticketNumber,
                        title: `[ESCALATED] ${req.title}`,
                        requestType: req.requestType || "General",
                        leaveType: req.leaveType,
                        leaveDays: req.leaveDays || 0
                    });
                }
            }
        } catch (err) {
            console.error("Auto-escalation error:", err.message);
        }
    });

    console.log("⏰ Auto-escalation cron started (runs every hour)");
}

module.exports = startEscalationCron;

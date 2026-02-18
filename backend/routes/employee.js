const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Request = require("../models/Request");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

// SEARCH EMPLOYEES (approver + admin)
router.get("/search", auth, roleCheck("approver", "admin"), async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.trim().length < 1) {
            const users = await User.find().select("-password").sort({ name: 1 }).limit(20);
            return res.json(users);
        }

        const regex = new RegExp(q.trim(), "i");
        const users = await User.find({
            $or: [
                { name: regex },
                { email: regex },
                { department: regex },
                { designation: regex }
            ]
        }).select("-password").sort({ name: 1 }).limit(20);

        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET EMPLOYEE LEAVE SUMMARY
router.get("/:id/leave-summary", auth, roleCheck("approver", "admin"), async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");
        if (!user) return res.status(404).json({ message: "Employee not found." });

        // Get all leave requests by this user
        const leaveRequests = await Request.find({
            userId: req.params.id,
            requestType: "Leave"
        }).sort({ createdAt: -1 }).limit(50);

        // Calculate used leaves
        const approvedLeaves = leaveRequests.filter(r => r.status === "Approved");
        const usedLeaves = {
            casual: 0, sick: 0, earned: 0, unpaid: 0, total: 0
        };

        approvedLeaves.forEach(r => {
            const key = r.leaveType?.toLowerCase() || "casual";
            if (usedLeaves.hasOwnProperty(key)) {
                usedLeaves[key] += r.leaveDays || 0;
            }
            usedLeaves.total += r.leaveDays || 0;
        });

        const pendingLeaves = leaveRequests.filter(r => r.status === "Pending" || r.status === "In Review");
        const pendingDays = pendingLeaves.reduce((sum, r) => sum + (r.leaveDays || 0), 0);

        res.json({
            employee: user,
            leaveBalance: user.leaveBalance,
            usedLeaves,
            pendingDays,
            totalAllotted: {
                casual: 12,
                sick: 10,
                earned: 15,
                total: 37
            },
            leaveHistory: leaveRequests
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET EMPLOYEE SALARY INFO
router.get("/:id/salary", auth, roleCheck("approver", "admin"), async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");
        if (!user) return res.status(404).json({ message: "Employee not found." });

        const monthlySalary = user.salary || 50000;
        const workingDaysInMonth = 22;
        const perDaySalary = Math.round(monthlySalary / workingDaysInMonth);

        // Get this month's approved unpaid leave requests
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const unpaidLeaves = await Request.find({
            userId: req.params.id,
            requestType: "Leave",
            status: "Approved",
            $or: [
                { leaveType: "Unpaid" },
                { salaryDeduction: { $gt: 0 } }
            ],
            leaveStartDate: { $gte: monthStart, $lte: monthEnd }
        });

        const totalUnpaidDays = unpaidLeaves.reduce((sum, r) => sum + (r.leaveDays || 0), 0);
        const totalDeduction = totalUnpaidDays * perDaySalary;
        const netSalary = monthlySalary - totalDeduction;

        res.json({
            employee: user.name,
            monthlySalary,
            perDaySalary,
            workingDaysInMonth,
            unpaidLeaveDays: totalUnpaidDays,
            totalDeduction,
            netSalary,
            month: now.toLocaleString("default", { month: "long", year: "numeric" })
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET ALL EMPLOYEES WITH LEAVE STATS (for directory)
router.get("/", auth, roleCheck("approver", "admin"), async (req, res) => {
    try {
        const users = await User.find().select("-password").sort({ name: 1 });

        // Batch query: get leave counts for all users
        const leaveAgg = await Request.aggregate([
            { $match: { requestType: "Leave", status: "Approved" } },
            { $group: { _id: "$userId", totalDays: { $sum: "$leaveDays" }, count: { $sum: 1 } } }
        ]);

        const leaveMap = {};
        leaveAgg.forEach(a => { leaveMap[a._id.toString()] = { totalDays: a.totalDays, count: a.count }; });

        const result = users.map(u => ({
            ...u.toObject(),
            leavesUsed: leaveMap[u._id.toString()]?.totalDays || 0,
            leaveCount: leaveMap[u._id.toString()]?.count || 0
        }));

        res.json(result);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

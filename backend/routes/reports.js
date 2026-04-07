const express = require("express");
const router = express.Router();
const PDFDocument = require("pdfkit");
const Request = require("../models/Request");
const User = require("../models/User");
const auth = require("../middleware/auth");

// Generate leave report PDF for an employee
router.get("/leave-report/:userId", auth, async (req, res) => {
    try {
        if (req.user.role !== "admin" && req.user.role !== "approver") {
            return res.status(403).json({ message: "Not authorized" });
        }

        const user = await User.findById(req.params.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const leaveRequests = await Request.find({
            userId: req.params.userId,
            requestType: "Leave",
            status: "Approved"
        }).sort({ createdAt: -1 });

        // Create PDF
        const doc = new PDFDocument({ size: "A4", margin: 50 });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=leave_report_${user.name.replace(/\s/g, "_")}.pdf`);
        doc.pipe(res);

        // Header
        doc.fontSize(22).fillColor("#1e40af").text("WorkflowPro", { align: "center" });
        doc.fontSize(10).fillColor("#6b7280").text("Leave Management Report", { align: "center" });
        doc.moveDown(0.5);

        // Line separator
        doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#d1d5db");
        doc.moveDown(0.5);

        // Employee details
        doc.fontSize(14).fillColor("#111827").text("Employee Details");
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor("#374151");
        doc.text(`Name: ${user.name}`);
        doc.text(`Email: ${user.email}`);
        doc.text(`Department: ${user.department || "General"}`);
        doc.text(`Designation: ${user.designation || "Employee"}`);
        doc.text(`Report Generated: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}`);
        doc.moveDown();

        // Leave Balance
        doc.fontSize(14).fillColor("#111827").text("Leave Balance Summary");
        doc.moveDown(0.3);

        const balance = user.leaveBalance || {};
        const leaveTypes = [
            { key: "casual", label: "Casual Leave", max: 12 },
            { key: "sick", label: "Sick Leave", max: 10 },
            { key: "earned", label: "Earned Leave", max: 15 },
        ];

        // Table header
        const tableTop = doc.y;
        doc.fontSize(9).fillColor("#ffffff");
        doc.rect(50, tableTop, 495, 20).fill("#1e40af");
        doc.fillColor("#ffffff");
        doc.text("Leave Type", 60, tableTop + 5, { width: 120 });
        doc.text("Total", 190, tableTop + 5, { width: 80, align: "center" });
        doc.text("Used", 270, tableTop + 5, { width: 80, align: "center" });
        doc.text("Remaining", 350, tableTop + 5, { width: 80, align: "center" });
        doc.text("Status", 430, tableTop + 5, { width: 100, align: "center" });

        let yPos = tableTop + 22;
        leaveTypes.forEach((lt, i) => {
            const bal = balance[lt.key] ?? lt.max;
            const used = lt.max - bal;
            const bgColor = i % 2 === 0 ? "#f3f4f6" : "#ffffff";

            doc.rect(50, yPos, 495, 18).fill(bgColor);
            doc.fillColor("#374151").fontSize(9);
            doc.text(lt.label, 60, yPos + 4, { width: 120 });
            doc.text(String(lt.max), 190, yPos + 4, { width: 80, align: "center" });
            doc.text(String(used), 270, yPos + 4, { width: 80, align: "center" });
            doc.text(String(bal), 350, yPos + 4, { width: 80, align: "center" });
            doc.fillColor(bal <= 2 ? "#dc2626" : "#16a34a");
            doc.text(bal <= 2 ? "Low" : "Available", 430, yPos + 4, { width: 100, align: "center" });
            yPos += 18;
        });

        // Total row
        const totalUsed = leaveTypes.reduce((sum, lt) => sum + (lt.max - (balance[lt.key] ?? lt.max)), 0);
        const totalBal = leaveTypes.reduce((sum, lt) => sum + (balance[lt.key] ?? lt.max), 0);
        doc.rect(50, yPos, 495, 20).fill("#e5e7eb");
        doc.fillColor("#111827").fontSize(9).font("Helvetica-Bold");
        doc.text("TOTAL", 60, yPos + 5, { width: 120 });
        doc.text("37", 190, yPos + 5, { width: 80, align: "center" });
        doc.text(String(totalUsed), 270, yPos + 5, { width: 80, align: "center" });
        doc.text(String(totalBal), 350, yPos + 5, { width: 80, align: "center" });
        doc.font("Helvetica");

        doc.y = yPos + 30;
        doc.moveDown();

        // Leave History
        if (leaveRequests.length > 0) {
            doc.fontSize(14).fillColor("#111827").text("Approved Leave History");
            doc.moveDown(0.3);

            const histTop = doc.y;
            doc.fontSize(8).fillColor("#ffffff");
            doc.rect(50, histTop, 495, 18).fill("#1e40af");
            doc.text("Ticket", 55, histTop + 4, { width: 70 });
            doc.text("Title", 130, histTop + 4, { width: 140 });
            doc.text("Type", 275, histTop + 4, { width: 60 });
            doc.text("Days", 340, histTop + 4, { width: 40, align: "center" });
            doc.text("From", 385, histTop + 4, { width: 75, align: "center" });
            doc.text("To", 465, histTop + 4, { width: 75, align: "center" });

            let hPos = histTop + 20;
            leaveRequests.slice(0, 20).forEach((lr, i) => {
                if (hPos > 750) {
                    doc.addPage();
                    hPos = 50;
                }
                const bg = i % 2 === 0 ? "#f9fafb" : "#ffffff";
                doc.rect(50, hPos, 495, 16).fill(bg);
                doc.fillColor("#374151").fontSize(8);
                doc.text(lr.ticketNumber || "—", 55, hPos + 3, { width: 70 });
                doc.text(lr.title?.substring(0, 30) || "—", 130, hPos + 3, { width: 140 });
                doc.text(lr.leaveType || "—", 275, hPos + 3, { width: 60 });
                doc.text(String(lr.leaveDays || 0), 340, hPos + 3, { width: 40, align: "center" });
                doc.text(lr.leaveStartDate ? new Date(lr.leaveStartDate).toLocaleDateString("en-IN") : "—", 385, hPos + 3, { width: 75, align: "center" });
                doc.text(lr.leaveEndDate ? new Date(lr.leaveEndDate).toLocaleDateString("en-IN") : "—", 465, hPos + 3, { width: 75, align: "center" });
                hPos += 16;
            });
        }

        // Footer
        doc.moveDown(2);
        doc.fontSize(8).fillColor("#9ca3af").text("This is a system-generated report from WorkflowPro.", { align: "center" });

        doc.end();
    } catch (err) {
        console.error("PDF generation error:", err);
        res.status(500).json({ message: err.message });
    }
});

// Analytics data endpoint
router.get("/analytics", auth, async (req, res) => {
    try {
        if (req.user.role !== "admin" && req.user.role !== "approver") {
            return res.status(403).json({ message: "Not authorized" });
        }

        const allRequests = await Request.find({}).populate("userId", "name department");

        // Monthly breakdown
        const monthlyData = {};
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        months.forEach(m => { monthlyData[m] = { submitted: 0, approved: 0, rejected: 0, pending: 0 }; });

        allRequests.forEach(r => {
            const m = months[new Date(r.createdAt).getMonth()];
            if (m) {
                monthlyData[m].submitted++;
                if (r.status === "Approved") monthlyData[m].approved++;
                else if (r.status === "Rejected") monthlyData[m].rejected++;
                else monthlyData[m].pending++;
            }
        });

        // Status distribution
        const statusCounts = { Pending: 0, "In Review": 0, Approved: 0, Rejected: 0 };
        allRequests.forEach(r => { if (statusCounts[r.status] !== undefined) statusCounts[r.status]++; });

        // Leave type distribution
        const leaveTypeCounts = { Casual: 0, Sick: 0, Earned: 0, Unpaid: 0 };
        allRequests.filter(r => r.requestType === "Leave" && r.status === "Approved").forEach(r => {
            if (leaveTypeCounts[r.leaveType] !== undefined) leaveTypeCounts[r.leaveType] += (r.leaveDays || 0);
        });

        // Department stats
        const deptStats = {};
        allRequests.forEach(r => {
            const dept = r.userId?.department || "General";
            if (!deptStats[dept]) deptStats[dept] = { total: 0, approved: 0, rejected: 0, leaveDays: 0 };
            deptStats[dept].total++;
            if (r.status === "Approved") {
                deptStats[dept].approved++;
                if (r.requestType === "Leave") deptStats[dept].leaveDays += (r.leaveDays || 0);
            }
            if (r.status === "Rejected") deptStats[dept].rejected++;
        });

        // Average approval time (in hours)
        const approvalTimes = allRequests
            .filter(r => r.status === "Approved" && r.approvals?.length > 0)
            .map(r => {
                const lastApproval = r.approvals[r.approvals.length - 1];
                return (new Date(lastApproval.date) - new Date(r.createdAt)) / (1000 * 60 * 60);
            });
        const avgApprovalTime = approvalTimes.length > 0
            ? Math.round(approvalTimes.reduce((a, b) => a + b, 0) / approvalTimes.length)
            : 0;

        const totalRequests = allRequests.length;
        const approvalRate = totalRequests > 0
            ? Math.round((statusCounts.Approved / totalRequests) * 100)
            : 0;

        res.json({
            monthlyData: months.map(m => ({ name: m, ...monthlyData[m] })),
            statusCounts,
            leaveTypeCounts,
            deptStats,
            avgApprovalTime,
            approvalRate,
            totalRequests
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

const Workflow = require("../models/Workflow");
const User = require("../models/User");

async function seedDefaultWorkflow() {
    try {
        const exists = await Workflow.findOne({ name: "Leave Approval Workflow" });
        if (exists) {
            console.log("✅ Default Leave Approval Workflow already exists");
            return;
        }

        // Find an admin to set as creator, or use the first user
        let creator = await User.findOne({ role: "admin" });
        if (!creator) creator = await User.findOne();
        if (!creator) {
            console.log("⏳ No users yet — skipping seed workflow (will retry on next restart)");
            return;
        }

        await Workflow.create({
            name: "Leave Approval Workflow",
            description: "Default 2-level approval: Manager/Approver → Admin. Auto-selected for leave requests.",
            steps: [
                { level: 1, role: "approver", label: "Manager / Approver Review" },
                { level: 2, role: "admin", label: "Admin / HR Final Approval" }
            ],
            createdBy: creator._id
        });

        console.log("🌱 Default Leave Approval Workflow seeded successfully");
    } catch (err) {
        console.error("⚠️ Seed workflow error:", err.message);
    }
}

module.exports = seedDefaultWorkflow;

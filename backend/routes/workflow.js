const express = require("express");
const router = express.Router();
const Workflow = require("../models/Workflow");
const AuditLog = require("../models/AuditLog");
const auth = require("../middleware/auth");
const roleCheck = require("../middleware/roleCheck");

// CREATE WORKFLOW (admin or approver)
router.post("/", auth, roleCheck("admin", "approver"), async (req, res) => {
  try {
    const { name, description, steps } = req.body;

    if (!name || !steps || steps.length === 0) {
      return res.status(400).json({ message: "Name and at least one step are required." });
    }

    const workflow = new Workflow({
      name,
      description: description || "",
      steps,
      createdBy: req.user.id
    });

    await workflow.save();

    await AuditLog.log({
      action: "WORKFLOW_CREATE",
      performedBy: req.user.id,
      targetType: "Workflow",
      targetId: workflow._id,
      details: `Workflow "${name}" created with ${steps.length} steps`
    });

    res.json(workflow);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET ALL WORKFLOWS
router.get("/", auth, async (req, res) => {
  try {
    const workflows = await Workflow.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });
    res.json(workflows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET SINGLE WORKFLOW
router.get("/:id", auth, async (req, res) => {
  try {
    const workflow = await Workflow.findById(req.params.id)
      .populate("createdBy", "name email");
    if (!workflow) return res.status(404).json({ message: "Workflow not found." });
    res.json(workflow);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE WORKFLOW (admin only)
router.delete("/:id", auth, roleCheck("admin"), async (req, res) => {
  try {
    const workflow = await Workflow.findByIdAndDelete(req.params.id);
    if (!workflow) return res.status(404).json({ message: "Workflow not found." });

    await AuditLog.log({
      action: "WORKFLOW_DELETE",
      performedBy: req.user.id,
      targetType: "Workflow",
      targetId: req.params.id,
      details: `Workflow "${workflow.name}" deleted`
    });

    res.json({ message: "Workflow deleted." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

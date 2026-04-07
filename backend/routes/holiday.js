const express = require("express");
const router = express.Router();
const Holiday = require("../models/Holiday");
const auth = require("../middleware/auth");

// GET all holidays (optionally filter by year)
router.get("/", auth, async (req, res) => {
    try {
        const year = req.query.year || new Date().getFullYear();
        const holidays = await Holiday.find({ year: parseInt(year) }).sort({ date: 1 });
        res.json(holidays);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// ADD holiday (admin only)
router.post("/", auth, async (req, res) => {
    try {
        if (req.user.role !== "admin") return res.status(403).json({ message: "Admin only" });

        const { name, date, type } = req.body;
        const d = new Date(date);
        const holiday = new Holiday({
            name,
            date: d,
            type: type || "National",
            year: d.getFullYear(),
            createdBy: req.user.id
        });
        await holiday.save();
        res.status(201).json(holiday);
    } catch (err) {
        if (err.code === 11000) return res.status(400).json({ message: "Holiday already exists for this date" });
        res.status(500).json({ message: err.message });
    }
});

// DELETE holiday (admin only)
router.delete("/:id", auth, async (req, res) => {
    try {
        if (req.user.role !== "admin") return res.status(403).json({ message: "Admin only" });
        await Holiday.findByIdAndDelete(req.params.id);
        res.json({ message: "Holiday deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// SEED default holidays (admin only)
router.post("/seed", auth, async (req, res) => {
    try {
        if (req.user.role !== "admin") return res.status(403).json({ message: "Admin only" });

        const year = new Date().getFullYear();
        const defaults = [
            { name: "Republic Day", date: `${year}-01-26`, type: "National" },
            { name: "Holi", date: `${year}-03-14`, type: "National" },
            { name: "Good Friday", date: `${year}-03-29`, type: "National" },
            { name: "Independence Day", date: `${year}-08-15`, type: "National" },
            { name: "Gandhi Jayanti", date: `${year}-10-02`, type: "National" },
            { name: "Dussehra", date: `${year}-10-12`, type: "National" },
            { name: "Diwali", date: `${year}-11-01`, type: "National" },
            { name: "Christmas", date: `${year}-12-25`, type: "National" },
            { name: "New Year", date: `${year}-01-01`, type: "Company" },
        ];

        let added = 0;
        for (const h of defaults) {
            try {
                await Holiday.create({ ...h, date: new Date(h.date), year, createdBy: req.user.id });
                added++;
            } catch { /* skip duplicates */ }
        }

        res.json({ message: `Seeded ${added} holidays for ${year}` });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;

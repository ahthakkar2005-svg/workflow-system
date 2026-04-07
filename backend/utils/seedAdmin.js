const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function seedAdmin() {
    try {
        // Check if any admin exists
        const existingAdmin = await User.findOne({ role: "admin" });
        if (existingAdmin) {
            console.log(`✅ Admin already exists: ${existingAdmin.name} (${existingAdmin.email})`);
            return;
        }

        // Create default admin
        const hashed = await bcrypt.hash("admin123", 10);
        const admin = new User({
            name: "Admin",
            email: "admin@workflowpro.com",
            password: hashed,
            role: "admin",
            department: "Management",
            designation: "System Administrator"
        });

        await admin.save();
        console.log("🔑 Default admin created:");
        console.log("   Email:    admin@workflowpro.com");
        console.log("   Password: admin123");
        console.log("   ⚠️  Change the password after first login!");
    } catch (err) {
        console.error("Admin seed error:", err.message);
    }
}

module.exports = seedAdmin;

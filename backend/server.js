const express = require("express");
const http = require("http");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const { initSocket } = require("./socket");
const seedDefaultWorkflow = require("./utils/seedWorkflow");
const startEscalationCron = require("./utils/escalation");
const seedAdmin = require("./utils/seedAdmin");

dotenv.config();
connectDB().then(() => {
    // Seed default admin and workflow after DB connects
    setTimeout(() => {
        seedAdmin();
        seedDefaultWorkflow();
    }, 2000);
    // Start auto-escalation cron
    startEscalationCron();
});

const app = express();
const server = http.createServer(app);
const io = initSocket(server);

// Make io accessible in routes via req.app.get("io")
app.set("io", io);

app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => res.send("API is working"));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/request", require("./routes/request"));
app.use("/api/workflow", require("./routes/workflow"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/comment", require("./routes/comment"));
app.use("/api/activity", require("./routes/activity"));
app.use("/api/employee", require("./routes/employee"));
app.use("/api/holiday", require("./routes/holiday"));
app.use("/api/reports", require("./routes/reports"));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

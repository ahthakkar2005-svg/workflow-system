const express = require("express");
const http = require("http");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const { initSocket } = require("./socket");
const seedDefaultWorkflow = require("./utils/seedWorkflow");

dotenv.config();
connectDB().then(() => {
    // Seed default workflow after DB connects
    setTimeout(() => seedDefaultWorkflow(), 2000);
});

const app = express();
const server = http.createServer(app);
const io = initSocket(server);

// Make io accessible in routes via req.app.get("io")
app.set("io", io);

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("API is working"));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/request", require("./routes/request"));
app.use("/api/workflow", require("./routes/workflow"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/comment", require("./routes/comment"));
app.use("/api/activity", require("./routes/activity"));
app.use("/api/employee", require("./routes/employee"));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

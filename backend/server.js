
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const {
    startWarrantyEmailScheduler
} = require("./services/warrantyEmailScheduler");

const app = express();

// MIDDLEWARE
app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// DATABASE
const db = require("./config/db");

// ROUTE IMPORTS
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const warrantyRenewalRoutes = require("./routes/warrantyRenewalRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const serviceRoutes = require("./routes/serviceRoutes");

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/warranty-renewals", warrantyRenewalRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/services", serviceRoutes);

// HEALTH CHECK
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Vaultora API is running!",
        version: "1.0.0"
    });
});

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Vaultora backend is healthy."
    });
});

// INVALID ROUTE HANDLER
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});

// GLOBAL ERROR HANDLER
app.use((err, req, res, next) => {
    console.error("Server error:", err);

    res.status(500).json({
        success: false,
        message: "Internal server error."
    });
});

// START SERVER
const PORT = process.env.PORT || 5000;

async function startServer() {
    let connection;

    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing in the .env file.");
        }

        connection = await db.getConnection();
        console.log("MySQL connected successfully!");

        connection.release();
        connection = null;

        app.listen(PORT, () => {
            console.log("----------------------------------");
            console.log("       VAULTORA BACKEND");
            console.log("----------------------------------");
            console.log(`Server running on port ${PORT}`);
            console.log(`API: http://localhost:${PORT}/api`);
            console.log(`Health: http://localhost:${PORT}/api/health`);
            console.log("----------------------------------");

            // START WARRANTY EMAIL SCHEDULER
            startWarrantyEmailScheduler();
        });

    } catch (error) {
        if (connection) {
            connection.release();
        }

        console.error("Failed to start Vaultora:", error.message);
        process.exit(1);
    }
}

startServer();

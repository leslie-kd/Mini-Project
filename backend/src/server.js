const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/database");

// Import routes
const apiRoutes = require("./routes");

// Load environment variables
dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT) || 3000;

// Log environment variables for debugging
console.log("🔧 Environment variables:", {
  NODE_ENV: process.env.NODE_ENV,
  PORT: process.env.PORT,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  MONGODB_URI: process.env.MONGODB_URI ? "Set" : "Not set",
});

// Connect to MongoDB
connectDB();

// Enhanced CORS configuration
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
  : ["*"];

// Add Expo client URLs to CORS origins if not already included
const expoUrls = [
  "http://localhost:8081",
  "http://localhost:19000",
  "http://localhost:19006",
  "http://172.20.10.2:8081",
  "http://172.20.10.2:19000",
  "http://172.20.10.2:19006",
  "http://172.20.10.2:3000",
];

// Add any missing Expo URLs to CORS origins
expoUrls.forEach((url) => {
  if (!corsOrigins.includes(url) && !corsOrigins.includes("*")) {
    corsOrigins.push(url);
  }
});

console.log("🌐 CORS Origins:", corsOrigins);

// Middleware
app.use(
  cors({
    origin: corsOrigins.includes("*") ? "*" : corsOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enhanced health check route
app.get("/health", (req, res) => {
  const networkInterfaces = require("os").networkInterfaces();

  // Get all IP addresses
  const ipAddresses = Object.keys(networkInterfaces).reduce(
    (result, ifName) => {
      const addresses = networkInterfaces[ifName]
        .filter((iface) => !iface.internal && iface.family === "IPv4")
        .map((iface) => iface.address);
      return [...result, ...addresses];
    },
    []
  );

  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    server: {
      port: process.env.PORT || 3000,
      ipAddresses,
      corsOrigins: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
        : ["*"],
    },
    request: {
      ip: req.ip,
      originalUrl: req.originalUrl,
      headers: {
        host: req.headers.host,
        origin: req.headers.origin,
        referer: req.headers.referer,
      },
    },
  });
});

// API routes
app.use("/api", apiRoutes);

// Catch-all for undefined API routes
app.use("/api", (_req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong!",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    },
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `🚀 Server running on port ${PORT} in ${process.env.NODE_ENV} mode`
  );
  console.log(`📍 Server accessible at:`);
  console.log(`   - http://localhost:${PORT}`);
  console.log(`   - http://127.0.0.1:${PORT}`);
  console.log(`   - http://172.20.10.2:${PORT}`);
  console.log(`🏥 Health endpoints:`);
  console.log(`   - http://localhost:${PORT}/health`);
  console.log(`   - http://localhost:${PORT}/api/health`);
  console.log(`🌐 CORS configured for origins:`, corsOrigins);
});

module.exports = app;

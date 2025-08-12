/**
 * Backend Server Starter Script
 *
 * This script starts the backend server with proper environment variables.
 */

const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

// Load environment variables from .env file
const envPath = path.join(__dirname, "backend", ".env");
let envVars = {};

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const lines = envContent.split("\n");

  lines.forEach((line) => {
    if (!line || line.startsWith("#")) return;

    const [key, value] = line.split("=");
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  });

  console.log("✅ Loaded environment variables from backend/.env");
} else {
  console.error("❌ backend/.env file not found!");
  process.exit(1);
}

// Start the backend server
console.log("🚀 Starting backend server...");

const serverProcess = spawn("node", ["backend/src/server.js"], {
  env: { ...process.env, ...envVars },
  stdio: "inherit",
});

serverProcess.on("error", (error) => {
  console.error("❌ Failed to start backend server:", error.message);
  process.exit(1);
});

// Handle process termination
process.on("SIGINT", () => {
  console.log("Received SIGINT. Shutting down backend server...");
  serverProcess.kill("SIGINT");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("Received SIGTERM. Shutting down backend server...");
  serverProcess.kill("SIGTERM");
  process.exit(0);
});

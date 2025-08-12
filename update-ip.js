#!/usr/bin/env node

/**
 * Auto IP Update Script
 *
 * This script automatically detects your current IP address and updates
 * the EXPO_PUBLIC_BACKEND_URL in your .env file
 */

const fs = require("fs");
const { exec } = require("child_process");
const path = require("path");

// Colors for console output
const colors = {
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  blue: "\x1b[34m",
  reset: "\x1b[0m",
  bold: "\x1b[1m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Get the current machine's IP addresses
 */
function getCurrentIPs() {
  return new Promise((resolve, reject) => {
    // Use ifconfig on macOS/Linux to get network interfaces
    exec(
      'ifconfig | grep "inet " | grep -v 127.0.0.1',
      (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }

        const lines = stdout.split("\n").filter((line) => line.trim());
        const ips = lines
          .map((line) => {
            const match = line.match(/inet (\d+\.\d+\.\d+\.\d+)/);
            return match ? match[1] : null;
          })
          .filter((ip) => ip !== null);

        resolve(ips);
      }
    );
  });
}

/**
 * Test if a backend is running on the given IP
 */
async function testBackend(ip, port = 3000) {
  return new Promise((resolve) => {
    const http = require("http");

    const options = {
      hostname: ip,
      port: port,
      path: "/health",
      method: "GET",
      timeout: 2000,
    };

    const req = http.request(options, (res) => {
      resolve(res.statusCode === 200);
    });

    req.on("error", () => resolve(false));
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });

    req.end();
  });
}

/**
 * Update the frontend .env file with the new IP
 */
function updateFrontendEnvFile(newIP) {
  const envPath = path.join(__dirname, "pathfinding-map", ".env");

  if (!fs.existsSync(envPath)) {
    log("❌ Frontend .env file not found at pathfinding-map/.env", "red");
    return false;
  }

  try {
    let envContent = fs.readFileSync(envPath, "utf8");
    const newUrl = `http://${newIP}:3000`;

    // Update the EXPO_PUBLIC_BACKEND_URL line
    const updatedContent = envContent.replace(
      /EXPO_PUBLIC_BACKEND_URL=.*/,
      `EXPO_PUBLIC_BACKEND_URL=${newUrl}`
    );

    fs.writeFileSync(envPath, updatedContent);
    log(
      `✅ Updated frontend .env file with new backend URL: ${newUrl}`,
      "green"
    );
    return true;
  } catch (error) {
    log(`❌ Error updating frontend .env file: ${error.message}`, "red");
    return false;
  }
}

/**
 * Update the backend .env file with the new IP for CORS
 */
function updateBackendEnvFile(newIP) {
  const envPath = path.join(__dirname, "backend", ".env");

  if (!fs.existsSync(envPath)) {
    log("❌ Backend .env file not found at backend/.env", "red");
    return false;
  }

  try {
    let envContent = fs.readFileSync(envPath, "utf8");

    // Update CORS_ORIGIN with the new IP
    const corsOrigins = [
      "http://localhost:8081",
      "http://localhost:8082",
      "http://localhost:19006",
      `http://${newIP}:8081`,
      `http://${newIP}:8082`,
      `http://${newIP}:3000`,
      "http://localhost:3000",
    ].join(",");

    const updatedContent = envContent.replace(
      /CORS_ORIGIN=.*/,
      `CORS_ORIGIN=${corsOrigins}`
    );

    fs.writeFileSync(envPath, updatedContent);
    log(`✅ Updated backend CORS configuration for IP: ${newIP}`, "green");
    return true;
  } catch (error) {
    log(`❌ Error updating backend .env file: ${error.message}`, "red");
    return false;
  }
}

/**
 * Main function
 */
async function main() {
  log("🔍 Auto-detecting IP address for backend connection...", "blue");

  try {
    // Get current IPs
    const ips = await getCurrentIPs();
    log(
      `📡 Found ${ips.length} network interfaces: ${ips.join(", ")}`,
      "yellow"
    );

    if (ips.length === 0) {
      log("❌ No network interfaces found", "red");
      process.exit(1);
    }

    // Test each IP to see if backend is running
    log("🔍 Testing which IP has the backend running...", "blue");

    let workingIP = null;
    for (const ip of ips) {
      log(`   Testing ${ip}:3000...`);
      const isWorking = await testBackend(ip);
      if (isWorking) {
        workingIP = ip;
        log(`   ✅ Backend found at ${ip}:3000`, "green");
        break;
      } else {
        log(`   ❌ No backend at ${ip}:3000`);
      }
    }

    if (!workingIP) {
      // If no backend is running, use the first available IP
      workingIP = ips[0];
      log(
        `⚠️ No running backend found, using first available IP: ${workingIP}`,
        "yellow"
      );
      log(
        "💡 Make sure to start your backend server with: node start-backend-fixed.js",
        "blue"
      );
    }

    // Update both frontend and backend .env files
    const frontendSuccess = updateFrontendEnvFile(workingIP);
    const backendSuccess = updateBackendEnvFile(workingIP);

    if (frontendSuccess && backendSuccess) {
      log(
        "🎯 IP address updated successfully in both frontend and backend!",
        "green"
      );
      log(
        `📱 Your frontend will now connect to: http://${workingIP}:3000`,
        "bold"
      );
      log("🚀 You can now start your Expo app with: ./start-expo.sh", "blue");
    } else {
      log("❌ Failed to update one or more configuration files", "red");
      process.exit(1);
    }
  } catch (error) {
    log(`❌ Error: ${error.message}`, "red");
    process.exit(1);
  }
}

// Run the script
main();

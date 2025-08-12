#!/usr/bin/env node

/**
 * Manual IP Update Script
 *
 * Usage: node update-ip-manual.js [IP_ADDRESS]
 * If no IP is provided, it will show available options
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
 * Get available IP addresses
 */
function getAvailableIPs() {
  return new Promise((resolve, reject) => {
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
 * Update the .env file with the specified IP
 */
function updateEnvFile(newIP) {
  const envPath = path.join(__dirname, "pathfinding-map", ".env");

  if (!fs.existsSync(envPath)) {
    log("❌ .env file not found at pathfinding-map/.env", "red");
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
    log(`✅ Updated .env file with new backend URL: ${newUrl}`, "green");
    return true;
  } catch (error) {
    log(`❌ Error updating .env file: ${error.message}`, "red");
    return false;
  }
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);
  const manualIP = args[0];

  if (manualIP) {
    // Validate IP format
    const ipRegex =
      /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;

    if (!ipRegex.test(manualIP)) {
      log(`❌ Invalid IP address format: ${manualIP}`, "red");
      log("💡 Example: node update-ip-manual.js 192.168.1.100", "blue");
      process.exit(1);
    }

    log(`🔧 Manually setting IP address to: ${manualIP}`, "blue");
    const success = updateEnvFile(manualIP);

    if (success) {
      log("🎯 IP address updated successfully!", "green");
      log(
        `📱 Your frontend will now connect to: http://${manualIP}:3000`,
        "bold"
      );
    } else {
      process.exit(1);
    }
  } else {
    // Show available IPs
    log("🔍 Available IP addresses on this machine:", "blue");

    try {
      const ips = await getAvailableIPs();

      if (ips.length === 0) {
        log("❌ No network interfaces found", "red");
        process.exit(1);
      }

      ips.forEach((ip, index) => {
        log(`  ${index + 1}. ${ip}`, "yellow");
      });

      log("\n💡 Usage:", "blue");
      log("  node update-ip-manual.js [IP_ADDRESS]", "bold");
      log("\n📝 Examples:", "blue");
      ips.forEach((ip) => {
        log(`  node update-ip-manual.js ${ip}`);
      });

      log("\n🚀 Or use automatic detection:", "blue");
      log("  node update-ip.js", "bold");
    } catch (error) {
      log(`❌ Error getting IP addresses: ${error.message}`, "red");
      process.exit(1);
    }
  }
}

// Run the script
main();

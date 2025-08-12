/**
 * Backend Connection Test Script
 *
 * This script tests connectivity between the frontend and backend
 * by making direct HTTP requests to the backend health endpoints.
 */

const http = require("http");
const https = require("https");
const fs = require("fs");
const { exec } = require("child_process");
const { URL } = require("url");

// Function to load environment variables from a file
function loadEnvFile(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split("\n");

      lines.forEach((line) => {
        // Skip comments and empty lines
        if (!line || line.startsWith("#")) return;

        const [key, value] = line.split("=");
        if (key && value) {
          process.env[key.trim()] = value.trim();
        }
      });

      console.log(`✅ Loaded environment from ${filePath}`);
      return true;
    }
  } catch (err) {
    console.error(`❌ Error loading ${filePath}:`, err.message);
  }
  return false;
}

// Load environment variables from both backend and frontend
const backendEnvPath = "./backend/.env";
const frontendEnvPath = "./pathfinding-map/.env";

loadEnvFile(backendEnvPath);
loadEnvFile(frontendEnvPath);

// Get backend URL from environment or use default
const backendUrl =
  process.env.EXPO_PUBLIC_BACKEND_URL || "http://localhost:3000";
console.log(`🔍 Testing connection to backend at: ${backendUrl}`);

// Test endpoints to check
const endpoints = ["/health", "/api/health"];

// Function to make HTTP request without external dependencies
function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port,
      path: parsedUrl.pathname + parsedUrl.search,
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 5000,
    };

    const protocol = parsedUrl.protocol === "https:" ? https : http;

    const req = protocol.request(options, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk;
      });

      res.on("end", () => {
        let responseData;
        const contentType = res.headers["content-type"];

        if (contentType && contentType.includes("application/json")) {
          try {
            responseData = JSON.parse(data);
          } catch (e) {
            responseData = data;
          }
        } else {
          responseData = data;
        }

        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: responseData,
        });
      });
    });

    req.on("error", (error) => {
      reject(error);
    });

    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timed out"));
    });

    req.end();
  });
}

// Function to test a single endpoint
async function testEndpoint(url) {
  try {
    console.log(`🔄 Testing endpoint: ${url}`);
    const startTime = Date.now();

    const response = await makeRequest(url);
    const responseTime = Date.now() - startTime;

    console.log(`✅ ${url} - Status: ${response.status} (${responseTime}ms)`);
    console.log(
      "📄 Response:",
      typeof response.data === "string"
        ? response.data
        : JSON.stringify(response.data, null, 2)
    );
    return true;
  } catch (error) {
    console.error(`❌ ${url} - Error:`, error.message);
    return false;
  }
}

// Function to test network connectivity to a host
function testNetworkConnectivity(host) {
  return new Promise((resolve) => {
    console.log(`🌐 Testing network connectivity to: ${host}`);

    // Use ping command to test connectivity
    exec(`ping -c 3 ${host}`, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Network connectivity test failed: ${error.message}`);
        resolve(false);
        return;
      }
      if (stderr) {
        console.error(`⚠️ Ping stderr: ${stderr}`);
      }
      console.log(`✅ Network connectivity test results:`);
      console.log(stdout);
      resolve(true);
    });
  });
}

// Main function to run all tests
async function runTests() {
  console.log("🚀 Starting backend connection tests...");

  // Extract hostname from backend URL for network testing
  const url = new URL(backendUrl);
  const hostname = url.hostname;

  // Test network connectivity first
  await testNetworkConnectivity(hostname);

  // Test each endpoint
  let successCount = 0;
  for (const endpoint of endpoints) {
    const success = await testEndpoint(`${backendUrl}${endpoint}`);
    if (success) successCount++;
  }

  // Print summary
  console.log("\n📊 Test Summary:");
  console.log(`✅ ${successCount}/${endpoints.length} endpoints accessible`);

  if (successCount === 0) {
    console.log("\n🔧 Troubleshooting suggestions:");
    console.log("1. Verify the backend server is running");
    console.log(
      "2. Check if the IP address in EXPO_PUBLIC_BACKEND_URL is correct"
    );
    console.log(
      "3. Ensure there are no firewall rules blocking the connection"
    );
    console.log("4. Verify both devices are on the same network");
    console.log(
      '5. Try using "localhost" instead of IP if testing on the same machine'
    );
  }
}

// Run the tests
runTests();

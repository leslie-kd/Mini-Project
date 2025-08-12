/**
 * OpenRouteService API Key Test Script
 *
 * This script tests if the OpenRouteService API key is valid
 * by making a simple request to the directions service.
 */

const https = require("https");
const fs = require("fs");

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

// Load environment variables from frontend
const frontendEnvPath = "./pathfinding-map/.env";
loadEnvFile(frontendEnvPath);

// Get API key from environment
const apiKey = process.env.EXPO_PUBLIC_OPENROUTE_API_KEY;

if (!apiKey) {
  console.error(
    "❌ No OpenRouteService API key found in environment variables"
  );
  console.log(
    "Please add EXPO_PUBLIC_OPENROUTE_API_KEY to your pathfinding-map/.env file"
  );
  process.exit(1);
}

console.log(
  `🔑 Testing OpenRouteService API key: ${apiKey.substring(0, 10)}...`
);

// Test coordinates (San Francisco to Oakland)
const startCoords = [-122.419416, 37.774929]; // San Francisco
const endCoords = [-122.271114, 37.804363]; // Oakland

// Function to make HTTPS request
function makeRequest(options, postData = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk;
      });

      res.on("end", () => {
        try {
          let responseData;
          try {
            responseData = JSON.parse(data);
          } catch (e) {
            responseData = { rawResponse: data };
          }
          resolve({ statusCode: res.statusCode, data: responseData });
        } catch (e) {
          reject(new Error(`Failed to process response: ${e.message}`));
        }
      });
    });

    req.on("error", (error) => {
      reject(error);
    });

    if (postData) {
      req.write(postData);
    }

    req.end();
  });
}

// Function to test the API key
async function testApiKey() {
  try {
    console.log("🔄 Making test request to OpenRouteService API...");

    // Try different approaches to using the API key

    // Approach 1: API key in Authorization header
    console.log("🔄 Trying approach 1: API key in Authorization header");
    const options1 = {
      hostname: "api.openrouteservice.org",
      path: `/v2/directions/driving-car?start=${startCoords.join(
        ","
      )}&end=${endCoords.join(",")}`,
      method: "GET",
      headers: {
        Accept: "application/json, application/geo+json",
        Authorization: apiKey,
        "Content-Type": "application/json; charset=utf-8",
      },
    };

    try {
      const result1 = await makeRequest(options1);
      if (result1.statusCode >= 200 && result1.statusCode < 300) {
        console.log("✅ API key is valid! (Approach 1)");
        printRouteInfo(result1.data);
        return;
      } else {
        console.log(`❌ Approach 1 failed with status: ${result1.statusCode}`);
        console.log("Error:", result1.data.error || result1.data);
      }
    } catch (error) {
      console.log("❌ Approach 1 failed:", error.message);
    }

    // Approach 2: API key as query parameter
    console.log("🔄 Trying approach 2: API key as query parameter");
    const options2 = {
      hostname: "api.openrouteservice.org",
      path: `/v2/directions/driving-car?api_key=${apiKey}&start=${startCoords.join(
        ","
      )}&end=${endCoords.join(",")}`,
      method: "GET",
      headers: {
        Accept: "application/json, application/geo+json",
        "Content-Type": "application/json; charset=utf-8",
      },
    };

    try {
      const result2 = await makeRequest(options2);
      if (result2.statusCode >= 200 && result2.statusCode < 300) {
        console.log("✅ API key is valid! (Approach 2)");
        printRouteInfo(result2.data);
        return;
      } else {
        console.log(`❌ Approach 2 failed with status: ${result2.statusCode}`);
        console.log("Error:", result2.data.error || result2.data);
      }
    } catch (error) {
      console.log("❌ Approach 2 failed:", error.message);
    }

    // Approach 3: Using POST request with body
    console.log("🔄 Trying approach 3: POST request with body");
    const postData = JSON.stringify({
      coordinates: [startCoords, endCoords],
      profile: "driving-car",
    });

    const options3 = {
      hostname: "api.openrouteservice.org",
      path: "/v2/directions/driving-car",
      method: "POST",
      headers: {
        Accept: "application/json, application/geo+json",
        Authorization: apiKey,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(postData),
      },
    };

    try {
      const result3 = await makeRequest(options3, postData);
      if (result3.statusCode >= 200 && result3.statusCode < 300) {
        console.log("✅ API key is valid! (Approach 3)");
        printRouteInfo(result3.data);
        return;
      } else {
        console.log(`❌ Approach 3 failed with status: ${result3.statusCode}`);
        console.log("Error:", result3.data.error || result3.data);
      }
    } catch (error) {
      console.log("❌ Approach 3 failed:", error.message);
    }

    console.log("\n❌ All approaches failed to validate the API key.");
    console.log("🔧 The API key appears to be invalid or expired.");
    console.log(
      "Please check your API key or get a new one from https://openrouteservice.org/"
    );
  } catch (error) {
    console.error("❌ Error testing API key:", error.message);
  }
}

// Function to print route information
function printRouteInfo(data) {
  console.log("📊 Response summary:");
  if (data.features && data.features[0] && data.features[0].properties) {
    const summary = data.features[0].properties.summary;
    console.log(
      `🚗 Route distance: ${(summary.distance / 1000).toFixed(2)} km`
    );
    console.log(
      `⏱️ Estimated duration: ${(summary.duration / 60).toFixed(2)} minutes`
    );
  } else {
    console.log("No route information available in the response.");
  }
}

// Run the test
testApiKey();

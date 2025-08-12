const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

// Database connection configuration
const DB_CONFIG = {
  maxRetries: 5,
  retryDelay: 5000, // 5 seconds
  connectionTimeout: 30000, // 30 seconds
  socketTimeout: 45000, // 45 seconds
};

// Connection state tracking
let isConnected = false;
let connectionAttempts = 0;

const connectDB = async () => {
  // If already connected, return early
  if (isConnected) {
    console.log("MongoDB already connected");
    return;
  }

  const mongoURI =
    process.env.MONGODB_URI || "mongodb://localhost:27017/pathfinding-map";

  // Mongoose connection options
  const options = {
    serverSelectionTimeoutMS: DB_CONFIG.connectionTimeout,
    socketTimeoutMS: DB_CONFIG.socketTimeout,
    maxPoolSize: 10, // Maintain up to 10 socket connections
    heartbeatFrequencyMS: 10000, // Send a ping every 10 seconds
    maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
  };

  const connectWithRetry = async () => {
    try {
      connectionAttempts++;
      console.log(
        `MongoDB connection attempt ${connectionAttempts}/${DB_CONFIG.maxRetries}`
      );

      await mongoose.connect(mongoURI, options);

      isConnected = true;
      connectionAttempts = 0;
      console.log("MongoDB connected successfully");
    } catch (error) {
      console.error(
        `MongoDB connection attempt ${connectionAttempts} failed:`,
        error
      );

      if (connectionAttempts >= DB_CONFIG.maxRetries) {
        console.error(
          `Failed to connect to MongoDB after ${DB_CONFIG.maxRetries} attempts`
        );
        process.exit(1);
      }

      console.log(
        `Retrying connection in ${DB_CONFIG.retryDelay / 1000} seconds...`
      );
      setTimeout(connectWithRetry, DB_CONFIG.retryDelay);
    }
  };

  await connectWithRetry();
};

// Handle connection events
mongoose.connection.on("connected", () => {
  console.log("Mongoose connected to MongoDB");
  isConnected = true;
});

mongoose.connection.on("error", (error) => {
  console.error("Mongoose connection error:", error);
  isConnected = false;
});

mongoose.connection.on("disconnected", () => {
  console.log("Mongoose disconnected from MongoDB");
  isConnected = false;

  // Attempt to reconnect if not in a shutdown process
  if (!process.exitCode) {
    console.log("Attempting to reconnect to MongoDB...");
    setTimeout(() => {
      connectDB().catch(console.error);
    }, DB_CONFIG.retryDelay);
  }
});

// Graceful shutdown handling
const gracefulShutdown = async (signal) => {
  console.log(`Received ${signal}. Closing MongoDB connection...`);

  try {
    await mongoose.connection.close();
    console.log("MongoDB connection closed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Error closing MongoDB connection:", error);
    process.exit(1);
  }
};

// Listen for termination signals
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// Utility functions for connection management
const getConnectionStatus = () => isConnected;

const waitForConnection = async (timeoutMs = 30000) => {
  const startTime = Date.now();

  while (!isConnected && Date.now() - startTime < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return isConnected;
};

const closeConnection = async () => {
  if (isConnected) {
    await mongoose.connection.close();
    isConnected = false;
  }
};

module.exports = connectDB;
module.exports.getConnectionStatus = getConnectionStatus;
module.exports.waitForConnection = waitForConnection;
module.exports.closeConnection = closeConnection;

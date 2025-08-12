// Middleware functions
const cors = require("cors");
const express = require("express");

/**
 * Configure and return CORS middleware
 */
const configureCors = (corsOrigin) => {
  const corsOptions = {
    origin: corsOrigin ? corsOrigin.split(",") : "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
    maxAge: 86400, // 24 hours
  };

  return cors(corsOptions);
};

/**
 * Configure common middleware for Express app
 */
const configureMiddleware = (app) => {
  // Parse JSON request bodies
  app.use(express.json());

  // Parse URL-encoded request bodies
  app.use(express.urlencoded({ extended: true }));

  // Configure CORS
  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(configureCors(corsOrigin));

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  // Error handling middleware
  app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({
      success: false,
      error: {
        message: "Internal server error",
        details:
          process.env.NODE_ENV === "development" ? err.message : undefined,
      },
    });
  });
};

module.exports = {
  configureCors,
  configureMiddleware,
};

const express = require("express");
const { Route } = require("../models/Route");
const { calculateRoute } = require("../utils/pathfinding");
const { body, param, query, validationResult } = require("express-validator");

const router = express.Router();

// Validation middleware for route calculation
const validateRouteCalculation = [
  body("startLocation.latitude")
    .isFloat({ min: -90, max: 90 })
    .withMessage("Start latitude must be between -90 and 90"),
  body("startLocation.longitude")
    .isFloat({ min: -180, max: 180 })
    .withMessage("Start longitude must be between -180 and 180"),
  body("endLocation.latitude")
    .isFloat({ min: -90, max: 90 })
    .withMessage("End latitude must be between -90 and 90"),
  body("endLocation.longitude")
    .isFloat({ min: -180, max: 180 })
    .withMessage("End longitude must be between -180 and 180"),
  body("algorithm")
    .optional()
    .isIn(["astar", "dijkstra"])
    .withMessage('Algorithm must be either "astar" or "dijkstra"'),
  body("userId")
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage("User ID must be a non-empty string"),
];

// Validation middleware for route saving
const validateRouteSave = [
  body("userId")
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage("User ID must be a non-empty string"),
  body("startLocation.latitude")
    .isFloat({ min: -90, max: 90 })
    .withMessage("Start latitude must be between -90 and 90"),
  body("startLocation.longitude")
    .isFloat({ min: -180, max: 180 })
    .withMessage("Start longitude must be between -180 and 180"),
  body("endLocation.latitude")
    .isFloat({ min: -90, max: 90 })
    .withMessage("End latitude must be between -90 and 90"),
  body("endLocation.longitude")
    .isFloat({ min: -180, max: 180 })
    .withMessage("End longitude must be between -180 and 180"),
  body("algorithm")
    .isIn(["astar", "dijkstra"])
    .withMessage('Algorithm must be either "astar" or "dijkstra"'),
  body("pathCoordinates")
    .isArray({ min: 2 })
    .withMessage("Path coordinates must be an array with at least 2 points"),
  body("pathCoordinates.*.latitude")
    .isFloat({ min: -90, max: 90 })
    .withMessage("Path coordinate latitude must be between -90 and 90"),
  body("pathCoordinates.*.longitude")
    .isFloat({ min: -180, max: 180 })
    .withMessage("Path coordinate longitude must be between -180 and 180"),
  body("distance")
    .isFloat({ min: 0 })
    .withMessage("Distance must be a positive number"),
  body("duration")
    .isFloat({ min: 0 })
    .withMessage("Duration must be a positive number"),
];

// Validation middleware for route history
const validateRouteHistory = [
  query("userId")
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage("User ID must be a non-empty string"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer"),
];

// POST /api/routes/calculate - Calculate route using pathfinding algorithm
router.post("/calculate", validateRouteCalculation, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: errors.array(),
        },
      });
    }

    const {
      startLocation,
      endLocation,
      algorithm = "astar",
      userId = "anonymous",
    } = req.body;

    // Validate that start and end locations are different
    if (
      startLocation.latitude === endLocation.latitude &&
      startLocation.longitude === endLocation.longitude
    ) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_LOCATIONS",
          message: "Start and end locations cannot be the same",
        },
      });
    }

    // Calculate route using pathfinding algorithm
    const pathfindingResult = calculateRoute(
      startLocation,
      endLocation,
      algorithm
    );

    if (!pathfindingResult.found) {
      return res.status(404).json({
        success: false,
        error: {
          code: "ROUTE_NOT_FOUND",
          message: "No route found between the specified locations",
          details: pathfindingResult.error,
        },
      });
    }

    // Calculate estimated duration (assuming average speed of 50 km/h)
    const estimatedDuration = Math.round(
      (pathfindingResult.distance / 50) * 60
    ); // minutes

    // Prepare response data
    const routeData = {
      startLocation: {
        ...startLocation,
        address: startLocation.address || undefined,
      },
      endLocation: {
        ...endLocation,
        address: endLocation.address || undefined,
      },
      algorithm: pathfindingResult.algorithm,
      pathCoordinates: pathfindingResult.pathCoordinates,
      distance: Math.round(pathfindingResult.distance * 100) / 100, // Round to 2 decimal places
      duration: estimatedDuration,
      visitedNodes: pathfindingResult.visitedNodes,
    };

    res.status(200).json({
      success: true,
      data: routeData,
      message: `Route calculated successfully using ${algorithm} algorithm`,
    });
  } catch (error) {
    console.error("Route calculation error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "ROUTE_CALCULATION_ERROR",
        message: "Failed to calculate route",
        details:
          process.env.NODE_ENV === "development"
            ? error instanceof Error
              ? error.message
              : "Unknown error"
            : undefined,
      },
    });
  }
});

// POST /api/routes/save - Save calculated route to database
router.post("/save", validateRouteSave, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: errors.array(),
        },
      });
    }

    const {
      userId,
      startLocation,
      endLocation,
      algorithm,
      pathCoordinates,
      distance,
      duration,
    } = req.body;

    // Create new route document
    const newRoute = new Route({
      userId,
      startLocation,
      endLocation,
      algorithm,
      pathCoordinates,
      distance,
      duration,
    });

    // Save route to database
    await newRoute.save();

    res.status(201).json({
      success: true,
      data: newRoute,
      message: "Route saved successfully",
    });
  } catch (error) {
    console.error("Route save error:", error);

    // Handle duplicate route error
    if (
      error instanceof Error &&
      error.name === "MongoError" &&
      error.code === 11000
    ) {
      return res.status(409).json({
        success: false,
        error: {
          code: "DUPLICATE_ROUTE",
          message: "This route has already been saved",
        },
      });
    }

    // Handle validation errors from Mongoose
    if (error instanceof Error && error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid route data",
          details: error.message,
        },
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: "ROUTE_SAVE_ERROR",
        message: "Failed to save route",
        details:
          process.env.NODE_ENV === "development"
            ? error instanceof Error
              ? error.message
              : "Unknown error"
            : undefined,
      },
    });
  }
});

// GET /api/routes/history - Get route history for a user
router.get("/history", validateRouteHistory, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request parameters",
          details: errors.array(),
        },
      });
    }

    const userId = req.query.userId;
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalCount = await Route.countDocuments({ userId });

    // Get routes for the user with pagination
    const routes = await Route.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.status(200).json({
      success: true,
      data: {
        routes,
        pagination: {
          totalCount,
          totalPages,
          currentPage: page,
          limit,
          hasNextPage,
          hasPrevPage,
        },
      },
      message: `Retrieved ${routes.length} routes for user ${userId}`,
    });
  } catch (error) {
    console.error("Route history error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "ROUTE_HISTORY_ERROR",
        message: "Failed to retrieve route history",
        details:
          process.env.NODE_ENV === "development"
            ? error instanceof Error
              ? error.message
              : "Unknown error"
            : undefined,
      },
    });
  }
});

module.exports = router;

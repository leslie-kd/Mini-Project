const express = require("express");
const { UserPreferences } = require("../models");
const { body, param, validationResult } = require("express-validator");

const router = express.Router();

// Validation middleware for getting user preferences
const validateGetPreferences = [
  param("userId")
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage("User ID must be a non-empty string"),
];

// Validation middleware for updating user preferences
const validateUpdatePreferences = [
  param("userId")
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage("User ID must be a non-empty string"),
  body("defaultAlgorithm")
    .optional()
    .isIn(["astar", "dijkstra"])
    .withMessage('Default algorithm must be either "astar" or "dijkstra"'),
  body("locationPermissions")
    .optional()
    .isBoolean()
    .withMessage("Location permissions must be a boolean value"),
  body("mapStyle")
    .optional()
    .isIn(["standard", "satellite", "terrain"])
    .withMessage('Map style must be "standard", "satellite", or "terrain"'),
];

// GET /api/preferences/:userId - Get user preferences
router.get("/:userId", validateGetPreferences, async (req, res) => {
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

    const { userId } = req.params;

    // Find user preferences or create default if not found
    let preferences = await UserPreferences.findByUserId(userId);

    if (!preferences) {
      // Create default preferences for new user
      preferences = await UserPreferences.createDefaultPreferences(userId);
    }

    res.status(200).json({
      success: true,
      data: preferences,
      message: `Retrieved preferences for user ${userId}`,
    });
  } catch (error) {
    console.error("Get preferences error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "PREFERENCES_ERROR",
        message: "Failed to retrieve user preferences",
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

// PUT /api/preferences/:userId - Update user preferences
router.put("/:userId", validateUpdatePreferences, async (req, res) => {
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

    const { userId } = req.params;
    const { defaultAlgorithm, locationPermissions, mapStyle } = req.body;

    // Ensure at least one field is provided for update
    if (!defaultAlgorithm && locationPermissions === undefined && !mapStyle) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "At least one preference field must be provided for update",
        },
      });
    }

    // Create update object with only provided fields
    const updates = {};

    if (defaultAlgorithm) updates.defaultAlgorithm = defaultAlgorithm;
    if (locationPermissions !== undefined)
      updates.locationPermissions = locationPermissions;
    if (mapStyle) updates.mapStyle = mapStyle;

    // Update preferences (creates new document if not exists)
    const updatedPreferences = await UserPreferences.updatePreferences(
      userId,
      updates
    );

    res.status(200).json({
      success: true,
      data: updatedPreferences,
      message: `Updated preferences for user ${userId}`,
    });
  } catch (error) {
    console.error("Update preferences error:", error);

    // Handle validation errors from Mongoose
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid preference data",
          details: error.message,
        },
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: "PREFERENCES_ERROR",
        message: "Failed to update user preferences",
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

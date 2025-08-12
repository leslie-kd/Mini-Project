const express = require("express");
const { Trip } = require("../models");
const { body, param, query, validationResult } = require("express-validator");

const router = express.Router();

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array(),
      message: "Validation failed",
    });
  }
  next();
};

// Create a new trip
router.post(
  "/",
  [
    body("tripId").isString().notEmpty().withMessage("Trip ID is required"),
    body("userId").isString().notEmpty().withMessage("User ID is required"),
    body("routeId").isString().notEmpty().withMessage("Route ID is required"),
    body("startTime").isISO8601().withMessage("Valid start time is required"),
    body("endTime").isISO8601().withMessage("Valid end time is required"),
    body("plannedRoute").isObject().withMessage("Planned route is required"),
    body("plannedRoute.startLocation")
      .isObject()
      .withMessage("Start location is required"),
    body("plannedRoute.endLocation")
      .isObject()
      .withMessage("End location is required"),
    body("plannedRoute.algorithm")
      .isIn(["astar", "dijkstra"])
      .withMessage("Valid algorithm is required"),
    body("plannedRoute.pathCoordinates")
      .isArray()
      .withMessage("Path coordinates are required"),
    body("plannedRoute.distance")
      .isNumeric()
      .withMessage("Distance is required"),
    body("plannedRoute.duration")
      .isNumeric()
      .withMessage("Duration is required"),
    body("actualPath").isArray().withMessage("Actual path is required"),
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const tripData = req.body;

      // Create default analytics
      if (!tripData.analytics) {
        tripData.analytics = {
          actualDistance: 0,
          actualDuration: 0,
          averageSpeed: 0,
          maxSpeed: 0,
          routeDeviation: 0,
          completionPercentage: 0,
          pausedDuration: 0,
        };
      }

      const trip = new Trip(tripData);
      await trip.save();

      return res.status(201).json({
        success: true,
        data: trip,
        message: "Trip created successfully",
      });
    } catch (error) {
      console.error("❌ Create trip error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to create trip",
      });
    }
  }
);

// Add location point to trip
router.put(
  "/:tripId/location",
  [
    param("tripId").isString().notEmpty().withMessage("Trip ID is required"),
    body("latitude")
      .isFloat({ min: -90, max: 90 })
      .withMessage("Valid latitude is required"),
    body("longitude")
      .isFloat({ min: -180, max: 180 })
      .withMessage("Valid longitude is required"),
    body("timestamp").isISO8601().withMessage("Valid timestamp is required"),
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { tripId } = req.params;
      const locationData = req.body;

      const trip = await Trip.findOne({ tripId });
      if (!trip) {
        return res.status(404).json({
          success: false,
          message: "Trip not found",
        });
      }

      if (trip.status !== "in_progress") {
        return res.status(400).json({
          success: false,
          message: "Cannot add location to a trip that is not in progress",
        });
      }

      trip.actualPath.push(locationData);
      await trip.save();

      return res.status(200).json({
        success: true,
        data: trip,
        message: "Location added to trip",
      });
    } catch (error) {
      console.error("❌ Add location error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to add location to trip",
      });
    }
  }
);

// Add pause interval to trip
router.put(
  "/:tripId/pause",
  [
    param("tripId").isString().notEmpty().withMessage("Trip ID is required"),
    body("startTime").isISO8601().withMessage("Valid start time is required"),
    body("endTime").isISO8601().withMessage("Valid end time is required"),
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { tripId } = req.params;
      const pauseData = req.body;

      const trip = await Trip.findOne({ tripId });
      if (!trip) {
        return res.status(404).json({
          success: false,
          message: "Trip not found",
        });
      }

      if (trip.status !== "in_progress") {
        return res.status(400).json({
          success: false,
          message: "Cannot add pause to a trip that is not in progress",
        });
      }

      trip.pausedIntervals.push(pauseData);
      await trip.save();

      return res.status(200).json({
        success: true,
        data: trip,
        message: "Pause interval added to trip",
      });
    } catch (error) {
      console.error("❌ Add pause error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to add pause interval to trip",
      });
    }
  }
);

// Complete trip
router.put(
  "/:tripId/complete",
  [
    param("tripId").isString().notEmpty().withMessage("Trip ID is required"),
    body("endTime").isISO8601().withMessage("Valid end time is required"),
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { tripId } = req.params;
      const { endTime } = req.body;

      const trip = await Trip.findOne({ tripId });
      if (!trip) {
        return res.status(404).json({
          success: false,
          message: "Trip not found",
        });
      }

      if (trip.status !== "in_progress") {
        return res.status(400).json({
          success: false,
          message: "Cannot complete a trip that is not in progress",
        });
      }

      // Update trip status and end time
      trip.endTime = new Date(endTime);
      trip.status = "completed";

      // Calculate analytics
      try {
        trip.calculateAnalytics();
      } catch (analyticsError) {
        console.warn(
          "⚠️ Failed to calculate analytics:",
          analyticsError.message
        );
      }

      await trip.save();

      return res.status(200).json({
        success: true,
        data: trip,
        message: "Trip completed successfully",
      });
    } catch (error) {
      console.error("❌ Complete trip error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to complete trip",
      });
    }
  }
);

// Cancel trip
router.put(
  "/:tripId/cancel",
  [param("tripId").isString().notEmpty().withMessage("Trip ID is required")],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { tripId } = req.params;

      const trip = await Trip.findOne({ tripId });
      if (!trip) {
        return res.status(404).json({
          success: false,
          message: "Trip not found",
        });
      }

      if (trip.status !== "in_progress") {
        return res.status(400).json({
          success: false,
          message: "Cannot cancel a trip that is not in progress",
        });
      }

      trip.status = "cancelled";
      trip.endTime = new Date();
      await trip.save();

      return res.status(200).json({
        success: true,
        data: trip,
        message: "Trip cancelled successfully",
      });
    } catch (error) {
      console.error("❌ Cancel trip error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to cancel trip",
      });
    }
  }
);

// Get trips by user ID
router.get(
  "/user/:userId",
  [
    param("userId").isString().notEmpty().withMessage("User ID is required"),
    query("limit")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Valid limit is required"),
    query("status")
      .optional()
      .isIn(["completed", "cancelled", "in_progress"])
      .withMessage("Valid status is required"),
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { limit = 10, status } = req.query;

      const query = { userId };
      if (status) {
        query.status = status;
      }

      const trips = await Trip.find(query)
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

      return res.status(200).json({
        success: true,
        data: trips,
        message: "Trips retrieved successfully",
      });
    } catch (error) {
      console.error("❌ Get trips error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to retrieve trips",
      });
    }
  }
);

// Get trip by ID
router.get(
  "/:tripId",
  [param("tripId").isString().notEmpty().withMessage("Trip ID is required")],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { tripId } = req.params;

      const trip = await Trip.findOne({ tripId });
      if (!trip) {
        return res.status(404).json({
          success: false,
          message: "Trip not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: trip,
        message: "Trip retrieved successfully",
      });
    } catch (error) {
      console.error("❌ Get trip error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to retrieve trip",
      });
    }
  }
);

// Get trips by route ID
router.get(
  "/route/:routeId",
  [
    param("routeId").isString().notEmpty().withMessage("Route ID is required"),
    query("limit")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Valid limit is required"),
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { routeId } = req.params;
      const { limit = 10 } = req.query;

      const trips = await Trip.find({ routeId })
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

      return res.status(200).json({
        success: true,
        data: trips,
        message: "Trips retrieved successfully",
      });
    } catch (error) {
      console.error("❌ Get trips by route error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to retrieve trips",
      });
    }
  }
);

// Get user trip analytics
router.get(
  "/user/:userId/analytics",
  [param("userId").isString().notEmpty().withMessage("User ID is required")],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { userId } = req.params;

      // Get completed trips for the user
      const trips = await Trip.find({ userId, status: "completed" });

      if (trips.length === 0) {
        return res.status(200).json({
          success: true,
          data: {
            totalTrips: 0,
            totalDistance: 0,
            totalDuration: 0,
            averageSpeed: 0,
            averageRouteDeviation: 0,
            averageCompletionPercentage: 0,
          },
          message: "No completed trips found for analytics",
        });
      }

      // Calculate aggregate analytics
      const totalTrips = trips.length;
      let totalDistance = 0;
      let totalDuration = 0;
      let totalSpeed = 0;
      let totalDeviation = 0;
      let totalCompletion = 0;

      trips.forEach((trip) => {
        totalDistance += trip.analytics.actualDistance;
        totalDuration += trip.analytics.actualDuration;
        totalSpeed += trip.analytics.averageSpeed;
        totalDeviation += trip.analytics.routeDeviation;
        totalCompletion += trip.analytics.completionPercentage;
      });

      const analytics = {
        totalTrips,
        totalDistance,
        totalDuration,
        averageSpeed: totalSpeed / totalTrips,
        averageRouteDeviation: totalDeviation / totalTrips,
        averageCompletionPercentage: totalCompletion / totalTrips,
      };

      return res.status(200).json({
        success: true,
        data: analytics,
        message: "Trip analytics retrieved successfully",
      });
    } catch (error) {
      console.error("❌ Get trip analytics error:", error);
      return res.status(500).json({
        success: false,
        error: error.message,
        message: "Failed to retrieve trip analytics",
      });
    }
  }
);

module.exports = router;

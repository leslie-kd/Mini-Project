const express = require("express");
const { Trip } = require("../models/Trip");
const {
  validateLocation,
  validateCoordinates,
} = require("../utils/validation");

const router = express.Router();

/**
 * Create a new trip
 * POST /api/trips
 */
router.post("/", async (req, res) => {
  try {
    const { tripId, userId, routeId, startTime, plannedRoute } = req.body;

    // Validate required fields
    if (!tripId || !userId || !routeId || !startTime || !plannedRoute) {
      return res.status(400).json({
        success: false,
        message: "Missing required trip data",
      });
    }

    // Validate planned route
    if (
      !plannedRoute ||
      !plannedRoute.startLocation ||
      !plannedRoute.endLocation ||
      !plannedRoute.algorithm ||
      !plannedRoute.pathCoordinates ||
      !plannedRoute.distance ||
      !plannedRoute.duration
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid planned route data",
      });
    }

    // Create default analytics
    const analytics = {
      actualDistance: 0,
      actualDuration: 0,
      averageSpeed: 0,
      maxSpeed: 0,
      routeDeviation: 0,
      completionPercentage: 0,
      pausedDuration: 0,
    };

    // Create new trip
    const trip = new Trip({
      tripId,
      userId,
      routeId,
      startTime: new Date(startTime),
      endTime: new Date(), // Default end time
      plannedRoute: {
        startLocation: {
          latitude: plannedRoute.startLocation.latitude,
          longitude: plannedRoute.startLocation.longitude,
          address: plannedRoute.startLocation.address || "",
        },
        endLocation: {
          latitude: plannedRoute.endLocation.latitude,
          longitude: plannedRoute.endLocation.longitude,
          address: plannedRoute.endLocation.address || "",
        },
        algorithm: plannedRoute.algorithm,
        pathCoordinates: plannedRoute.pathCoordinates || [],
        distance: plannedRoute.distance || 0,
        duration: plannedRoute.duration || 0,
      },
      actualPath: [
        {
          latitude: plannedRoute.startLocation.latitude,
          longitude: plannedRoute.startLocation.longitude,
          timestamp: new Date(),
        },
      ],
      status: "in_progress",
      analytics,
    });

    await trip.save();

    res.status(201).json({
      success: true,
      data: trip,
      message: "Trip created successfully",
    });
  } catch (error) {
    console.error("Error creating trip:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to create trip",
    });
  }
});

/**
 * Add location to trip
 * PUT /api/trips/:tripId/location
 */
router.put("/:tripId/location", async (req, res) => {
  try {
    const { tripId } = req.params;
    const locationData = req.body;

    // Validate location data
    if (!validateLocation(locationData)) {
      return res.status(400).json({
        success: false,
        message: "Invalid location data",
      });
    }

    // Find trip
    const trip = await Trip.findOne({ tripId });
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Check if trip is in progress
    if (trip.status !== "in_progress") {
      return res.status(400).json({
        success: false,
        message: "Cannot add location to a completed or cancelled trip",
      });
    }

    // Add location to trip
    trip.actualPath.push(locationData);
    await trip.save();

    res.status(200).json({
      success: true,
      data: trip,
      message: "Location added to trip",
    });
  } catch (error) {
    console.error("Error adding location to trip:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to add location to trip",
    });
  }
});

/**
 * Add pause interval to trip
 * PUT /api/trips/:tripId/pause
 */
router.put("/:tripId/pause", async (req, res) => {
  try {
    const { tripId } = req.params;
    const { startTime, endTime } = req.body;

    // Validate pause data
    if (!startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: "Start time and end time are required",
      });
    }

    // Find trip
    const trip = await Trip.findOne({ tripId });
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Check if trip is in progress
    if (trip.status !== "in_progress") {
      return res.status(400).json({
        success: false,
        message: "Cannot add pause to a completed or cancelled trip",
      });
    }

    // Add pause interval
    trip.pausedIntervals.push({
      startTime: new Date(startTime),
      endTime: new Date(endTime),
    });
    await trip.save();

    res.status(200).json({
      success: true,
      data: trip,
      message: "Pause interval added to trip",
    });
  } catch (error) {
    console.error("Error adding pause interval:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to add pause interval",
    });
  }
});

/**
 * Complete trip
 * PUT /api/trips/:tripId/complete
 */
router.put("/:tripId/complete", async (req, res) => {
  try {
    const { tripId } = req.params;
    const { endTime } = req.body;

    // Validate end time
    if (!endTime) {
      return res.status(400).json({
        success: false,
        message: "End time is required",
      });
    }

    // Find trip
    const trip = await Trip.findOne({ tripId });
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Check if trip is in progress
    if (trip.status !== "in_progress") {
      return res.status(400).json({
        success: false,
        message: "Trip is already completed or cancelled",
      });
    }

    // Update trip status and end time
    trip.endTime = new Date(endTime);
    trip.status = "completed";

    // Calculate trip analytics
    try {
      trip.calculateAnalytics();
    } catch (analyticsError) {
      console.warn("Error calculating trip analytics:", analyticsError);
    }

    await trip.save();

    res.status(200).json({
      success: true,
      data: trip,
      message: "Trip completed successfully",
    });
  } catch (error) {
    console.error("Error completing trip:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to complete trip",
    });
  }
});

/**
 * Cancel trip
 * PUT /api/trips/:tripId/cancel
 */
router.put("/:tripId/cancel", async (req, res) => {
  try {
    const { tripId } = req.params;

    // Find trip
    const trip = await Trip.findOne({ tripId });
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    // Check if trip is in progress
    if (trip.status !== "in_progress") {
      return res.status(400).json({
        success: false,
        message: "Trip is already completed or cancelled",
      });
    }

    // Update trip status
    trip.status = "cancelled";
    trip.endTime = new Date();
    await trip.save();

    res.status(200).json({
      success: true,
      data: trip,
      message: "Trip cancelled successfully",
    });
  } catch (error) {
    console.error("Error cancelling trip:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to cancel trip",
    });
  }
});

/**
 * Get trips by user ID
 * GET /api/trips/user/:userId
 */
router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 10, status } = req.query;

    // Build query
    const query = { userId };
    if (status) {
      query.status = status;
    }

    // Find trips
    const trips = await Trip.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: trips,
      message: "Trips retrieved successfully",
    });
  } catch (error) {
    console.error("Error getting trips:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to get trips",
    });
  }
});

/**
 * Get trip by ID
 * GET /api/trips/:tripId
 */
router.get("/:tripId", async (req, res) => {
  try {
    const { tripId } = req.params;

    // Find trip
    const trip = await Trip.findOne({ tripId });
    if (!trip) {
      return res.status(404).json({
        success: false,
        message: "Trip not found",
      });
    }

    res.status(200).json({
      success: true,
      data: trip,
      message: "Trip retrieved successfully",
    });
  } catch (error) {
    console.error("Error getting trip:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to get trip",
    });
  }
});

/**
 * Get trips by route ID
 * GET /api/trips/route/:routeId
 */
router.get("/route/:routeId", async (req, res) => {
  try {
    const { routeId } = req.params;
    const { limit = 10 } = req.query;

    // Find trips
    const trips = await Trip.find({ routeId })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: trips,
      message: "Trips retrieved successfully",
    });
  } catch (error) {
    console.error("Error getting trips by route:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to get trips by route",
    });
  }
});

/**
 * Get user trip analytics
 * GET /api/trips/user/:userId/analytics
 */
router.get("/user/:userId/analytics", async (req, res) => {
  try {
    const { userId } = req.params;

    // Find completed trips
    const trips = await Trip.find({ userId, status: "completed" });

    // If no trips, return default analytics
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
        message: "No completed trips found",
      });
    }

    // Calculate analytics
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
      totalTrips: trips.length,
      totalDistance,
      totalDuration,
      averageSpeed: totalSpeed / trips.length,
      averageRouteDeviation: totalDeviation / trips.length,
      averageCompletionPercentage: totalCompletion / trips.length,
    };

    res.status(200).json({
      success: true,
      data: analytics,
      message: "Trip analytics retrieved successfully",
    });
  } catch (error) {
    console.error("Error getting trip analytics:", error);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "Failed to get trip analytics",
    });
  }
});

module.exports = router;

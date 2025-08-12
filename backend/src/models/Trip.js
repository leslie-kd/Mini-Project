const mongoose = require("mongoose");
const { Schema } = mongoose;

// Location point schema
const LocationPointSchema = new Schema(
  {
    latitude: {
      type: Number,
      required: [true, "Latitude is required"],
      min: [-90, "Latitude must be between -90 and 90"],
      max: [90, "Latitude must be between -90 and 90"],
    },
    longitude: {
      type: Number,
      required: [true, "Longitude is required"],
      min: [-180, "Longitude must be between -180 and 180"],
      max: [180, "Longitude must be between -180 and 180"],
    },
    timestamp: {
      type: Date,
      required: [true, "Timestamp is required"],
    },
    accuracy: {
      type: Number,
      min: [0, "Accuracy cannot be negative"],
    },
    speed: {
      type: Number,
      min: [0, "Speed cannot be negative"],
    },
  },
  { _id: false }
);

// Paused interval schema
const PausedIntervalSchema = new Schema(
  {
    startTime: {
      type: Date,
      required: [true, "Pause start time is required"],
    },
    endTime: {
      type: Date,
      required: [true, "Pause end time is required"],
    },
  },
  { _id: false }
);

// Trip analytics schema
const TripAnalyticsSchema = new Schema(
  {
    actualDistance: {
      type: Number,
      required: [true, "Actual distance is required"],
      min: [0, "Distance cannot be negative"],
    },
    actualDuration: {
      type: Number,
      required: [true, "Actual duration is required"],
      min: [0, "Duration cannot be negative"],
    },
    averageSpeed: {
      type: Number,
      required: [true, "Average speed is required"],
      min: [0, "Speed cannot be negative"],
    },
    maxSpeed: {
      type: Number,
      required: [true, "Max speed is required"],
      min: [0, "Speed cannot be negative"],
    },
    routeDeviation: {
      type: Number,
      required: [true, "Route deviation is required"],
      min: [0, "Deviation cannot be negative"],
    },
    completionPercentage: {
      type: Number,
      required: [true, "Completion percentage is required"],
      min: [0, "Completion percentage cannot be negative"],
      max: [100, "Completion percentage cannot exceed 100"],
    },
    pausedDuration: {
      type: Number,
      required: [true, "Paused duration is required"],
      min: [0, "Paused duration cannot be negative"],
      default: 0,
    },
  },
  { _id: false }
);

// Planned route schema (embedded)
const PlannedRouteSchema = new Schema(
  {
    startLocation: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      address: { type: String },
    },
    endLocation: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      address: { type: String },
    },
    algorithm: {
      type: String,
      required: true,
      enum: ["astar", "dijkstra"],
    },
    pathCoordinates: [
      {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
      },
    ],
    distance: {
      type: Number,
      required: true,
      min: 0,
    },
    duration: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

// Trip schema
const TripSchema = new Schema({
  tripId: {
    type: String,
    required: [true, "Trip ID is required"],
    unique: true,
    trim: true,
    index: true,
  },
  userId: {
    type: String,
    required: [true, "User ID is required"],
    trim: true,
    index: true,
  },
  routeId: {
    type: String,
    required: [true, "Route ID is required"],
    trim: true,
  },
  startTime: {
    type: Date,
    required: [true, "Start time is required"],
  },
  endTime: {
    type: Date,
    required: [true, "End time is required"],
  },
  pausedIntervals: {
    type: [PausedIntervalSchema],
    default: [],
  },
  plannedRoute: {
    type: PlannedRouteSchema,
    required: [true, "Planned route is required"],
  },
  actualPath: {
    type: [LocationPointSchema],
    required: [true, "Actual path is required"],
    validate: {
      validator: function (path) {
        return path.length >= 1;
      },
      message: "Actual path must contain at least 1 location point",
    },
  },
  status: {
    type: String,
    required: [true, "Status is required"],
    enum: {
      values: ["completed", "cancelled", "in_progress"],
      message: "Status must be 'completed', 'cancelled', or 'in_progress'",
    },
    default: "in_progress",
  },
  analytics: {
    type: TripAnalyticsSchema,
    required: [true, "Analytics are required"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Add indexes for better query performance
TripSchema.index({ userId: 1, createdAt: -1 });
TripSchema.index({ routeId: 1 });
TripSchema.index({ status: 1 });
TripSchema.index({ tripId: 1 });

// Update the updatedAt field before saving
TripSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

// Instance methods
TripSchema.methods.toJSON = function () {
  const trip = this.toObject();
  return {
    id: trip._id,
    tripId: trip.tripId,
    userId: trip.userId,
    routeId: trip.routeId,
    startTime: trip.startTime,
    endTime: trip.endTime,
    pausedIntervals: trip.pausedIntervals,
    plannedRoute: trip.plannedRoute,
    actualPath: trip.actualPath,
    status: trip.status,
    analytics: trip.analytics,
    createdAt: trip.createdAt,
    updatedAt: trip.updatedAt,
  };
};

// Static methods
TripSchema.statics.findByUserId = function (userId) {
  return this.find({ userId }).sort({ createdAt: -1 });
};

TripSchema.statics.findByRouteId = function (routeId) {
  return this.find({ routeId }).sort({ createdAt: -1 });
};

TripSchema.statics.findCompletedTrips = function (userId) {
  return this.find({ userId, status: "completed" }).sort({ createdAt: -1 });
};

// Calculate trip analytics
TripSchema.methods.calculateAnalytics = function () {
  const actualPath = this.actualPath;
  const plannedRoute = this.plannedRoute;
  const startTime = this.startTime;
  const endTime = this.endTime;
  const pausedIntervals = this.pausedIntervals || [];

  if (actualPath.length < 2) {
    throw new Error("Insufficient location data for analytics calculation");
  }

  // Calculate actual distance
  let actualDistance = 0;
  for (let i = 1; i < actualPath.length; i++) {
    const prev = actualPath[i - 1];
    const curr = actualPath[i];
    actualDistance += calculateDistance(
      prev.latitude,
      prev.longitude,
      curr.latitude,
      curr.longitude
    );
  }

  // Calculate actual duration (excluding paused time)
  const totalDuration = (endTime.getTime() - startTime.getTime()) / 1000 / 60; // minutes
  const pausedDuration = pausedIntervals.reduce((total, interval) => {
    return (
      total +
      (interval.endTime.getTime() - interval.startTime.getTime()) / 1000 / 60
    );
  }, 0);
  const actualDuration = totalDuration - pausedDuration;

  // Calculate speeds
  const averageSpeed =
    actualDuration > 0 ? actualDistance / (actualDuration / 60) : 0; // km/h
  const maxSpeed = Math.max(...actualPath.map((point) => point.speed || 0));

  // Calculate route deviation
  let totalDeviation = 0;
  let deviationCount = 0;

  actualPath.forEach((actualPoint) => {
    let minDistance = Infinity;
    plannedRoute.pathCoordinates.forEach((plannedPoint) => {
      const distance =
        calculateDistance(
          actualPoint.latitude,
          actualPoint.longitude,
          plannedPoint.latitude,
          plannedPoint.longitude
        ) * 1000; // convert to meters
      minDistance = Math.min(minDistance, distance);
    });

    if (minDistance !== Infinity) {
      totalDeviation += minDistance;
      deviationCount++;
    }
  });

  const routeDeviation =
    deviationCount > 0 ? totalDeviation / deviationCount : 0;

  // Calculate completion percentage
  const plannedDistance = plannedRoute.distance;
  const completionPercentage = Math.min(
    (actualDistance / plannedDistance) * 100,
    100
  );

  this.analytics = {
    actualDistance,
    actualDuration,
    averageSpeed,
    maxSpeed,
    routeDeviation,
    completionPercentage,
    pausedDuration,
  };

  return this.analytics;
};

// Helper function to calculate distance between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const Trip = mongoose.model("Trip", TripSchema);

module.exports = { Trip };

const mongoose = require("mongoose");
const { Schema } = mongoose;

// Location schema for reuse
const LocationSchema = new Schema(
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
    address: {
      type: String,
      trim: true,
      maxlength: [500, "Address cannot exceed 500 characters"],
    },
  },
  { _id: false }
);

// Path coordinate schema
const PathCoordinateSchema = new Schema(
  {
    latitude: {
      type: Number,
      required: [true, "Path coordinate latitude is required"],
      min: [-90, "Latitude must be between -90 and 90"],
      max: [90, "Latitude must be between -90 and 90"],
    },
    longitude: {
      type: Number,
      required: [true, "Path coordinate longitude is required"],
      min: [-180, "Longitude must be between -180 and 180"],
      max: [180, "Longitude must be between -180 and 180"],
    },
  },
  { _id: false }
);

// Route schema
const RouteSchema = new Schema({
  userId: {
    type: String,
    required: [true, "User ID is required"],
    trim: true,
    minlength: [1, "User ID cannot be empty"],
  },
  startLocation: {
    type: LocationSchema,
    required: [true, "Start location is required"],
  },
  endLocation: {
    type: LocationSchema,
    required: [true, "End location is required"],
  },
  algorithm: {
    type: String,
    required: [true, "Algorithm is required"],
    enum: {
      values: ["astar", "dijkstra"],
      message: "Algorithm must be either 'astar' or 'dijkstra'",
    },
    default: "astar",
  },
  pathCoordinates: {
    type: [PathCoordinateSchema],
    required: [true, "Path coordinates are required"],
    validate: {
      validator: function (coordinates) {
        return coordinates.length >= 2;
      },
      message: "Path must contain at least 2 coordinates (start and end)",
    },
  },
  distance: {
    type: Number,
    required: [true, "Distance is required"],
    min: [0, "Distance cannot be negative"],
  },
  duration: {
    type: Number,
    required: [true, "Duration is required"],
    min: [0, "Duration cannot be negative"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Add indexes for better query performance
RouteSchema.index({ userId: 1, createdAt: -1 });
RouteSchema.index({ algorithm: 1 });

// Instance methods
RouteSchema.methods.toJSON = function () {
  const route = this.toObject();
  return {
    id: route._id,
    userId: route.userId,
    startLocation: route.startLocation,
    endLocation: route.endLocation,
    algorithm: route.algorithm,
    pathCoordinates: route.pathCoordinates,
    distance: route.distance,
    duration: route.duration,
    createdAt: route.createdAt,
  };
};

// Static methods
RouteSchema.statics.findByUserId = function (userId) {
  return this.find({ userId }).sort({ createdAt: -1 });
};

RouteSchema.statics.findByAlgorithm = function (algorithm) {
  return this.find({ algorithm });
};

// Pre-save validation
RouteSchema.pre("save", function (next) {
  // Validate that start and end locations are different
  if (
    this.startLocation.latitude === this.endLocation.latitude &&
    this.startLocation.longitude === this.endLocation.longitude
  ) {
    next(new Error("Start and end locations cannot be the same"));
    return;
  }

  next();
});

const Route = mongoose.model("Route", RouteSchema);

module.exports = { Route };

const mongoose = require("mongoose");
const { Schema } = mongoose;

// UserPreferences schema
const UserPreferencesSchema = new Schema({
  userId: {
    type: String,
    required: [true, "User ID is required"],
    unique: true,
    trim: true,
    minlength: [1, "User ID cannot be empty"],
    index: true,
  },
  defaultAlgorithm: {
    type: String,
    required: [true, "Default algorithm is required"],
    enum: {
      values: ["astar", "dijkstra"],
      message: "Default algorithm must be either 'astar' or 'dijkstra'",
    },
    default: "astar",
  },
  locationPermissions: {
    type: Boolean,
    required: [true, "Location permissions setting is required"],
    default: false,
  },
  mapStyle: {
    type: String,
    required: [true, "Map style is required"],
    enum: {
      values: ["standard", "satellite", "terrain"],
      message: "Map style must be 'standard', 'satellite', or 'terrain'",
    },
    default: "standard",
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update the updatedAt field before saving
UserPreferencesSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

// Instance methods
UserPreferencesSchema.methods.toJSON = function () {
  const preferences = this.toObject();
  return {
    id: preferences._id,
    userId: preferences.userId,
    defaultAlgorithm: preferences.defaultAlgorithm,
    locationPermissions: preferences.locationPermissions,
    mapStyle: preferences.mapStyle,
    updatedAt: preferences.updatedAt,
  };
};

// Static methods
UserPreferencesSchema.statics.findByUserId = function (userId) {
  return this.findOne({ userId });
};

UserPreferencesSchema.statics.createDefaultPreferences = function (userId) {
  return this.create({
    userId,
    defaultAlgorithm: "astar",
    locationPermissions: false,
    mapStyle: "standard",
  });
};

UserPreferencesSchema.statics.updatePreferences = function (userId, updates) {
  return this.findOneAndUpdate(
    { userId },
    { ...updates, updatedAt: new Date() },
    { new: true, upsert: true, runValidators: true }
  );
};

const UserPreferences = mongoose.model(
  "UserPreferences",
  UserPreferencesSchema
);

module.exports = { UserPreferences };

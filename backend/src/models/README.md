# Data Models Implementation Summary

This directory contains the MongoDB data models and schemas for the pathfinding map application.

## Models Implemented

### 1. Route Model (`Route.ts`)

- **Purpose**: Stores calculated routes with pathfinding algorithm results
- **Fields**:

  - `userId`: String identifier for the user
  - `startLocation`: Object with latitude, longitude, and optional address
  - `endLocation`: Object with latitude, longitude, and optional address
  - `algorithm`: Enum ("astar" | "dijkstra") for the pathfinding algorithm used
  - `pathCoordinates`: Array of coordinate objects representing the calculated path
  - `distance`: Number representing total route distance
  - `duration`: Number representing estimated travel duration
  - `createdAt`: Timestamp for when the route was calculated

- **Validation**:

  - Coordinates must be within valid latitude/longitude ranges
  - Start and end locations cannot be identical
  - Path must contain at least 2 coordinates
  - Distance and duration must be non-negative numbers

- **Indexes**:
  - Compound index on `userId` and `createdAt` for efficient user route history queries
  - Index on `algorithm` for algorithm-based filtering

### 2. UserPreferences Model (`UserPreferences.ts`)

- **Purpose**: Stores user preferences for algorithm selection and app settings
- **Fields**:

  - `userId`: Unique string identifier for the user
  - `defaultAlgorithm`: Default pathfinding algorithm preference ("astar" | "dijkstra")
  - `locationPermissions`: Boolean indicating if location permissions are granted
  - `mapStyle`: Map display style preference ("standard" | "satellite" | "terrain")
  - `updatedAt`: Timestamp for when preferences were last modified

- **Validation**:
  - UserId must be unique and non-empty
  - Algorithm must be valid enum value
  - Map style must be one of the supported options

## Database Configuration (`../config/database.ts`)

Enhanced database connection utilities with:

- **Retry Logic**: Automatic reconnection with configurable retry attempts
- **Connection Monitoring**: Event handlers for connection state changes
- **Graceful Shutdown**: Proper cleanup on application termination
- **Error Handling**: Comprehensive error logging and recovery
- **Connection Pooling**: Optimized connection management

## Validation Utilities (`../utils/validation.ts`)

Comprehensive validation functions for:

- **Coordinate Validation**: Ensures latitude/longitude values are within valid ranges
- **Location Validation**: Validates location objects with coordinates and optional addresses
- **Route Data Validation**: Complete validation for route creation with detailed error reporting
- **User Preferences Validation**: Validates preference updates with type checking
- **Data Sanitization**: Cleans and normalizes input data before database operations

## Usage Examples

### Creating a Route

```typescript
import { Route } from "./models";

const route = new Route({
  userId: "user123",
  startLocation: {
    latitude: 40.7128,
    longitude: -74.006,
    address: "New York, NY",
  },
  endLocation: {
    latitude: 34.0522,
    longitude: -118.2437,
    address: "Los Angeles, CA",
  },
  algorithm: "astar",
  pathCoordinates: [
    { latitude: 40.7128, longitude: -74.006 },
    { latitude: 34.0522, longitude: -118.2437 },
  ],
  distance: 2445.5,
  duration: 2700,
});

await route.save();
```

### Managing User Preferences

```typescript
import { UserPreferences } from "./models";

// Create default preferences
const preferences = await UserPreferences.createDefaultPreferences("user123");

// Update preferences
await UserPreferences.updatePreferences("user123", {
  defaultAlgorithm: "dijkstra",
  locationPermissions: true,
});
```

## Requirements Satisfied

- **5.1**: Route data storage in MongoDB with comprehensive schema
- **5.2**: User preferences persistence with algorithm selection
- **5.4**: Route data includes all required fields (timestamp, locations, algorithm, path)

All models include proper validation, error handling, and are ready for integration with the API endpoints.

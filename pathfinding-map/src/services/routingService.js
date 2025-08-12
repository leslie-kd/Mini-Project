/**
 * Real-world routing service using OpenRouteService API
 * Provides turn-by-turn navigation and road-based routing
 */

import apiService from './apiService';
import polyline from '@mapbox/polyline';

const OPENROUTE_BASE_URL = 'https://api.openrouteservice.org/v2';
const OPENROUTE_API_KEY = process.env.EXPO_PUBLIC_OPENROUTE_API_KEY;

// Check if API key is missing
if (!OPENROUTE_API_KEY || OPENROUTE_API_KEY === 'your_actual_api_key_here') {
  console.warn(
    '⚠️ OpenRouteService API key is missing or invalid. Please set it in your .env file.'
  );
}

class RoutingService {
  /**
   * Calculate real-world route using OpenRouteService
   */
  async calculateRealWorldRoute(
    startLocation,
    endLocation,
    algorithm = 'astar'
  ) {
    // Always use driving-car profile for real-world roads, but track the algorithm used
    const profile = 'driving-car';
    try {
      console.log('🚗 Calculating real-world route...');
      console.log('📍 From:', startLocation);
      console.log('📍 To:', endLocation);
      console.log('🛣️ Profile:', profile);

      const coordinates = [
        [startLocation.longitude, startLocation.latitude],
        [endLocation.longitude, endLocation.latitude],
      ];

      const requestBody = {
        coordinates,
        format: 'geojson',
        instructions: true,
        geometry: true,
        elevation: false,
        extra_info: ['waytype', 'surface'],
        options: {
          avoid_features: ['ferries'],
          vehicle_type: profile === 'driving-car' ? 'car' : 'hgv',
        },
      };

      // Try different API key formats
      let response;
      try {
        // First try with Bearer token format (for JWT tokens)
        console.log('🔑 Trying with Bearer token format...');
        response = await fetch(`${OPENROUTE_BASE_URL}/directions/${profile}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${OPENROUTE_API_KEY}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            coordinates,
            instructions: true,
            geometry: true,
            elevation: false,
            extra_info: ['waytype', 'surface'],
            options: {
              avoid_features: ['ferries'],
            },
          }),
        });

        // If that fails, try with Authorization header directly
        if (response.status === 401 || response.status === 403) {
          console.log('🔑 Trying with direct Authorization header...');
          response = await fetch(
            `${OPENROUTE_BASE_URL}/directions/${profile}/geojson`,
            {
              method: 'POST',
              headers: {
                Authorization: OPENROUTE_API_KEY,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify(requestBody),
            }
          );
        }

        // If that still fails, try with api-key header
        if (response.status === 401 || response.status === 403) {
          console.log('🔑 Trying with api-key header...');
          response = await fetch(
            `${OPENROUTE_BASE_URL}/directions/${profile}/geojson`,
            {
              method: 'POST',
              headers: {
                'api-key': OPENROUTE_API_KEY,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify(requestBody),
            }
          );
        }
      } catch (error) {
        console.error('❌ Network error during API request:', error);
        throw error;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        // Provide more user-friendly error messages based on status code
        if (response.status === 404) {
          throw new Error(
            'No route found. The locations may be too far apart or not connected by roads.'
          );
        } else if (response.status === 413) {
          throw new Error(
            'The route is too long. Please choose closer locations.'
          );
        } else {
          throw new Error(
            `OpenRouteService API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`
          );
        }
      }

      const data = await response.json();

      if (!data.routes || data.routes.length === 0) {
        throw new Error(
          'No route found. The distance may be too long or there is no available path between these locations.'
        );
      }

      const route = data.routes[0];
      const geometry = route.geometry;
      const summary = route.summary;

      // Convert coordinates to the format expected by the app
      // For the standard OpenRouteService endpoint, we need to decode the geometry
      let pathCoordinates = [];

      // Try to extract coordinates from the geometry (encoded polyline or coordinates array)
      if (geometry && typeof geometry === 'string') {
        // Encoded polyline - decode it to get actual route coordinates
        console.log('📍 Geometry is encoded polyline, decoding...');
        try {
          const decodedCoordinates = polyline.decode(geometry);
          pathCoordinates = decodedCoordinates.map(coord => ({
            latitude: coord[0],
            longitude: coord[1],
          }));
          console.log(
            `📍 Decoded ${pathCoordinates.length} route points from polyline`
          );
        } catch (decodeError) {
          console.warn(
            '⚠️ Failed to decode polyline, using intermediate points:',
            decodeError
          );
          pathCoordinates = this.createIntermediatePoints(
            startLocation,
            endLocation,
            10
          );
        }
      } else if (
        geometry &&
        geometry.coordinates &&
        Array.isArray(geometry.coordinates)
      ) {
        // GeoJSON LineString format: [[lon, lat], [lon, lat], ...]
        pathCoordinates = geometry.coordinates.map(coord => ({
          latitude: coord[1],
          longitude: coord[0],
        }));
        console.log(
          `📍 Extracted ${pathCoordinates.length} route points from GeoJSON geometry`
        );
      } else if (Array.isArray(geometry)) {
        // Direct array format
        pathCoordinates = geometry.map(coord => ({
          latitude: coord[1],
          longitude: coord[0],
        }));
        console.log(
          `📍 Extracted ${pathCoordinates.length} route points from array`
        );
      } else {
        // Create intermediate points based on turn-by-turn instructions
        console.log('📍 Creating route points from turn-by-turn instructions');
        pathCoordinates = this.createRouteFromInstructions(
          startLocation,
          endLocation,
          route.segments
        );
      }

      // Extract turn-by-turn instructions
      const instructions =
        route.segments?.[0]?.steps?.map(step => ({
          instruction: step.instruction,
          distance: step.distance,
          duration: step.duration,
          type: step.type,
          name: step.name || '',
          wayPoints: step.way_points,
        })) || [];

      const routeData = {
        pathCoordinates,
        distance: summary.distance / 1000, // Convert to km
        duration: summary.duration / 60, // Convert to minutes
        instructions,
        algorithm, // Use the original algorithm name (astar or dijkstra)
        profile, // Keep the profile for internal use
        bbox: route.bbox,
        wayPoints: route.way_points,
        isRealWorldRoute: true,
      };

      console.log('✅ Real-world route calculated:', {
        distance: routeData.distance,
        duration: routeData.duration,
        points: pathCoordinates.length,
        instructions: instructions.length,
      });

      return {
        success: true,
        data: routeData,
      };
    } catch (error) {
      console.error('❌ Real-world routing error:', error);

      // Don't fallback to straight lines for specific routing errors
      if (
        error.message.includes('No route found') ||
        error.message.includes('too long')
      ) {
        throw error;
      }

      // For API key errors or network issues, use the fallback
      console.warn('⚠️ Falling back to straight-line routing due to API error');
      return this.calculateFallbackRoute(startLocation, endLocation);
    }
  }

  /**
   * Fallback to straight-line route when real-world routing fails
   */
  calculateFallbackRoute(startLocation, endLocation) {
    try {
      const pathCoordinates = [
        {
          latitude: startLocation.latitude,
          longitude: startLocation.longitude,
        },
        { latitude: endLocation.latitude, longitude: endLocation.longitude },
      ];

      // Calculate straight-line distance using Haversine formula
      const distance = this.calculateHaversineDistance(
        startLocation.latitude,
        startLocation.longitude,
        endLocation.latitude,
        endLocation.longitude
      );

      // Estimate duration assuming average speed of 50 km/h
      const duration = (distance / 50) * 60;

      return {
        success: true,
        data: {
          pathCoordinates,
          distance,
          duration,
          instructions: [
            {
              instruction: `Head straight to destination (${distance.toFixed(1)} km)`,
              distance: distance * 1000,
              duration: duration * 60,
              type: 'straight',
              name: 'Direct route',
            },
          ],
          algorithm: 'astar', // Default to A* for fallback routes
          profile: 'fallback',
          isRealWorldRoute: false,
          isFallback: true,
        },
      };
    } catch (error) {
      console.error('❌ Fallback route calculation failed:', error);
      return {
        success: false,
        error: 'Failed to calculate route',
      };
    }
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Create intermediate points between start and end locations
   */
  createIntermediatePoints(startLocation, endLocation, numPoints = 10) {
    const points = [];

    for (let i = 0; i <= numPoints; i++) {
      const ratio = i / numPoints;
      const lat =
        startLocation.latitude +
        (endLocation.latitude - startLocation.latitude) * ratio;
      const lng =
        startLocation.longitude +
        (endLocation.longitude - startLocation.longitude) * ratio;

      points.push({
        latitude: lat,
        longitude: lng,
      });
    }

    console.log(
      `📍 Created ${points.length} intermediate points for route visualization`
    );
    return points;
  }

  /**
   * Create route coordinates from turn-by-turn instructions
   */
  createRouteFromInstructions(startLocation, endLocation, segments) {
    const points = [startLocation];

    // If we have segments with waypoints, use them
    if (segments && segments.length > 0) {
      segments.forEach(segment => {
        if (segment.steps) {
          segment.steps.forEach(step => {
            if (step.way_points && step.way_points.length > 0) {
              // Add waypoints from the step
              step.way_points.forEach(waypoint => {
                if (waypoint.latitude && waypoint.longitude) {
                  points.push({
                    latitude: waypoint.latitude,
                    longitude: waypoint.longitude,
                  });
                }
              });
            }
          });
        }
      });
    }

    // Always end with the destination
    points.push(endLocation);

    // If we don't have enough points, create intermediate ones
    if (points.length < 5) {
      return this.createIntermediatePoints(startLocation, endLocation, 8);
    }

    console.log(`📍 Created ${points.length} route points from instructions`);
    return points;
  }

  /**
   * Get available routing profiles
   */
  getAvailableProfiles() {
    return [
      {
        id: 'astar',
        name: 'A* Algorithm',
        description: 'Optimized pathfinding using heuristic approach',
        icon: '🚗',
      },
      {
        id: 'dijkstra',
        name: "Dijkstra's Algorithm",
        description: 'Classic shortest path algorithm',
        icon: '🚗',
      },
    ];
  }

  /**
   * Validate coordinates for routing
   */
  validateCoordinates(startLocation, endLocation) {
    const isValidCoord = coord => {
      return (
        coord &&
        typeof coord.latitude === 'number' &&
        typeof coord.longitude === 'number' &&
        coord.latitude >= -90 &&
        coord.latitude <= 90 &&
        coord.longitude >= -180 &&
        coord.longitude <= 180
      );
    };

    if (!isValidCoord(startLocation)) {
      throw new Error('Invalid start location coordinates');
    }

    if (!isValidCoord(endLocation)) {
      throw new Error('Invalid end location coordinates');
    }

    // Check if coordinates are the same
    if (
      startLocation.latitude === endLocation.latitude &&
      startLocation.longitude === endLocation.longitude
    ) {
      throw new Error('Start and end locations cannot be the same');
    }

    return true;
  }
}

export default new RoutingService();

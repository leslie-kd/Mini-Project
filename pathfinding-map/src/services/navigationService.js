/**
 * Navigation service for turn-by-turn guidance, route deviation detection,
 * waypoint management, and offline map caching
 */

import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system';
import * as Location from 'expo-location';
import locationService from './locationService';
import routingService from './routingService';
import errorService from './errorService';

class NavigationService {
  constructor() {
    this.isNavigating = false;
    this.isSpeaking = false;
    this.isVoiceGuidanceEnabled = true;
    this.currentRoute = null;
    this.currentInstruction = null;
    this.nextInstructionIndex = 0;
    this.waypoints = [];
    this.offlineMapCache = {};
    this.deviationCheckInterval = null;
    this.deviationThreshold = 50; // meters
    this.lastSpokenTime = 0;
    this.minTimeBetweenInstructions = 5000; // 5 seconds
    this.offlineMapsDirectory = `${FileSystem.documentDirectory}offline_maps/`;
  }

  /**
   * Start navigation with turn-by-turn guidance
   * @param {Object} route - Route object with path coordinates and instructions
   * @param {boolean} enableVoice - Whether to enable voice guidance
   * @returns {Promise<boolean>} Success status
   */
  async startNavigation(route, enableVoice = true) {
    try {
      if (!route || !route.pathCoordinates || !route.instructions) {
        throw new Error('Invalid route data for navigation');
      }

      this.isNavigating = true;
      this.currentRoute = route;
      this.nextInstructionIndex = 0;
      this.isVoiceGuidanceEnabled = enableVoice;

      console.log(
        '🧭 Starting navigation with',
        route.instructions.length,
        'instructions'
      );

      // Start deviation detection
      this.startDeviationDetection();

      // Announce first instruction if voice is enabled
      if (this.isVoiceGuidanceEnabled && route.instructions.length > 0) {
        this.announceInstruction(route.instructions[0]);
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to start navigation:', error);
      errorService.logError(error, {
        context: 'navigationService.startNavigation',
      });
      return false;
    }
  }

  /**
   * Stop active navigation
   */
  stopNavigation() {
    this.isNavigating = false;
    this.currentRoute = null;
    this.currentInstruction = null;
    this.nextInstructionIndex = 0;

    // Stop any active speech
    if (this.isSpeaking) {
      Speech.stop();
      this.isSpeaking = false;
    }

    // Stop deviation detection
    this.stopDeviationDetection();

    console.log('🛑 Navigation stopped');
  }

  /**
   * Toggle voice guidance on/off
   * @param {boolean} enabled - Whether voice guidance should be enabled
   * @returns {boolean} New voice guidance state
   */
  toggleVoiceGuidance(enabled) {
    this.isVoiceGuidanceEnabled = enabled;

    // Stop any active speech if disabling
    if (!enabled && this.isSpeaking) {
      Speech.stop();
      this.isSpeaking = false;
    }

    console.log(`🔊 Voice guidance ${enabled ? 'enabled' : 'disabled'}`);
    return this.isVoiceGuidanceEnabled;
  }

  /**
   * Announce instruction via speech
   * @param {Object} instruction - Instruction object to announce
   */
  async announceInstruction(instruction) {
    if (!this.isVoiceGuidanceEnabled || !instruction) return;

    // Prevent too frequent announcements
    const now = Date.now();
    if (now - this.lastSpokenTime < this.minTimeBetweenInstructions) {
      return;
    }

    try {
      // Format the instruction for speech
      const text = this.formatInstructionForSpeech(instruction);

      // Stop any current speech
      if (this.isSpeaking) {
        await Speech.stop();
      }

      this.isSpeaking = true;
      this.lastSpokenTime = now;

      await Speech.speak(text, {
        language: 'en-US',
        pitch: 1.0,
        rate: 0.9,
        onDone: () => {
          this.isSpeaking = false;
        },
        onError: error => {
          console.error('❌ Speech error:', error);
          this.isSpeaking = false;
        },
      });

      this.currentInstruction = instruction;
    } catch (error) {
      console.error('❌ Failed to announce instruction:', error);
      this.isSpeaking = false;
    }
  }

  /**
   * Format instruction for speech output
   * @param {Object} instruction - Instruction object
   * @returns {string} Formatted instruction text
   */
  formatInstructionForSpeech(instruction) {
    if (!instruction) return '';

    // Clean up the instruction text
    let text = instruction.instruction || '';

    // Add distance information
    if (instruction.distance) {
      const distance = instruction.distance;
      let distanceText;

      if (distance < 100) {
        distanceText = `${Math.round(distance)} meters`;
      } else if (distance < 1000) {
        distanceText = `${Math.round(distance / 100) * 100} meters`;
      } else {
        distanceText = `${(distance / 1000).toFixed(1)} kilometers`;
      }

      text = `In ${distanceText}, ${text}`;
    }

    return text;
  }

  /**
   * Update navigation based on current location
   * @param {Object} currentLocation - Current GPS location
   * @returns {Object|null} Updated navigation state or null if not navigating
   */
  updateNavigation(currentLocation) {
    if (!this.isNavigating || !this.currentRoute || !currentLocation) {
      return null;
    }

    try {
      const { instructions, pathCoordinates } = this.currentRoute;

      if (!instructions || instructions.length === 0) {
        return null;
      }

      // Find the closest point on the route
      const closestPointInfo = this.findClosestPointOnRoute(
        currentLocation,
        pathCoordinates
      );

      // Check if we need to announce the next instruction
      if (this.nextInstructionIndex < instructions.length) {
        const nextInstruction = instructions[this.nextInstructionIndex];

        // Check if we're approaching the next instruction point
        if (nextInstruction.wayPoints && nextInstruction.wayPoints.length > 0) {
          const instructionPointIndex = nextInstruction.wayPoints[0];

          // If we're close to or past the instruction point
          if (closestPointInfo.index >= instructionPointIndex - 3) {
            this.announceInstruction(nextInstruction);
            this.nextInstructionIndex++;
          }
        }
      }

      // Check if we've reached the destination
      if (closestPointInfo.index >= pathCoordinates.length - 3) {
        this.announceInstruction({
          instruction: 'You have reached your destination',
          distance: 0,
          type: 'arrive',
        });
      }

      return {
        closestPointIndex: closestPointInfo.index,
        distanceToRoute: closestPointInfo.distance,
        nextInstructionIndex: this.nextInstructionIndex,
        currentInstruction: this.currentInstruction,
        isOffRoute: closestPointInfo.distance > this.deviationThreshold,
      };
    } catch (error) {
      console.error('❌ Navigation update error:', error);
      return null;
    }
  }

  /**
   * Find the closest point on the route to the current location
   * @param {Object} currentLocation - Current GPS location
   * @param {Array} pathCoordinates - Route path coordinates
   * @returns {Object} Closest point information
   */
  findClosestPointOnRoute(currentLocation, pathCoordinates) {
    let closestDistance = Infinity;
    let closestIndex = 0;

    for (let i = 0; i < pathCoordinates.length; i++) {
      const distance = locationService.calculateDistance(
        currentLocation,
        pathCoordinates[i]
      );

      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = i;
      }
    }

    return {
      index: closestIndex,
      distance: closestDistance * 1000, // Convert to meters
      coordinate: pathCoordinates[closestIndex],
    };
  }

  /**
   * Start route deviation detection
   */
  startDeviationDetection() {
    // Clear any existing interval
    this.stopDeviationDetection();

    // Check for route deviation every 10 seconds
    this.deviationCheckInterval = setInterval(async () => {
      if (!this.isNavigating || !this.currentRoute) {
        this.stopDeviationDetection();
        return;
      }

      try {
        // Get current location
        const location = await locationService.getCurrentLocation();

        // Find closest point on route
        const closestPointInfo = this.findClosestPointOnRoute(
          location,
          this.currentRoute.pathCoordinates
        );

        // Check if we're off route
        if (closestPointInfo.distance > this.deviationThreshold) {
          console.log(
            '⚠️ Route deviation detected:',
            closestPointInfo.distance.toFixed(0),
            'meters from route'
          );

          // Announce deviation if voice guidance is enabled
          if (this.isVoiceGuidanceEnabled) {
            this.announceInstruction({
              instruction: 'You are off route. Recalculating.',
              type: 'off-route',
            });
          }

          // Recalculate route
          await this.recalculateRoute(location);
        }
      } catch (error) {
        console.warn('⚠️ Deviation check error:', error.message);
      }
    }, 10000); // Check every 10 seconds
  }

  /**
   * Stop route deviation detection
   */
  stopDeviationDetection() {
    if (this.deviationCheckInterval) {
      clearInterval(this.deviationCheckInterval);
      this.deviationCheckInterval = null;
    }
  }

  /**
   * Recalculate route when deviation is detected
   * @param {Object} currentLocation - Current GPS location
   * @returns {Promise<boolean>} Success status
   */
  async recalculateRoute(currentLocation) {
    if (!this.currentRoute || !this.currentRoute.pathCoordinates) {
      return false;
    }

    try {
      console.log('🔄 Recalculating route...');

      // Get the original destination
      const destination =
        this.currentRoute.pathCoordinates[
          this.currentRoute.pathCoordinates.length - 1
        ];

      // Calculate new route from current location to destination
      const result = await routingService.calculateRealWorldRoute(
        currentLocation,
        destination,
        this.currentRoute.profile || 'driving-car'
      );

      if (result.success && result.data) {
        console.log('✅ Route recalculated successfully');

        // Update current route
        this.currentRoute = result.data;
        this.nextInstructionIndex = 0;

        // Announce first instruction of new route
        if (
          this.isVoiceGuidanceEnabled &&
          result.data.instructions.length > 0
        ) {
          this.announceInstruction({
            instruction:
              'Route recalculated. ' + result.data.instructions[0].instruction,
            distance: result.data.instructions[0].distance,
            type: result.data.instructions[0].type,
          });
        }

        return true;
      } else {
        console.error('❌ Route recalculation failed');
        return false;
      }
    } catch (error) {
      console.error('❌ Route recalculation error:', error);
      return false;
    }
  }

  /**
   * Add waypoint to the current route
   * @param {Object} waypoint - Waypoint location {latitude, longitude, name}
   * @returns {Promise<boolean>} Success status
   */
  async addWaypoint(waypoint) {
    try {
      if (!waypoint || !waypoint.latitude || !waypoint.longitude) {
        throw new Error('Invalid waypoint data');
      }

      // Add to waypoints array
      this.waypoints.push({
        ...waypoint,
        id: `waypoint_${Date.now()}`,
        timestamp: new Date().toISOString(),
      });

      console.log('📍 Waypoint added:', waypoint.name || 'Unnamed waypoint');

      // If we're currently navigating, recalculate route with waypoints
      if (this.isNavigating && this.currentRoute) {
        await this.recalculateRouteWithWaypoints();
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to add waypoint:', error);
      return false;
    }
  }

  /**
   * Remove waypoint from the current route
   * @param {string} waypointId - ID of waypoint to remove
   * @returns {Promise<boolean>} Success status
   */
  async removeWaypoint(waypointId) {
    try {
      const initialLength = this.waypoints.length;
      this.waypoints = this.waypoints.filter(wp => wp.id !== waypointId);

      if (this.waypoints.length < initialLength) {
        console.log('🗑️ Waypoint removed:', waypointId);

        // If we're currently navigating, recalculate route with updated waypoints
        if (this.isNavigating && this.currentRoute) {
          await this.recalculateRouteWithWaypoints();
        }

        return true;
      } else {
        console.warn('⚠️ Waypoint not found:', waypointId);
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to remove waypoint:', error);
      return false;
    }
  }

  /**
   * Recalculate route with current waypoints
   * @returns {Promise<boolean>} Success status
   */
  async recalculateRouteWithWaypoints() {
    if (!this.currentRoute || this.waypoints.length === 0) {
      return false;
    }

    try {
      console.log('🔄 Recalculating route with waypoints...');

      // Get current location
      const currentLocation = await locationService.getCurrentLocation();

      // Get the original destination
      const destination =
        this.currentRoute.pathCoordinates[
          this.currentRoute.pathCoordinates.length - 1
        ];

      // Sort waypoints by optimal order (this is a simplified approach)
      // For a real implementation, you would use a TSP algorithm
      const sortedWaypoints = [...this.waypoints].sort((a, b) => {
        const distA = locationService.calculateDistance(currentLocation, a);
        const distB = locationService.calculateDistance(currentLocation, b);
        return distA - distB;
      });

      // Calculate route segments
      let currentPoint = currentLocation;
      let combinedRoute = {
        pathCoordinates: [],
        instructions: [],
        distance: 0,
        duration: 0,
        profile: this.currentRoute.profile || 'driving-car',
      };

      // Calculate route through each waypoint
      for (const waypoint of sortedWaypoints) {
        const result = await routingService.calculateRealWorldRoute(
          currentPoint,
          waypoint,
          this.currentRoute.profile || 'driving-car'
        );

        if (result.success && result.data) {
          // Add segment to combined route
          combinedRoute.pathCoordinates = [
            ...combinedRoute.pathCoordinates,
            ...result.data.pathCoordinates,
          ];

          combinedRoute.instructions = [
            ...combinedRoute.instructions,
            ...result.data.instructions,
          ];

          combinedRoute.distance += result.data.distance;
          combinedRoute.duration += result.data.duration;

          // Update current point for next segment
          currentPoint = waypoint;
        } else {
          console.error(
            '❌ Failed to calculate route segment to waypoint:',
            waypoint.name || 'Unnamed'
          );
        }
      }

      // Calculate final segment to destination
      const finalResult = await routingService.calculateRealWorldRoute(
        currentPoint,
        destination,
        this.currentRoute.profile || 'driving-car'
      );

      if (finalResult.success && finalResult.data) {
        // Add final segment to combined route
        combinedRoute.pathCoordinates = [
          ...combinedRoute.pathCoordinates,
          ...finalResult.data.pathCoordinates,
        ];

        combinedRoute.instructions = [
          ...combinedRoute.instructions,
          ...finalResult.data.instructions,
        ];

        combinedRoute.distance += finalResult.data.distance;
        combinedRoute.duration += finalResult.data.duration;

        // Update current route
        this.currentRoute = combinedRoute;
        this.nextInstructionIndex = 0;

        console.log('✅ Route with waypoints calculated successfully');

        // Announce first instruction of new route
        if (
          this.isVoiceGuidanceEnabled &&
          combinedRoute.instructions.length > 0
        ) {
          this.announceInstruction({
            instruction:
              'Route updated with waypoints. ' +
              combinedRoute.instructions[0].instruction,
            distance: combinedRoute.instructions[0].distance,
            type: combinedRoute.instructions[0].type,
          });
        }

        return true;
      } else {
        console.error(
          '❌ Failed to calculate final route segment to destination'
        );
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to recalculate route with waypoints:', error);
      return false;
    }
  }

  /**
   * Initialize offline map cache directory
   * @returns {Promise<boolean>} Success status
   */
  async initOfflineMapCache() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.offlineMapsDirectory);

      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.offlineMapsDirectory, {
          intermediates: true,
        });
      }

      console.log('📁 Offline maps directory initialized');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize offline maps directory:', error);
      return false;
    }
  }

  /**
   * Cache map tiles for offline use
   * @param {Object} region - Map region to cache {latitude, longitude, latitudeDelta, longitudeDelta}
   * @param {number} zoomLevels - Number of zoom levels to cache
   * @returns {Promise<Object>} Cache status
   */
  async cacheMapRegion(region, zoomLevels = 3) {
    try {
      await this.initOfflineMapCache();

      console.log('🗺️ Caching map region:', region);

      // Calculate tile coordinates from region
      const centerLat = region.latitude;
      const centerLng = region.longitude;
      const latDelta = region.latitudeDelta;
      const lngDelta = region.longitudeDelta;

      // Calculate bounds
      const northLat = centerLat + latDelta / 2;
      const southLat = centerLat - latDelta / 2;
      const eastLng = centerLng + lngDelta / 2;
      const westLng = centerLng - lngDelta / 2;

      // Calculate zoom level based on deltas
      const baseZoom = Math.round(
        Math.log2(360 / Math.max(latDelta, lngDelta))
      );

      // Cache tiles for each zoom level
      let totalTiles = 0;
      let cachedTiles = 0;

      for (let zoom = baseZoom; zoom < baseZoom + zoomLevels; zoom++) {
        // Convert bounds to tile coordinates
        const nwTile = this.latLngToTile(northLat, westLng, zoom);
        const seTile = this.latLngToTile(southLat, eastLng, zoom);

        // Download tiles
        for (let x = nwTile.x; x <= seTile.x; x++) {
          for (let y = nwTile.y; y <= seTile.y; y++) {
            totalTiles++;

            const tileUrl = `https://a.tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
            const tileFilename = `${this.offlineMapsDirectory}tile_${zoom}_${x}_${y}.png`;

            try {
              const tileInfo = await FileSystem.getInfoAsync(tileFilename);

              if (!tileInfo.exists) {
                await FileSystem.downloadAsync(tileUrl, tileFilename);
              }

              cachedTiles++;
              this.offlineMapCache[`${zoom}/${x}/${y}`] = tileFilename;
            } catch (tileError) {
              console.warn(
                `⚠️ Failed to cache tile ${zoom}/${x}/${y}:`,
                tileError.message
              );
            }
          }
        }
      }

      console.log(`✅ Cached ${cachedTiles}/${totalTiles} map tiles`);

      return {
        success: true,
        totalTiles,
        cachedTiles,
        region,
      };
    } catch (error) {
      console.error('❌ Failed to cache map region:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Convert latitude/longitude to tile coordinates
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {number} zoom - Zoom level
   * @returns {Object} Tile coordinates {x, y}
   */
  latLngToTile(lat, lng, zoom) {
    const n = Math.pow(2, zoom);
    const x = Math.floor(((lng + 180) / 360) * n);
    const y = Math.floor(
      ((1 -
        Math.log(
          Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)
        ) /
          Math.PI) /
        2) *
        n
    );
    return { x, y };
  }

  /**
   * Get cached tile URL if available
   * @param {number} x - Tile X coordinate
   * @param {number} y - Tile Y coordinate
   * @param {number} zoom - Zoom level
   * @returns {string|null} Local tile URL or null if not cached
   */
  getCachedTileUrl(x, y, zoom) {
    const key = `${zoom}/${x}/${y}`;
    return this.offlineMapCache[key] || null;
  }

  /**
   * Check if offline maps are available
   * @returns {Promise<boolean>} Whether offline maps are available
   */
  async hasOfflineMaps() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.offlineMapsDirectory);

      if (!dirInfo.exists) {
        return false;
      }

      const contents = await FileSystem.readDirectoryAsync(
        this.offlineMapsDirectory
      );
      return contents.length > 0;
    } catch (error) {
      console.error('❌ Failed to check offline maps:', error);
      return false;
    }
  }

  /**
   * Clear offline map cache
   * @returns {Promise<boolean>} Success status
   */
  async clearOfflineMapCache() {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.offlineMapsDirectory);

      if (dirInfo.exists) {
        await FileSystem.deleteAsync(this.offlineMapsDirectory);
        await FileSystem.makeDirectoryAsync(this.offlineMapsDirectory, {
          intermediates: true,
        });
      }

      this.offlineMapCache = {};
      console.log('🧹 Offline map cache cleared');

      return true;
    } catch (error) {
      console.error('❌ Failed to clear offline map cache:', error);
      return false;
    }
  }
}

export default new NavigationService();

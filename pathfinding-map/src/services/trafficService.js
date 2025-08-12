/**
 * Traffic Service for integrating traffic data into route calculations
 */
import apiService from './apiService';

class TrafficService {
  constructor() {
    this.trafficData = new Map();
    this.lastUpdate = null;
    this.updateInterval = 5 * 60 * 1000; // 5 minutes
    this.isEnabled = true;
  }

  /**
   * Enable or disable traffic data
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
    return this.isEnabled;
  }

  /**
   * Get traffic data for a route
   * @param {Array} coordinates - Array of route coordinates
   * @returns {Object} Traffic data including delays and conditions
   */
  async getTrafficForRoute(coordinates) {
    if (!this.isEnabled || !coordinates || coordinates.length < 2) {
      return {
        hasTraffic: false,
        trafficFactor: 1.0,
        segments: [],
      };
    }

    try {
      // Check if we need to update traffic data
      const now = Date.now();
      if (!this.lastUpdate || now - this.lastUpdate > this.updateInterval) {
        await this.updateTrafficData();
      }

      // Process route segments to find traffic conditions
      const segments = [];
      let totalDistance = 0;
      let totalTrafficDistance = 0;

      for (let i = 1; i < coordinates.length; i++) {
        const start = coordinates[i - 1];
        const end = coordinates[i];
        const segmentKey = this.getSegmentKey(start, end);
        const segmentData =
          this.trafficData.get(segmentKey) || this.estimateTraffic(start, end);

        const segmentDistance = this.calculateDistance(
          start.latitude,
          start.longitude,
          end.latitude,
          end.longitude
        );

        totalDistance += segmentDistance;

        if (segmentData.trafficLevel > 0) {
          totalTrafficDistance += segmentDistance;
        }

        segments.push({
          start,
          end,
          distance: segmentDistance,
          trafficLevel: segmentData.trafficLevel,
          speedFactor: segmentData.speedFactor,
          description: segmentData.description,
        });
      }

      // Calculate overall traffic factor (how much traffic affects the route)
      // 1.0 means no effect, higher values mean slower due to traffic
      const trafficFactor = segments.reduce((factor, segment) => {
        const weight = segment.distance / totalDistance;
        return factor + segment.speedFactor * weight;
      }, 1.0);

      return {
        hasTraffic: totalTrafficDistance > 0,
        trafficFactor,
        segments,
      };
    } catch (error) {
      console.warn('Failed to get traffic data:', error);
      return {
        hasTraffic: false,
        trafficFactor: 1.0,
        segments: [],
        error: error.message,
      };
    }
  }

  /**
   * Update traffic data from API
   * In a real app, this would fetch from a traffic API
   */
  async updateTrafficData() {
    try {
      // In a real app, this would be an API call to a traffic service
      // For this demo, we'll simulate traffic data
      this.trafficData.clear();

      // Simulate some traffic in San Francisco
      this.addSimulatedTrafficData();

      this.lastUpdate = Date.now();
      return true;
    } catch (error) {
      console.warn('Failed to update traffic data:', error);
      return false;
    }
  }

  /**
   * Add simulated traffic data for demo purposes
   */
  addSimulatedTrafficData() {
    // Simulate heavy traffic on Market Street
    this.trafficData.set(
      this.getSegmentKey(
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.7749, longitude: -122.4294 }
      ),
      {
        trafficLevel: 3, // Heavy
        speedFactor: 2.5, // 2.5x slower than normal
        description: 'Heavy traffic on Market Street',
      }
    );

    // Simulate moderate traffic on Van Ness Ave
    this.trafficData.set(
      this.getSegmentKey(
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.8049, longitude: -122.4194 }
      ),
      {
        trafficLevel: 2, // Moderate
        speedFactor: 1.5, // 1.5x slower than normal
        description: 'Moderate traffic on Van Ness Ave',
      }
    );

    // Add more simulated traffic data as needed
  }

  /**
   * Estimate traffic for a segment without data
   */
  estimateTraffic(start, end) {
    // In a real app, this would use historical data or time of day
    // For this demo, we'll use a simple random model
    const hour = new Date().getHours();
    let trafficLevel = 0;
    let speedFactor = 1.0;
    let description = 'No traffic';

    // Simulate rush hour traffic (7-9 AM and 4-7 PM)
    if ((hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19)) {
      // 30% chance of moderate traffic, 10% chance of heavy traffic during rush hour
      const rand = Math.random();
      if (rand < 0.1) {
        trafficLevel = 3; // Heavy
        speedFactor = 2.0;
        description = 'Heavy traffic';
      } else if (rand < 0.4) {
        trafficLevel = 2; // Moderate
        speedFactor = 1.5;
        description = 'Moderate traffic';
      } else if (rand < 0.7) {
        trafficLevel = 1; // Light
        speedFactor = 1.2;
        description = 'Light traffic';
      }
    } else {
      // 10% chance of light traffic outside rush hour
      if (Math.random() < 0.1) {
        trafficLevel = 1; // Light
        speedFactor = 1.1;
        description = 'Light traffic';
      }
    }

    return { trafficLevel, speedFactor, description };
  }

  /**
   * Get a unique key for a route segment
   */
  getSegmentKey(start, end) {
    // Round coordinates to reduce variations
    const lat1 = Math.round(start.latitude * 1000) / 1000;
    const lon1 = Math.round(start.longitude * 1000) / 1000;
    const lat2 = Math.round(end.latitude * 1000) / 1000;
    const lon2 = Math.round(end.longitude * 1000) / 1000;

    // Create a key that works in both directions
    return lat1 < lat2 || (lat1 === lat2 && lon1 < lon2)
      ? `${lat1},${lon1}-${lat2},${lon2}`
      : `${lat2},${lon2}-${lat1},${lon1}`;
  }

  /**
   * Calculate distance between two coordinates
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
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
}

// Create singleton instance
const trafficService = new TrafficService();

export default trafficService;

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * User utilities for managing user identification and session data
 */
class UserUtils {
  constructor() {
    this.USER_ID_KEY = '@pathfinding_app_user_id';
    this.currentUserId = null;
  }

  /**
   * Generate a unique user ID
   */
  generateUserId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    const platform = Platform?.OS || 'unknown';
    return `${platform}_${timestamp}_${random}`;
  }

  /**
   * Get or create user ID
   */
  async getUserId() {
    try {
      // Return cached user ID if available
      if (this.currentUserId) {
        return this.currentUserId;
      }

      // Try to get existing user ID from storage
      const storedUserId = await AsyncStorage.getItem(this.USER_ID_KEY);

      if (storedUserId) {
        this.currentUserId = storedUserId;
        console.log('👤 Retrieved existing user ID:', storedUserId);
        return storedUserId;
      }

      // Generate new user ID if none exists
      const newUserId = this.generateUserId();
      await AsyncStorage.setItem(this.USER_ID_KEY, newUserId);
      this.currentUserId = newUserId;

      console.log('👤 Generated new user ID:', newUserId);
      return newUserId;
    } catch (error) {
      console.error('❌ Failed to get/create user ID:', error);
      // Fallback to session-only user ID
      if (!this.currentUserId) {
        this.currentUserId = this.generateUserId();
      }
      return this.currentUserId;
    }
  }

  /**
   * Clear user ID (for testing or reset purposes)
   */
  async clearUserId() {
    try {
      await AsyncStorage.removeItem(this.USER_ID_KEY);
      console.log('👤 User ID cleared');
    } catch (error) {
      console.error('❌ Failed to clear user ID:', error);
    } finally {
      // Always clear the cached user ID regardless of storage success
      this.currentUserId = null;
    }
  }
}

// Create singleton instance
const userUtils = new UserUtils();

export default userUtils;

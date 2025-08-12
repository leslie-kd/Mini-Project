import dynamicConfig from './dynamicConfig';
import apiService from '../services/apiService';

/**
 * Connection Manager
 * Handles automatic reconnection and IP switching
 */
class ConnectionManager {
  constructor() {
    this.isConnected = false;
    this.currentBackendURL = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
  }

  /**
   * Initialize connection with automatic discovery
   */
  async initialize() {
    console.log('🔌 Initializing connection manager...');

    try {
      const backendURL = await dynamicConfig.getBackendURL();
      this.currentBackendURL = backendURL;
      this.isConnected = true;
      this.reconnectAttempts = 0;

      console.log('✅ Connection manager initialized with:', backendURL);
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize connection:', error);
      this.isConnected = false;
      return false;
    }
  }

  /**
   * Test current connection and reconnect if needed
   */
  async ensureConnection() {
    if (
      !this.isConnected ||
      this.reconnectAttempts >= this.maxReconnectAttempts
    ) {
      console.log('🔄 Attempting to reconnect...');

      // Clear cached URLs and rediscover
      apiService.clearCache();
      dynamicConfig.clearCache();

      const success = await this.initialize();
      if (success) {
        this.reconnectAttempts = 0;
        return true;
      } else {
        this.reconnectAttempts++;
        return false;
      }
    }

    return this.isConnected;
  }

  /**
   * Handle connection failure
   */
  onConnectionFailure() {
    console.log('❌ Connection failure detected');
    this.isConnected = false;
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      currentBackendURL: this.currentBackendURL,
      reconnectAttempts: this.reconnectAttempts,
    };
  }

  /**
   * Force reconnection
   */
  async forceReconnect() {
    console.log('🔄 Forcing reconnection...');
    this.isConnected = false;
    this.reconnectAttempts = 0;
    return await this.ensureConnection();
  }
}

// Create singleton instance
const connectionManager = new ConnectionManager();

export default connectionManager;

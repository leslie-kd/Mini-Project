import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Dynamic configuration utility that automatically detects the correct backend URL
 */
class DynamicConfig {
  constructor() {
    this.cachedIP = null;
    this.backendPort = 3000;
  }

  /**
   * Get the current device's network IP addresses
   */
  async getNetworkIPs() {
    try {
      // For Expo development, we can use the manifest to get the dev server IP
      const manifest = Constants.expoConfig || Constants.manifest;

      if (manifest?.debuggerHost) {
        // Extract IP from debugger host (format: "192.168.1.100:19000")
        const ip = manifest.debuggerHost.split(':')[0];
        if (this.isValidIP(ip)) {
          return [ip];
        }
      }

      // Fallback: Try to detect from Expo's development server
      if (__DEV__ && Constants.linkingUrl) {
        const url = new URL(Constants.linkingUrl);
        if (this.isValidIP(url.hostname)) {
          return [url.hostname];
        }
      }

      // Additional fallback for common development IPs
      const commonIPs = [
        '192.168.1.1', // Common router IP range
        '192.168.0.1', // Common router IP range
        '10.0.0.1', // Common router IP range
        '172.20.10.1', // Your current network range
      ];

      return commonIPs;
    } catch (error) {
      console.warn('⚠️ Could not detect network IPs:', error);
      return ['localhost'];
    }
  }

  /**
   * Validate if a string is a valid IP address
   */
  isValidIP(ip) {
    const ipRegex =
      /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  }

  /**
   * Test if a backend URL is reachable
   */
  async testBackendConnection(baseUrl, timeout = 3000) {
    try {
      console.log(`🔍 Testing backend connection: ${baseUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(`${baseUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        console.log(`✅ Backend reachable at: ${baseUrl}`);
        return { success: true, data };
      }

      return { success: false, error: `HTTP ${response.status}` };
    } catch (error) {
      console.log(`❌ Backend not reachable at: ${baseUrl} (${error.message})`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Automatically discover the correct backend URL
   */
  async discoverBackendURL() {
    console.log('🔍 Auto-discovering backend URL...');

    // Priority order for backend URL detection
    const urlCandidates = [];

    // 1. Use environment variable if set and not a placeholder
    if (
      process.env.EXPO_PUBLIC_BACKEND_URL &&
      !process.env.EXPO_PUBLIC_BACKEND_URL.includes('172.20.10.2')
    ) {
      urlCandidates.push(process.env.EXPO_PUBLIC_BACKEND_URL);
    }

    // 2. Try localhost (for simulator/same machine)
    if (Platform.OS === 'web' || __DEV__) {
      urlCandidates.push('http://localhost:3000');
    }

    // 3. Try detected network IPs
    const networkIPs = await this.getNetworkIPs();
    networkIPs.forEach(ip => {
      if (ip !== 'localhost') {
        urlCandidates.push(`http://${ip}:${this.backendPort}`);
      }
    });

    // 4. Try common development IP ranges
    const commonRanges = ['192.168.1', '192.168.0', '10.0.0', '172.20.10'];

    for (const range of commonRanges) {
      for (let i = 1; i <= 10; i++) {
        urlCandidates.push(`http://${range}.${i}:${this.backendPort}`);
      }
    }

    // 5. Fallback to the current environment variable
    if (process.env.EXPO_PUBLIC_BACKEND_URL) {
      urlCandidates.push(process.env.EXPO_PUBLIC_BACKEND_URL);
    }

    console.log(`🔍 Testing ${urlCandidates.length} backend URL candidates...`);

    // Test each candidate
    for (const url of urlCandidates) {
      const result = await this.testBackendConnection(url);
      if (result.success) {
        this.cachedIP = url;
        console.log(`🎯 Found working backend URL: ${url}`);
        return url;
      }
    }

    // If nothing works, return localhost as fallback
    const fallbackUrl = 'http://localhost:3000';
    console.warn(`⚠️ No backend found, using fallback: ${fallbackUrl}`);
    return fallbackUrl;
  }

  /**
   * Get the backend URL (with caching)
   */
  async getBackendURL() {
    if (this.cachedIP) {
      // Verify cached IP still works
      const result = await this.testBackendConnection(this.cachedIP, 1000);
      if (result.success) {
        return this.cachedIP;
      } else {
        console.log('🔄 Cached IP no longer works, rediscovering...');
        this.cachedIP = null;
      }
    }

    return await this.discoverBackendURL();
  }

  /**
   * Get the API base URL
   */
  async getAPIBaseURL() {
    const backendURL = await this.getBackendURL();
    return `${backendURL}/api`;
  }

  /**
   * Clear cached IP (force rediscovery)
   */
  clearCache() {
    this.cachedIP = null;
  }
}

// Create singleton instance
const dynamicConfig = new DynamicConfig();

export default dynamicConfig;

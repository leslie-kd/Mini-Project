import userUtils from '../userUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

describe('UserUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userUtils.currentUserId = null; // Reset cached user ID
  });

  describe('getUserId', () => {
    it('should generate new user ID when none exists', async () => {
      AsyncStorage.getItem.mockResolvedValue(null);
      AsyncStorage.setItem.mockResolvedValue();

      const userId = await userUtils.getUserId();

      expect(userId).toBeDefined();
      expect(typeof userId).toBe('string');
      expect(userId).toMatch(/^(ios|android)_\d+_[a-z0-9]+$/);
      expect(AsyncStorage.getItem).toHaveBeenCalledWith(
        '@pathfinding_app_user_id'
      );
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@pathfinding_app_user_id',
        userId
      );
    });

    it('should return existing user ID from storage', async () => {
      const existingUserId = 'ios_1234567890_abc123';
      AsyncStorage.getItem.mockResolvedValue(existingUserId);

      const userId = await userUtils.getUserId();

      expect(userId).toBe(existingUserId);
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('should return cached user ID on subsequent calls', async () => {
      const existingUserId = 'ios_1234567890_abc123';
      AsyncStorage.getItem.mockResolvedValue(existingUserId);

      // First call
      const userId1 = await userUtils.getUserId();
      // Second call
      const userId2 = await userUtils.getUserId();

      expect(userId1).toBe(existingUserId);
      expect(userId2).toBe(existingUserId);
      expect(AsyncStorage.getItem).toHaveBeenCalledTimes(1); // Only called once
    });

    it('should handle AsyncStorage errors gracefully', async () => {
      AsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      const userId = await userUtils.getUserId();

      expect(userId).toBeDefined();
      expect(typeof userId).toBe('string');
      // Should still generate a valid user ID even if storage fails
      expect(userId).toMatch(/^(ios|android)_\d+_[a-z0-9]+$/);
    });
  });

  describe('clearUserId', () => {
    it('should clear user ID from storage and cache', async () => {
      AsyncStorage.removeItem.mockResolvedValue();
      userUtils.currentUserId = 'test_user_id';

      await userUtils.clearUserId();

      expect(AsyncStorage.removeItem).toHaveBeenCalledWith(
        '@pathfinding_app_user_id'
      );
      expect(userUtils.currentUserId).toBeNull();
    });

    it('should handle storage errors when clearing', async () => {
      AsyncStorage.removeItem.mockRejectedValue(new Error('Storage error'));
      userUtils.currentUserId = 'test_user_id';

      await expect(userUtils.clearUserId()).resolves.not.toThrow();
      expect(userUtils.currentUserId).toBeNull(); // Should still clear cache
    });
  });

  describe('generateUserId', () => {
    it('should generate unique user IDs', () => {
      const userId1 = userUtils.generateUserId();
      const userId2 = userUtils.generateUserId();

      expect(userId1).not.toBe(userId2);
      expect(userId1).toMatch(/^(ios|android)_\d+_[a-z0-9]+$/);
      expect(userId2).toMatch(/^(ios|android)_\d+_[a-z0-9]+$/);
    });
  });
});

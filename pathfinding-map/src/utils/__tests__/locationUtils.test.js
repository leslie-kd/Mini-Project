import {
  isValidAddress,
  isValidCoordinateString,
  isValidCoordinates,
  formatCoordinatesDisplay,
  formatCoordinatesWithCardinal,
  parseCoordinateString,
  normalizeAddress,
  validateLocationInput,
  calculateDistance,
  toRadians,
  formatDistance,
  coordinatesEqual,
  detectInputType,
} from '../locationUtils';

describe('LocationUtils', () => {
  describe('isValidAddress', () => {
    it('should validate correct addresses', () => {
      expect(isValidAddress('123 Main St, New York, NY')).toBe(true);
      expect(isValidAddress('Central Park')).toBe(true);
      expect(isValidAddress('Times Square, NYC')).toBe(true);
    });

    it('should reject invalid addresses', () => {
      expect(isValidAddress('')).toBe(false);
      expect(isValidAddress('  ')).toBe(false);
      expect(isValidAddress('ab')).toBe(false);
      expect(isValidAddress('!!!')).toBe(false);
      expect(isValidAddress(null)).toBe(false);
      expect(isValidAddress(undefined)).toBe(false);
    });
  });

  describe('isValidCoordinateString', () => {
    it('should validate correct coordinate strings', () => {
      expect(isValidCoordinateString('40.7128, -74.0060')).toBe(true);
      expect(isValidCoordinateString('0, 0')).toBe(true);
      expect(isValidCoordinateString('90, 180')).toBe(true);
      expect(isValidCoordinateString('-90, -180')).toBe(true);
    });

    it('should reject invalid coordinate strings', () => {
      expect(isValidCoordinateString('40.7128')).toBe(false);
      expect(isValidCoordinateString('91, -74.0060')).toBe(false);
      expect(isValidCoordinateString('40.7128, 181')).toBe(false);
      expect(isValidCoordinateString('invalid, coordinates')).toBe(false);
      expect(isValidCoordinateString('')).toBe(false);
      expect(isValidCoordinateString(null)).toBe(false);
    });
  });

  describe('isValidCoordinates', () => {
    it('should validate correct coordinates', () => {
      expect(isValidCoordinates(40.7128, -74.006)).toBe(true);
      expect(isValidCoordinates(0, 0)).toBe(true);
      expect(isValidCoordinates(90, 180)).toBe(true);
      expect(isValidCoordinates(-90, -180)).toBe(true);
    });

    it('should reject invalid coordinates', () => {
      expect(isValidCoordinates(91, -74.006)).toBe(false);
      expect(isValidCoordinates(40.7128, 181)).toBe(false);
      expect(isValidCoordinates('40.7128', -74.006)).toBe(false);
      expect(isValidCoordinates(NaN, -74.006)).toBe(false);
      expect(isValidCoordinates(40.7128, NaN)).toBe(false);
    });
  });

  describe('formatCoordinatesDisplay', () => {
    it('should format coordinates with default precision', () => {
      const result = formatCoordinatesDisplay(40.7128, -74.006);
      expect(result).toBe('40.712800, -74.006000');
    });

    it('should format coordinates with custom precision', () => {
      const result = formatCoordinatesDisplay(40.7128, -74.006, 2);
      expect(result).toBe('40.71, -74.01');
    });

    it('should throw error for invalid coordinates', () => {
      expect(() => formatCoordinatesDisplay(91, -74.006)).toThrow(
        'Invalid coordinates provided'
      );
    });
  });

  describe('formatCoordinatesWithCardinal', () => {
    it('should format coordinates with cardinal directions', () => {
      expect(formatCoordinatesWithCardinal(40.7128, -74.006)).toBe(
        '40.7128°N, 74.0060°W'
      );
      expect(formatCoordinatesWithCardinal(-40.7128, 74.006)).toBe(
        '40.7128°S, 74.0060°E'
      );
    });

    it('should format coordinates with custom precision', () => {
      const result = formatCoordinatesWithCardinal(40.7128, -74.006, 2);
      expect(result).toBe('40.71°N, 74.01°W');
    });

    it('should throw error for invalid coordinates', () => {
      expect(() => formatCoordinatesWithCardinal(91, -74.006)).toThrow(
        'Invalid coordinates provided'
      );
    });
  });

  describe('parseCoordinateString', () => {
    it('should parse valid coordinate strings', () => {
      expect(parseCoordinateString('40.7128, -74.0060')).toEqual({
        latitude: 40.7128,
        longitude: -74.006,
      });
      expect(parseCoordinateString('0, 0')).toEqual({
        latitude: 0,
        longitude: 0,
      });
    });

    it('should return null for invalid strings', () => {
      expect(parseCoordinateString('invalid')).toBeNull();
      expect(parseCoordinateString('40.7128')).toBeNull();
      expect(parseCoordinateString('')).toBeNull();
      expect(parseCoordinateString(null)).toBeNull();
    });
  });

  describe('normalizeAddress', () => {
    it('should normalize address strings', () => {
      expect(normalizeAddress('  123  Main  St  ')).toBe('123 Main St');
      expect(normalizeAddress('New York,, NY')).toBe('New York, NY');
      expect(normalizeAddress(',123 Main St,')).toBe('123 Main St');
    });

    it('should handle invalid inputs', () => {
      expect(normalizeAddress('')).toBe('');
      expect(normalizeAddress(null)).toBe('');
      expect(normalizeAddress(undefined)).toBe('');
    });
  });

  describe('validateLocationInput', () => {
    it('should validate coordinate input', () => {
      const result = validateLocationInput('40.7128, -74.0060');
      expect(result).toEqual({
        isValid: true,
        type: 'coordinates',
        parsed: { latitude: 40.7128, longitude: -74.006 },
      });
    });

    it('should validate address input', () => {
      const result = validateLocationInput('123 Main St, New York');
      expect(result).toEqual({
        isValid: true,
        type: 'address',
        parsed: { address: '123 Main St, New York' },
      });
    });

    it('should reject invalid input', () => {
      expect(validateLocationInput('')).toEqual({
        isValid: false,
        type: 'invalid',
      });
      expect(validateLocationInput('ab')).toEqual({
        isValid: false,
        type: 'invalid',
      });
    });
  });

  describe('calculateDistance', () => {
    it('should calculate distance between coordinates', () => {
      const coord1 = { latitude: 40.7128, longitude: -74.006 };
      const coord2 = { latitude: 40.7589, longitude: -73.9851 };

      const distance = calculateDistance(coord1, coord2);
      expect(typeof distance).toBe('number');
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(10); // Should be less than 10km for NYC coordinates
    });

    it('should return 0 for same coordinates', () => {
      const coord = { latitude: 40.7128, longitude: -74.006 };
      const distance = calculateDistance(coord, coord);
      expect(distance).toBe(0);
    });

    it('should throw error for invalid coordinates', () => {
      const validCoord = { latitude: 40.7128, longitude: -74.006 };
      const invalidCoord = { latitude: 91, longitude: -74.006 };

      expect(() => calculateDistance(validCoord, invalidCoord)).toThrow(
        'Invalid coordinates provided'
      );
    });
  });

  describe('toRadians', () => {
    it('should convert degrees to radians', () => {
      expect(toRadians(0)).toBe(0);
      expect(toRadians(90)).toBeCloseTo(Math.PI / 2);
      expect(toRadians(180)).toBeCloseTo(Math.PI);
      expect(toRadians(360)).toBeCloseTo(2 * Math.PI);
    });
  });

  describe('formatDistance', () => {
    it('should format distances correctly', () => {
      expect(formatDistance(0.5)).toBe('500m');
      expect(formatDistance(0.999)).toBe('999m');
      expect(formatDistance(1.5)).toBe('1.5km');
      expect(formatDistance(9.7)).toBe('9.7km');
      expect(formatDistance(15.3)).toBe('15km');
      expect(formatDistance(100)).toBe('100km');
    });

    it('should handle invalid distances', () => {
      expect(formatDistance(-1)).toBe('Unknown distance');
      expect(formatDistance(NaN)).toBe('Unknown distance');
      expect(formatDistance('invalid')).toBe('Unknown distance');
    });
  });

  describe('coordinatesEqual', () => {
    it('should return true for equal coordinates', () => {
      const coord1 = { latitude: 40.7128, longitude: -74.006 };
      const coord2 = { latitude: 40.7128, longitude: -74.006 };
      expect(coordinatesEqual(coord1, coord2)).toBe(true);
    });

    it('should return true for coordinates within tolerance', () => {
      const coord1 = { latitude: 40.7128, longitude: -74.006 };
      const coord2 = { latitude: 40.7129, longitude: -74.0061 };
      expect(coordinatesEqual(coord1, coord2, 0.001)).toBe(true);
    });

    it('should return false for coordinates outside tolerance', () => {
      const coord1 = { latitude: 40.7128, longitude: -74.006 };
      const coord2 = { latitude: 40.8128, longitude: -74.006 };
      expect(coordinatesEqual(coord1, coord2)).toBe(false);
    });

    it('should return false for invalid coordinates', () => {
      const validCoord = { latitude: 40.7128, longitude: -74.006 };
      const invalidCoord = { latitude: 91, longitude: -74.006 };
      expect(coordinatesEqual(validCoord, invalidCoord)).toBe(false);
    });
  });

  describe('detectInputType', () => {
    it('should detect valid coordinates', () => {
      expect(detectInputType('40.7128, -74.0060')).toBe('coordinates');
      expect(detectInputType('0, 0')).toBe('coordinates');
      expect(detectInputType('90, 180')).toBe('coordinates');
      expect(detectInputType('-90, -180')).toBe('coordinates');
    });

    it('should detect coordinate-like patterns even if invalid', () => {
      expect(detectInputType('91, -74.0060')).toBe('coordinates');
      expect(detectInputType('40.7128, 181')).toBe('coordinates');
      expect(detectInputType('123.456, -78.901')).toBe('coordinates');
    });

    it('should detect addresses', () => {
      expect(detectInputType('123 Main St, New York')).toBe('address');
      expect(detectInputType('Central Park')).toBe('address');
      expect(detectInputType('Times Square, NYC')).toBe('address');
    });

    it('should return unknown for invalid inputs', () => {
      expect(detectInputType('')).toBe('unknown');
      expect(detectInputType('ab')).toBe('unknown');
      expect(detectInputType('!!!')).toBe('unknown');
      expect(detectInputType(null)).toBe('unknown');
      expect(detectInputType(undefined)).toBe('unknown');
    });
  });
});

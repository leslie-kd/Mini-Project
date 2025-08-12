/**
 * Unit tests for pathfinding utility functions
 */

const {
  ALGORITHMS,
  calculateRoute,
  calculateDirectDistance,
  compareAlgorithms,
  getAlgorithmInfo,
} = require('../pathfinding');

describe('Pathfinding Utilities', () => {
  const testCoordinates = [
    { latitude: 40.7128, longitude: -74.006 }, // New York
    { latitude: 40.7589, longitude: -73.9851 }, // Central Park
    { latitude: 40.6892, longitude: -74.0445 }, // Brooklyn
    { latitude: 40.7831, longitude: -73.9712 }, // Upper East Side
  ];

  describe('ALGORITHMS constant', () => {
    test('should have correct algorithm names', () => {
      expect(ALGORITHMS.ASTAR).toBe('astar');
      expect(ALGORITHMS.DIJKSTRA).toBe('dijkstra');
    });
  });

  describe('calculateRoute', () => {
    test('should calculate route with A* algorithm', () => {
      const result = calculateRoute(testCoordinates, 0, 2, ALGORITHMS.ASTAR, {
        connectRadius: 0.1,
      });

      expect(result.algorithm).toBe('astar');
      expect(result.startCoordinate).toEqual(testCoordinates[0]);
      expect(result.endCoordinate).toEqual(testCoordinates[2]);
      expect(Array.isArray(result.pathCoordinates)).toBe(true);
    });

    test('should calculate route with Dijkstra algorithm', () => {
      const result = calculateRoute(
        testCoordinates,
        0,
        2,
        ALGORITHMS.DIJKSTRA,
        { connectRadius: 0.1 }
      );

      expect(result.algorithm).toBe('dijkstra');
      expect(result.startCoordinate).toEqual(testCoordinates[0]);
      expect(result.endCoordinate).toEqual(testCoordinates[2]);
      expect(Array.isArray(result.pathCoordinates)).toBe(true);
    });

    test('should default to A* algorithm', () => {
      const result = calculateRoute(testCoordinates, 0, 1, undefined, {
        connectRadius: 0.1,
      });

      expect(result.algorithm).toBe('astar');
    });

    test('should handle invalid coordinates array', () => {
      const result = calculateRoute(null, 0, 1);

      expect(result.found).toBe(false);
      expect(result.error).toBe('Invalid coordinates array');
      expect(result.pathCoordinates).toEqual([]);
    });

    test('should handle empty coordinates array', () => {
      const result = calculateRoute([], 0, 1);

      expect(result.found).toBe(false);
      expect(result.error).toBe('Invalid coordinates array');
    });

    test('should handle invalid start index', () => {
      const result = calculateRoute(testCoordinates, -1, 1);

      expect(result.found).toBe(false);
      expect(result.error).toBe('Invalid start index');
    });

    test('should handle invalid end index', () => {
      const result = calculateRoute(testCoordinates, 0, 10);

      expect(result.found).toBe(false);
      expect(result.error).toBe('Invalid end index');
    });

    test('should handle unsupported algorithm', () => {
      const result = calculateRoute(testCoordinates, 0, 1, 'invalid-algorithm');

      expect(result.found).toBe(false);
      expect(result.error).toBe('Unsupported algorithm: invalid-algorithm');
    });

    test('should handle same start and end coordinates', () => {
      const result = calculateRoute(testCoordinates, 0, 0, ALGORITHMS.ASTAR, {
        connectRadius: 0.1,
      });

      expect(result.found).toBe(true);
      expect(result.distance).toBe(0);
      expect(result.pathCoordinates.length).toBe(1);
      expect(result.pathCoordinates[0]).toEqual({
        ...testCoordinates[0],
        index: 0,
      });
    });

    test('should include coordinate data in path', () => {
      const result = calculateRoute(testCoordinates, 0, 1, ALGORITHMS.ASTAR, {
        connectRadius: 0.1,
      });

      if (result.found && result.pathCoordinates.length > 0) {
        result.pathCoordinates.forEach(coord => {
          expect(coord).toHaveProperty('latitude');
          expect(coord).toHaveProperty('longitude');
          expect(coord).toHaveProperty('index');
        });
      }
    });
  });

  describe('calculateDirectDistance', () => {
    test('should calculate distance between same points', () => {
      const start = { latitude: 40.7128, longitude: -74.006 };
      const end = { latitude: 40.7128, longitude: -74.006 };

      const distance = calculateDirectDistance(start, end);
      expect(distance).toBe(0);
    });

    test('should calculate distance between different points', () => {
      const start = { latitude: 40.7128, longitude: -74.006 }; // NYC
      const end = { latitude: 34.0522, longitude: -118.2437 }; // LA

      const distance = calculateDirectDistance(start, end);
      expect(distance).toBeCloseTo(3935.75, 0); // Approximately 3936 km
    });

    test('should calculate distance between nearby points', () => {
      const start = { latitude: 40.7128, longitude: -74.006 };
      const end = { latitude: 40.7589, longitude: -73.9851 };

      const distance = calculateDirectDistance(start, end);
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(10); // Should be less than 10km
    });
  });

  describe('compareAlgorithms', () => {
    test('should compare A* and Dijkstra algorithms', () => {
      const result = compareAlgorithms(testCoordinates, 0, 2, {
        connectRadius: 0.1,
      });

      expect(result).toHaveProperty('astar');
      expect(result).toHaveProperty('dijkstra');
      expect(result).toHaveProperty('comparison');

      expect(result.astar.algorithm).toBe('astar');
      expect(result.dijkstra.algorithm).toBe('dijkstra');

      expect(result.comparison).toHaveProperty('astarFaster');
      expect(result.comparison).toHaveProperty('samePath');
      expect(result.comparison).toHaveProperty('astarVisitedNodes');
      expect(result.comparison).toHaveProperty('dijkstraVisitedNodes');
      expect(result.comparison).toHaveProperty('astarDistance');
      expect(result.comparison).toHaveProperty('dijkstraDistance');
    });

    test('should indicate if A* is faster', () => {
      const result = compareAlgorithms(testCoordinates, 0, 3, {
        connectRadius: 0.1,
      });

      if (result.astar.found && result.dijkstra.found) {
        const astarFaster =
          result.astar.visitedNodes < result.dijkstra.visitedNodes;
        expect(result.comparison.astarFaster).toBe(astarFaster);
      }
    });

    test('should compare distances correctly', () => {
      const result = compareAlgorithms(testCoordinates, 0, 1, {
        connectRadius: 0.1,
      });

      if (result.astar.found && result.dijkstra.found) {
        // Both algorithms should find optimal path with same distance
        expect(result.comparison.samePath).toBe(
          result.astar.distance === result.dijkstra.distance
        );
      }
    });
  });

  describe('getAlgorithmInfo', () => {
    test('should return A* algorithm info', () => {
      const info = getAlgorithmInfo(ALGORITHMS.ASTAR);

      expect(info.name).toBe('A* (A-Star)');
      expect(info.description).toContain('Heuristic-based');
      expect(Array.isArray(info.advantages)).toBe(true);
      expect(Array.isArray(info.disadvantages)).toBe(true);
      expect(info.advantages.length).toBeGreaterThan(0);
      expect(info.disadvantages.length).toBeGreaterThan(0);
    });

    test('should return Dijkstra algorithm info', () => {
      const info = getAlgorithmInfo(ALGORITHMS.DIJKSTRA);

      expect(info.name).toBe("Dijkstra's Algorithm");
      expect(info.description).toContain('shortest path');
      expect(Array.isArray(info.advantages)).toBe(true);
      expect(Array.isArray(info.disadvantages)).toBe(true);
      expect(info.advantages.length).toBeGreaterThan(0);
      expect(info.disadvantages.length).toBeGreaterThan(0);
    });

    test('should handle unknown algorithm', () => {
      const info = getAlgorithmInfo('unknown');

      expect(info.name).toBe('Unknown');
      expect(info.description).toBe('Algorithm not found');
    });

    test('should handle null/undefined algorithm', () => {
      const info1 = getAlgorithmInfo(null);
      const info2 = getAlgorithmInfo(undefined);

      expect(info1.name).toBe('Unknown');
      expect(info2.name).toBe('Unknown');
    });
  });

  describe('Integration tests', () => {
    test('should work with realistic coordinate data', () => {
      const manhattanCoords = [
        { latitude: 40.7831, longitude: -73.9712 }, // Upper East Side
        { latitude: 40.7614, longitude: -73.9776 }, // Times Square
        { latitude: 40.7505, longitude: -73.9934 }, // Hell's Kitchen
        { latitude: 40.7282, longitude: -74.0776 }, // Financial District
        { latitude: 40.7128, longitude: -74.006 }, // NYC Center
      ];

      const result = calculateRoute(manhattanCoords, 0, 4, ALGORITHMS.ASTAR, {
        connectRadius: 0.05,
      });

      expect(result.algorithm).toBe('astar');
      expect(result.startCoordinate).toEqual(manhattanCoords[0]);
      expect(result.endCoordinate).toEqual(manhattanCoords[4]);

      if (result.found) {
        expect(result.pathCoordinates.length).toBeGreaterThan(0);
        expect(result.distance).toBeGreaterThan(0);
        expect(result.visitedNodes).toBeGreaterThan(0);
      }
    });

    test('should handle disconnected coordinates', () => {
      const disconnectedCoords = [
        { latitude: 40.7128, longitude: -74.006 }, // NYC
        { latitude: 51.5074, longitude: -0.1278 }, // London (far away)
      ];

      const result = calculateRoute(
        disconnectedCoords,
        0,
        1,
        ALGORITHMS.ASTAR,
        { connectRadius: 0.01 }
      );

      // Should not find path due to small connection radius
      expect(result.found).toBe(false);
      expect(result.pathCoordinates).toEqual([]);
    });

    test('should demonstrate algorithm performance differences', () => {
      // Create a larger coordinate set to show performance differences
      const coords = [];
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 10; j++) {
          coords.push({
            latitude: 40.7 + i * 0.001,
            longitude: -74.0 + j * 0.001,
          });
        }
      }

      const comparison = compareAlgorithms(coords, 0, 99, {
        connectRadius: 0.002,
      });

      expect(comparison.astar.algorithm).toBe('astar');
      expect(comparison.dijkstra.algorithm).toBe('dijkstra');

      if (comparison.astar.found && comparison.dijkstra.found) {
        // Both should find optimal paths with same distance
        expect(comparison.comparison.samePath).toBe(true);
        // A* should typically visit fewer nodes
        expect(comparison.comparison.astarVisitedNodes).toBeLessThanOrEqual(
          comparison.comparison.dijkstraVisitedNodes
        );
      }
    });

    test('should handle edge case with single coordinate', () => {
      const singleCoord = [{ latitude: 40.7128, longitude: -74.006 }];

      const result = calculateRoute(singleCoord, 0, 0, ALGORITHMS.ASTAR);

      expect(result.found).toBe(true);
      expect(result.distance).toBe(0);
      expect(result.pathCoordinates).toEqual([{ ...singleCoord[0], index: 0 }]);
    });

    test('should validate algorithm selection utility', () => {
      const coords = [
        { latitude: 40.7128, longitude: -74.006 },
        { latitude: 40.7589, longitude: -73.9851 },
      ];

      // Test both algorithms work
      const astarResult = calculateRoute(coords, 0, 1, ALGORITHMS.ASTAR, {
        connectRadius: 0.1,
      });
      const dijkstraResult = calculateRoute(coords, 0, 1, ALGORITHMS.DIJKSTRA, {
        connectRadius: 0.1,
      });

      expect(astarResult.algorithm).toBe('astar');
      expect(dijkstraResult.algorithm).toBe('dijkstra');

      if (astarResult.found && dijkstraResult.found) {
        // Both should find paths with same optimal distance
        expect(astarResult.distance).toBe(dijkstraResult.distance);
      }
    });
  });
});

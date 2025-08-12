/**
 * Comprehensive Pathfinding Algorithm Tests
 *
 * Tests A* and Dijkstra's algorithms with various graph configurations,
 * edge cases, and performance scenarios
 */

import { aStar } from '../astar';
import { dijkstra } from '../dijkstra';
import { Graph, buildGraphFromCoordinates } from '../graph';

describe('Comprehensive Pathfinding Tests', () => {
  describe('Algorithm Correctness', () => {
    const simpleGraph = {
      nodes: [
        { id: 'A', latitude: 0, longitude: 0 },
        { id: 'B', latitude: 1, longitude: 0 },
        { id: 'C', latitude: 1, longitude: 1 },
        { id: 'D', latitude: 0, longitude: 1 },
      ],
      edges: [
        { from: 'A', to: 'B', weight: 1 },
        { from: 'B', to: 'C', weight: 1 },
        { from: 'C', to: 'D', weight: 1 },
        { from: 'A', to: 'D', weight: 3 },
        { from: 'A', to: 'C', weight: 2.5 },
      ],
    };

    it('should find optimal path with A* algorithm', () => {
      const result = aStar(simpleGraph, 'A', 'D');

      expect(result).toHaveProperty('path');
      expect(result).toHaveProperty('distance');
      expect(result.path).toEqual(['A', 'B', 'C', 'D']);
      expect(result.distance).toBe(3);
    });

    it('should find optimal path with Dijkstra algorithm', () => {
      const result = dijkstra(simpleGraph, 'A', 'D');

      expect(result).toHaveProperty('path');
      expect(result).toHaveProperty('distance');
      expect(result.path).toEqual(['A', 'B', 'C', 'D']);
      expect(result.distance).toBe(3);
    });

    it('should find same optimal path for both algorithms', () => {
      const astarResult = aStar(simpleGraph, 'A', 'C');
      const dijkstraResult = dijkstra(simpleGraph, 'A', 'C');

      expect(astarResult.distance).toBe(dijkstraResult.distance);
      // Both should find the optimal path
      expect(astarResult.distance).toBe(2);
    });

    it('should handle single node path', () => {
      const astarResult = aStar(simpleGraph, 'A', 'A');
      const dijkstraResult = dijkstra(simpleGraph, 'A', 'A');

      expect(astarResult.path).toEqual(['A']);
      expect(dijkstraResult.path).toEqual(['A']);
      expect(astarResult.distance).toBe(0);
      expect(dijkstraResult.distance).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle disconnected graph', () => {
      const disconnectedGraph = {
        nodes: [
          { id: 'A', latitude: 0, longitude: 0 },
          { id: 'B', latitude: 1, longitude: 0 },
          { id: 'C', latitude: 2, longitude: 0 },
        ],
        edges: [
          { from: 'A', to: 'B', weight: 1 },
          // C is disconnected
        ],
      };

      const astarResult = aStar(disconnectedGraph, 'A', 'C');
      const dijkstraResult = dijkstra(disconnectedGraph, 'A', 'C');

      expect(astarResult.path).toEqual([]);
      expect(dijkstraResult.path).toEqual([]);
      expect(astarResult.distance).toBe(Infinity);
      expect(dijkstraResult.distance).toBe(Infinity);
    });

    it('should handle nonexistent start node', () => {
      const graph = {
        nodes: [{ id: 'A', latitude: 0, longitude: 0 }],
        edges: [],
      };

      const astarResult = aStar(graph, 'X', 'A');
      const dijkstraResult = dijkstra(graph, 'X', 'A');

      expect(astarResult.path).toEqual([]);
      expect(dijkstraResult.path).toEqual([]);
    });

    it('should handle nonexistent end node', () => {
      const graph = {
        nodes: [{ id: 'A', latitude: 0, longitude: 0 }],
        edges: [],
      };

      const astarResult = aStar(graph, 'A', 'X');
      const dijkstraResult = dijkstra(graph, 'A', 'X');

      expect(astarResult.path).toEqual([]);
      expect(dijkstraResult.path).toEqual([]);
    });

    it('should handle empty graph', () => {
      const emptyGraph = { nodes: [], edges: [] };

      const astarResult = aStar(emptyGraph, 'A', 'B');
      const dijkstraResult = dijkstra(emptyGraph, 'A', 'B');

      expect(astarResult.path).toEqual([]);
      expect(dijkstraResult.path).toEqual([]);
    });

    it('should handle graph with zero-weight edges', () => {
      const zeroWeightGraph = {
        nodes: [
          { id: 'A', latitude: 0, longitude: 0 },
          { id: 'B', latitude: 1, longitude: 0 },
        ],
        edges: [{ from: 'A', to: 'B', weight: 0 }],
      };

      const astarResult = aStar(zeroWeightGraph, 'A', 'B');
      const dijkstraResult = dijkstra(zeroWeightGraph, 'A', 'B');

      expect(astarResult.path).toEqual(['A', 'B']);
      expect(dijkstraResult.path).toEqual(['A', 'B']);
      expect(astarResult.distance).toBe(0);
      expect(dijkstraResult.distance).toBe(0);
    });
  });

  describe('Complex Graph Scenarios', () => {
    const complexGraph = {
      nodes: [
        { id: 'S', latitude: 0, longitude: 0 }, // Start
        { id: 'A', latitude: 1, longitude: 1 },
        { id: 'B', latitude: 2, longitude: 0 },
        { id: 'C', latitude: 1, longitude: -1 },
        { id: 'D', latitude: 3, longitude: 1 },
        { id: 'E', latitude: 4, longitude: 0 }, // End
      ],
      edges: [
        { from: 'S', to: 'A', weight: 2 },
        { from: 'S', to: 'B', weight: 4 },
        { from: 'S', to: 'C', weight: 3 },
        { from: 'A', to: 'D', weight: 3 },
        { from: 'B', to: 'D', weight: 1 },
        { from: 'B', to: 'E', weight: 5 },
        { from: 'C', to: 'E', weight: 6 },
        { from: 'D', to: 'E', weight: 2 },
      ],
    };

    it('should find optimal path in complex graph', () => {
      const astarResult = aStar(complexGraph, 'S', 'E');
      const dijkstraResult = dijkstra(complexGraph, 'S', 'E');

      // Both should find the optimal path: S -> B -> D -> E (cost: 7)
      expect(astarResult.distance).toBe(7);
      expect(dijkstraResult.distance).toBe(7);
      expect(astarResult.path).toEqual(['S', 'B', 'D', 'E']);
      expect(dijkstraResult.path).toEqual(['S', 'B', 'D', 'E']);
    });

    it('should handle multiple optimal paths', () => {
      const multiPathGraph = {
        nodes: [
          { id: 'S', latitude: 0, longitude: 0 },
          { id: 'A', latitude: 1, longitude: 0 },
          { id: 'B', latitude: 0, longitude: 1 },
          { id: 'E', latitude: 1, longitude: 1 },
        ],
        edges: [
          { from: 'S', to: 'A', weight: 1 },
          { from: 'S', to: 'B', weight: 1 },
          { from: 'A', to: 'E', weight: 1 },
          { from: 'B', to: 'E', weight: 1 },
        ],
      };

      const astarResult = aStar(multiPathGraph, 'S', 'E');
      const dijkstraResult = dijkstra(multiPathGraph, 'S', 'E');

      // Both paths should have the same optimal distance
      expect(astarResult.distance).toBe(2);
      expect(dijkstraResult.distance).toBe(2);

      // Either path is valid: S->A->E or S->B->E
      const validPaths = [
        ['S', 'A', 'E'],
        ['S', 'B', 'E'],
      ];
      expect(validPaths).toContainEqual(astarResult.path);
      expect(validPaths).toContainEqual(dijkstraResult.path);
    });
  });

  describe('Heuristic Function Tests', () => {
    // Import heuristic function from astar module
    const { heuristic } = require('../astar');

    it('should calculate correct Euclidean distance', () => {
      const node1 = { x: 0, y: 0 };
      const node2 = { x: 3, y: 4 };

      const distance = heuristic(node1, node2);
      expect(distance).toBeCloseTo(5, 2); // 3-4-5 triangle
    });

    it('should return zero for same coordinates', () => {
      const node = { x: 37.7749, y: -122.4194 };

      const distance = heuristic(node, node);
      expect(distance).toBe(0);
    });

    it('should be symmetric', () => {
      const node1 = { x: 10, y: 20 };
      const node2 = { x: 30, y: 40 };

      const distance1 = heuristic(node1, node2);
      const distance2 = heuristic(node2, node1);

      expect(distance1).toBe(distance2);
    });

    it('should satisfy triangle inequality', () => {
      const nodeA = { x: 0, y: 0 };
      const nodeB = { x: 1, y: 1 };
      const nodeC = { x: 2, y: 0 };

      const distAB = heuristic(nodeA, nodeB);
      const distBC = heuristic(nodeB, nodeC);
      const distAC = heuristic(nodeA, nodeC);

      // Triangle inequality: d(A,C) <= d(A,B) + d(B,C)
      expect(distAC).toBeLessThanOrEqual(distAB + distBC + 0.001); // Small epsilon for floating point
    });
  });

  describe('Graph Utilities', () => {
    it('should create graph from coordinate data', () => {
      const coordinates = [
        { latitude: 37.7749, longitude: -122.4194 },
        { latitude: 37.7849, longitude: -122.4094 },
        { latitude: 37.7949, longitude: -122.3994 },
      ];

      const graph = buildGraphFromCoordinates(coordinates);

      expect(graph.getAllNodes()).toHaveLength(3);
      expect(graph.getNodeCount()).toBe(3);

      // Should have nodes with proper IDs
      const nodes = graph.getAllNodes();
      expect(nodes[0]).toHaveProperty('id');
      expect(nodes[0]).toHaveProperty('data');
      expect(nodes[0].data).toHaveProperty('latitude');
      expect(nodes[0].data).toHaveProperty('longitude');
    });

    it('should handle single coordinate', () => {
      const coordinates = [{ latitude: 37.7749, longitude: -122.4194 }];

      const graph = buildGraphFromCoordinates(coordinates);

      expect(graph.getAllNodes()).toHaveLength(1);
      expect(graph.getNodeCount()).toBe(1);
    });

    it('should handle empty coordinates', () => {
      const graph = buildGraphFromCoordinates([]);

      expect(graph.getAllNodes()).toHaveLength(0);
      expect(graph.getNodeCount()).toBe(0);
    });
  });

  describe('Performance Tests', () => {
    it('should handle large graphs efficiently', () => {
      // Create a grid graph for performance testing
      const gridSize = 20;
      const nodes = [];
      const edges = [];

      // Create grid nodes
      for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
          nodes.push({
            id: `${i}-${j}`,
            latitude: i,
            longitude: j,
          });
        }
      }

      // Create grid edges (4-connected)
      for (let i = 0; i < gridSize; i++) {
        for (let j = 0; j < gridSize; j++) {
          const currentId = `${i}-${j}`;

          // Right neighbor
          if (j < gridSize - 1) {
            edges.push({ from: currentId, to: `${i}-${j + 1}`, weight: 1 });
          }

          // Bottom neighbor
          if (i < gridSize - 1) {
            edges.push({ from: currentId, to: `${i + 1}-${j}`, weight: 1 });
          }
        }
      }

      const largeGraph = { nodes, edges };

      // Test A* performance
      const astarStart = Date.now();
      const astarResult = aStar(
        largeGraph,
        '0-0',
        `${gridSize - 1}-${gridSize - 1}`
      );
      const astarTime = Date.now() - astarStart;

      // Test Dijkstra performance
      const dijkstraStart = Date.now();
      const dijkstraResult = dijkstra(
        largeGraph,
        '0-0',
        `${gridSize - 1}-${gridSize - 1}`
      );
      const dijkstraTime = Date.now() - dijkstraStart;

      // Both should find a path
      expect(astarResult.path.length).toBeGreaterThan(0);
      expect(dijkstraResult.path.length).toBeGreaterThan(0);

      // A* should generally be faster due to heuristic
      expect(astarTime).toBeLessThan(1000); // Should complete within 1 second
      expect(dijkstraTime).toBeLessThan(1000);

      // Both should find optimal path (Manhattan distance in grid)
      const expectedDistance = (gridSize - 1) * 2; // Shortest path in grid
      expect(astarResult.distance).toBe(expectedDistance);
      expect(dijkstraResult.distance).toBe(expectedDistance);
    });

    it('should handle dense graphs', () => {
      // Create a complete graph (every node connected to every other node)
      const nodeCount = 10;
      const nodes = Array.from({ length: nodeCount }, (_, i) => ({
        id: `node-${i}`,
        latitude: Math.random() * 10,
        longitude: Math.random() * 10,
      }));

      const edges = [];
      for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
          const weight = Math.random() * 10 + 1;
          edges.push({ from: `node-${i}`, to: `node-${j}`, weight });
          edges.push({ from: `node-${j}`, to: `node-${i}`, weight });
        }
      }

      const denseGraph = { nodes, edges };

      const startTime = Date.now();
      const result = aStar(denseGraph, 'node-0', 'node-9');
      const endTime = Date.now();

      expect(result.path).toContain('node-0');
      expect(result.path).toContain('node-9');
      expect(endTime - startTime).toBeLessThan(100); // Should be very fast for small dense graph
    });
  });

  describe('Real-world Scenarios', () => {
    it('should handle GPS coordinate precision', () => {
      // Test with real GPS coordinates (high precision)
      const realWorldGraph = {
        nodes: [
          { id: 'SF', latitude: 37.7749295, longitude: -122.4194155 },
          { id: 'Oakland', latitude: 37.8043637, longitude: -122.2711137 },
          { id: 'SanJose', latitude: 37.3382082, longitude: -121.8863286 },
        ],
        edges: [
          { from: 'SF', to: 'Oakland', weight: 13.2 },
          { from: 'Oakland', to: 'SanJose', weight: 42.8 },
          { from: 'SF', to: 'SanJose', weight: 48.3 },
        ],
      };

      const result = aStar(realWorldGraph, 'SF', 'SanJose');

      expect(result.path).toEqual(['SF', 'SanJose']);
      expect(result.distance).toBe(48.3);
    });

    it('should handle route with waypoints', () => {
      // Simulate a route with multiple waypoints
      const waypointGraph = {
        nodes: [
          { id: 'Start', latitude: 0, longitude: 0 },
          { id: 'Waypoint1', latitude: 1, longitude: 1 },
          { id: 'Waypoint2', latitude: 2, longitude: 1 },
          { id: 'End', latitude: 3, longitude: 0 },
        ],
        edges: [
          { from: 'Start', to: 'Waypoint1', weight: 1.4 },
          { from: 'Waypoint1', to: 'Waypoint2', weight: 1 },
          { from: 'Waypoint2', to: 'End', weight: 1.4 },
          { from: 'Start', to: 'End', weight: 5 }, // Direct but longer route
        ],
      };

      const result = aStar(waypointGraph, 'Start', 'End');

      // Should prefer the waypoint route (3.8) over direct route (5)
      expect(result.distance).toBeCloseTo(3.8, 1);
      expect(result.path).toEqual(['Start', 'Waypoint1', 'Waypoint2', 'End']);
    });
  });

  describe('Algorithm Comparison', () => {
    it('should demonstrate A* efficiency advantage', () => {
      // Create a graph where A* should explore fewer nodes than Dijkstra
      const nodes = [];
      const edges = [];

      // Create a linear chain with a shortcut
      for (let i = 0; i < 20; i++) {
        nodes.push({ id: `node-${i}`, latitude: i, longitude: 0 });
        if (i > 0) {
          edges.push({ from: `node-${i - 1}`, to: `node-${i}`, weight: 1 });
        }
      }

      // Add shortcut from start to near end
      edges.push({ from: 'node-0', to: 'node-18', weight: 18.5 });

      const graph = { nodes, edges };

      const astarResult = aStar(graph, 'node-0', 'node-19');
      const dijkstraResult = dijkstra(graph, 'node-0', 'node-19');

      // Both should find the optimal path
      expect(astarResult.distance).toBe(dijkstraResult.distance);
      expect(astarResult.distance).toBe(19); // Linear path is optimal

      // A* should find the same result but potentially faster
      expect(astarResult.path).toHaveLength(20);
      expect(dijkstraResult.path).toHaveLength(20);
    });
  });
});

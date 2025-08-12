/**
 * Unit tests for graph utilities
 */

const {
  Node,
  Graph,
  buildGraphFromCoordinates,
  calculateDistance,
  createGridGraph,
} = require('../graph');

describe('Graph Utilities', () => {
  describe('Node class', () => {
    test('should create a node with correct properties', () => {
      const node = new Node('test1', 10, 20, { type: 'waypoint' });

      expect(node.id).toBe('test1');
      expect(node.x).toBe(10);
      expect(node.y).toBe(20);
      expect(node.data.type).toBe('waypoint');
      expect(node.neighbors.size).toBe(0);
    });

    test('should add neighbors correctly', () => {
      const node = new Node('test1', 0, 0);
      node.addNeighbor('test2', 5);
      node.addNeighbor('test3', 10);

      expect(node.neighbors.size).toBe(2);
      expect(node.getEdgeWeight('test2')).toBe(5);
      expect(node.getEdgeWeight('test3')).toBe(10);
      expect(node.getNeighbors()).toEqual(['test2', 'test3']);
    });

    test('should return Infinity for non-existent neighbors', () => {
      const node = new Node('test1', 0, 0);
      expect(node.getEdgeWeight('nonexistent')).toBe(Infinity);
    });
  });

  describe('Graph class', () => {
    test('should create empty graph', () => {
      const graph = new Graph();
      expect(graph.getNodeCount()).toBe(0);
      expect(graph.getAllNodes()).toEqual([]);
    });

    test('should add nodes correctly', () => {
      const graph = new Graph();
      const node = graph.addNode('test1', 10, 20);

      expect(graph.getNodeCount()).toBe(1);
      expect(graph.getNode('test1')).toBe(node);
      expect(node.id).toBe('test1');
      expect(node.x).toBe(10);
      expect(node.y).toBe(20);
    });

    test('should add edges correctly', () => {
      const graph = new Graph();
      graph.addNode('A', 0, 0);
      graph.addNode('B', 1, 1);
      graph.addEdge('A', 'B', 5);

      const nodeA = graph.getNode('A');
      const nodeB = graph.getNode('B');

      expect(nodeA.getEdgeWeight('B')).toBe(5);
      expect(nodeB.getEdgeWeight('A')).toBe(5); // Undirected graph
    });

    test('should handle non-existent nodes when adding edges', () => {
      const graph = new Graph();
      graph.addNode('A', 0, 0);
      graph.addEdge('A', 'nonexistent', 5);

      const nodeA = graph.getNode('A');
      expect(nodeA.neighbors.size).toBe(0);
    });
  });

  describe('calculateDistance', () => {
    test('should calculate distance between same points', () => {
      const distance = calculateDistance(0, 0, 0, 0);
      expect(distance).toBe(0);
    });

    test('should calculate distance between known points', () => {
      // Distance between New York and Los Angeles (approximately)
      const distance = calculateDistance(40.7128, -74.006, 34.0522, -118.2437);
      expect(distance).toBeCloseTo(3935.75, 0); // Approximately 3936 km
    });

    test('should calculate distance between nearby points', () => {
      const distance = calculateDistance(40.7128, -74.006, 40.7589, -73.9851);
      expect(distance).toBeCloseTo(5.4, 1); // Approximately 5.4 km
    });
  });

  describe('createGridGraph', () => {
    test('should create 2x2 grid graph', () => {
      const graph = createGridGraph(2, 2);

      expect(graph.getNodeCount()).toBe(4);

      // Check nodes exist
      expect(graph.getNode('0,0')).toBeDefined();
      expect(graph.getNode('1,0')).toBeDefined();
      expect(graph.getNode('0,1')).toBeDefined();
      expect(graph.getNode('1,1')).toBeDefined();

      // Check connections
      const node00 = graph.getNode('0,0');
      expect(node00.getNeighbors()).toContain('1,0');
      expect(node00.getNeighbors()).toContain('0,1');
      expect(node00.neighbors.size).toBe(2);
    });

    test('should create 3x3 grid graph with correct connections', () => {
      const graph = createGridGraph(3, 3);

      expect(graph.getNodeCount()).toBe(9);

      // Center node should have 4 neighbors
      const centerNode = graph.getNode('1,1');
      expect(centerNode.neighbors.size).toBe(4);
      expect(centerNode.getNeighbors()).toContain('0,1');
      expect(centerNode.getNeighbors()).toContain('2,1');
      expect(centerNode.getNeighbors()).toContain('1,0');
      expect(centerNode.getNeighbors()).toContain('1,2');

      // Corner node should have 2 neighbors
      const cornerNode = graph.getNode('0,0');
      expect(cornerNode.neighbors.size).toBe(2);
    });
  });

  describe('buildGraphFromCoordinates', () => {
    test('should build graph from coordinate array', () => {
      const coordinates = [
        { latitude: 40.7128, longitude: -74.006 },
        { latitude: 40.7589, longitude: -73.9851 },
        { latitude: 40.6892, longitude: -74.0445 },
      ];

      const graph = buildGraphFromCoordinates(coordinates, {
        connectRadius: 0.1,
      });

      expect(graph.getNodeCount()).toBe(3);
      expect(graph.getNode('node_0')).toBeDefined();
      expect(graph.getNode('node_1')).toBeDefined();
      expect(graph.getNode('node_2')).toBeDefined();

      // Check that nodes have coordinate data
      const node0 = graph.getNode('node_0');
      expect(node0.data.latitude).toBe(40.7128);
      expect(node0.data.longitude).toBe(-74.006);
      expect(node0.data.index).toBe(0);
    });

    test('should connect nearby nodes based on radius', () => {
      const coordinates = [
        { latitude: 0, longitude: 0 },
        { latitude: 0.005, longitude: 0 }, // Very close (about 0.56 km)
        { latitude: 1, longitude: 1 }, // Far away
      ];

      const graph = buildGraphFromCoordinates(coordinates, {
        connectRadius: 1, // 1 km radius
      });

      const node0 = graph.getNode('node_0');
      const node1 = graph.getNode('node_1');
      const node2 = graph.getNode('node_2');

      // Nodes 0 and 1 should be connected (close)
      expect(node0.getNeighbors()).toContain('node_1');
      expect(node1.getNeighbors()).toContain('node_0');

      // Node 2 should not be connected to others (far)
      expect(node0.getNeighbors()).not.toContain('node_2');
      expect(node2.neighbors.size).toBe(0);
    });
  });
});

/**
 * Graph data structure utilities for pathfinding algorithms
 */

/**
 * Node class representing a point in the graph
 */
class Node {
  constructor(id, x, y, data = {}) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.data = data;
    this.neighbors = new Map(); // Map of neighbor node ID to edge weight
  }

  addNeighbor(nodeId, weight = 1) {
    this.neighbors.set(nodeId, weight);
  }

  getNeighbors() {
    return Array.from(this.neighbors.keys());
  }

  getEdgeWeight(nodeId) {
    return this.neighbors.get(nodeId) || Infinity;
  }
}

/**
 * Graph class for managing nodes and edges
 */
class Graph {
  constructor() {
    this.nodes = new Map();
  }

  addNode(id, x, y, data = {}) {
    const node = new Node(id, x, y, data);
    this.nodes.set(id, node);
    return node;
  }

  getNode(id) {
    return this.nodes.get(id);
  }

  addEdge(fromId, toId, weight = 1) {
    const fromNode = this.nodes.get(fromId);
    const toNode = this.nodes.get(toId);

    if (fromNode && toNode) {
      fromNode.addNeighbor(toId, weight);
      // For undirected graph, add edge in both directions
      toNode.addNeighbor(fromId, weight);
    }
  }

  getAllNodes() {
    return Array.from(this.nodes.values());
  }

  getNodeCount() {
    return this.nodes.size;
  }
}

/**
 * Convert map coordinate data to graph structure
 * @param {Array} coordinates - Array of {latitude, longitude} objects
 * @param {Object} options - Configuration options
 * @returns {Graph} - Graph representation of the map data
 */
function buildGraphFromCoordinates(coordinates, options = {}) {
  const graph = new Graph();
  const { connectRadius = 0.01 } = options; // Default connection radius in degrees

  // Add nodes for each coordinate
  coordinates.forEach((coord, index) => {
    const nodeId = `node_${index}`;
    graph.addNode(nodeId, coord.longitude, coord.latitude, {
      latitude: coord.latitude,
      longitude: coord.longitude,
      index,
    });
  });

  // Connect nearby nodes based on distance
  const nodes = graph.getAllNodes();
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const node1 = nodes[i];
      const node2 = nodes[j];
      const distance = calculateDistance(
        node1.data.latitude,
        node1.data.longitude,
        node2.data.latitude,
        node2.data.longitude
      );

      // Connect nodes if they're within the connection radius
      if (distance <= connectRadius) {
        graph.addEdge(node1.id, node2.id, distance);
      }
    }
  }

  return graph;
}

/**
 * Calculate Haversine distance between two coordinates
 * @param {number} lat1 - Latitude of first point
 * @param {number} lon1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lon2 - Longitude of second point
 * @returns {number} - Distance in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 * @param {number} degrees - Angle in degrees
 * @returns {number} - Angle in radians
 */
function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Create a simple grid graph for testing purposes
 * @param {number} width - Grid width
 * @param {number} height - Grid height
 * @returns {Graph} - Grid graph
 */
function createGridGraph(width, height) {
  const graph = new Graph();

  // Add nodes
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nodeId = `${x},${y}`;
      graph.addNode(nodeId, x, y, { gridX: x, gridY: y });
    }
  }

  // Add edges (4-directional connectivity)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nodeId = `${x},${y}`;

      // Right neighbor
      if (x < width - 1) {
        graph.addEdge(nodeId, `${x + 1},${y}`, 1);
      }

      // Bottom neighbor
      if (y < height - 1) {
        graph.addEdge(nodeId, `${x},${y + 1}`, 1);
      }
    }
  }

  return graph;
}

module.exports = {
  Node,
  Graph,
  buildGraphFromCoordinates,
  calculateDistance,
  createGridGraph,
};

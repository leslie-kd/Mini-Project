/**
 * Pathfinding Algorithm Implementations for Backend
 */

// Priority Queue implementation
class PriorityQueue {
  constructor() {
    this.items = [];
  }

  enqueue(item, priority) {
    const queueElement = { item, priority };
    let added = false;

    for (let i = 0; i < this.items.length; i++) {
      if (queueElement.priority < this.items[i].priority) {
        this.items.splice(i, 0, queueElement);
        added = true;
        break;
      }
    }

    if (!added) {
      this.items.push(queueElement);
    }
  }

  dequeue() {
    return this.items.shift()?.item;
  }

  isEmpty() {
    return this.items.length === 0;
  }
}

// Node class for graph representation
class Node {
  constructor(id, x, y, data = {}) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.data = data;
    this.neighbors = new Map();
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

// Graph class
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
 * Calculate Haversine distance between two coordinates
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

function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Build graph from coordinates
 */
function buildGraphFromCoordinates(coordinates, connectRadius = 0.01) {
  const graph = new Graph();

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

      if (distance <= connectRadius) {
        graph.addEdge(node1.id, node2.id, distance);
      }
    }
  }

  return graph;
}

/**
 * Heuristic function for A* (Euclidean distance)
 */
function heuristic(node1, node2) {
  const dx = node1.x - node2.x;
  const dy = node1.y - node2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * A* pathfinding algorithm
 */
function aStar(graph, startId, endId) {
  const startNode = graph.getNode(startId);
  const endNode = graph.getNode(endId);

  if (!startNode || !endNode) {
    return {
      path: [],
      pathCoordinates: [],
      distance: Infinity,
      visitedNodes: 0,
      found: false,
      algorithm: "astar",
      error: "Start or end node not found",
    };
  }

  if (startId === endId) {
    return {
      path: [startId],
      pathCoordinates: [
        {
          latitude: startNode.data.latitude,
          longitude: startNode.data.longitude,
        },
      ],
      distance: 0,
      visitedNodes: 1,
      found: true,
      algorithm: "astar",
    };
  }

  const openSet = new PriorityQueue();
  const closedSet = new Set();
  const gScore = new Map();
  const fScore = new Map();
  const cameFrom = new Map();

  gScore.set(startId, 0);
  fScore.set(startId, heuristic(startNode, endNode));
  openSet.enqueue(startId, fScore.get(startId));

  let visitedNodes = 0;

  while (!openSet.isEmpty()) {
    const currentId = openSet.dequeue();
    visitedNodes++;

    if (currentId === endId) {
      const path = reconstructPath(cameFrom, currentId);
      const pathCoordinates = path.map((nodeId) => {
        const node = graph.getNode(nodeId);
        return { latitude: node.data.latitude, longitude: node.data.longitude };
      });

      return {
        path,
        pathCoordinates,
        distance: gScore.get(endId),
        visitedNodes,
        found: true,
        algorithm: "astar",
      };
    }

    closedSet.add(currentId);
    const currentNode = graph.getNode(currentId);

    for (const neighborId of currentNode.getNeighbors()) {
      if (closedSet.has(neighborId)) continue;

      const edgeWeight = currentNode.getEdgeWeight(neighborId);
      const tentativeGScore = gScore.get(currentId) + edgeWeight;

      if (!gScore.has(neighborId) || tentativeGScore < gScore.get(neighborId)) {
        cameFrom.set(neighborId, currentId);
        gScore.set(neighborId, tentativeGScore);
        const neighborNode = graph.getNode(neighborId);
        fScore.set(
          neighborId,
          tentativeGScore + heuristic(neighborNode, endNode)
        );
        openSet.enqueue(neighborId, fScore.get(neighborId));
      }
    }
  }

  return {
    path: [],
    pathCoordinates: [],
    distance: Infinity,
    visitedNodes,
    found: false,
    algorithm: "astar",
    error: "No path found",
  };
}

/**
 * Dijkstra's pathfinding algorithm
 */
function dijkstra(graph, startId, endId) {
  const startNode = graph.getNode(startId);
  const endNode = graph.getNode(endId);

  if (!startNode || !endNode) {
    return {
      path: [],
      pathCoordinates: [],
      distance: Infinity,
      visitedNodes: 0,
      found: false,
      algorithm: "dijkstra",
      error: "Start or end node not found",
    };
  }

  if (startId === endId) {
    return {
      path: [startId],
      pathCoordinates: [
        {
          latitude: startNode.data.latitude,
          longitude: startNode.data.longitude,
        },
      ],
      distance: 0,
      visitedNodes: 1,
      found: true,
      algorithm: "dijkstra",
    };
  }

  const distances = new Map();
  const previous = new Map();
  const visited = new Set();
  const priorityQueue = new PriorityQueue();

  const allNodes = graph.getAllNodes();
  for (const node of allNodes) {
    distances.set(node.id, Infinity);
  }
  distances.set(startId, 0);
  priorityQueue.enqueue(startId, 0);

  let visitedNodes = 0;

  while (!priorityQueue.isEmpty()) {
    const currentId = priorityQueue.dequeue();

    if (visited.has(currentId)) continue;

    visited.add(currentId);
    visitedNodes++;

    if (currentId === endId) {
      const path = reconstructPath(previous, endId);
      const pathCoordinates = path.map((nodeId) => {
        const node = graph.getNode(nodeId);
        return { latitude: node.data.latitude, longitude: node.data.longitude };
      });

      return {
        path,
        pathCoordinates,
        distance: distances.get(endId),
        visitedNodes,
        found: true,
        algorithm: "dijkstra",
      };
    }

    const currentNode = graph.getNode(currentId);
    const currentDistance = distances.get(currentId);

    for (const neighborId of currentNode.getNeighbors()) {
      if (visited.has(neighborId)) continue;

      const edgeWeight = currentNode.getEdgeWeight(neighborId);
      const newDistance = currentDistance + edgeWeight;

      if (newDistance < distances.get(neighborId)) {
        distances.set(neighborId, newDistance);
        previous.set(neighborId, currentId);
        priorityQueue.enqueue(neighborId, newDistance);
      }
    }
  }

  return {
    path: [],
    pathCoordinates: [],
    distance: Infinity,
    visitedNodes,
    found: false,
    algorithm: "dijkstra",
    error: "No path found",
  };
}

/**
 * Reconstruct path from parent tracking
 */
function reconstructPath(cameFrom, currentId) {
  const path = [currentId];
  while (cameFrom.has(currentId)) {
    currentId = cameFrom.get(currentId);
    path.unshift(currentId);
  }
  return path;
}

/**
 * Main route calculation function
 */
function calculateRoute(startLocation, endLocation, algorithm = "astar") {
  try {
    // Create a simple graph with start and end points
    // In a real implementation, this would use actual map data
    const coordinates = [startLocation, endLocation];

    // Calculate the actual distance to ensure we use a large enough radius
    const actualDistance = calculateDistance(
      startLocation.latitude,
      startLocation.longitude,
      endLocation.latitude,
      endLocation.longitude
    );

    // Use a radius that's at least as large as the distance between points
    const connectRadius = Math.max(actualDistance + 100, 5000); // At least 5000km or actual distance + buffer
    const graph = buildGraphFromCoordinates(coordinates, connectRadius);

    const startNodeId = "node_0";
    const endNodeId = "node_1";

    let result;
    if (algorithm === "astar") {
      result = aStar(graph, startNodeId, endNodeId);
    } else {
      result = dijkstra(graph, startNodeId, endNodeId);
    }

    // Calculate actual distance and duration
    if (result.found) {
      const actualDistance = calculateDistance(
        startLocation.latitude,
        startLocation.longitude,
        endLocation.latitude,
        endLocation.longitude
      );
      result.distance = actualDistance;
    }

    return result;
  } catch (error) {
    return {
      path: [],
      pathCoordinates: [],
      distance: Infinity,
      visitedNodes: 0,
      found: false,
      algorithm,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

module.exports = {
  calculateRoute,
  aStar,
  dijkstra,
  calculateDistance,
};

/**
 * Dijkstra's Algorithm Implementation
 */

/**
 * Priority Queue implementation for Dijkstra's algorithm
 */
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

/**
 * Dijkstra's pathfinding algorithm implementation
 * @param {Graph} graph - Graph to search
 * @param {string} startId - Starting node ID
 * @param {string} endId - Target node ID
 * @returns {Object} - Result object with path, distance, and visited nodes
 */
function dijkstra(graph, startId, endId) {
  const startNode = graph.getNode(startId);
  const endNode = graph.getNode(endId);

  if (!startNode || !endNode) {
    return {
      path: [],
      distance: Infinity,
      visitedNodes: 0,
      found: false,
      error: 'Start or end node not found',
    };
  }

  if (startId === endId) {
    return {
      path: [startId],
      distance: 0,
      visitedNodes: 1,
      found: true,
    };
  }

  const distances = new Map();
  const previous = new Map();
  const visited = new Set();
  const priorityQueue = new PriorityQueue();

  // Initialize distances
  const allNodes = graph.getAllNodes();
  for (const node of allNodes) {
    distances.set(node.id, Infinity);
  }
  distances.set(startId, 0);

  // Add start node to priority queue
  priorityQueue.enqueue(startId, 0);

  let visitedNodes = 0;

  while (!priorityQueue.isEmpty()) {
    const currentId = priorityQueue.dequeue();

    if (visited.has(currentId)) {
      continue; // Skip if already visited
    }

    visited.add(currentId);
    visitedNodes++;

    // If we reached the target, reconstruct and return path
    if (currentId === endId) {
      const path = reconstructPath(previous, endId);
      const totalDistance = distances.get(endId);

      return {
        path,
        distance: totalDistance,
        visitedNodes,
        found: true,
      };
    }

    const currentNode = graph.getNode(currentId);
    const currentDistance = distances.get(currentId);

    // Examine all neighbors
    for (const neighborId of currentNode.getNeighbors()) {
      if (visited.has(neighborId)) {
        continue; // Skip visited neighbors
      }

      const edgeWeight = currentNode.getEdgeWeight(neighborId);
      const newDistance = currentDistance + edgeWeight;

      // If we found a shorter path to the neighbor
      if (newDistance < distances.get(neighborId)) {
        distances.set(neighborId, newDistance);
        previous.set(neighborId, currentId);
        priorityQueue.enqueue(neighborId, newDistance);
      }
    }
  }

  // No path found
  return {
    path: [],
    distance: Infinity,
    visitedNodes,
    found: false,
    error: 'No path found',
  };
}

/**
 * Reconstruct path from previous nodes map
 * @param {Map} previous - Previous nodes tracking map
 * @param {string} endId - End node ID
 * @returns {Array} - Path as array of node IDs
 */
function reconstructPath(previous, endId) {
  const path = [];
  let currentId = endId;

  while (currentId !== undefined) {
    path.unshift(currentId);
    currentId = previous.get(currentId);
  }

  return path;
}

module.exports = {
  dijkstra,
  PriorityQueue,
};

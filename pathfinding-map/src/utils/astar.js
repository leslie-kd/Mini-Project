/**
 * A* Pathfinding Algorithm Implementation
 */

/**
 * Priority Queue implementation for A* algorithm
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
 * Calculate heuristic distance between two nodes (Euclidean distance)
 * @param {Object} node1 - First node
 * @param {Object} node2 - Second node
 * @returns {number} - Heuristic distance
 */
function heuristic(node1, node2) {
  const dx = node1.x - node2.x;
  const dy = node1.y - node2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * A* pathfinding algorithm implementation
 * @param {Graph} graph - Graph to search
 * @param {string} startId - Starting node ID
 * @param {string} endId - Target node ID
 * @returns {Object} - Result object with path, distance, and visited nodes
 */
function aStar(graph, startId, endId) {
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

  const openSet = new PriorityQueue();
  const closedSet = new Set();
  const gScore = new Map(); // Cost from start to node
  const fScore = new Map(); // gScore + heuristic
  const cameFrom = new Map(); // Parent tracking for path reconstruction

  // Initialize scores
  gScore.set(startId, 0);
  fScore.set(startId, heuristic(startNode, endNode));
  openSet.enqueue(startId, fScore.get(startId));

  let visitedNodes = 0;

  while (!openSet.isEmpty()) {
    const currentId = openSet.dequeue();
    visitedNodes++;

    if (currentId === endId) {
      // Reconstruct path
      const path = reconstructPath(cameFrom, currentId);
      const totalDistance = gScore.get(endId);

      return {
        path,
        distance: totalDistance,
        visitedNodes,
        found: true,
      };
    }

    closedSet.add(currentId);
    const currentNode = graph.getNode(currentId);

    // Examine neighbors
    for (const neighborId of currentNode.getNeighbors()) {
      if (closedSet.has(neighborId)) {
        continue; // Skip already evaluated nodes
      }

      const neighborNode = graph.getNode(neighborId);
      const edgeWeight = currentNode.getEdgeWeight(neighborId);
      const tentativeGScore = gScore.get(currentId) + edgeWeight;

      if (!gScore.has(neighborId) || tentativeGScore < gScore.get(neighborId)) {
        // This path to neighbor is better than any previous one
        cameFrom.set(neighborId, currentId);
        gScore.set(neighborId, tentativeGScore);
        fScore.set(
          neighborId,
          tentativeGScore + heuristic(neighborNode, endNode)
        );

        // Add to open set if not already there
        openSet.enqueue(neighborId, fScore.get(neighborId));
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
 * Reconstruct path from cameFrom map
 * @param {Map} cameFrom - Parent tracking map
 * @param {string} currentId - Current node ID
 * @returns {Array} - Path as array of node IDs
 */
function reconstructPath(cameFrom, currentId) {
  const path = [currentId];

  while (cameFrom.has(currentId)) {
    currentId = cameFrom.get(currentId);
    path.unshift(currentId);
  }

  return path;
}

module.exports = {
  aStar,
  heuristic,
  PriorityQueue,
};

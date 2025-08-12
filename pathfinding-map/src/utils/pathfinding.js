/**
 * Pathfinding Algorithm Selection and Utility Functions
 */

const { aStar } = require('./astar');
const { dijkstra } = require('./dijkstra');
const { buildGraphFromCoordinates, calculateDistance } = require('./graph');

/**
 * Available pathfinding algorithms
 */
const ALGORITHMS = {
  ASTAR: 'astar',
  DIJKSTRA: 'dijkstra',
};

/**
 * Calculate route using specified pathfinding algorithm
 * @param {Array} coordinates - Array of coordinate objects with latitude/longitude
 * @param {string} startIndex - Index of start coordinate
 * @param {string} endIndex - Index of end coordinate
 * @param {string} algorithm - Algorithm to use ('astar' or 'dijkstra')
 * @param {Object} options - Additional options for graph building
 * @returns {Object} - Route calculation result
 */
function calculateRoute(
  coordinates,
  startIndex,
  endIndex,
  algorithm = ALGORITHMS.ASTAR,
  options = {}
) {
  try {
    // Validate inputs
    if (
      !coordinates ||
      !Array.isArray(coordinates) ||
      coordinates.length === 0
    ) {
      throw new Error('Invalid coordinates array');
    }

    if (startIndex < 0 || startIndex >= coordinates.length) {
      throw new Error('Invalid start index');
    }

    if (endIndex < 0 || endIndex >= coordinates.length) {
      throw new Error('Invalid end index');
    }

    if (!Object.values(ALGORITHMS).includes(algorithm)) {
      throw new Error(`Unsupported algorithm: ${algorithm}`);
    }

    // Build graph from coordinates
    const graph = buildGraphFromCoordinates(coordinates, options);
    const startNodeId = `node_${startIndex}`;
    const endNodeId = `node_${endIndex}`;

    // Select and run algorithm
    let result;
    switch (algorithm) {
      case ALGORITHMS.ASTAR:
        result = aStar(graph, startNodeId, endNodeId);
        break;
      case ALGORITHMS.DIJKSTRA:
        result = dijkstra(graph, startNodeId, endNodeId);
        break;
      default:
        throw new Error(`Algorithm ${algorithm} not implemented`);
    }

    // Convert node IDs back to coordinate indices and add coordinate data
    if (result.found && result.path.length > 0) {
      const pathCoordinates = result.path.map(nodeId => {
        const index = parseInt(nodeId.split('_')[1]);
        return {
          ...coordinates[index],
          index,
        };
      });

      return {
        ...result,
        algorithm,
        pathCoordinates,
        startCoordinate: coordinates[startIndex],
        endCoordinate: coordinates[endIndex],
      };
    }

    return {
      ...result,
      algorithm,
      pathCoordinates: [],
      startCoordinate: coordinates[startIndex],
      endCoordinate: coordinates[endIndex],
    };
  } catch (error) {
    return {
      path: [],
      pathCoordinates: [],
      distance: Infinity,
      visitedNodes: 0,
      found: false,
      algorithm,
      error: error.message,
    };
  }
}

/**
 * Calculate direct distance between two coordinates
 * @param {Object} start - Start coordinate {latitude, longitude}
 * @param {Object} end - End coordinate {latitude, longitude}
 * @returns {number} - Distance in kilometers
 */
function calculateDirectDistance(start, end) {
  return calculateDistance(
    start.latitude,
    start.longitude,
    end.latitude,
    end.longitude
  );
}

/**
 * Compare two pathfinding algorithms on the same route
 * @param {Array} coordinates - Array of coordinate objects
 * @param {number} startIndex - Start coordinate index
 * @param {number} endIndex - End coordinate index
 * @param {Object} options - Graph building options
 * @returns {Object} - Comparison results
 */
function compareAlgorithms(coordinates, startIndex, endIndex, options = {}) {
  const astarResult = calculateRoute(
    coordinates,
    startIndex,
    endIndex,
    ALGORITHMS.ASTAR,
    options
  );
  const dijkstraResult = calculateRoute(
    coordinates,
    startIndex,
    endIndex,
    ALGORITHMS.DIJKSTRA,
    options
  );

  return {
    astar: astarResult,
    dijkstra: dijkstraResult,
    comparison: {
      astarFaster: astarResult.visitedNodes < dijkstraResult.visitedNodes,
      samePath: astarResult.distance === dijkstraResult.distance,
      astarVisitedNodes: astarResult.visitedNodes,
      dijkstraVisitedNodes: dijkstraResult.visitedNodes,
      astarDistance: astarResult.distance,
      dijkstraDistance: dijkstraResult.distance,
    },
  };
}

/**
 * Get algorithm information
 * @param {string} algorithm - Algorithm name
 * @returns {Object} - Algorithm information
 */
function getAlgorithmInfo(algorithm) {
  const info = {
    [ALGORITHMS.ASTAR]: {
      name: 'A* (A-Star)',
      description:
        'Heuristic-based pathfinding algorithm that uses estimated distance to target',
      advantages: [
        'Generally faster than Dijkstra',
        'Optimal path guaranteed',
        'Good for single target',
      ],
      disadvantages: [
        'Requires good heuristic function',
        'More complex implementation',
      ],
    },
    [ALGORITHMS.DIJKSTRA]: {
      name: "Dijkstra's Algorithm",
      description:
        'Classic shortest path algorithm that explores all directions equally',
      advantages: [
        'Guaranteed optimal path',
        'Works without heuristic',
        'Finds shortest path to all nodes',
      ],
      disadvantages: [
        'Can be slower than A*',
        'Explores more nodes unnecessarily',
      ],
    },
  };

  return (
    info[algorithm] || { name: 'Unknown', description: 'Algorithm not found' }
  );
}

module.exports = {
  ALGORITHMS,
  calculateRoute,
  calculateDirectDistance,
  compareAlgorithms,
  getAlgorithmInfo,
};

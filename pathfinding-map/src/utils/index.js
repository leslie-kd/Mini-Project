// Export all utilities from this file
const {
  aStar,
  heuristic,
  PriorityQueue: AStarPriorityQueue,
} = require('./astar');
const {
  dijkstra,
  PriorityQueue: DijkstraPriorityQueue,
} = require('./dijkstra');
const {
  Node,
  Graph,
  buildGraphFromCoordinates,
  calculateDistance,
  createGridGraph,
} = require('./graph');
const {
  ALGORITHMS,
  calculateRoute,
  calculateDirectDistance,
  compareAlgorithms,
  getAlgorithmInfo,
} = require('./pathfinding');
const {
  isValidAddress,
  isValidCoordinateString,
  isValidCoordinates,
  formatCoordinatesDisplay,
  formatCoordinatesWithCardinal,
  parseCoordinateString,
  normalizeAddress,
  validateLocationInput,
  calculateDistance: calculateLocationDistance,
  toRadians,
  formatDistance,
  coordinatesEqual,
  detectInputType,
} = require('./locationUtils');
const {
  sampleRoutes,
  validateRouteCoordinates,
  calculateBoundingBox,
  calculateRouteCenter,
  calculateRouteRegion,
} = require('./routeVisualizationDemo');

module.exports = {
  // A* Algorithm
  aStar,
  heuristic,
  AStarPriorityQueue,

  // Dijkstra's Algorithm
  dijkstra,
  DijkstraPriorityQueue,

  // Graph utilities
  Node,
  Graph,
  buildGraphFromCoordinates,
  calculateDistance,
  createGridGraph,

  // Pathfinding utilities
  ALGORITHMS,
  calculateRoute,
  calculateDirectDistance,
  compareAlgorithms,
  getAlgorithmInfo,

  // Location utilities
  isValidAddress,
  isValidCoordinateString,
  isValidCoordinates,
  formatCoordinatesDisplay,
  formatCoordinatesWithCardinal,
  parseCoordinateString,
  normalizeAddress,
  validateLocationInput,
  calculateLocationDistance,
  toRadians,
  formatDistance,
  coordinatesEqual,
  detectInputType,

  // Route visualization utilities
  sampleRoutes,
  validateRouteCoordinates,
  calculateBoundingBox,
  calculateRouteCenter,
  calculateRouteRegion,
};

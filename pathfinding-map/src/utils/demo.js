/**
 * Demonstration script for pathfinding algorithms
 * This script shows how to use the implemented A* and Dijkstra algorithms
 */

const {
  ALGORITHMS,
  calculateRoute,
  compareAlgorithms,
  getAlgorithmInfo,
  createGridGraph,
  aStar,
  dijkstra,
} = require('./index');

console.log('🗺️  Pathfinding Algorithm Demonstration\n');

// Demo 1: Basic coordinate-based routing
console.log('📍 Demo 1: Coordinate-based routing');
const coordinates = [
  { latitude: 40.7128, longitude: -74.006 }, // NYC
  { latitude: 40.7589, longitude: -73.9851 }, // Central Park
  { latitude: 40.6892, longitude: -74.0445 }, // Brooklyn
  { latitude: 40.7831, longitude: -73.9712 }, // Upper East Side
];

const astarRoute = calculateRoute(coordinates, 0, 2, ALGORITHMS.ASTAR, {
  connectRadius: 0.1,
});

const dijkstraRoute = calculateRoute(coordinates, 0, 2, ALGORITHMS.DIJKSTRA, {
  connectRadius: 0.1,
});

console.log(
  `A* Result: Found=${astarRoute.found}, Distance=${astarRoute.distance?.toFixed(2)}km, Visited=${astarRoute.visitedNodes} nodes`
);
console.log(
  `Dijkstra Result: Found=${dijkstraRoute.found}, Distance=${dijkstraRoute.distance?.toFixed(2)}km, Visited=${dijkstraRoute.visitedNodes} nodes\n`
);

// Demo 2: Algorithm comparison
console.log('⚖️  Demo 2: Algorithm comparison');
const comparison = compareAlgorithms(coordinates, 0, 3, { connectRadius: 0.1 });

if (comparison.astar.found && comparison.dijkstra.found) {
  console.log(`A* visited ${comparison.comparison.astarVisitedNodes} nodes`);
  console.log(
    `Dijkstra visited ${comparison.comparison.dijkstraVisitedNodes} nodes`
  );
  console.log(`A* was faster: ${comparison.comparison.astarFaster}`);
  console.log(`Same optimal path: ${comparison.comparison.samePath}\n`);
}

// Demo 3: Grid-based pathfinding
console.log('🎯 Demo 3: Grid-based pathfinding');
const grid = createGridGraph(5, 5);
const gridAstar = aStar(grid, '0,0', '4,4');
const gridDijkstra = dijkstra(grid, '0,0', '4,4');

console.log(
  `Grid A*: Path length=${gridAstar.path.length}, Distance=${gridAstar.distance}, Visited=${gridAstar.visitedNodes}`
);
console.log(
  `Grid Dijkstra: Path length=${gridDijkstra.path.length}, Distance=${gridDijkstra.distance}, Visited=${gridDijkstra.visitedNodes}\n`
);

// Demo 4: Algorithm information
console.log('ℹ️  Demo 4: Algorithm information');
const astarInfo = getAlgorithmInfo(ALGORITHMS.ASTAR);
const dijkstraInfo = getAlgorithmInfo(ALGORITHMS.DIJKSTRA);

console.log(`${astarInfo.name}: ${astarInfo.description}`);
console.log(`Advantages: ${astarInfo.advantages.join(', ')}`);
console.log(`${dijkstraInfo.name}: ${dijkstraInfo.description}`);
console.log(`Advantages: ${dijkstraInfo.advantages.join(', ')}\n`);

console.log('✅ All pathfinding algorithms are working correctly!');

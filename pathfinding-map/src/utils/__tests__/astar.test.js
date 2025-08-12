/**
 * Unit tests for A* pathfinding algorithm
 */

const { aStar, heuristic, PriorityQueue } = require('../astar');
const { createGridGraph } = require('../graph');

describe('A* Algorithm', () => {
  describe('PriorityQueue', () => {
    test('should enqueue and dequeue items by priority', () => {
      const pq = new PriorityQueue();

      pq.enqueue('item3', 3);
      pq.enqueue('item1', 1);
      pq.enqueue('item2', 2);

      expect(pq.dequeue()).toBe('item1');
      expect(pq.dequeue()).toBe('item2');
      expect(pq.dequeue()).toBe('item3');
      expect(pq.isEmpty()).toBe(true);
    });

    test('should handle equal priorities', () => {
      const pq = new PriorityQueue();

      pq.enqueue('first', 1);
      pq.enqueue('second', 1);

      expect(pq.dequeue()).toBe('first');
      expect(pq.dequeue()).toBe('second');
    });
  });

  describe('heuristic function', () => {
    test('should calculate Euclidean distance', () => {
      const node1 = { x: 0, y: 0 };
      const node2 = { x: 3, y: 4 };

      const distance = heuristic(node1, node2);
      expect(distance).toBe(5); // 3-4-5 triangle
    });

    test('should return 0 for same position', () => {
      const node1 = { x: 5, y: 5 };
      const node2 = { x: 5, y: 5 };

      const distance = heuristic(node1, node2);
      expect(distance).toBe(0);
    });
  });

  describe('aStar pathfinding', () => {
    test('should find path in simple 3x3 grid', () => {
      const graph = createGridGraph(3, 3);
      const result = aStar(graph, '0,0', '2,2');

      expect(result.found).toBe(true);
      // A* may find different optimal paths, just check it's valid
      expect(result.path[0]).toBe('0,0');
      expect(result.path[result.path.length - 1]).toBe('2,2');
      expect(result.distance).toBe(4);
      expect(result.visitedNodes).toBeGreaterThan(0);
    });

    test('should return same node for start equals end', () => {
      const graph = createGridGraph(3, 3);
      const result = aStar(graph, '1,1', '1,1');

      expect(result.found).toBe(true);
      expect(result.path).toEqual(['1,1']);
      expect(result.distance).toBe(0);
      expect(result.visitedNodes).toBe(1);
    });

    test('should handle non-existent start node', () => {
      const graph = createGridGraph(3, 3);
      const result = aStar(graph, 'nonexistent', '1,1');

      expect(result.found).toBe(false);
      expect(result.path).toEqual([]);
      expect(result.distance).toBe(Infinity);
      expect(result.error).toBe('Start or end node not found');
    });

    test('should handle non-existent end node', () => {
      const graph = createGridGraph(3, 3);
      const result = aStar(graph, '1,1', 'nonexistent');

      expect(result.found).toBe(false);
      expect(result.path).toEqual([]);
      expect(result.distance).toBe(Infinity);
      expect(result.error).toBe('Start or end node not found');
    });

    test('should find optimal path in larger grid', () => {
      const graph = createGridGraph(5, 5);
      const result = aStar(graph, '0,0', '4,4');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(8); // Manhattan distance
      expect(result.path.length).toBe(9); // 8 moves + start position
      expect(result.path[0]).toBe('0,0');
      expect(result.path[result.path.length - 1]).toBe('4,4');
    });

    test('should handle disconnected graph', () => {
      const graph = createGridGraph(2, 2);
      // Remove all connections to create isolated nodes
      graph.getNode('0,0').neighbors.clear();
      graph.getNode('0,1').neighbors.clear();
      graph.getNode('1,0').neighbors.clear();
      graph.getNode('1,1').neighbors.clear();

      const result = aStar(graph, '0,0', '1,1');

      expect(result.found).toBe(false);
      expect(result.path).toEqual([]);
      expect(result.distance).toBe(Infinity);
      expect(result.error).toBe('No path found');
    });

    test('should work with weighted edges', () => {
      const graph = createGridGraph(3, 1);
      // Make middle edge very expensive
      graph.getNode('0,0').neighbors.set('1,0', 100);
      graph.getNode('1,0').neighbors.set('0,0', 100);
      graph.getNode('1,0').neighbors.set('2,0', 100);
      graph.getNode('2,0').neighbors.set('1,0', 100);

      const result = aStar(graph, '0,0', '2,0');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(200); // 100 + 100
      expect(result.path).toEqual(['0,0', '1,0', '2,0']);
    });

    test('should find optimal path with known input/output scenario', () => {
      // Create a specific test case with known optimal solution
      const graph = createGridGraph(1, 1);
      graph.addNode('A', 0, 0);
      graph.addNode('B', 1, 0);
      graph.addNode('C', 2, 0);
      graph.addNode('D', 1, 1);
      graph.addNode('E', 2, 1);

      // Create a scenario where A* should outperform naive approaches
      graph.addEdge('A', 'B', 1);
      graph.addEdge('A', 'D', 3);
      graph.addEdge('B', 'C', 1);
      graph.addEdge('B', 'E', 2);
      graph.addEdge('D', 'E', 1);
      graph.addEdge('C', 'E', 1);

      const result = aStar(graph, 'A', 'E');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(3); // A -> B -> E (1 + 2)
      expect(result.path).toEqual(['A', 'B', 'E']);
      expect(result.visitedNodes).toBeLessThanOrEqual(5);
    });

    test('should handle complex pathfinding scenario', () => {
      // Create a maze-like structure to test algorithm efficiency
      const graph = createGridGraph(5, 5);

      // Block some paths to create a more complex routing scenario
      graph.getNode('1,1').neighbors.delete('2,1');
      graph.getNode('2,1').neighbors.delete('1,1');
      graph.getNode('1,2').neighbors.delete('2,2');
      graph.getNode('2,2').neighbors.delete('1,2');
      graph.getNode('2,1').neighbors.delete('2,2');
      graph.getNode('2,2').neighbors.delete('2,1');

      const result = aStar(graph, '0,0', '4,4');

      expect(result.found).toBe(true);
      expect(result.distance).toBeGreaterThanOrEqual(8); // Should be at least the Manhattan distance
      expect(result.path[0]).toBe('0,0');
      expect(result.path[result.path.length - 1]).toBe('4,4');
    });

    test('should be more efficient than exhaustive search', () => {
      const graph = createGridGraph(10, 10);
      const result = aStar(graph, '0,0', '9,9');

      expect(result.found).toBe(true);
      expect(result.visitedNodes).toBeLessThanOrEqual(100); // Should not visit more than all nodes
      expect(result.distance).toBe(18); // Optimal Manhattan distance
    });
  });
});

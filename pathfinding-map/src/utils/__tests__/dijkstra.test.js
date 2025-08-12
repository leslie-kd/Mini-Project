/**
 * Unit tests for Dijkstra's pathfinding algorithm
 */

const { dijkstra, PriorityQueue } = require('../dijkstra');
const { createGridGraph } = require('../graph');

describe("Dijkstra's Algorithm", () => {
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
  });

  describe('dijkstra pathfinding', () => {
    test('should find path in simple 3x3 grid', () => {
      const graph = createGridGraph(3, 3);
      const result = dijkstra(graph, '0,0', '2,2');

      expect(result.found).toBe(true);
      expect(result.path).toEqual(['0,0', '1,0', '2,0', '2,1', '2,2']);
      expect(result.distance).toBe(4);
      expect(result.visitedNodes).toBeGreaterThan(0);
    });

    test('should return same node for start equals end', () => {
      const graph = createGridGraph(3, 3);
      const result = dijkstra(graph, '1,1', '1,1');

      expect(result.found).toBe(true);
      expect(result.path).toEqual(['1,1']);
      expect(result.distance).toBe(0);
      expect(result.visitedNodes).toBe(1);
    });

    test('should handle non-existent start node', () => {
      const graph = createGridGraph(3, 3);
      const result = dijkstra(graph, 'nonexistent', '1,1');

      expect(result.found).toBe(false);
      expect(result.path).toEqual([]);
      expect(result.distance).toBe(Infinity);
      expect(result.error).toBe('Start or end node not found');
    });

    test('should handle non-existent end node', () => {
      const graph = createGridGraph(3, 3);
      const result = dijkstra(graph, '1,1', 'nonexistent');

      expect(result.found).toBe(false);
      expect(result.path).toEqual([]);
      expect(result.distance).toBe(Infinity);
      expect(result.error).toBe('Start or end node not found');
    });

    test('should find optimal path in larger grid', () => {
      const graph = createGridGraph(5, 5);
      const result = dijkstra(graph, '0,0', '4,4');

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

      const result = dijkstra(graph, '0,0', '1,1');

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

      const result = dijkstra(graph, '0,0', '2,0');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(200); // 100 + 100
      expect(result.path).toEqual(['0,0', '1,0', '2,0']);
    });

    test('should find shortest path with multiple routes', () => {
      // Create a diamond-shaped graph with different path costs
      const graph = createGridGraph(1, 1);
      graph.addNode('start', 0, 0);
      graph.addNode('top', 1, 1);
      graph.addNode('bottom', 1, -1);
      graph.addNode('end', 2, 0);

      // Add edges with different weights
      graph.addEdge('start', 'top', 1);
      graph.addEdge('start', 'bottom', 2);
      graph.addEdge('top', 'end', 3);
      graph.addEdge('bottom', 'end', 1);

      const result = dijkstra(graph, 'start', 'end');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(3); // start -> bottom -> end (2 + 1)
      expect(result.path).toEqual(['start', 'bottom', 'end']);
    });

    test('should visit more nodes than A* in typical cases', () => {
      const graph = createGridGraph(8, 8);
      const result = dijkstra(graph, '0,0', '7,7');

      expect(result.found).toBe(true);
      expect(result.visitedNodes).toBeGreaterThan(14); // Should visit many nodes
      expect(result.distance).toBe(14); // Optimal Manhattan distance
    });

    test('should handle single node graph', () => {
      const graph = createGridGraph(1, 1);
      const result = dijkstra(graph, '0,0', '0,0');

      expect(result.found).toBe(true);
      expect(result.path).toEqual(['0,0']);
      expect(result.distance).toBe(0);
      expect(result.visitedNodes).toBe(1);
    });

    test('should guarantee optimal path', () => {
      // Create a graph where greedy approach would fail
      const graph = createGridGraph(1, 1);
      graph.addNode('A', 0, 0);
      graph.addNode('B', 1, 0);
      graph.addNode('C', 2, 0);
      graph.addNode('D', 1, 1);

      // Direct path A->C costs 10, but A->B->C costs 2+1=3
      graph.addEdge('A', 'C', 10);
      graph.addEdge('A', 'B', 2);
      graph.addEdge('B', 'C', 1);
      graph.addEdge('A', 'D', 5); // Red herring

      const result = dijkstra(graph, 'A', 'C');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(3);
      expect(result.path).toEqual(['A', 'B', 'C']);
    });

    test('should find optimal path with known input/output scenario', () => {
      // Create a specific test case with known optimal solution
      const graph = createGridGraph(1, 1);
      graph.addNode('S', 0, 0);
      graph.addNode('A', 1, 0);
      graph.addNode('B', 0, 1);
      graph.addNode('C', 1, 1);
      graph.addNode('T', 2, 1);

      // Create multiple paths with different costs
      graph.addEdge('S', 'A', 4);
      graph.addEdge('S', 'B', 2);
      graph.addEdge('A', 'C', 1);
      graph.addEdge('B', 'C', 5);
      graph.addEdge('A', 'T', 3);
      graph.addEdge('C', 'T', 2);

      const result = dijkstra(graph, 'S', 'T');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(7); // S -> A -> T (4 + 3)
      expect(result.path).toEqual(['S', 'A', 'T']);
    });

    test('should handle complex routing with multiple optimal paths', () => {
      // Create a diamond-shaped graph with equal-cost paths
      const graph = createGridGraph(1, 1);
      graph.addNode('start', 0, 0);
      graph.addNode('mid1', 1, 1);
      graph.addNode('mid2', 1, -1);
      graph.addNode('end', 2, 0);

      // Two equal-cost paths: start->mid1->end and start->mid2->end
      graph.addEdge('start', 'mid1', 2);
      graph.addEdge('start', 'mid2', 2);
      graph.addEdge('mid1', 'end', 2);
      graph.addEdge('mid2', 'end', 2);

      const result = dijkstra(graph, 'start', 'end');

      expect(result.found).toBe(true);
      expect(result.distance).toBe(4); // Either path costs 4
      expect(result.path[0]).toBe('start');
      expect(result.path[result.path.length - 1]).toBe('end');
      expect(result.path.length).toBe(3);
    });
  });
});

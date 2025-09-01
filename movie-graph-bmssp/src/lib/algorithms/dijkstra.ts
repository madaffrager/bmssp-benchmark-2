// Bounded Multi-Source Dijkstra's Algorithm Implementation

import { CSRGraph, ShortestPathResult } from '../graph/types';

interface HeapNode {
  vertex: number;
  distance: number;
}

class MinHeap {
  private heap: HeapNode[] = [];

  push(node: HeapNode): void {
    this.heap.push(node);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): HeapNode | undefined {
    if (this.heap.length === 0) return undefined;
    if (this.heap.length === 1) return this.heap.pop();

    const min = this.heap[0];
    this.heap[0] = this.heap.pop()!;
    this.bubbleDown(0);
    return min;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.heap[parentIndex].distance <= this.heap[index].distance) break;

      [this.heap[parentIndex], this.heap[index]] = [this.heap[index], this.heap[parentIndex]];
      index = parentIndex;
    }
  }

  private bubbleDown(index: number): void {
    while (true) {
      let smallest = index;
      const left = 2 * index + 1;
      const right = 2 * index + 2;

      if (left < this.heap.length && this.heap[left].distance < this.heap[smallest].distance) {
        smallest = left;
      }
      if (right < this.heap.length && this.heap[right].distance < this.heap[smallest].distance) {
        smallest = right;
      }

      if (smallest === index) break;

      [this.heap[smallest], this.heap[index]] = [this.heap[index], this.heap[smallest]];
      index = smallest;
    }
  }
}

export class BoundedDijkstra {
  private graph: CSRGraph;

  constructor(graph: CSRGraph) {
    this.graph = graph;
  }

  /**
   * Run bounded multi-source Dijkstra's algorithm
   * @param sources Array of source vertex IDs
   * @param bound Maximum distance to explore
   * @returns Shortest path results
   */
  run(sources: number[], bound: number): ShortestPathResult {
    const startTime = performance.now();
    const { numNodes, offsets, neighbors, weights } = this.graph;

    // Initialize distances and predecessors
    const distances = new Float32Array(numNodes).fill(Infinity);
    const predecessors = new Int32Array(numNodes).fill(-1);
    const visited = new Set<number>();

    // Statistics
    let nodesVisited = 0;
    let edgesRelaxed = 0;

    // Initialize priority queue with all sources
    const pq = new MinHeap();
    for (const source of sources) {
      distances[source] = 0;
      pq.push({ vertex: source, distance: 0 });
    }

    // Main Dijkstra loop
    while (!pq.isEmpty()) {
      const { vertex: u, distance: distU } = pq.pop()!;

      // Skip if already visited or beyond bound
      if (visited.has(u)) continue;
      if (distU > bound) break;

      visited.add(u);
      nodesVisited++;

      // Check if this is the current best distance
      if (distU > distances[u]) continue;

      // Relax edges
      const start = offsets[u];
      const end = offsets[u + 1];

      for (let i = start; i < end; i++) {
        const v = neighbors[i];
        const weight = weights[i];
        const newDist = distU + weight;

        // Skip if beyond bound
        if (newDist > bound) continue;

        edgesRelaxed++;

        // Relax edge if we found a shorter path
        if (newDist < distances[v]) {
          distances[v] = newDist;
          predecessors[v] = u;
          pq.push({ vertex: v, distance: newDist });
        }
      }
    }

    const executionTime = performance.now() - startTime;

    return {
      distances,
      predecessors,
      nodesVisited,
      edgesRelaxed,
      executionTime
    };
  }

  /**
   * Reconstruct path from source to target using predecessors
   */
  reconstructPath(target: number, predecessors: Int32Array): number[] {
    const path: number[] = [];
    let current = target;

    while (current !== -1) {
      path.push(current);
      current = predecessors[current];
    }

    return path.reverse();
  }
}

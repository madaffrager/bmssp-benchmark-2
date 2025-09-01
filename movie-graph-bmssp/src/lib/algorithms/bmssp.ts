// Bounded Multi-Source Shortest Path (BMSSP) Algorithm Implementation

import { CSRGraph, ShortestPathResult } from '../graph/types';

interface Update {
  vertex: number;
  distance: number;
  predecessor: number;
}

// Bucket-based priority queue for batch operations
class BucketQueue {
  private buckets: Map<number, Set<number>> = new Map();
  private minBucket: number = Infinity;
  private bucketSize: number;
  private vertexDistances: Float32Array;
  private pendingUpdates: Update[] = [];

  constructor(numNodes: number, bucketSize: number = 0.1) {
    this.bucketSize = bucketSize;
    this.vertexDistances = new Float32Array(numNodes).fill(Infinity);
  }

  // Batch decrease-key operation
  batchDecreaseKey(updates: Update[]): void {
    this.pendingUpdates.push(...updates);
  }

  // Process pending updates before extraction
  private processPendingUpdates(): void {
    for (const update of this.pendingUpdates) {
      const { vertex, distance } = update;

      // Only update if it's an improvement
      if (distance < this.vertexDistances[vertex]) {
        // Remove from old bucket if exists
        const oldBucketIndex = Math.floor(this.vertexDistances[vertex] / this.bucketSize);
        const oldBucket = this.buckets.get(oldBucketIndex);
        if (oldBucket) {
          oldBucket.delete(vertex);
          if (oldBucket.size === 0) {
            this.buckets.delete(oldBucketIndex);
          }
        }

        // Add to new bucket
        this.vertexDistances[vertex] = distance;
        const newBucketIndex = Math.floor(distance / this.bucketSize);

        if (!this.buckets.has(newBucketIndex)) {
          this.buckets.set(newBucketIndex, new Set());
        }
        this.buckets.get(newBucketIndex)!.add(vertex);

        // Update minimum bucket
        this.minBucket = Math.min(this.minBucket, newBucketIndex);
      }
    }

    this.pendingUpdates = [];
  }

  push(vertex: number, distance: number): void {
    if (distance >= this.vertexDistances[vertex]) return;

    this.vertexDistances[vertex] = distance;
    const bucketIndex = Math.floor(distance / this.bucketSize);

    if (!this.buckets.has(bucketIndex)) {
      this.buckets.set(bucketIndex, new Set());
    }
    this.buckets.get(bucketIndex)!.add(vertex);

    this.minBucket = Math.min(this.minBucket, bucketIndex);
  }

  extractMin(): { vertex: number; distance: number } | null {
    this.processPendingUpdates();

    // Find non-empty minimum bucket
    while (this.minBucket < Infinity) {
      const bucket = this.buckets.get(this.minBucket);

      if (bucket && bucket.size > 0) {
        const vertex = bucket.values().next().value;
        bucket.delete(vertex);

        if (bucket.size === 0) {
          this.buckets.delete(this.minBucket);
        }

        return { vertex, distance: this.vertexDistances[vertex] };
      }

      this.minBucket++;
    }

    // Update minBucket to next non-empty bucket
    const bucketIndices = Array.from(this.buckets.keys()).sort((a, b) => a - b);
    this.minBucket = bucketIndices.length > 0 ? bucketIndices[0] : Infinity;

    return null;
  }

  isEmpty(): boolean {
    this.processPendingUpdates();
    return this.buckets.size === 0;
  }
}

export class BMSSP {
  private graph: CSRGraph;
  private maxRecursionDepth: number = 10;

  constructor(graph: CSRGraph) {
    this.graph = graph;
  }

  /**
   * Run BMSSP algorithm with recursive divide-and-conquer
   */
  run(sources: number[], bound: number): ShortestPathResult {
    const startTime = performance.now();
    const { numNodes } = this.graph;

    // Initialize results
    const distances = new Float32Array(numNodes).fill(Infinity);
    const predecessors = new Int32Array(numNodes).fill(-1);

    // Statistics
    let totalNodesVisited = 0;
    let totalEdgesRelaxed = 0;

    // Initialize sources
    for (const source of sources) {
      distances[source] = 0;
    }

    // Recursive BMSSP implementation
    const result = this.bmsspRecursive(
      sources,
      bound,
      distances,
      predecessors,
      0
    );

    totalNodesVisited = result.nodesVisited;
    totalEdgesRelaxed = result.edgesRelaxed;

    const executionTime = performance.now() - startTime;

    return {
      distances,
      predecessors,
      nodesVisited: totalNodesVisited,
      edgesRelaxed: totalEdgesRelaxed,
      executionTime
    };
  }

  private bmsspRecursive(
    sources: number[],
    bound: number,
    distances: Float32Array,
    predecessors: Int32Array,
    depth: number
  ): { nodesVisited: number; edgesRelaxed: number } {
    const { offsets, neighbors, weights } = this.graph;

    let nodesVisited = 0;
    let edgesRelaxed = 0;

    // Base case: use fast Dijkstra-like exploration for small bounds or max depth
    if (bound <= 1 || depth >= this.maxRecursionDepth) {
      return this.fastExploration(sources, bound, distances, predecessors);
    }

    // Initialize bucket queue
    const queue = new BucketQueue(this.graph.numNodes);
    const visited = new Set<number>();

    // Add sources to queue
    for (const source of sources) {
      queue.push(source, distances[source]);
    }

    // Batch updates for recursive calls
    const batchUpdates: Update[] = [];
    const frontierNodes: Set<number> = new Set();

    // Phase 1: Local exploration with batch updates
    while (!queue.isEmpty()) {
      const extracted = queue.extractMin();
      if (!extracted) break;

      const { vertex: u, distance: distU } = extracted;

      if (visited.has(u) || distU > bound) continue;

      visited.add(u);
      nodesVisited++;

      // Explore neighbors
      const start = offsets[u];
      const end = offsets[u + 1];

      for (let i = start; i < end; i++) {
        const v = neighbors[i];
        const weight = weights[i];
        const newDist = distU + weight;

        if (newDist > bound) continue;

        edgesRelaxed++;

        if (newDist < distances[v]) {
          batchUpdates.push({
            vertex: v,
            distance: newDist,
            predecessor: u
          });

          // Mark as frontier node for recursive exploration
          if (newDist > bound / 2) {
            frontierNodes.add(v);
          }
        }
      }

      // Process batch updates periodically
      if (batchUpdates.length > 100) {
        this.processBatchUpdates(batchUpdates, distances, predecessors, queue);
        batchUpdates.length = 0;
      }
    }

    // Process remaining batch updates
    if (batchUpdates.length > 0) {
      this.processBatchUpdates(batchUpdates, distances, predecessors, queue);
    }

    // Phase 2: Recursive exploration from frontier nodes
    if (frontierNodes.size > 0 && depth < this.maxRecursionDepth - 1) {
      const frontierArray = Array.from(frontierNodes);
      const remainingBound = bound / 2;

      // Recursively explore from frontier
      const subResult = this.bmsspRecursive(
        frontierArray,
        remainingBound,
        distances,
        predecessors,
        depth + 1
      );

      nodesVisited += subResult.nodesVisited;
      edgesRelaxed += subResult.edgesRelaxed;
    }

    return { nodesVisited, edgesRelaxed };
  }

  private processBatchUpdates(
    updates: Update[],
    distances: Float32Array,
    predecessors: Int32Array,
    queue: BucketQueue
  ): void {
    // Sort updates by distance for better cache locality
    updates.sort((a, b) => a.distance - b.distance);

    const validUpdates: Update[] = [];

    for (const update of updates) {
      if (update.distance < distances[update.vertex]) {
        distances[update.vertex] = update.distance;
        predecessors[update.vertex] = update.predecessor;
        validUpdates.push(update);
      }
    }

    // Batch insert into queue
    queue.batchDecreaseKey(validUpdates);
  }

  private fastExploration(
    sources: number[],
    bound: number,
    distances: Float32Array,
    predecessors: Int32Array
  ): { nodesVisited: number; edgesRelaxed: number } {
    const { offsets, neighbors, weights } = this.graph;
    const visited = new Set<number>();

    let nodesVisited = 0;
    let edgesRelaxed = 0;

    // Simple BFS-like exploration for small bounds
    const queue: number[] = [...sources];

    while (queue.length > 0) {
      const u = queue.shift()!;

      if (visited.has(u) || distances[u] > bound) continue;

      visited.add(u);
      nodesVisited++;

      const start = offsets[u];
      const end = offsets[u + 1];

      for (let i = start; i < end; i++) {
        const v = neighbors[i];
        const weight = weights[i];
        const newDist = distances[u] + weight;

        if (newDist > bound) continue;

        edgesRelaxed++;

        if (newDist < distances[v]) {
          distances[v] = newDist;
          predecessors[v] = u;
          queue.push(v);
        }
      }
    }

    return { nodesVisited, edgesRelaxed };
  }
}

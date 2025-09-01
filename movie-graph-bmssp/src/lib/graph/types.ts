// Graph data structure types for movie knowledge graph

export type NodeType = 'person' | 'movie' | 'studio' | 'genre';

export interface GraphNode {
  id: number;
  label: string;
  type: NodeType;
  metadata?: {
    year?: number;
    genres?: string[];
    role?: string;
    [key: string]: any;
  };
}

export interface GraphEdge {
  source: number;
  target: number;
  weight: number;
  type: string; // 'ACTED_IN', 'DIRECTED', 'PRODUCED', etc.
}

// Compressed Sparse Row format for efficient graph operations
export interface CSRGraph {
  numNodes: number;
  offsets: Uint32Array;     // size N+1
  neighbors: Uint32Array;   // size M
  weights: Float32Array;    // size M
  edgeTypes?: Uint8Array;   // optional edge type info
}

// Algorithm results
export interface ShortestPathResult {
  distances: Float32Array;
  predecessors: Int32Array;
  nodesVisited: number;
  edgesRelaxed: number;
  executionTime: number;
}

// Benchmark configuration
export interface BenchmarkConfig {
  sources: number[];
  bound: number;
  graphType: 'bipartite' | 'projected';
}

// Performance metrics
export interface PerformanceMetrics {
  algorithm: string;
  executionTime: number;
  nodesVisited: number;
  edgesRelaxed: number;
  resultSize: number;
  memoryUsage?: number;
}

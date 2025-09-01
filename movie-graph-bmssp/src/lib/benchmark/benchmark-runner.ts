// Benchmark Runner for Algorithm Comparison

import { CSRGraph, PerformanceMetrics, BenchmarkConfig } from '../graph/types';
import { BoundedDijkstra } from '../algorithms/dijkstra';
import { BMSSP } from '../algorithms/bmssp';
import { CSRBuilder } from '../graph/csr-builder';
import { MovieDataGenerator } from '../data/movie-data-generator';

export interface BenchmarkResult {
  config: BenchmarkConfig & {
    numNodes: number;
    numEdges: number;
    graphDensity: number;
  };
  dijkstra: PerformanceMetrics;
  bmssp: PerformanceMetrics;
  speedup: number;
  correctness: boolean;
}

export class BenchmarkRunner {
  private generator: MovieDataGenerator;

  constructor() {
    this.generator = new MovieDataGenerator();
  }

  /**
   * Run a single benchmark comparing Dijkstra and BMSSP
   */
  async runBenchmark(config: {
    graphSize: 'small' | 'medium' | 'large';
    numSources: number;
    bound: number;
    graphType: 'bipartite' | 'projected';
  }): Promise<BenchmarkResult> {
    // Generate graph based on size
    const graphConfig = this.getGraphConfig(config.graphSize);
    const { nodes, edges } = this.generator.generateSampleData(graphConfig);

    // Build CSR graph
    const builder = new CSRBuilder();
    nodes.forEach(node => builder.addNode(node));
    edges.forEach(edge => builder.addEdge(edge));

    let graph = builder.build();

    // Create projected graph if requested
    if (config.graphType === 'projected') {
      graph = CSRBuilder.createProjectedGraph(graph, nodes);
    }

    // Select random sources
    const sources = this.selectRandomSources(graph.numNodes, config.numSources);

    // Run Dijkstra
    const dijkstra = new BoundedDijkstra(graph);
    const dijkstraResult = dijkstra.run(sources, config.bound);

    // Run BMSSP
    const bmssp = new BMSSP(graph);
    const bmsspResult = bmssp.run(sources, config.bound);

    // Check correctness (distances should match)
    const correctness = this.verifyCorrectness(
      dijkstraResult.distances,
      bmsspResult.distances
    );

    // Calculate graph density
    const numEdges = graph.neighbors.length;
    const maxPossibleEdges = graph.numNodes * (graph.numNodes - 1);
    const graphDensity = numEdges / maxPossibleEdges;

    // Calculate result sizes
    const dijkstraResultSize = this.countReachableNodes(dijkstraResult.distances, config.bound);
    const bmsspResultSize = this.countReachableNodes(bmsspResult.distances, config.bound);

    return {
      config: {
        ...config,
        sources,
        numNodes: graph.numNodes,
        numEdges,
        graphDensity
      },
      dijkstra: {
        algorithm: 'Dijkstra',
        executionTime: dijkstraResult.executionTime,
        nodesVisited: dijkstraResult.nodesVisited,
        edgesRelaxed: dijkstraResult.edgesRelaxed,
        resultSize: dijkstraResultSize
      },
      bmssp: {
        algorithm: 'BMSSP',
        executionTime: bmsspResult.executionTime,
        nodesVisited: bmsspResult.nodesVisited,
        edgesRelaxed: bmsspResult.edgesRelaxed,
        resultSize: bmsspResultSize
      },
      speedup: dijkstraResult.executionTime / bmsspResult.executionTime,
      correctness
    };
  }

  /**
   * Run comprehensive benchmark suite
   */
  async runComprehensiveBenchmark(): Promise<BenchmarkResult[]> {
    const results: BenchmarkResult[] = [];

    const configurations = [
      // Small graphs
      { graphSize: 'small' as const, numSources: 3, bound: 2, graphType: 'bipartite' as const },
      { graphSize: 'small' as const, numSources: 5, bound: 3, graphType: 'bipartite' as const },
      { graphSize: 'small' as const, numSources: 3, bound: 2, graphType: 'projected' as const },
      { graphSize: 'small' as const, numSources: 5, bound: 3, graphType: 'projected' as const },

      // Medium graphs
      { graphSize: 'medium' as const, numSources: 5, bound: 3, graphType: 'bipartite' as const },
      { graphSize: 'medium' as const, numSources: 10, bound: 4, graphType: 'bipartite' as const },
      { graphSize: 'medium' as const, numSources: 5, bound: 3, graphType: 'projected' as const },
      { graphSize: 'medium' as const, numSources: 10, bound: 4, graphType: 'projected' as const },

      // Large graphs
      { graphSize: 'large' as const, numSources: 10, bound: 3, graphType: 'bipartite' as const },
      { graphSize: 'large' as const, numSources: 20, bound: 4, graphType: 'bipartite' as const },
      { graphSize: 'large' as const, numSources: 10, bound: 3, graphType: 'projected' as const },
      { graphSize: 'large' as const, numSources: 20, bound: 4, graphType: 'projected' as const },
    ];

    for (const config of configurations) {
      console.log(`Running benchmark: ${JSON.stringify(config)}`);
      const result = await this.runBenchmark(config);
      results.push(result);

      // Add small delay to prevent UI freezing
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    return results;
  }

  /**
   * Run multiple trials and average results
   */
  async runMultipleTrials(
    config: Parameters<typeof this.runBenchmark>[0],
    numTrials: number = 5
  ): Promise<BenchmarkResult> {
    const results: BenchmarkResult[] = [];

    for (let i = 0; i < numTrials; i++) {
      const result = await this.runBenchmark(config);
      results.push(result);
    }

    // Average the results
    const avgDijkstraTime = results.reduce((sum, r) => sum + r.dijkstra.executionTime, 0) / numTrials;
    const avgBmsspTime = results.reduce((sum, r) => sum + r.bmssp.executionTime, 0) / numTrials;
    const avgDijkstraNodes = Math.round(results.reduce((sum, r) => sum + r.dijkstra.nodesVisited, 0) / numTrials);
    const avgBmsspNodes = Math.round(results.reduce((sum, r) => sum + r.bmssp.nodesVisited, 0) / numTrials);
    const avgDijkstraEdges = Math.round(results.reduce((sum, r) => sum + r.dijkstra.edgesRelaxed, 0) / numTrials);
    const avgBmsspEdges = Math.round(results.reduce((sum, r) => sum + r.bmssp.edgesRelaxed, 0) / numTrials);

    return {
      config: results[0].config,
      dijkstra: {
        algorithm: 'Dijkstra',
        executionTime: avgDijkstraTime,
        nodesVisited: avgDijkstraNodes,
        edgesRelaxed: avgDijkstraEdges,
        resultSize: results[0].dijkstra.resultSize
      },
      bmssp: {
        algorithm: 'BMSSP',
        executionTime: avgBmsspTime,
        nodesVisited: avgBmsspNodes,
        edgesRelaxed: avgBmsspEdges,
        resultSize: results[0].bmssp.resultSize
      },
      speedup: avgDijkstraTime / avgBmsspTime,
      correctness: results.every(r => r.correctness)
    };
  }

  private getGraphConfig(size: 'small' | 'medium' | 'large') {
    switch (size) {
      case 'small':
        return {
          numActors: 50,
          numDirectors: 10,
          numMovies: 30,
          avgActorsPerMovie: 5,
          connectionDensity: 0.3
        };
      case 'medium':
        return {
          numActors: 200,
          numDirectors: 30,
          numMovies: 100,
          avgActorsPerMovie: 7,
          connectionDensity: 0.4
        };
      case 'large':
        return {
          numActors: 500,
          numDirectors: 50,
          numMovies: 300,
          avgActorsPerMovie: 10,
          connectionDensity: 0.5
        };
    }
  }

  private selectRandomSources(numNodes: number, count: number): number[] {
    const sources: number[] = [];
    const available = Array.from({ length: numNodes }, (_, i) => i);

    for (let i = 0; i < Math.min(count, numNodes); i++) {
      const idx = Math.floor(Math.random() * available.length);
      sources.push(available[idx]);
      available.splice(idx, 1);
    }

    return sources;
  }

  private verifyCorrectness(distances1: Float32Array, distances2: Float32Array): boolean {
    if (distances1.length !== distances2.length) return false;

    const epsilon = 1e-6;
    for (let i = 0; i < distances1.length; i++) {
      if (Math.abs(distances1[i] - distances2[i]) > epsilon) {
        if (!(distances1[i] === Infinity && distances2[i] === Infinity)) {
          console.warn(`Distance mismatch at node ${i}: ${distances1[i]} vs ${distances2[i]}`);
          return false;
        }
      }
    }

    return true;
  }

  private countReachableNodes(distances: Float32Array, bound: number): number {
    let count = 0;
    for (let i = 0; i < distances.length; i++) {
      if (distances[i] <= bound) {
        count++;
      }
    }
    return count;
  }
}

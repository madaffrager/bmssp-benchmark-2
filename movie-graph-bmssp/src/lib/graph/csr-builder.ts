// CSR (Compressed Sparse Row) graph builder utilities

import { CSRGraph, GraphEdge, GraphNode } from './types';

export class CSRBuilder {
  private nodes: Map<number, GraphNode>;
  private edges: GraphEdge[];

  constructor() {
    this.nodes = new Map();
    this.edges = [];
  }

  addNode(node: GraphNode): void {
    this.nodes.set(node.id, node);
  }

  addEdge(edge: GraphEdge): void {
    this.edges.push(edge);
  }

  build(): CSRGraph {
    const numNodes = this.nodes.size;

    // Sort edges by source node
    const sortedEdges = [...this.edges].sort((a, b) => {
      if (a.source !== b.source) return a.source - b.source;
      return a.target - b.target;
    });

    // Build CSR format
    const offsets = new Uint32Array(numNodes + 1);
    const neighbors = new Uint32Array(sortedEdges.length);
    const weights = new Float32Array(sortedEdges.length);

    let currentNode = 0;
    let edgeIndex = 0;

    for (let i = 0; i < sortedEdges.length; i++) {
      const edge = sortedEdges[i];

      // Fill offsets for nodes without edges
      while (currentNode < edge.source) {
        offsets[currentNode + 1] = edgeIndex;
        currentNode++;
      }

      neighbors[edgeIndex] = edge.target;
      weights[edgeIndex] = edge.weight;
      edgeIndex++;
    }

    // Fill remaining offsets
    while (currentNode < numNodes) {
      offsets[currentNode + 1] = edgeIndex;
      currentNode++;
    }

    return {
      numNodes,
      offsets,
      neighbors,
      weights
    };
  }

  // Create projected person-to-person graph from bipartite graph
  static createProjectedGraph(bipartiteGraph: CSRGraph, nodes: Map<number, GraphNode>): CSRGraph {
    const projectedEdges: Map<string, number> = new Map();

    // Find all person nodes
    const personNodes = Array.from(nodes.values()).filter(n => n.type === 'person');
    const movieNodes = Array.from(nodes.values()).filter(n => n.type === 'movie');

    // For each movie, connect all people associated with it
    for (const movie of movieNodes) {
      const connectedPeople: number[] = [];

      // Find all people connected to this movie
      for (const person of personNodes) {
        const start = bipartiteGraph.offsets[person.id];
        const end = bipartiteGraph.offsets[person.id + 1];

        for (let i = start; i < end; i++) {
          if (bipartiteGraph.neighbors[i] === movie.id) {
            connectedPeople.push(person.id);
            break;
          }
        }
      }

      // Create edges between all pairs of connected people
      for (let i = 0; i < connectedPeople.length; i++) {
        for (let j = i + 1; j < connectedPeople.length; j++) {
          const key1 = `${connectedPeople[i]}-${connectedPeople[j]}`;
          const key2 = `${connectedPeople[j]}-${connectedPeople[i]}`;

          // Increment shared movie count
          const currentCount = projectedEdges.get(key1) || 0;
          projectedEdges.set(key1, currentCount + 1);
          projectedEdges.set(key2, currentCount + 1);
        }
      }
    }

    // Build new CSR graph from projected edges
    const builder = new CSRBuilder();

    // Add all person nodes
    personNodes.forEach(node => builder.addNode(node));

    // Add weighted edges (weight = 1 / (1 + shared_movies))
    projectedEdges.forEach((sharedCount, key) => {
      const [source, target] = key.split('-').map(Number);
      builder.addEdge({
        source,
        target,
        weight: 1 / (1 + sharedCount),
        type: 'CO_STAR'
      });
    });

    return builder.build();
  }
}

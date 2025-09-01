// Movie Knowledge Graph Data Generator

import { GraphNode, GraphEdge } from '../graph/types';
import { CSRBuilder } from '../graph/csr-builder';

interface MovieData {
  nodes: Map<number, GraphNode>;
  edges: GraphEdge[];
}

export class MovieDataGenerator {
  private nextId = 0;

  /**
   * Generate a sample movie knowledge graph
   */
  generateSampleData(config: {
    numActors?: number;
    numDirectors?: number;
    numMovies?: number;
    avgActorsPerMovie?: number;
    connectionDensity?: number;
  } = {}): MovieData {
    const {
      numActors = 50,
      numDirectors = 10,
      numMovies = 30,
      avgActorsPerMovie = 5,
      connectionDensity = 0.3
    } = config;

    const nodes = new Map<number, GraphNode>();
    const edges: GraphEdge[] = [];

    // Generate actors
    const actorIds: number[] = [];
    const actorNames = this.generateActorNames(numActors);
    for (let i = 0; i < numActors; i++) {
      const id = this.nextId++;
      actorIds.push(id);
      nodes.set(id, {
        id,
        label: actorNames[i],
        type: 'person',
        metadata: { role: 'actor' }
      });
    }

    // Generate directors
    const directorIds: number[] = [];
    const directorNames = this.generateDirectorNames(numDirectors);
    for (let i = 0; i < numDirectors; i++) {
      const id = this.nextId++;
      directorIds.push(id);
      nodes.set(id, {
        id,
        label: directorNames[i],
        type: 'person',
        metadata: { role: 'director' }
      });
    }

    // Generate movies
    const movieIds: number[] = [];
    const movieTitles = this.generateMovieTitles(numMovies);
    for (let i = 0; i < numMovies; i++) {
      const id = this.nextId++;
      movieIds.push(id);
      nodes.set(id, {
        id,
        label: movieTitles[i],
        type: 'movie',
        metadata: {
          year: 1990 + Math.floor(Math.random() * 35),
          genres: this.getRandomGenres()
        }
      });
    }

    // Create connections
    for (const movieId of movieIds) {
      // Assign a director
      const directorId = directorIds[Math.floor(Math.random() * directorIds.length)];
      edges.push({
        source: directorId,
        target: movieId,
        weight: 1,
        type: 'DIRECTED'
      });
      edges.push({
        source: movieId,
        target: directorId,
        weight: 1,
        type: 'DIRECTED_BY'
      });

      // Assign actors (create clusters for realistic co-star relationships)
      const numActorsForMovie = Math.max(
        2,
        Math.floor(avgActorsPerMovie + (Math.random() - 0.5) * 4)
      );

      const selectedActors = this.selectActorsWithClustering(
        actorIds,
        numActorsForMovie,
        connectionDensity
      );

      for (const actorId of selectedActors) {
        edges.push({
          source: actorId,
          target: movieId,
          weight: 1,
          type: 'ACTED_IN'
        });
        edges.push({
          source: movieId,
          target: actorId,
          weight: 1,
          type: 'FEATURES'
        });
      }
    }

    return { nodes, edges };
  }

  /**
   * Generate realistic sample data based on famous movies
   */
  generateRealisticData(): MovieData {
    const nodes = new Map<number, GraphNode>();
    const edges: GraphEdge[] = [];

    // Define some famous actors, directors, and movies
    const data = {
      actors: [
        'Leonardo DiCaprio', 'Tom Hanks', 'Robert De Niro', 'Brad Pitt',
        'Morgan Freeman', 'Samuel L. Jackson', 'Matt Damon', 'Christian Bale',
        'Johnny Depp', 'Will Smith', 'Denzel Washington', 'Tom Cruise',
        'Harrison Ford', 'Robert Downey Jr.', 'Scarlett Johansson',
        'Natalie Portman', 'Jennifer Lawrence', 'Anne Hathaway', 'Meryl Streep',
        'Cate Blanchett', 'Julia Roberts', 'Sandra Bullock', 'Emma Stone',
        'Amy Adams', 'Charlize Theron', 'Nicole Kidman', 'Angelina Jolie'
      ],
      directors: [
        'Christopher Nolan', 'Martin Scorsese', 'Steven Spielberg',
        'Quentin Tarantino', 'David Fincher', 'James Cameron',
        'Ridley Scott', 'Denis Villeneuve', 'Coen Brothers', 'Wes Anderson'
      ],
      movies: [
        { title: 'Inception', year: 2010, director: 'Christopher Nolan',
          actors: ['Leonardo DiCaprio', 'Tom Hardy', 'Marion Cotillard'] },
        { title: 'The Dark Knight', year: 2008, director: 'Christopher Nolan',
          actors: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'] },
        { title: 'Interstellar', year: 2014, director: 'Christopher Nolan',
          actors: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain'] },
        { title: 'The Departed', year: 2006, director: 'Martin Scorsese',
          actors: ['Leonardo DiCaprio', 'Matt Damon', 'Jack Nicholson'] },
        { title: 'Shutter Island', year: 2010, director: 'Martin Scorsese',
          actors: ['Leonardo DiCaprio', 'Mark Ruffalo', 'Ben Kingsley'] },
        { title: 'Pulp Fiction', year: 1994, director: 'Quentin Tarantino',
          actors: ['John Travolta', 'Samuel L. Jackson', 'Uma Thurman'] },
        { title: 'Django Unchained', year: 2012, director: 'Quentin Tarantino',
          actors: ['Jamie Foxx', 'Christoph Waltz', 'Leonardo DiCaprio'] },
        { title: 'Fight Club', year: 1999, director: 'David Fincher',
          actors: ['Brad Pitt', 'Edward Norton', 'Helena Bonham Carter'] },
        { title: 'Se7en', year: 1995, director: 'David Fincher',
          actors: ['Brad Pitt', 'Morgan Freeman', 'Gwyneth Paltrow'] }
      ]
    };

    // Create node maps
    const actorMap = new Map<string, number>();
    const directorMap = new Map<string, number>();
    const movieMap = new Map<string, number>();

    // Add all actors
    for (const actor of data.actors) {
      const id = this.nextId++;
      actorMap.set(actor, id);
      nodes.set(id, {
        id,
        label: actor,
        type: 'person',
        metadata: { role: 'actor' }
      });
    }

    // Add all directors
    for (const director of data.directors) {
      const id = this.nextId++;
      directorMap.set(director, id);
      nodes.set(id, {
        id,
        label: director,
        type: 'person',
        metadata: { role: 'director' }
      });
    }

    // Add movies and create connections
    for (const movie of data.movies) {
      const movieId = this.nextId++;
      movieMap.set(movie.title, movieId);

      nodes.set(movieId, {
        id: movieId,
        label: movie.title,
        type: 'movie',
        metadata: {
          year: movie.year,
          genres: this.getRandomGenres()
        }
      });

      // Connect director
      if (directorMap.has(movie.director)) {
        const directorId = directorMap.get(movie.director)!;
        edges.push({
          source: directorId,
          target: movieId,
          weight: 1,
          type: 'DIRECTED'
        });
        edges.push({
          source: movieId,
          target: directorId,
          weight: 1,
          type: 'DIRECTED_BY'
        });
      }

      // Connect actors
      for (const actor of movie.actors) {
        if (actorMap.has(actor)) {
          const actorId = actorMap.get(actor)!;
          edges.push({
            source: actorId,
            target: movieId,
            weight: 1,
            type: 'ACTED_IN'
          });
          edges.push({
            source: movieId,
            target: actorId,
            weight: 1,
            type: 'FEATURES'
          });
        }
      }
    }

    return { nodes, edges };
  }

  private generateActorNames(count: number): string[] {
    const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'Robert', 'Emily',
                       'James', 'Emma', 'David', 'Olivia', 'Chris', 'Sophia'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller',
                      'Davis', 'Garcia', 'Wilson', 'Martinez', 'Anderson', 'Taylor'];

    const names: string[] = [];
    for (let i = 0; i < count; i++) {
      const first = firstNames[Math.floor(Math.random() * firstNames.length)];
      const last = lastNames[Math.floor(Math.random() * lastNames.length)];
      names.push(`${first} ${last} ${i}`);
    }
    return names;
  }

  private generateDirectorNames(count: number): string[] {
    const firstNames = ['Steven', 'Martin', 'Christopher', 'David', 'James'];
    const lastNames = ['Anderson', 'Cameron', 'Nolan', 'Fincher', 'Scott'];

    const names: string[] = [];
    for (let i = 0; i < count; i++) {
      const first = firstNames[Math.floor(Math.random() * firstNames.length)];
      const last = lastNames[Math.floor(Math.random() * lastNames.length)];
      names.push(`${first} ${last}`);
    }
    return names;
  }

  private generateMovieTitles(count: number): string[] {
    const adjectives = ['Dark', 'Last', 'Final', 'Secret', 'Hidden', 'Lost'];
    const nouns = ['Knight', 'Empire', 'Legacy', 'Shadow', 'Journey', 'Mission'];

    const titles: string[] = [];
    for (let i = 0; i < count; i++) {
      const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
      const noun = nouns[Math.floor(Math.random() * nouns.length)];
      titles.push(`The ${adj} ${noun} ${i + 1}`);
    }
    return titles;
  }

  private getRandomGenres(): string[] {
    const allGenres = ['Action', 'Drama', 'Comedy', 'Thriller', 'Sci-Fi', 'Romance'];
    const numGenres = 1 + Math.floor(Math.random() * 3);
    const genres: string[] = [];

    for (let i = 0; i < numGenres; i++) {
      const genre = allGenres[Math.floor(Math.random() * allGenres.length)];
      if (!genres.includes(genre)) {
        genres.push(genre);
      }
    }

    return genres;
  }

  private selectActorsWithClustering(
    actorIds: number[],
    count: number,
    clusteringFactor: number
  ): number[] {
    const selected: number[] = [];
    const remaining = [...actorIds];

    // Select first actor randomly
    const firstIdx = Math.floor(Math.random() * remaining.length);
    selected.push(remaining[firstIdx]);
    remaining.splice(firstIdx, 1);

    // Select remaining actors with clustering
    while (selected.length < count && remaining.length > 0) {
      if (Math.random() < clusteringFactor && selected.length > 0) {
        // Select an actor close to already selected ones (simulate frequent collaborators)
        const baseActor = selected[Math.floor(Math.random() * selected.length)];
        const nearbyIdx = Math.min(
          Math.floor(Math.random() * 5),
          remaining.length - 1
        );
        selected.push(remaining[nearbyIdx]);
        remaining.splice(nearbyIdx, 1);
      } else {
        // Select randomly
        const idx = Math.floor(Math.random() * remaining.length);
        selected.push(remaining[idx]);
        remaining.splice(idx, 1);
      }
    }

    return selected;
  }
}

// ─── List / Pagination ───────────────────────────────────────────────

/** Lightweight item returned by the list endpoint. */
export interface PokemonListItem {
  id: number;
  name: string;
  image: string;
  types: string[];
  nextEvolution?: {
    name: string;
    image: string;
  } | null;
}

/** Wrapper returned by `fetchPokemonList`. */
export interface PokemonListResponse {
  results: PokemonListItem[];
  count: number;       // total number of pokemon in the API
  hasNext: boolean;
  hasPrevious: boolean;
}

// ─── Stats ───────────────────────────────────────────────────────────

export interface PokemonStats {
  hp: number;
  attack: number;
  defense: number;
  "sp-atk": number;
  "sp-def": number;
  speed: number;
}

// ─── Ability ─────────────────────────────────────────────────────────

export interface PokemonAbility {
  name: string;
  isHidden: boolean;
}

// ─── Sprites ─────────────────────────────────────────────────────────

export interface PokemonSprites {
  officialArtwork: string;
  frontDefault: string | null;
  frontShiny: string | null;
  backDefault: string | null;
  backShiny: string | null;
}

// ─── Evolution Chain ─────────────────────────────────────────────────

export interface EvolutionStage {
  id: number;
  name: string;
  image: string;
  minLevel: number | null;
  triggerName: string | null;
}

export type EvolutionChain = EvolutionStage[];

// ─── Full Details ────────────────────────────────────────────────────

export interface PokemonDetails {
  id: number;
  name: string;
  types: string[];
  stats: PokemonStats;
  abilities: PokemonAbility[];
  height: number;   // in decimetres (API default)
  weight: number;    // in hectograms (API default)
  sprites: PokemonSprites;
  evolutionChain: EvolutionChain;
}

// ─── Species ─────────────────────────────────────────────────────────

export interface PokemonSpecies {
  id: number;
  name: string;
  flavorText: string;
  generation: string;
}

// ─── Raw PokeAPI shapes (internal use) ───────────────────────────────

/** Shape of GET /pokemon?offset=&limit= */
export interface RawPokemonListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: { name: string; url: string }[];
}

/** Shape of GET /pokemon/:id */
export interface RawPokemon {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: { slot: number; type: { name: string; url: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
  abilities: {
    ability: { name: string; url: string };
    is_hidden: boolean;
    slot: number;
  }[];
  sprites: {
    front_default: string | null;
    front_shiny: string | null;
    back_default: string | null;
    back_shiny: string | null;
    other: {
      'official-artwork': { front_default: string | null };
    };
  };
}

/** Shape of GET /pokemon-species/:id */
export interface RawPokemonSpecies {
  id: number;
  name: string;
  flavor_text_entries: {
    flavor_text: string;
    language: { name: string };
    version: { name: string };
  }[];
  generation: { name: string; url: string };
  evolution_chain: { url: string };
  is_legendary: boolean;
  is_mythical: boolean;
}

/** Shape of GET /type/:id or /type/:name */
export interface RawType {
  id: number;
  name: string;
  pokemon: {
    pokemon: { name: string; url: string };
  }[];
}

/** Shape of a single link in the evolution chain */
export interface RawChainLink {
  species: { name: string; url: string };
  evolution_details: {
    min_level: number | null;
    trigger: { name: string } | null;
  }[];
  evolves_to: RawChainLink[];
}

/** Shape of GET /evolution-chain/:id */
export interface RawEvolutionChain {
  id: number;
  chain: RawChainLink;
}

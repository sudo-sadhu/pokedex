import type {
  PokemonListItem,
  PokemonListResponse,
  PokemonDetails,
  PokemonStats,
  PokemonAbility,
  PokemonSprites,
  PokemonSpecies,
  EvolutionChain,
  EvolutionStage,
  RawPokemonListResponse,
  RawPokemon,
  RawPokemonSpecies,
  RawEvolutionChain,
  RawChainLink,
} from './types';

// Re-export all public types so consumers only need one import path
export type {
  PokemonListItem,
  PokemonListResponse,
  PokemonDetails,
  PokemonStats,
  PokemonAbility,
  PokemonSprites,
  PokemonSpecies,
  EvolutionChain,
  EvolutionStage,
};

// ─── Constants ───────────────────────────────────────────────────────

const BASE_URL = 'https://pokeapi.co/api/v2';

const artworkUrl = (id: number): string =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

// ─── Internal helpers ────────────────────────────────────────────────

/**
 * Thin wrapper around `fetch` that throws a descriptive error on non-2xx
 * responses and parses the JSON body.
 */
async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `PokeAPI request failed: ${response.status} ${response.statusText} (${url})`,
    );
  }
  return response.json() as Promise<T>;
}

/**
 * Extract the numeric resource ID from a PokeAPI resource URL.
 * e.g. "https://pokeapi.co/api/v2/pokemon/25/" → 25
 */
function idFromUrl(url: string): number {
  const parts = url.replace(/\/$/, '').split('/');
  return Number(parts[parts.length - 1]);
}

/** Map the six raw stat entries into our flat `PokemonStats` shape. */
function mapStats(raw: RawPokemon['stats']): PokemonStats {
  const get = (name: string) =>
    raw.find((s) => s.stat.name === name)?.base_stat ?? 0;

  return {
    hp: get('hp'),
    attack: get('attack'),
    defense: get('defense'),
    "sp-atk": get('special-attack'),
    "sp-def": get('special-defense'),
    speed: get('speed'),
  };
}

/** Map raw abilities into a clean array. */
function mapAbilities(raw: RawPokemon['abilities']): PokemonAbility[] {
  return raw.map((a) => ({
    name: a.ability.name,
    isHidden: a.is_hidden,
  }));
}

/** Map raw sprites into our compact shape. */
function mapSprites(raw: RawPokemon['sprites'], id: number): PokemonSprites {
  return {
    officialArtwork:
      raw.other?.['official-artwork']?.front_default ?? artworkUrl(id),
    frontDefault: raw.front_default,
    frontShiny: raw.front_shiny,
    backDefault: raw.back_default,
    backShiny: raw.back_shiny,
  };
}

/**
 * Recursively flatten the nested evolution-chain structure into a linear
 * array of stages (handles branching evolutions by following the first
 * branch at each split — sufficient for a Pokedex UI).
 */
function flattenChain(link: RawChainLink): EvolutionStage[] {
  const id = idFromUrl(link.species.url);
  const detail = link.evolution_details[0];

  const stage: EvolutionStage = {
    id,
    name: link.species.name,
    image: artworkUrl(id),
    minLevel: detail?.min_level ?? null,
    triggerName: detail?.trigger?.name ?? null,
  };

  const stages: EvolutionStage[] = [stage];

  // Follow every branch so forked evos (e.g. Eevee) are captured
  for (const child of link.evolves_to) {
    stages.push(...flattenChain(child));
  }

  return stages;
}

function findNextEvolution(chain: RawChainLink, currentName: string): { name: string; image: string } | null {
  if (chain.species.name === currentName) {
    if (chain.evolves_to.length > 0) {
      const next = chain.evolves_to[0].species;
      return {
        name: next.name,
        image: artworkUrl(idFromUrl(next.url)),
      };
    }
    return null;
  }
  for (const child of chain.evolves_to) {
    const found = findNextEvolution(child, currentName);
    if (found) return found;
  }
  return null;
}

async function hydratePokemonList(
  entries: { name: string; url: string }[]
): Promise<PokemonListItem[]> {
  return Promise.all(
    entries.map(async (entry) => {
      const id = idFromUrl(entry.url);

      const pokemon = await fetchJson<RawPokemon>(
        `${BASE_URL}/pokemon/${id}`,
      );

      let nextEvolution: { name: string; image: string } | null = null;
      try {
        const species = await fetchJson<RawPokemonSpecies>(
          `${BASE_URL}/pokemon-species/${id}`,
        );
        if (species.evolution_chain?.url) {
          const evoData = await fetchJson<RawEvolutionChain>(
            species.evolution_chain.url,
          );
          const next = findNextEvolution(evoData.chain, species.name);
          if (next) {
            nextEvolution = next;
          }
        }
      } catch {
        // Ignore if species/evolution fails
      }

      return {
        id,
        name: entry.name,
        image: artworkUrl(id),
        types: pokemon.types.map((t) => t.type.name),
        nextEvolution,
      };
    })
  );
}

// ─── Public API ──────────────────────────────────────────────────────

/**
 * Fetch a paginated list of Pokemon.
 */
export async function fetchPokemonList(
  offset = 0,
  limit = 20,
): Promise<PokemonListResponse> {
  try {
    const list = await fetchJson<RawPokemonListResponse>(
      `${BASE_URL}/pokemon?offset=${offset}&limit=${limit}`,
    );

    const results = await hydratePokemonList(list.results);

    return {
      results,
      count: list.count,
      hasNext: list.next !== null,
      hasPrevious: list.previous !== null,
    };
  } catch (error) {
    console.error('[fetchPokemonList] Error:', error);
    throw error;
  }
}

/**
 * Fetch the complete details for a single Pokemon, including its
 * evolution chain (resolved from the species endpoint).
 */
export async function fetchPokemonDetails(
  idOrName: string,
): Promise<PokemonDetails> {
  try {
    const raw = await fetchJson<RawPokemon>(
      `${BASE_URL}/pokemon/${idOrName.toLowerCase()}`,
    );

    const species = await fetchJson<RawPokemonSpecies>(
      `${BASE_URL}/pokemon-species/${raw.id}`,
    );

    let evolutionChain: EvolutionChain = [];
    try {
      const evoData = await fetchJson<RawEvolutionChain>(
        species.evolution_chain.url,
      );
      evolutionChain = flattenChain(evoData.chain);
    } catch {
      console.warn(
        `[fetchPokemonDetails] Could not load evolution chain for ${raw.name}`,
      );
    }

    return {
      id: raw.id,
      name: raw.name,
      types: raw.types.map((t) => t.type.name),
      stats: mapStats(raw.stats),
      abilities: mapAbilities(raw.abilities),
      height: raw.height,
      weight: raw.weight,
      sprites: mapSprites(raw.sprites, raw.id),
      evolutionChain,
    };
  } catch (error) {
    console.error('[fetchPokemonDetails] Error:', error);
    throw error;
  }
}

/**
 * Fetch species info: flavor-text description and generation.
 */
export async function fetchPokemonSpecies(id: number): Promise<PokemonSpecies> {
  try {
    const raw = await fetchJson<RawPokemonSpecies>(
      `${BASE_URL}/pokemon-species/${id}`,
    );

    const entry = raw.flavor_text_entries.find(
      (e) => e.language.name === 'en',
    );

    const flavorText = entry
      ? entry.flavor_text
          .replace(/\f/g, ' ')
          .replace(/\n/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      : 'No description available.';

    return {
      id: raw.id,
      name: raw.name,
      flavorText,
      generation: raw.generation.name,
    };
  } catch (error) {
    console.error('[fetchPokemonSpecies] Error:', error);
    throw error;
  }
}

/**
 * Search for a Pokemon by name.
 */
export async function searchPokemon(
  query: string,
): Promise<PokemonListItem[]> {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  // 1 — Exact match
  try {
    const pokemon = await fetchJson<RawPokemon>(`${BASE_URL}/pokemon/${q}`);
    const results = await hydratePokemonList([{ name: pokemon.name, url: `${BASE_URL}/pokemon/${pokemon.id}` }]);
    return results;
  } catch {
    // Not an exact match
  }

  // 2 — Substring search
  try {
    const all = await fetchJson<RawPokemonListResponse>(
      `${BASE_URL}/pokemon?limit=100000&offset=0`,
    );

    const matches = all.results
      .filter((entry) => entry.name.includes(q))
      .slice(0, 25);

    return hydratePokemonList(matches);
  } catch (error) {
    console.error('[searchPokemon] Error:', error);
    throw error;
  }
}

/**
 * Fetch Pokemon by a category (e.g., 'legendary', 'mythical', 'mega', or type like 'fire').
 */
export async function fetchPokemonByCategory(category: string): Promise<PokemonListItem[]> {
  const cat = category.toLowerCase().trim();

  try {
    if (cat === 'ultra-beast' || cat === 'ultrabeast' || cat === 'ultra beasts') {
      const ubIds = [793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806];
      const matches = ubIds.map(id => ({ name: '', url: `${BASE_URL}/pokemon/${id}` }));
      // We need to fetch the real names because we passed empty string.
      // hydratePokemonList will just use the passed name, so let's provide real names
      const ubNames = ['nihilego', 'buzzwole', 'pheromosa', 'xurkitree', 'celesteela', 'kartana', 'guzzlord', 'poipole', 'naganadel', 'stakataka', 'blacephalon'];
      const realMatches = ubIds.map((id, index) => ({ name: ubNames[index], url: `${BASE_URL}/pokemon/${id}` }));
      return hydratePokemonList(realMatches);
    }

    if (cat === 'mega' || cat === 'mega evolutions') {
      const all = await fetchJson<RawPokemonListResponse>(
        `${BASE_URL}/pokemon?limit=100000&offset=0`
      );
      const matches = all.results.filter(p => p.name.endsWith('-mega')).slice(0, 24);
      return hydratePokemonList(matches);
    }

    if (cat === 'legendary' || cat === 'mythical') {
      // Hardcoded popular legendaries to prevent 1000+ API requests and browser freeze
      const legendaryIds = [144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 377, 378, 379, 380, 381, 382, 383, 384].slice(0, 24);
      const names = ['articuno', 'zapdos', 'moltres', 'mewtwo', 'mew', 'raikou', 'entei', 'suicune', 'lugia', 'ho-oh', 'regirock', 'regice', 'registeel', 'latias', 'latios', 'kyogre', 'groudon', 'rayquaza'];
      const matches = legendaryIds.map((id, i) => ({ name: names[i], url: `${BASE_URL}/pokemon/${id}` }));
      return hydratePokemonList(matches);
    }

    // Otherwise, assume it's a specific type
    const typeData = await fetchJson<any>(`${BASE_URL}/type/${cat}`);
    const matches = typeData.pokemon.map((p: any) => p.pokemon).slice(0, 24);
    return hydratePokemonList(matches);
  } catch (error) {
    console.error(`[fetchPokemonByCategory] Error fetching category ${cat}:`, error);
    throw error;
  }
}

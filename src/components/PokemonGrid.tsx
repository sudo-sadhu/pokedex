import React from 'react';
import { PokemonCard } from './PokemonCard';
import type { PokemonDetails, PokemonListItem } from '../api/types';
import './PokemonGrid.css';

interface PokemonGridProps {
  pokemonList: PokemonListItem[];
  onPokemonClick: (pokemon: PokemonDetails) => void;
  loading: boolean;
  onLoadMore?: () => void;
  hasMore?: boolean;
  horizontal?: boolean;
}

export const PokemonGrid: React.FC<PokemonGridProps> = ({ 
  pokemonList, 
  onPokemonClick, 
  loading, 
  onLoadMore, 
  hasMore,
  horizontal = false
}) => {
  return (
    <div className="grid-container">
      <div className={`pokemon-grid ${horizontal ? 'horizontal' : ''}`}>
        {pokemonList.map((p, index) => (
          <PokemonCard key={`${p.name}-${index}`} name={p.name} onClick={onPokemonClick} />
        ))}
        {loading && Array.from({ length: 12 }).map((_, i) => (
          <div key={`skeleton-${i}`} className="pokemon-card skeleton"></div>
        ))}
      </div>
      {!loading && hasMore && pokemonList.length > 0 && (
        <div className="load-more-container">
          <button className="load-more-btn" onClick={onLoadMore}>
            Load More Pokémon
          </button>
        </div>
      )}
      {!loading && pokemonList.length === 0 && (
        <div className="no-results">
          <p>No Pokémon found. Try another search!</p>
        </div>
      )}
    </div>
  );
};

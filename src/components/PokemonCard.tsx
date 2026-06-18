import React, { useEffect, useState } from 'react';
import { fetchPokemonDetails } from '../api/pokeapi';
import type { PokemonDetails } from '../api/types';
import './PokemonCard.css';

interface PokemonCardProps {
  name: string;
  onClick: (pokemon: PokemonDetails) => void;
}

export const PokemonCard: React.FC<PokemonCardProps> = ({ name, onClick }) => {
  const [pokemon, setPokemon] = useState<PokemonDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadPokemon = async () => {
      try {
        const data = await fetchPokemonDetails(name);
        if (mounted) setPokemon(data);
      } catch (err) {
        console.error(err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadPokemon();
    return () => { mounted = false; };
  }, [name]);

  if (loading || !pokemon) {
    return <div className="pokemon-card skeleton"></div>;
  }

  const primaryType = pokemon.types[0] || 'normal';
  const imageUrl = pokemon.sprites.officialArtwork || pokemon.sprites.frontDefault;
  
  const currentIndex = pokemon.evolutionChain?.findIndex(stage => stage.name === pokemon.name) ?? -1;
  const nextEvolution = currentIndex >= 0 && currentIndex < (pokemon.evolutionChain?.length || 0) - 1 
    ? pokemon.evolutionChain[currentIndex + 1] 
    : null;

  return (
    <div 
      className="pokemon-card" 
      style={{ '--card-color': `var(--type-${primaryType})` } as React.CSSProperties}
      onClick={() => onClick(pokemon)}
    >
      <div className="card-bg-gradient" />
      <span className="pokemon-id">#{String(pokemon.id).padStart(3, '0')}</span>
      <div className="pokemon-image-container">
        {imageUrl ? <img src={imageUrl} alt={pokemon.name} loading="lazy" /> : <div className="no-image">?</div>}
      </div>
      <h3 className="pokemon-name">{pokemon.name}</h3>
      <div className="pokemon-types">
        {pokemon.types.map(t => (
          <span 
            key={t} 
            className="type-badge"
            style={{ backgroundColor: `var(--type-${t})` }}
          >
            {t}
          </span>
        ))}
      </div>
      {nextEvolution && (
        <div className="pokemon-evolution">
          <span className="evolution-text">Evolves to</span>
          <div className="evolution-target">
            <img src={nextEvolution.image} alt={nextEvolution.name} className="evolution-icon" loading="lazy" />
            <span className="evolution-name">{nextEvolution.name}</span>
          </div>
        </div>
      )}
    </div>
  );
};

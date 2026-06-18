import React, { useEffect, useState } from 'react';
import { fetchPokemonSpecies } from '../api/pokeapi';
import type { PokemonDetails } from '../api/types';
import './PokemonDetail.css';

interface PokemonDetailProps {
  pokemon: PokemonDetails | null;
  onClose: () => void;
}

export const PokemonDetail: React.FC<PokemonDetailProps> = ({ pokemon, onClose }) => {
  const [flavorText, setFlavorText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (pokemon) {
      setLoading(true);
      fetchPokemonSpecies(pokemon.id)
        .then(species => {
          setFlavorText(species.flavorText ? species.flavorText.replace(/[\f\n\r]/g, ' ') : 'No description available.');
        })
        .catch(err => {
          console.error(err);
          setFlavorText('Could not load description.');
        })
        .finally(() => setLoading(false));
    }
  }, [pokemon]);

  if (!pokemon) return null;

  const primaryType = pokemon.types[0] || 'normal';
  const imageUrl = pokemon.sprites.officialArtwork || pokemon.sprites.frontDefault;

  const formatStatName = (name: string) => {
    const statMap: Record<string, string> = {
      'hp': 'HP',
      'attack': 'ATK',
      'defense': 'DEF',
      'special-attack': 'SPA',
      'special-defense': 'SPD',
      'speed': 'SPE'
    };
    return statMap[name] || name.toUpperCase();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div 
        className="modal-content" 
        onClick={e => e.stopPropagation()}
        style={{ '--modal-color': `var(--type-${primaryType})` } as React.CSSProperties}
      >
        <button className="close-btn" onClick={onClose}>&times;</button>
        
        <div className="modal-header">
          <div className="modal-bg-gradient"></div>
          <span className="modal-id">#{String(pokemon.id).padStart(3, '0')}</span>
          <div className="modal-image-wrapper">
            {imageUrl && <img src={imageUrl} alt={pokemon.name} />}
          </div>
          <h2 className="modal-name">{pokemon.name}</h2>
          <div className="modal-types">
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
        </div>

        <div className="modal-body">
          <div className="pokemon-about">
            <h4 className="section-title">About</h4>
            <div className="measurements">
              <div className="measurement-item">
                <span className="measurement-value">{pokemon.weight / 10} kg</span>
                <span className="measurement-label">Weight</span>
              </div>
              <div className="measurement-item">
                <span className="measurement-value">{pokemon.height / 10} m</span>
                <span className="measurement-label">Height</span>
              </div>
              <div className="measurement-item">
                <span className="measurement-value" style={{ textTransform: 'capitalize', fontSize: '0.9rem' }}>
                  {pokemon.abilities.map(a => a.name.replace('-', ' ')).join(', ')}
                </span>
                <span className="measurement-label">Abilities</span>
              </div>
            </div>
            <p className="flavor-text">
              {loading ? 'Loading...' : flavorText}
            </p>
          </div>

          <div className="pokemon-stats">
            <h4 className="section-title">Base Stats</h4>
            <div className="stats-list">
              {Object.entries(pokemon.stats).map(([statName, baseStat]) => {
                const percentage = Math.min((Number(baseStat) / 255) * 100, 100);
                return (
                  <div className="stat-row" key={statName}>
                    <span className="stat-name">{formatStatName(statName)}</span>
                    <span className="stat-value">{String(baseStat).padStart(3, '0')}</span>
                    <div className="stat-bar-bg">
                      <div 
                        className="stat-bar-fill" 
                        style={{ width: `${percentage}%`, backgroundColor: 'var(--modal-color)' }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

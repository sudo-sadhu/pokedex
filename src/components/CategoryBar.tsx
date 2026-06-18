import React from 'react';
import './CategoryBar.css';

const CATEGORIES = [
  'All', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy', 'Legendary', 'Mega Evolutions', 'Ultra Beasts'
];

interface CategoryBarProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

export const CategoryBar: React.FC<CategoryBarProps> = ({ selectedCategory, onSelectCategory }) => {
  return (
    <div className="category-bar-container">
      <div className="category-bar">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => onSelectCategory(cat)}
            style={['All', 'Legendary', 'Mega Evolutions', 'Ultra Beasts'].includes(cat) ? { '--pill-color': '#94a3b8' } as React.CSSProperties : { '--pill-color': `var(--type-${cat.toLowerCase()})` } as React.CSSProperties}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );
};

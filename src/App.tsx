import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { CategoryBar } from './components/CategoryBar';
import { PokemonGrid } from './components/PokemonGrid';
import { PokemonDetail } from './components/PokemonDetail';
import { fetchPokemonList, searchPokemon, fetchPokemonByCategory } from './api/pokeapi';
import type { PokemonDetails, PokemonListItem } from './api/types';
import './App.css';

const LIMIT = 24;

export const App: React.FC = () => {
  const [allPokemon, setAllPokemon] = useState<PokemonListItem[]>([]);
  const [displayedPokemon, setDisplayedPokemon] = useState<PokemonListItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPokemon, setSelectedPokemon] = useState<PokemonDetails | null>(null);

  const loadInitialPokemon = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchPokemonList(LIMIT, 0);
      setAllPokemon(data.results);
      setDisplayedPokemon(data.results);
      setOffset(LIMIT);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitialPokemon();
  }, [loadInitialPokemon]);

  const handleLoadMore = async () => {
    if (searchQuery || selectedCategory !== 'All') return;
    
    setLoading(true);
    try {
      const data = await fetchPokemonList(LIMIT, offset);
      const newPokemonList = [...allPokemon, ...data.results];
      setAllPokemon(newPokemonList);
      setDisplayedPokemon(newPokemonList);
      setOffset(offset + LIMIT);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setSelectedCategory('All');
    if (!query) {
      setDisplayedPokemon(allPokemon);
      return;
    }

    setLoading(true);
    try {
      const results = await searchPokemon(query);
      setDisplayedPokemon(results || []);
    } catch (err) {
      console.error(err);
      setDisplayedPokemon([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCategory = async (category: string) => {
    setSelectedCategory(category);
    setSearchQuery('');
    
    if (category === 'All') {
      setDisplayedPokemon(allPokemon);
      return;
    }

    setLoading(true);
    try {
      const data = await fetchPokemonByCategory(category);
      setDisplayedPokemon(data);
    } catch (err) {
      console.error(err);
      setDisplayedPokemon([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <Header />
      <CategoryBar selectedCategory={selectedCategory} onSelectCategory={handleSelectCategory} />
      <main className="main-content">
        <SearchBar onSearch={handleSearch} />
        <PokemonGrid 
          pokemonList={displayedPokemon} 
          onPokemonClick={setSelectedPokemon} 
          loading={loading && displayedPokemon.length === 0} 
          onLoadMore={handleLoadMore}
          hasMore={!searchQuery && selectedCategory === 'All'}
        />
      </main>
      {selectedPokemon && (
        <PokemonDetail 
          pokemon={selectedPokemon} 
          onClose={() => setSelectedPokemon(null)} 
        />
      )}
    </div>
  );
};

export default App;

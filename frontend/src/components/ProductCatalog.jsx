import React, { useState } from 'react';
import { useBag } from '../context/BagContext';
import { assetUrl } from '../utils/apiClient';

const CATEGORIES = ['All', 'Outerwear', 'Tops', 'Hoodies', 'Tees', 'Bottoms'];

export default function ProductCatalog({
  products,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  onOpenQuickView,
}) {
  const [sortBy, setSortBy] = useState('featured');
  const { addToBag, setIsBagOpen } = useBag();

  const handleQuickAdd = (product, e) => {
    e.stopPropagation();
    if (product.stock !== undefined && product.stock <= 0) return;
    addToBag(product, 1);
    setIsBagOpen(true);
  };

  const filteredProducts = products.filter((product) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      product.title.toLowerCase().includes(q) ||
      (product.desc || '').toLowerCase().includes(q) ||
      (product.era || '').toLowerCase().includes(q) ||
      (product.category || '').toLowerCase().includes(q);

    const matchesCategory =
      selectedCategory === 'All' ||
      product.category.toLowerCase() === selectedCategory.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-low-high') return a.priceVal - b.priceVal;
    if (sortBy === 'price-high-low') return b.priceVal - a.priceVal;
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    return 0;
  });

  return (
    <section
      id="archive-catalog"
      className="max-w-[1300px] mx-auto px-4 md:px-8 py-16 border-t border-zinc-200"
    >
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 pb-8 border-b border-zinc-200 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#1226aa] mb-2">
            <span>THRIFT DAKAITS ARCHIVE</span>
            <span className="text-zinc-300">/</span>
            <span>DROP 01 · CODE ARCHIVE10</span>
          </div>
          <h2
            className="text-2xl md:text-4xl font-extrabold text-[#0d1943] tracking-tight uppercase"
            style={{ fontFamily: 'var(--f-accent)' }}
          >
            {selectedCategory === 'All' ? 'Full Archival Rotation' : `${selectedCategory} Archive`}
          </h2>
          <p className="text-xs md:text-sm text-zinc-500 mt-1.5">
            Showing {sortedProducts.length} authenticated vintage {sortedProducts.length === 1 ? 'piece' : 'pieces'} · Click any garment for measurements &amp; condition sheet
          </p>
        </div>

        {/* Search + Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-[270px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Nike, Carhartt, 90s..."
              className="w-full pl-9 pr-4 py-2.5 border border-zinc-200 rounded-lg text-xs text-[#0d1943] placeholder-zinc-400 bg-white focus:outline-none focus:border-[#1226aa] focus:ring-1 focus:ring-[#1226aa]"
            />
            <svg
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="archive-sort" className="text-[11px] font-bold text-zinc-500 uppercase">
              Sort:
            </label>
            <select
              id="archive-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs border border-zinc-200 rounded-lg px-3 py-2.5 text-[#0d1943] font-medium bg-white focus:outline-none focus:border-[#1226aa]"
            >
              <option value="featured">Curated Order</option>
              <option value="price-low-high">Price: Low to High</option>
              <option value="price-high-low">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-full transition-all flex-shrink-0 ${
              selectedCategory === cat
                ? 'bg-[#1226aa] text-white shadow-sm'
                : 'bg-zinc-100 text-[#0d1943] hover:bg-zinc-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {sortedProducts.length === 0 ? (
        <div className="text-center py-20 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
          <h3 className="text-lg font-bold text-[#0d1943] mb-1">No archival pieces match</h3>
          <p className="text-zinc-500 text-sm mb-4">
            No items matched "{searchQuery}" under {selectedCategory}.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
            }}
            className="px-5 py-2 rounded-full bg-[#0d1943] text-white text-xs font-bold uppercase tracking-wider"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {sortedProducts.map((product) => {
            const isOutOfStock = product.stock !== undefined && product.stock <= 0;
            return (
              <div
                key={product.id}
                onClick={() => onOpenQuickView(product)}
                className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm hover:shadow-lg hover:border-[#1226aa]/40 transition-all duration-300 flex flex-col justify-between group cursor-pointer"
              >
                {/* Visual Tile */}
                <div
                  className="aspect-[4/4.3] w-full relative overflow-hidden flex items-center justify-center p-5 border-b border-zinc-100"
                  style={{ backgroundColor: '#f8fafc' }}
                >
                  <img
                    src={assetUrl(product.image)}
                    alt={product.title}
                    className="max-h-full max-w-full object-contain group-hover:scale-105 duration-500 transition-transform"
                  />

                  <span className="absolute top-3 left-3 bg-[#0d1943] text-white text-[10px] font-bold tracking-widest px-2.5 py-1 rounded uppercase">
                    {product.category}
                  </span>

                  {product.conditionGrade && (
                    <span className="absolute top-3 right-3 bg-white/95 text-[#1226aa] border border-[#1226aa]/20 text-[10px] font-extrabold px-2 py-0.5 rounded font-mono">
                      {product.conditionGrade}
                    </span>
                  )}

                  {!isOutOfStock && (
                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(product, e)}
                      className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-white border border-zinc-200 text-[#0d1943] shadow-md flex justify-center items-center hover:bg-[#1226aa] hover:text-white hover:border-[#1226aa] transition-all duration-300 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0"
                      title="Quick Add to Basket"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-mono font-bold uppercase text-[#1226aa] tracking-wider">
                        {product.era || 'Vintage Archive'}
                      </span>
                      <span className="text-[10px] font-semibold text-zinc-400">
                        {isOutOfStock ? 'Sold Out' : `${product.stock} left`}
                      </span>
                    </div>

                    <h3 className="text-[#0d1943] font-bold text-sm leading-snug group-hover:text-[#1226aa] transition-colors">
                      {product.title}
                    </h3>
                    <p className="text-zinc-500 text-xs mt-1.5 line-clamp-2">
                      {product.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-zinc-100">
                    <span className="text-[#0d1943] font-extrabold text-sm font-mono">
                      {product.price}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenQuickView(product);
                      }}
                      className="text-[11px] font-bold text-[#1226aa] hover:text-[#0d1943] uppercase tracking-wider"
                    >
                      Inspect Spec →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

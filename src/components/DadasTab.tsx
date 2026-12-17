import React, { useState } from 'react';
import { Dada } from '../types';

interface DadasTabProps {
  dadas: Dada[];
  favoriteIds?: string[];
  onToggleFavorite?: (dadaId: string) => void;
  onSelectDada: (dada: Dada) => void;
}

export const DadasTab: React.FC<DadasTabProps> = ({
  dadas,
  favoriteIds = [],
  onToggleFavorite,
  onSelectDada
}) => {
  const [filterMode, setFilterMode] = useState<'ALL' | 'FAVORITES'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Only show admin-approved and active cuisines to clients
  const visibleDadas = dadas.filter(
    (dada) => dada.approvalStatus === 'APPROVED' && dada.isActive !== false
  );

  const favoriteDadasCount = visibleDadas.filter((dada) => favoriteIds.includes(dada.id)).length;

  const filteredDadas = visibleDadas.filter((dada) => {
    const isFav = favoriteIds.includes(dada.id);
    if (filterMode === 'FAVORITES' && !isFav) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return dada.name.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="pb-24 pt-3 sm:pt-4 px-3 sm:px-4 md:px-8 max-w-5xl mx-auto zellige-pattern">
      {/* Title & Tagline */}
      <div className="mb-4 sm:mb-6">
        <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl sm:text-2xl md:text-3xl text-[#a33d23] tracking-tight">
          Nos Dadas Cuisinières
        </h2>
      </div>

      {/* Filter Tabs & Search Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-4 sm:mb-6">
        {/* Filter Tabs: Toutes / Favorites */}
        <div className="inline-flex p-1 bg-white border border-[#dec0b9]/50 rounded-2xl shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            id="tab-filter-all-dadas"
            onClick={() => setFilterMode('ALL')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-['Plus_Jakarta_Sans'] font-bold transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
              filterMode === 'ALL'
                ? 'bg-[#a33d23] text-white shadow-xs'
                : 'text-[#57423d] hover:text-[#001f29] hover:bg-[#f3faff]'
            }`}
          >
            <span>Toutes les Dadas</span>
            <span
              className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${
                filterMode === 'ALL' ? 'bg-white/20 text-white' : 'bg-[#dec0b9]/30 text-[#57423d]'
              }`}
            >
              {visibleDadas.length}
            </span>
          </button>

          <button
            type="button"
            id="tab-filter-fav-dadas"
            onClick={() => setFilterMode('FAVORITES')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-['Plus_Jakarta_Sans'] font-bold transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
              filterMode === 'FAVORITES'
                ? 'bg-[#ba1a1a] text-white shadow-xs'
                : 'text-[#57423d] hover:text-[#ba1a1a] hover:bg-[#ffdad2]/30'
            }`}
          >
            <span
              className="material-symbols-outlined text-[15px] sm:text-[17px] text-[#ba1a1a] group-hover:scale-110"
              style={{
                fontVariationSettings: filterMode === 'FAVORITES' ? "'FILL' 1" : "'FILL' 1",
                color: filterMode === 'FAVORITES' ? '#ffffff' : '#ba1a1a'
              }}
            >
              favorite
            </span>
            <span>Mes Favorites</span>
            <span
              className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${
                filterMode === 'FAVORITES'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#ffdad2] text-[#410002]'
              }`}
            >
              {favoriteDadasCount}
            </span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#a33d23] text-base sm:text-lg">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par nom de dada..."
            className="w-full bg-white border border-[#dec0b9]/60 rounded-2xl pl-9 sm:pl-10 pr-8 py-2 sm:py-2.5 text-xs sm:text-sm font-['Be_Vietnam_Pro'] shadow-xs focus:outline-none focus:border-[#a33d23] transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a716c] hover:text-[#001f29]"
            >
              <span className="material-symbols-outlined text-xs sm:text-sm">close</span>
            </button>
          )}
        </div>
      </div>

      {/* List of Dadas Cards */}
      <div className="space-y-3 sm:space-y-4">
        {filteredDadas.length > 0 ? (
          filteredDadas.map((dada) => {
            const isFav = favoriteIds.includes(dada.id);
            return (
              <div
                key={dada.id}
                id={`dada-card-${dada.id}`}
                onClick={() => onSelectDada(dada)}
                className="group relative bg-white rounded-2xl p-3.5 sm:p-4 md:p-5 shadow-xs border border-[#dec0b9]/40 flex items-center gap-3 sm:gap-4 transition-all hover:shadow-md hover:border-[#a33d23]/40 cursor-pointer active:scale-[0.99]"
              >
                {/* Avatar */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full overflow-hidden flex-shrink-0 border-2 border-[#ffdad2] shadow-xs group-hover:scale-105 transition-transform duration-300">
                  <img
                    src={dada.avatar}
                    alt={dada.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Info */}
                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-start gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                    <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg md:text-xl text-[#001f29] group-hover:text-[#a33d23] transition-colors truncate">
                      {dada.name}
                    </h3>
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                      {/* Rating Badge */}
                      <div className="flex items-center gap-1 bg-[#ffdcc4] text-[#2f1400] px-2 sm:px-2.5 py-0.5 rounded-full">
                        <span
                          className="material-symbols-outlined text-[14px] sm:text-[16px] text-[#8e4e14]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          star
                        </span>
                        <span className="font-['Plus_Jakarta_Sans'] font-bold text-[11px] sm:text-xs">
                          {dada.rating}
                        </span>
                        <span className="font-['Be_Vietnam_Pro'] text-[10px] sm:text-[11px] text-[#8e4e14]/90 font-medium">
                          ({dada.reviewCount || 0})
                        </span>
                      </div>

                      {/* Favorite Toggle Button */}
                      {onToggleFavorite && (
                        <button
                          type="button"
                          id={`favorite-toggle-dada-${dada.id}`}
                          aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(dada.id);
                          }}
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all active:scale-80 cursor-pointer ${
                            isFav
                              ? 'bg-[#ffdad2] text-[#ba1a1a] shadow-xs'
                              : 'bg-[#f3faff] text-[#8a716c] hover:bg-[#ffdad2]/50 hover:text-[#ba1a1a]'
                          }`}
                          title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                        >
                          <span
                            className="material-symbols-outlined text-[18px] sm:text-[20px] transition-transform group-hover:scale-105"
                            style={{ fontVariationSettings: isFav ? "'FILL' 1" : "'FILL' 0" }}
                          >
                            favorite
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#8e4e14] font-semibold mb-1.5 truncate">
                    {dada.specialty}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-[#57423d] text-[11px] sm:text-xs">
                    <div className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] sm:text-[16px] text-[#a33d23]">
                        history_edu
                      </span>
                      <span>{dada.experienceYears}+ ans d'exp.</span>
                    </div>
                  </div>
                </div>

                {/* Arrow Indicator */}
                <div className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-[#f3faff] text-[#a33d23] group-hover:bg-[#a33d23] group-hover:text-white transition-colors flex-shrink-0">
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </div>
              </div>
            );
          })
        ) : filterMode === 'FAVORITES' ? (
          /* Empty Favorites State */
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-[#dec0b9] p-8 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-[#ffdad2]/60 text-[#ba1a1a] flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                favorite
              </span>
            </div>
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base md:text-lg text-[#001f29] mb-1">
              Aucune Dada favorite
            </h3>
            <p className="font-['Be_Vietnam_Pro'] text-xs md:text-sm text-[#57423d] max-w-md mx-auto mb-5 leading-relaxed">
              Enregistrez vos cuisinières préférées en cliquant sur l'icône cœur pour les retrouver en un clic.
            </p>
            <button
              type="button"
              id="btn-show-all-dadas-empty"
              onClick={() => setFilterMode('ALL')}
              className="inline-flex items-center gap-2 bg-[#a33d23] hover:bg-[#852e18] text-white px-5 py-2.5 rounded-full text-xs font-['Plus_Jakarta_Sans'] font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <span>Découvrir toutes les Dadas</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#dec0b9] p-8">
            <span className="material-symbols-outlined text-4xl text-[#8a716c] mb-2">
              restaurant
            </span>
            <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[#001f29]">
              Aucune Dada ne correspond à votre recherche
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Dada } from '../types';

interface TraiteursTabProps {
  traiteurs: Dada[];
  favoriteIds?: string[];
  onToggleFavorite?: (traiteurId: string) => void;
  onSelectTraiteur: (traiteur: Dada) => void;
}

export const TraiteursTab: React.FC<TraiteursTabProps> = ({
  traiteurs,
  favoriteIds = [],
  onToggleFavorite,
  onSelectTraiteur
}) => {
  const [filterMode, setFilterMode] = useState<'ALL' | 'FAVORITES'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Only show admin-approved and active traiteurs to clients
  const visibleTraiteurs = traiteurs.filter(
    (traiteur) => traiteur.approvalStatus === 'APPROVED' && traiteur.isActive !== false
  );

  const favoriteTraiteursCount = visibleTraiteurs.filter((t) => favoriteIds.includes(t.id)).length;

  const filteredTraiteurs = visibleTraiteurs.filter((traiteur) => {
    const isFav = favoriteIds.includes(traiteur.id);
    if (filterMode === 'FAVORITES' && !isFav) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        traiteur.name.toLowerCase().includes(q) ||
        traiteur.specialty.toLowerCase().includes(q) ||
        traiteur.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="pb-24 pt-3 sm:pt-4 px-3 sm:px-4 md:px-8 max-w-5xl mx-auto zellige-pattern">
      {/* Title & Tagline */}
      <div className="mb-4 sm:mb-6">
        <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl sm:text-2xl md:text-3xl text-[#a33d23] tracking-tight">
          Traiteurs & Réceptions
        </h2>
        <p className="font-['Be_Vietnam_Pro'] text-xs sm:text-sm md:text-base text-[#57423d] mt-1 leading-relaxed">
          Grands plats festifs, Bastillas familiales, Méchoui et buffets d'exception pour vos cérémonies et réunions à Casablanca et régions.
        </p>
      </div>

      {/* Info Badge with Order Deadlines & WhatsApp Contact */}
      <div className="bg-[#eef8fc] border border-[#006a60]/25 rounded-2xl p-3.5 sm:p-4 md:p-5 mb-4 sm:mb-6 shadow-xs">
        <div className="flex items-start gap-2.5 sm:gap-3.5">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#006a60]/10 flex items-center justify-center flex-shrink-0 text-[#006a60]">
            <span className="material-symbols-outlined text-xl sm:text-2xl">celebration</span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm md:text-base text-[#006a60]">
              Livraison Traiteur Grand Casablanca
            </h3>
            <p className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs text-[#57423d] mt-0.5 leading-relaxed">
              Disponible sur Casablanca.
            </p>

            {/* WhatsApp Contact for Events / Buffets */}
            <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-[#006a60]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <p className="text-[11px] sm:text-xs font-['Be_Vietnam_Pro'] text-[#004d44] leading-relaxed">
                Pour vos <strong>événements sur-mesure ou buffets d'exception</strong>, contactez-nous sur WhatsApp.
              </p>
              <a
                href="https://wa.me/212661234567?text=Bonjour%20Dada%20Kitchen,%20je%20souhaite%20des%20informations%20pour%20un%20%C3%A9v%C3%A9nement%20/%20buffet%20traiteur%20d'exception."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20ba59] text-white px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-['Plus_Jakarta_Sans'] font-bold shadow-xs transition-all active:scale-95 flex-shrink-0 self-start sm:self-center"
              >
                <span>WhatsApp</span>
                <span className="material-symbols-outlined text-xs sm:text-sm">open_in_new</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 mb-4 sm:mb-6">
        {/* Filter Tabs: Tous / Favoris */}
        <div className="inline-flex p-1 bg-white border border-[#dec0b9]/50 rounded-2xl shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            id="tab-filter-all-traiteurs"
            onClick={() => setFilterMode('ALL')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-['Plus_Jakarta_Sans'] font-bold transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
              filterMode === 'ALL'
                ? 'bg-[#a33d23] text-white shadow-xs'
                : 'text-[#57423d] hover:text-[#001f29] hover:bg-[#f3faff]'
            }`}
          >
            <span>Tous les Traiteurs</span>
            <span
              className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${
                filterMode === 'ALL' ? 'bg-white/20 text-white' : 'bg-[#dec0b9]/30 text-[#57423d]'
              }`}
            >
              {visibleTraiteurs.length}
            </span>
          </button>

          <button
            type="button"
            id="tab-filter-fav-traiteurs"
            onClick={() => setFilterMode('FAVORITES')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-['Plus_Jakarta_Sans'] font-bold transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
              filterMode === 'FAVORITES'
                ? 'bg-[#ba1a1a] text-white shadow-xs'
                : 'text-[#57423d] hover:text-[#ba1a1a] hover:bg-[#ffdad2]/30'
            }`}
          >
            <span
              className="material-symbols-outlined text-[15px] sm:text-[17px] text-[#ba1a1a]"
              style={{
                fontVariationSettings: "'FILL' 1",
                color: filterMode === 'FAVORITES' ? '#ffffff' : '#ba1a1a'
              }}
            >
              favorite
            </span>
            <span>Mes Favoris</span>
            <span
              className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${
                filterMode === 'FAVORITES'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#ffdad2] text-[#410002]'
              }`}
            >
              {favoriteTraiteursCount}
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
            placeholder="Chercher un traiteur..."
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

      {/* Traiteurs List */}
      <div className="space-y-3 sm:space-y-4">
        {filteredTraiteurs.length > 0 ? (
          filteredTraiteurs.map((traiteur) => {
            const isFav = favoriteIds.includes(traiteur.id);
            return (
              <div
                key={traiteur.id}
                id={`traiteur-card-${traiteur.id}`}
                onClick={() => onSelectTraiteur(traiteur)}
                className="group relative bg-white rounded-2xl p-3.5 sm:p-4 md:p-5 shadow-xs border border-[#dec0b9]/40 flex items-center gap-3 sm:gap-4 transition-all hover:shadow-md hover:border-[#a33d23]/40 cursor-pointer active:scale-[0.99]"
              >
                {/* Avatar */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full overflow-hidden flex-shrink-0 border-2 border-[#ffdad2] shadow-xs group-hover:scale-105 transition-transform duration-300">
                  <img
                    src={traiteur.avatar}
                    alt={traiteur.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Info */}
                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-start gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                    <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg md:text-xl text-[#001f29] group-hover:text-[#a33d23] transition-colors truncate">
                      {traiteur.name}
                    </h3>
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                      {/* Rating Badge */}
                      <div className="flex items-center gap-1 bg-[#ffdcc4] text-[#2f1400] px-2.5 py-0.5 rounded-full">
                        <span
                          className="material-symbols-outlined text-[16px] text-[#8e4e14]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          star
                        </span>
                        <span className="font-['Plus_Jakarta_Sans'] font-bold text-xs">
                          {traiteur.rating}
                        </span>
                        <span className="font-['Be_Vietnam_Pro'] text-[11px] text-[#8e4e14]/90 font-medium">
                          ({traiteur.reviewCount || 0})
                        </span>
                      </div>

                      {/* Favorite Toggle Button */}
                      {onToggleFavorite && (
                        <button
                          type="button"
                          id={`favorite-toggle-traiteur-${traiteur.id}`}
                          aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(traiteur.id);
                          }}
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-80 cursor-pointer ${
                            isFav
                              ? 'bg-[#ffdad2] text-[#ba1a1a] shadow-xs'
                              : 'bg-[#f3faff] text-[#8a716c] hover:bg-[#ffdad2]/50 hover:text-[#ba1a1a]'
                          }`}
                          title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                        >
                          <span
                            className="material-symbols-outlined text-[20px] transition-transform group-hover:scale-105"
                            style={{ fontVariationSettings: isFav ? "'FILL' 1" : "'FILL' 0" }}
                          >
                            favorite
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#8e4e14] font-semibold mb-2 truncate">
                    {traiteur.specialty}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[#57423d] text-xs">
                    <div className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px] text-[#a33d23]">
                        history_edu
                      </span>
                      <span>{traiteur.experienceYears}+ ans d'expérience</span>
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
              Aucun Traiteur favori
            </h3>
            <p className="font-['Be_Vietnam_Pro'] text-xs md:text-sm text-[#57423d] max-w-md mx-auto mb-5 leading-relaxed">
              Enregistrez vos traiteurs préférés en cliquant sur l'icône cœur pour retrouver leurs cartes et formules rapidement.
            </p>
            <button
              type="button"
              id="btn-show-all-traiteurs-empty"
              onClick={() => setFilterMode('ALL')}
              className="inline-flex items-center gap-2 bg-[#a33d23] hover:bg-[#852e18] text-white px-5 py-2.5 rounded-full text-xs font-['Plus_Jakarta_Sans'] font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <span>Découvrir tous les Traiteurs</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#dec0b9] p-8">
            <span className="material-symbols-outlined text-4xl text-[#8a716c] mb-2">
              search_off
            </span>
            <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[#001f29]">
              Aucun traiteur trouvé
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

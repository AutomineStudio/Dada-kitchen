import React, { useState, useMemo } from 'react';
import { Dada, MenuItem, CartItem, Review } from '../types';
import { getCurrentWeekWorkDays, ScheduleDay } from '../lib/dateSchedule';
import { calculateKitchenRating } from '../lib/firestoreService';

interface DadaDetailScreenProps {
  dada: Dada;
  menuItems: MenuItem[];
  cart: CartItem[];
  reviews?: Review[];
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  onBack: () => void;
  onSelectItem: (item: MenuItem, selectedDay?: ScheduleDay) => void;
  onViewBasket: () => void;
}

export const DadaDetailScreen: React.FC<DadaDetailScreenProps> = ({
  dada,
  menuItems,
  cart,
  reviews = [],
  isFavorite = false,
  onToggleFavorite,
  onBack,
  onSelectItem,
  onViewBasket
}) => {
  // Generate 5 working days (Monday - Friday) of the current week only
  const currentWeekDays = useMemo(() => getCurrentWeekWorkDays(), []);
  // Default to today if it is not in the past, or first orderable day
  const defaultDay = useMemo(() => {
    return currentWeekDays.find((d) => d.isToday) || currentWeekDays.find((d) => !d.isPast) || currentWeekDays[0];
  }, [currentWeekDays]);
  const [selectedDay, setSelectedDay] = useState<ScheduleDay>(defaultDay);
  const [activeDetailTab, setActiveDetailTab] = useState<'MENU' | 'REVIEWS' | 'STORY'>('MENU');
  const [starFilter, setStarFilter] = useState<number | 'ALL'>('ALL');

  // Compute live rating statistics from database reviews
  const ratingInfo = useMemo(() => {
    return calculateKitchenRating(dada, reviews);
  }, [dada, reviews]);

  const displayRating = ratingInfo.reviewCount > 0 ? ratingInfo.rating : dada.rating;
  const displayReviewCount = ratingInfo.reviewCount > 0 ? ratingInfo.reviewCount : dada.reviewCount;
  const kitchenReviews = ratingInfo.reviews;

  // Filter items for this Dada/Traiteur
  const normalizePhone = (p: string) => (p || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
  const dadaNormalizedPhone = dada.phone ? normalizePhone(dada.phone) : '';

  const dadaItems = menuItems.filter(
    (item) =>
      item.dadaId === dada.id ||
      (dada.name && item.dadaId === dada.name) ||
      (dada.phone && item.dadaId === dada.phone) ||
      (dadaNormalizedPhone && (item.dadaId === 'dada-' + dadaNormalizedPhone || item.dadaId === 'traiteur-' + dadaNormalizedPhone)) ||
      (dada.id === 'dada-1' && (item.dadaId === 'dada-661998877' || item.dadaId === '0661998877')) ||
      (dada.id === 'traiteur-1' && (item.dadaId === 'traiteur-662112233' || item.dadaId === '0662112233'))
  );

  // If Dada, filter by selected day of the week (e.g. 'Lundi', 'Mardi', etc.)
  const displayedItems =
    dada.type === 'dada'
      ? dadaItems.filter((item) => !item.day || item.day === selectedDay.dayOfWeek)
      : dadaItems;

  // Filtered reviews by star rating
  const filteredReviews = useMemo(() => {
    if (starFilter === 'ALL') return kitchenReviews;
    return kitchenReviews.filter((r) => r.rating === starFilter);
  }, [kitchenReviews, starFilter]);

  // Star rating distribution counts
  const starCounts = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    kitchenReviews.forEach((r) => {
      const rVal = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      counts[rVal] = (counts[rVal] || 0) + 1;
    });
    return counts;
  }, [kitchenReviews]);

  // Calculate cart summary
  const totalCartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const totalCartPrice = cart.reduce((acc, item) => acc + item.menuItem.price * item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#f3faff] text-[#001f29] pb-32">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#f3faff]/90 backdrop-blur-md shadow-xs h-14 sm:h-16 flex items-center justify-between px-3 sm:px-4 md:px-8 w-full border-b border-[#dec0b9]/30">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full text-[#a33d23] hover:bg-[#e6f6ff] transition-all active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl sm:text-2xl">arrow_back</span>
          </button>
          <h1 className="font-['Plus_Jakarta_Sans'] font-extrabold text-lg sm:text-xl md:text-2xl text-[#a33d23]">
            Dada Kitchen
          </h1>
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            id="detail-favorite-toggle-btn"
            onClick={() => onToggleFavorite(dada.id)}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs font-['Plus_Jakarta_Sans'] font-bold transition-all active:scale-95 cursor-pointer shadow-2xs border ${
              isFavorite
                ? 'bg-[#ffdad2] text-[#ba1a1a] border-[#ffdad2]'
                : 'bg-white text-[#57423d] border-[#dec0b9]/60 hover:text-[#ba1a1a] hover:border-[#ba1a1a]/40'
            }`}
          >
            <span
              className="material-symbols-outlined text-[16px] sm:text-[18px]"
              style={{ fontVariationSettings: isFavorite ? "'FILL' 1" : "'FILL' 0" }}
            >
              favorite
            </span>
            <span>{isFavorite ? 'En favoris' : 'Favoris'}</span>
          </button>
        )}
      </header>

      <main className="pt-4 sm:pt-6 max-w-4xl mx-auto px-3 sm:px-4 md:px-8">
        {/* Dada Profile Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 bg-white p-3.5 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border border-[#dec0b9]/40 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-16 h-16 sm:w-18 sm:h-18 md:w-20 md:h-20 rounded-full overflow-hidden border-2 border-[#ffdad2] shadow-sm flex-shrink-0">
              <img
                src={dada.avatar}
                alt={dada.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl sm:text-2xl md:text-3xl text-[#001f29]">
                  {dada.name}
                </h2>
                <span className="material-symbols-outlined text-[#006a60] text-lg sm:text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
              </div>
              <p className="font-['Be_Vietnam_Pro'] text-xs text-[#8e4e14] font-semibold mt-0.5">
                {dada.specialty}
              </p>
              <p className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs text-[#57423d] mt-1 flex flex-wrap items-center gap-1">
                <span className="material-symbols-outlined text-xs sm:text-sm text-[#006a60]">location_on</span>
                <span>{dada.location}</span>
                <span className="mx-1">•</span>
                <span className="material-symbols-outlined text-xs sm:text-sm text-[#a33d23]">history_edu</span>
                <span>{dada.experienceYears}+ ans d'exp.</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <button
              onClick={() => setActiveDetailTab('REVIEWS')}
              className="flex items-center gap-1.5 bg-[#ffdcc4] text-[#2f1400] px-3 py-1.5 rounded-full text-xs font-bold font-['Be_Vietnam_Pro'] hover:bg-[#ffcdb2] transition-colors cursor-pointer shadow-2xs"
            >
              <span className="material-symbols-outlined text-[16px] text-[#8e4e14]" style={{ fontVariationSettings: "'FILL' 1" }}>
                star
              </span>
              <span>
                {displayRating} ({displayReviewCount} avis)
              </span>
            </button>
          </div>
        </div>

        {/* Sub-tabs Navigation */}
        <div className="flex border-b border-[#dec0b9]/40 mb-4 sm:mb-6 gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveDetailTab('MENU')}
            className={`pb-2.5 sm:pb-3 px-3 sm:px-4 font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm transition-all border-b-2 cursor-pointer flex items-center gap-1.5 flex-shrink-0 ${
              activeDetailTab === 'MENU'
                ? 'text-[#a33d23] border-[#a33d23]'
                : 'text-[#57423d] border-transparent hover:text-[#001f29]'
            }`}
          >
            <span className="material-symbols-outlined text-base">restaurant_menu</span>
            <span>{dada.type === 'dada' ? 'Plats & Menu' : 'Carte & Formules'}</span>
          </button>

          <button
            onClick={() => setActiveDetailTab('REVIEWS')}
            className={`pb-2.5 sm:pb-3 px-3 sm:px-4 font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm transition-all border-b-2 cursor-pointer flex items-center gap-1.5 flex-shrink-0 ${
              activeDetailTab === 'REVIEWS'
                ? 'text-[#a33d23] border-[#a33d23]'
                : 'text-[#57423d] border-transparent hover:text-[#001f29]'
            }`}
          >
            <span className="material-symbols-outlined text-base">reviews</span>
            <span>Avis ({displayReviewCount})</span>
          </button>

          <button
            onClick={() => setActiveDetailTab('STORY')}
            className={`pb-2.5 sm:pb-3 px-3 sm:px-4 font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm transition-all border-b-2 cursor-pointer flex items-center gap-1.5 flex-shrink-0 ${
              activeDetailTab === 'STORY'
                ? 'text-[#a33d23] border-[#a33d23]'
                : 'text-[#57423d] border-transparent hover:text-[#001f29]'
            }`}
          >
            <span className="material-symbols-outlined text-base">menu_book</span>
            <span>Histoire</span>
          </button>
        </div>

        {/* Tab 1: Menu & Dishes */}
        {activeDetailTab === 'MENU' && (
          <div>
            {/* Day Selector (for Dadas - Weekdays of the current week only) */}
            {dada.type === 'dada' && (
              <div className="mb-6 sm:mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2.5 sm:mb-3">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <span className="material-symbols-outlined text-[#a33d23] text-lg sm:text-xl">
                      calendar_month
                    </span>
                    <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg text-[#001f29]">
                      Menu de la Semaine en cours
                    </h3>
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-['Be_Vietnam_Pro'] text-[#8a716c] font-medium">
                    Commandes limitées aux jours de la semaine (Lundi – Vendredi)
                  </span>
                </div>

                {/* Calendar pills for the current week */}
                <div className="relative group">
                  <div className="flex gap-2 sm:gap-2.5 overflow-x-auto pb-2.5 pt-1 no-scrollbar scroll-smooth">
                    {currentWeekDays.map((scheduleDay) => {
                      const isSelected = selectedDay.id === scheduleDay.id;
                      const isPast = !!scheduleDay.isPast;
                      return (
                        <button
                          key={scheduleDay.id}
                          onClick={() => setSelectedDay(scheduleDay)}
                          className={`flex-shrink-0 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl font-['Be_Vietnam_Pro'] transition-all active:scale-95 flex flex-col items-center justify-center min-w-[90px] sm:min-w-[105px] border cursor-pointer ${
                            isSelected
                              ? 'bg-[#a33d23] text-white border-[#a33d23] shadow-md scale-[1.02]'
                              : isPast
                              ? 'bg-[#faf6f2] text-[#8a716c] border-[#dec0b9]/30 opacity-70'
                              : 'bg-white text-[#57423d] border-[#dec0b9]/40 hover:bg-[#fff5f2] hover:border-[#a33d23]/30 shadow-2xs'
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            <span className="text-[11px] sm:text-xs font-bold leading-tight">
                              {scheduleDay.dayOfWeek}
                            </span>
                            {scheduleDay.isToday && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isSelected ? 'bg-white' : 'bg-[#e65100]'
                                }`}
                                title="Aujourd'hui"
                              />
                            )}
                          </div>
                          <span
                            className={`text-[10px] sm:text-xs mt-0.5 font-medium leading-tight ${
                              isSelected
                                ? 'text-white/90'
                                : isPast
                                ? 'text-[#8a716c]/70'
                                : 'text-[#8a716c]'
                            }`}
                          >
                            {isPast
                              ? `${scheduleDay.dateLabel} (passé)`
                              : scheduleDay.isToday
                              ? "Aujourd'hui"
                              : scheduleDay.dateLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Past Day Notice */}
                {selectedDay.isPast && (
                  <div className="mt-3 p-3 bg-[#faf6f0] border border-[#dec0b9]/60 rounded-2xl flex items-center gap-2.5 text-xs text-[#8a716c]">
                    <span className="material-symbols-outlined text-[#8a716c] text-base shrink-0">
                      history
                    </span>
                    <span>
                      Ce menu était programmé pour le <strong>{selectedDay.label}</strong>. Les commandes pour les jours passés de la semaine ne sont plus possibles.
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Menu Items Grid */}
            <div className="space-y-3 sm:space-y-4 mb-12">
              {displayedItems.length > 0 ? (
                displayedItems.map((item) => (
                  <div
                    key={item.id}
                    className="group flex flex-col sm:flex-row items-center gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#dec0b9]/40 hover:shadow-md transition-all duration-300"
                  >
                    {/* Image */}
                    <div className="w-full sm:w-28 h-28 sm:h-28 rounded-xl overflow-hidden flex-shrink-0 relative">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 w-full">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg text-[#001f29]">
                          {item.name}
                        </h4>
                      </div>
                      {item.subtitle && (
                        <p className="text-[#a33d23] font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs font-semibold mt-0.5">
                          {item.subtitle}
                        </p>
                      )}
                      <p className="text-[#57423d] font-['Be_Vietnam_Pro'] text-xs mt-1 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>

                      {(() => {
                        const inCartCount = cart
                          .filter(
                            (c) =>
                              c.menuItem.id === item.id ||
                              (c.menuItem.name === item.name && c.menuItem.dadaId === item.dadaId)
                          )
                          .reduce((sum, c) => sum + c.quantity, 0);
                        const rawCount = item.remainingCount !== undefined ? item.remainingCount : 20;
                        const effectiveRemaining = Math.max(0, rawCount - inCartCount);

                        return (
                          <>
                            <div className="flex items-center justify-between mt-2.5 sm:mt-3">
                              <span className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg text-[#a33d23]">
                                {item.price} DH
                              </span>
                              {dada.type === 'dada' && selectedDay.isPast ? (
                                <span className="bg-[#f0ece9] text-[#8a716c] px-3 sm:px-4 py-1.5 rounded-full font-['Be_Vietnam_Pro'] font-bold text-xs flex items-center gap-1 border border-[#dec0b9]/40 cursor-not-allowed">
                                  <span className="material-symbols-outlined text-xs sm:text-sm">history</span>
                                  <span>Jour passé</span>
                                </span>
                              ) : dada.type !== 'traiteur' && effectiveRemaining <= 0 ? (
                                <span className="bg-[#fde2e2] text-[#ba1a1a] px-3 sm:px-4 py-1.5 rounded-full font-['Be_Vietnam_Pro'] font-bold text-xs flex items-center gap-1 border border-[#ba1a1a]/20">
                                  <span className="material-symbols-outlined text-xs sm:text-sm">block</span>
                                  <span>Épuisé</span>
                                </span>
                              ) : (
                                <button
                                  onClick={() => onSelectItem(item, selectedDay)}
                                  className="bg-[#e76f51] text-white px-4 sm:px-5 py-1.5 sm:py-2 rounded-full font-['Be_Vietnam_Pro'] font-semibold text-xs active:scale-95 transition-transform hover:opacity-90 shadow-xs flex items-center gap-1 cursor-pointer"
                                >
                                  <span>Ajouter</span>
                                  <span className="material-symbols-outlined text-xs sm:text-sm">add</span>
                                </button>
                              )}
                            </div>

                            {dada.type !== 'traiteur' && item.remainingCount !== undefined && (
                              <div className="font-['Be_Vietnam_Pro'] text-[11px] mt-2 flex items-center gap-1.5">
                                <span
                                  className={`material-symbols-outlined text-xs ${
                                    effectiveRemaining > 0 ? 'text-[#006a60]' : 'text-[#ba1a1a]'
                                  }`}
                                >
                                  {effectiveRemaining > 0 ? 'inventory_2' : 'do_not_disturb_on'}
                                </span>
                                <span
                                  className={`font-semibold ${
                                    effectiveRemaining > 0 ? 'text-[#006a60]' : 'text-[#ba1a1a]'
                                  }`}
                                >
                                  {effectiveRemaining > 0
                                    ? `${effectiveRemaining} portion${effectiveRemaining > 1 ? 's' : ''} restante${effectiveRemaining > 1 ? 's' : ''}`
                                    : 'Rupture de stock pour ce plat'}
                                </span>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 bg-white rounded-2xl border border-dashed border-[#dec0b9] p-6">
                  <p className="font-['Be_Vietnam_Pro'] text-sm text-[#57423d]">
                    Aucun plat programmé pour {selectedDay.label}.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Reviews & True Database Rating */}
        {activeDetailTab === 'REVIEWS' && (
          <div className="space-y-6 mb-12">
            {/* Aggregate Score Card */}
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#dec0b9]/40 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Left Score Block */}
              <div className="flex flex-col items-center justify-center text-center md:border-r border-[#dec0b9]/30 md:pr-6">
                <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-5xl md:text-6xl text-[#001f29]">
                  {displayRating}
                </span>
                <div className="flex items-center gap-1 my-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      className="material-symbols-outlined text-2xl text-[#e76f51]"
                      style={{
                        fontVariationSettings:
                          star <= Math.round(displayRating) ? "'FILL' 1" : "'FILL' 0"
                      }}
                    >
                      star
                    </span>
                  ))}
                </div>
                <p className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d]">
                  Basé sur {displayReviewCount} avis vérifiés dans la base de données
                </p>
              </div>

              {/* Right Star Distribution */}
              <div className="md:col-span-2 space-y-2">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = starCounts[stars as 1 | 2 | 3 | 4 | 5] || 0;
                  const total = displayReviewCount || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={stars} className="flex items-center gap-3 text-xs font-['Be_Vietnam_Pro']">
                      <span className="font-bold w-6 text-right text-[#001f29]">{stars}★</span>
                      <div className="flex-1 h-2.5 bg-[#f3faff] rounded-full overflow-hidden border border-[#dec0b9]/30">
                        <div
                          className="h-full bg-[#e76f51] rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                      <span className="w-12 text-right text-[#8a716c] font-medium">{count} ({pct}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => setStarFilter('ALL')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold font-['Be_Vietnam_Pro'] transition-all cursor-pointer ${
                  starFilter === 'ALL'
                    ? 'bg-[#a33d23] text-white shadow-xs'
                    : 'bg-white text-[#57423d] border border-[#dec0b9]/50 hover:bg-[#fff5f2]'
                }`}
              >
                Tous les avis ({kitchenReviews.length})
              </button>
              {[5, 4, 3, 2, 1].map((stars) => (
                <button
                  key={stars}
                  onClick={() => setStarFilter(stars)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold font-['Be_Vietnam_Pro'] transition-all cursor-pointer flex items-center gap-1 ${
                    starFilter === stars
                      ? 'bg-[#a33d23] text-white shadow-xs'
                      : 'bg-white text-[#57423d] border border-[#dec0b9]/50 hover:bg-[#fff5f2]'
                  }`}
                >
                  <span>{stars}★</span>
                  <span className="text-[10px] opacity-80">({starCounts[stars as 1 | 2 | 3 | 4 | 5] || 0})</span>
                </button>
              ))}
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {filteredReviews.length > 0 ? (
                filteredReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white p-5 rounded-2xl border border-[#dec0b9]/40 shadow-2xs transition-all hover:border-[#a33d23]/30"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-[#ffeedb] border border-[#ffdad2] flex-shrink-0">
                          {rev.userAvatar ? (
                            <img
                              src={rev.userAvatar}
                              alt={rev.userName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#a33d23] font-bold text-sm">
                              {rev.userName.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-['Plus_Jakarta_Sans'] font-bold text-sm text-[#001f29]">
                              {rev.userName}
                            </h4>
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-[#006a60] bg-[#e6f6ff] px-2 py-0.5 rounded-full font-bold">
                              <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                                verified
                              </span>
                              <span>Client vérifié</span>
                            </span>
                          </div>
                          <span className="text-[11px] font-['Be_Vietnam_Pro'] text-[#8a716c]">
                            {rev.date}
                          </span>
                        </div>
                      </div>

                      {/* Stars */}
                      <div className="flex items-center gap-0.5 bg-[#ffdcc4]/50 px-2 py-1 rounded-lg">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <span
                            key={s}
                            className="material-symbols-outlined text-sm text-[#e76f51]"
                            style={{ fontVariationSettings: s <= rev.rating ? "'FILL' 1" : "'FILL' 0" }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                    </div>

                    {rev.dishName && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#a33d23] bg-[#fff5f2] px-2.5 py-1 rounded-md mb-2">
                        <span className="material-symbols-outlined text-xs">restaurant</span>
                        <span>Plat commandé : {rev.dishName}</span>
                      </div>
                    )}

                    <p className="font-['Be_Vietnam_Pro'] text-xs md:text-sm text-[#57423d] leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-[#dec0b9] p-6">
                  <span className="material-symbols-outlined text-4xl text-[#8a716c] mb-2">
                    rate_review
                  </span>
                  <p className="font-['Plus_Jakarta_Sans'] font-bold text-[#001f29]">
                    Aucun avis avec cette note
                  </p>
                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-1">
                    Soyez le premier à partager votre expérience après avoir goûté les spécialités de {dada.name} !
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Story & Bio */}
        {activeDetailTab === 'STORY' && (
          <section className="relative overflow-hidden rounded-2xl bg-white shadow-xs border border-[#dec0b9]/30 p-6 md:p-8 mb-12">
            <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center">
              {/* Chef Portrait */}
              <div className="w-full md:w-1/3 aspect-square rounded-2xl overflow-hidden shadow-sm ring-4 ring-[#f3faff] flex-shrink-0">
                <img
                  src={dada.avatar}
                  alt={dada.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Bio Story */}
              <div className="flex-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fff5f2] border border-[#dec0b9]/50 text-[#a33d23] text-xs font-bold mb-3">
                  <span className="material-symbols-outlined text-sm">history_edu</span>
                  <span>{dada.experienceYears}+ ans de passion et de transmission</span>
                </div>
                <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-xl text-[#001f29] mb-3">
                  Mon Histoire & Mes Recettes
                </h3>
                <p className="font-['Be_Vietnam_Pro'] text-sm text-[#57423d] leading-relaxed">
                  {dada.bio}
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Floating Action Bar (Basket FAB) */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] w-[92%] max-w-md animate-bounce-once">
          <button
            onClick={onViewBasket}
            className="w-full glass-panel flex items-center justify-between p-4 rounded-2xl shadow-xl border border-[#e76f51] active:scale-[0.98] transition-all duration-300 bg-white/95"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#a33d23] flex items-center justify-center text-white font-bold text-sm shadow-xs">
                {totalCartCount}
              </div>
              <div className="text-left">
                <span className="block font-['Be_Vietnam_Pro'] text-xs text-[#57423d] leading-none">
                  Votre Panier
                </span>
                <span className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29]">
                  {totalCartPrice} DH
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#a33d23] font-['Plus_Jakarta_Sans'] font-bold text-sm">
              <span>Voir le panier</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};


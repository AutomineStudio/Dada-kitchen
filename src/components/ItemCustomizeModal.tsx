import React, { useState, useEffect, useMemo } from 'react';
import { MenuItem, Dada } from '../types';
import { ScheduleDay } from '../lib/dateSchedule';

interface ItemCustomizeModalProps {
  item: MenuItem;
  dada: Dada;
  selectedDay?: ScheduleDay;
  onClose: () => void;
  onAddToCart: (
    item: MenuItem,
    dadaName: string,
    quantity: number,
    deliverySlot: string,
    specialInstructions: string,
    deliveryDate?: string
  ) => void;
  cart?: Array<{ menuItem: MenuItem; quantity: number }>;
}

const DADA_DELIVERY_SLOTS = ['12h - 13h', '13h - 14h', '14h - 15h'];

const FRENCH_MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre'
];

const FRENCH_WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const getTodayZeroed = (): Date => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const formatFullFrenchDate = (d: Date): string => {
  const daysOfWeek = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const dayName = daysOfWeek[d.getDay()];
  const dayNum = d.getDate();
  const monthName = FRENCH_MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${dayName} ${dayNum} ${monthName} ${year}`;
};

export const ItemCustomizeModal: React.FC<ItemCustomizeModalProps> = ({
  item,
  dada,
  selectedDay,
  onClose,
  onAddToCart,
  cart = []
}) => {
  const isTraiteur =
    dada.type === 'traiteur' ||
    dada.id.startsWith('traiteur') ||
    (item.dadaId && item.dadaId.startsWith('traiteur'));

  const isPastDay = !isTraiteur && !!selectedDay?.isPast;

  // Existing quantity of this dish already added to the cart
  const inCartCount = cart
    ? cart
        .filter(
          (c) =>
            c.menuItem.id === item.id ||
            (c.menuItem.name === item.name && c.menuItem.dadaId === item.dadaId)
        )
        .reduce((sum, c) => sum + c.quantity, 0)
    : 0;

  const rawStock = item.remainingCount !== undefined ? item.remainingCount : 20;
  const initialStock = isTraiteur ? 999 : Math.max(0, rawStock - inCartCount);
  const isOutOfStock = !isTraiteur && initialStock <= 0;

  const [quantity, setQuantity] = useState<number>(() =>
    isTraiteur ? 1 : Math.min(1, Math.max(0, initialStock))
  );

  const [selectedSlot, setSelectedSlot] = useState<string>(DADA_DELIVERY_SLOTS[0]);
  const [instructions, setInstructions] = useState<string>('');

  const earliestAllowedDate = useMemo(() => {
    const today = getTodayZeroed();
    const earliest = new Date(today);
    earliest.setDate(today.getDate() + 1);
    return earliest;
  }, []);

  // Calendar State for Traiteur
  const [selectedDeliveryDate, setSelectedDeliveryDate] = useState<Date>(() => earliestAllowedDate);
  const [viewMonth, setViewMonth] = useState<number>(() => earliestAllowedDate.getMonth());
  const [viewYear, setViewYear] = useState<number>(() => earliestAllowedDate.getFullYear());

  // Dynamically update available portions remaining after current selected quantity
  // e.g., if total stock is 49 and quantity is 1 (by default), 48 portions remain available!
  const currentRemaining = isTraiteur ? 999 : Math.max(0, initialStock - quantity);
  const maxOrderable = initialStock;
  const totalPrice = item.price * quantity;

  const handleIncrement = () => {
    if (isTraiteur || quantity < initialStock) setQuantity((prev) => prev + 1);
  };

  const handleDecrement = () => {
    if (quantity > 1) setQuantity((prev) => prev - 1);
  };

  const handleAdd = () => {
    if (quantity <= 0 || isOutOfStock || isPastDay) return;
    if (isTraiteur) {
      const formattedDate = formatFullFrenchDate(selectedDeliveryDate);
      onAddToCart(item, dada.name, quantity, 'Sur commande', instructions, formattedDate);
    } else {
      onAddToCart(item, dada.name, quantity, selectedSlot, instructions, selectedDay?.label);
    }
    onClose();
  };

  // Calendar grid calculations
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayRaw = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sun, 1 is Mon...
  const firstDayOffset = (firstDayRaw + 6) % 7; // Convert to Mon = 0 ... Sun = 6

  const today = getTodayZeroed();
  const canGoPrevMonth =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth > today.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((prev) => prev - 1);
    } else {
      setViewMonth((prev) => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((prev) => prev + 1);
    } else {
      setViewMonth((prev) => prev + 1);
    }
  };

  const getRelativeDelayText = (d: Date): string => {
    const diffTime = d.getTime() - today.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 1) return 'Dès demain';
    if (diffDays === 2) return 'Après-demain';
    if (diffDays === 7) return 'Dans 1 semaine';
    return `Dans ${diffDays} jours`;
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end">
      {/* Scrim Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#001f29]/60 backdrop-blur-xs transition-opacity"
      ></div>

      {/* Bottom Sheet Container */}
      <div className="relative z-10 w-full max-w-lg mx-auto bg-white rounded-t-[28px] sm:rounded-t-[32px] shadow-2xl p-4 sm:p-6 max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">
        {/* Handle Bar */}
        <div className="w-full flex justify-center pb-2.5 sm:pb-3 flex-shrink-0">
          <div className="w-12 h-1.5 bg-[#dec0b9] rounded-full opacity-50"></div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto pr-1 -mr-1 space-y-4 sm:space-y-5 flex-1">
          {/* Product Image & Header */}
          <div className="flex gap-3 sm:gap-4">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shadow-xs flex-shrink-0">
              <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
            </div>
            <div className="flex flex-col justify-center">
              <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-lg sm:text-xl text-[#001f29] mb-0.5 sm:mb-1">
                {item.name}
              </h3>
              <p className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg text-[#a33d23]">
                {item.price} DH
              </p>
              <p className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs text-[#57423d] mt-1 flex flex-wrap items-center gap-1.5">
                <span>Préparé par {dada.name}</span>
                {isTraiteur ? (
                  <span className="bg-[#fff4e5] text-[#e65100] px-2 py-0.5 rounded-md font-bold text-[10px] border border-[#ffab69]/40 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[12px]">celebration</span>
                    <span>Traiteur & Réception</span>
                  </span>
                ) : (
                  item.day && (
                    <span className="bg-[#fff4e5] text-[#e65100] px-2 py-0.5 rounded-md font-bold text-[10px] border border-[#ffab69]/30">
                      {item.day}
                    </span>
                  )
                )}
              </p>
            </div>
          </div>

          {/* Delivery Day of Current Week (For Dadas) */}
          {!isTraiteur && selectedDay && (
            <div
              className={`p-3 rounded-2xl flex items-center justify-between text-xs border ${
                selectedDay.isPast
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-[#faf6f0] border-[#dec0b9]/60 text-[#001f29]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`material-symbols-outlined text-base ${
                    selectedDay.isPast ? 'text-red-500' : 'text-[#a33d23]'
                  }`}
                >
                  {selectedDay.isPast ? 'history' : 'calendar_today'}
                </span>
                <span>
                  Livraison prévue :{' '}
                  <strong className={selectedDay.isPast ? 'text-red-800' : 'text-[#a33d23]'}>
                    {selectedDay.label}
                  </strong>
                </span>
              </div>
              {selectedDay.isPast ? (
                <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full border border-red-200">
                  Jour passé
                </span>
              ) : selectedDay.isToday ? (
                <span className="text-[10px] font-bold text-[#e65100] bg-[#fff4e5] px-2 py-0.5 rounded-full border border-[#ffab69]/40">
                  Aujourd'hui
                </span>
              ) : selectedDay.isTomorrow ? (
                <span className="text-[10px] font-bold text-[#006a60] bg-[#e6f4f1] px-2 py-0.5 rounded-full border border-[#006a60]/20">
                  Demain
                </span>
              ) : null}
            </div>
          )}

          {/* Availability Badge (Only for Dadas) */}
          {!isTraiteur && item.remainingCount !== undefined && (
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-200 ${
                isOutOfStock
                  ? 'bg-[#fde2e2] text-[#ba1a1a]'
                  : currentRemaining > 0
                  ? 'bg-[#e8f7ed] text-[#0d7d40]'
                  : 'bg-[#fff4e5] text-[#e65100]'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {isOutOfStock ? 'block' : 'inventory_2'}
              </span>
              <span className="font-['Be_Vietnam_Pro'] text-xs font-semibold">
                {isOutOfStock
                  ? 'Rupture de stock (0 disponible)'
                  : currentRemaining > 0
                  ? `${currentRemaining} portion${currentRemaining > 1 ? 's' : ''} disponible${currentRemaining > 1 ? 's' : ''}`
                  : '0 portion restante (toutes sélectionnées)'}
              </span>
            </div>
          )}

          {/* Delivery Slot Selection (Only for Daily Dadas) */}
          {!isTraiteur && (
            <div className="space-y-2">
              <h4 className="font-['Be_Vietnam_Pro'] text-xs font-bold text-[#001f29] uppercase tracking-wider">
                CRÉNEAU DE LIVRAISON
              </h4>
              <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {DADA_DELIVERY_SLOTS.map((slot) => {
                  const isSelected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`flex-shrink-0 px-4 py-2 rounded-full font-['Be_Vietnam_Pro'] text-xs font-semibold border transition-all active:scale-95 cursor-pointer ${
                        isSelected
                          ? 'bg-[#ffab69] text-[#783d01] border-[#ffab69] shadow-xs'
                          : 'bg-[#f3faff] text-[#57423d] border-[#dec0b9]'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center justify-between p-4 bg-[#f3faff] border border-[#dec0b9]/60 rounded-2xl">
            <div>
              <span className="font-['Be_Vietnam_Pro'] text-xs font-bold text-[#001f29] uppercase tracking-wider block">
                QUANTITÉ
              </span>
            </div>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={quantity <= 1 || isOutOfStock}
                className="w-10 h-10 flex items-center justify-center rounded-full border border-[#dec0b9] text-[#57423d] active:scale-90 transition-transform disabled:opacity-30 disabled:pointer-events-none bg-white cursor-pointer"
              >
                <span className="material-symbols-outlined">remove</span>
              </button>
              <span className="font-['Plus_Jakarta_Sans'] font-bold text-xl w-6 text-center text-[#001f29]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={handleIncrement}
                disabled={(!isTraiteur && quantity >= initialStock) || isOutOfStock}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-[#ffab69] text-[#783d01] active:scale-90 transition-transform disabled:opacity-30 disabled:pointer-events-none bg-white cursor-pointer"
              >
                <span className="material-symbols-outlined">add</span>
              </button>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* TRAITEUR DELIVERY CALENDAR (Directly below Quantity for Traiteurs) */}
          {/* ========================================================================= */}
          {isTraiteur && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-1.5">
                <h4 className="font-['Be_Vietnam_Pro'] text-xs font-bold text-[#001f29] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[17px] text-[#a33d23]">
                    calendar_month
                  </span>
                  <span>DATE DE LIVRAISON SOUHAITÉE</span>
                </h4>
              </div>

              {/* Interactive Calendar Card */}
              <div className="bg-[#fcfaf8] border border-[#dec0b9]/60 rounded-2xl p-3.5 sm:p-4 shadow-xs">
                {/* Month & Year Navigation Header */}
                <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#dec0b9]/30">
                  <span className="font-['Plus_Jakarta_Sans'] font-bold text-sm text-[#001f29]">
                    {FRENCH_MONTHS[viewMonth]} {viewYear}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handlePrevMonth}
                      disabled={!canGoPrevMonth}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#57423d] hover:bg-[#dec0b9]/20 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                      title="Mois précédent"
                    >
                      <span className="material-symbols-outlined text-lg">chevron_left</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextMonth}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#57423d] hover:bg-[#dec0b9]/20 transition-colors cursor-pointer"
                      title="Mois suivant"
                    >
                      <span className="material-symbols-outlined text-lg">chevron_right</span>
                    </button>
                  </div>
                </div>

                {/* Day of Week Headers */}
                <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                  {FRENCH_WEEKDAYS_SHORT.map((wd) => (
                    <span
                      key={wd}
                      className="text-[11px] font-bold text-[#8a716c] font-['Be_Vietnam_Pro'] py-1"
                    >
                      {wd}
                    </span>
                  ))}
                </div>

                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {Array.from({ length: firstDayOffset }).map((_, idx) => (
                    <div key={`empty-${idx}`} className="h-9"></div>
                  ))}

                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const cellDate = new Date(viewYear, viewMonth, dayNum);
                    cellDate.setHours(0, 0, 0, 0);

                    const isRestricted = cellDate < earliestAllowedDate;
                    const isSelected =
                      selectedDeliveryDate &&
                      cellDate.getTime() === selectedDeliveryDate.getTime();
                    const isEarliestPossible =
                      cellDate.getTime() === earliestAllowedDate.getTime();

                    return (
                      <button
                        key={`day-${dayNum}`}
                        type="button"
                        disabled={isRestricted}
                        onClick={() => setSelectedDeliveryDate(cellDate)}
                        title={
                          isRestricted
                            ? 'Date non disponible (sélection dès demain)'
                            : isEarliestPossible
                            ? 'Premier créneau disponible (Dès demain)'
                            : formatFullFrenchDate(cellDate)
                        }
                        className={`h-9 rounded-xl text-xs font-['Plus_Jakarta_Sans'] font-semibold transition-all relative flex items-center justify-center ${
                          isRestricted
                            ? 'bg-[#f4efe9]/50 text-[#dec0b9] line-through opacity-40 cursor-not-allowed'
                            : isSelected
                            ? 'bg-[#a33d23] text-white font-bold shadow-xs scale-105 ring-2 ring-[#a33d23]/30 cursor-pointer'
                            : 'bg-white border border-[#dec0b9]/40 text-[#001f29] hover:bg-[#fff5f2] hover:text-[#a33d23] hover:border-[#a33d23]/40 cursor-pointer'
                        }`}
                      >
                        <span>{dayNum}</span>
                        {/* Dot for earliest allowed day if not selected */}
                        {isEarliestPossible && !isSelected && !isRestricted && (
                          <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#a33d23]"></span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Date Summary Banner */}
                <div className="mt-3.5 pt-3 border-t border-[#dec0b9]/30 flex items-center justify-between gap-2 bg-[#fff5f2] p-2.5 rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-[#a33d23] text-lg shrink-0">
                      event_available
                    </span>
                    <div className="text-xs">
                      <span className="text-[#8a716c] block text-[10px] uppercase font-bold tracking-wider">
                        Date sélectionnée :
                      </span>
                      <span className="font-['Plus_Jakarta_Sans'] font-bold text-[#001f29]">
                        {formatFullFrenchDate(selectedDeliveryDate)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Special Instructions */}
          <div className="space-y-1.5 pt-1">
            <label className="font-['Be_Vietnam_Pro'] text-xs font-bold text-[#001f29] uppercase tracking-wider block">
              INSTRUCTIONS PARTICULIÈRES
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={
                isTraiteur
                  ? 'Précisions pour la réception, lieu exact, étage, contact sur place...'
                  : 'Instructions spéciales (ex: sans coriandre, peu épicé...)'
              }
              className="w-full p-3.5 bg-[#f3faff] border border-[#dec0b9]/60 rounded-2xl font-['Be_Vietnam_Pro'] text-sm text-[#001f29] focus:ring-2 focus:ring-[#a33d23] h-20 resize-none outline-none"
            />
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-4 mt-2 border-t border-[#dec0b9]/30 flex-shrink-0">
          <button
            type="button"
            disabled={isOutOfStock || quantity <= 0 || isPastDay}
            onClick={handleAdd}
            className={`w-full py-3.5 rounded-2xl font-['Plus_Jakarta_Sans'] font-bold text-base shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-3 ${
              isPastDay
                ? 'bg-[#dec0b9] text-white/80 cursor-not-allowed shadow-none'
                : isOutOfStock
                ? 'bg-[#dec0b9] text-white/80 cursor-not-allowed shadow-none'
                : 'bg-[#e76f51] text-white shadow-[#e76f51]/20 hover:bg-[#d95d3e] cursor-pointer'
            }`}
          >
            <span>
              {isPastDay
                ? 'Jour passé (non commandable)'
                : isOutOfStock
                ? 'Plat non disponible'
                : 'Ajouter au panier'}
            </span>
            {!isOutOfStock && !isPastDay && (
              <>
                <span className="opacity-60">•</span>
                <span>{totalPrice} DH</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

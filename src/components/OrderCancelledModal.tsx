import React from 'react';
import { Order } from '../types';

interface OrderCancelledModalProps {
  order: Order;
  onClose: () => void;
  onChooseAlternative: (type: 'dada' | 'traiteur') => void;
}

export const OrderCancelledModal: React.FC<OrderCancelledModalProps> = ({
  order,
  onClose,
  onChooseAlternative
}) => {
  const isTraiteur =
    order.type === 'traiteur' ||
    (order.dadaId && order.dadaId.startsWith('traiteur')) ||
    (order.dadaName && /traiteur/i.test(order.dadaName)) ||
    order.items.some(
      (i) =>
        (i.menuItem.dadaId && i.menuItem.dadaId.startsWith('traiteur')) ||
        (i.dadaName && /traiteur/i.test(i.dadaName))
    );

  const orderType: 'dada' | 'traiteur' = isTraiteur ? 'traiteur' : 'dada';

  // Format exact order date and creneau (without 'Créneau', 'Aujourd\'hui', or time hh:mm)
  const cleanDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return dateStr
      .replace(/aujourd'?hui\s*(à|,)?\s*/gi, '')
      .replace(/hier\s*(à|,)?\s*/gi, '')
      .replace(/à\s*\d{1,2}[:h]\d{2}/gi, '')
      .replace(/\b\d{1,2}[:h]\d{2}\b/gi, '')
      .replace(/à\s*$/i, '')
      .trim();
  };

  const exactDateStr = order.createdAt && !isNaN(Number(order.createdAt))
    ? new Date(Number(order.createdAt)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
    : (order.date && !order.date.toLowerCase().includes("aujourd'hui") ? cleanDate(order.date) : new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }));
  const rawSlot = order.deliverySlot || order.items?.[0]?.deliverySlot || 'Standard';
  const creneauStr = rawSlot
    .replace(/aujourd'?hui\s*(à|,)?\s*/gi, '')
    .replace(/hier\s*(à|,)?\s*/gi, '')
    .replace(/créneau\s*:?\s*/gi, '')
    .replace(/creneau\s*:?\s*/gi, '')
    .replace(/^à\s*/i, '')
    .trim() || '12h - 13h';

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#001f29]/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative bg-white rounded-[28px] max-w-md w-full p-6 md:p-7 shadow-2xl border border-[#ffdad6] z-10 animate-in zoom-in-95 duration-200 flex flex-col my-auto max-h-[92vh] overflow-y-auto">
        {/* Top Warning Icon */}
        <div className="flex items-center justify-between mb-4">
          <div className="w-14 h-14 rounded-2xl bg-[#fff0ed] border border-[#ffdad6] text-[#ba1a1a] flex items-center justify-center shadow-xs">
            <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              cancel
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#8a716c] hover:bg-[#f3faff] hover:text-[#001f29] transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Title */}
        <div className="mb-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#ffdad6] text-[#410002] mb-2">
            <span className="material-symbols-outlined text-[13px]">info</span>
            <span>Commande #{order.id}</span>
          </div>
          <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl md:text-2xl text-[#001f29] leading-tight">
            Commande annulée
          </h2>
        </div>

        {/* Main Message requested by user */}
        <div className="bg-[#fff4f2] border border-[#ffdad6] rounded-2xl p-4 mb-4 text-[#ba1a1a]">
          <p className="font-['Be_Vietnam_Pro'] text-sm md:text-[15px] font-semibold leading-relaxed">
            {isTraiteur
              ? 'La commande a été annulée pour des raisons techniques, prière de choisir un autre traiteur.'
              : 'La commande a été annulée pour des raisons techniques, prière de choisir une autre dada.'}
          </p>
        </div>

        {/* Cancelled Order Summary */}
        <div className="bg-[#faf6f0] border border-[#dec0b9]/40 rounded-2xl p-3.5 mb-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-['Plus_Jakarta_Sans'] font-bold text-[#57423d] pb-2 border-b border-[#dec0b9]/30">
            <span className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm text-[#a33d23]">
                {isTraiteur ? 'dinner_dining' : 'soup_kitchen'}
              </span>
              <span>{order.dadaName}</span>
            </span>
            <span className="text-[#a33d23] text-xs font-bold">
              {exactDateStr} • {creneauStr}
            </span>
          </div>

          <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
            {order.items.map((cartItem) => (
              <div
                key={cartItem.id}
                className="flex items-center justify-between text-xs font-['Be_Vietnam_Pro'] text-[#001f29]"
              >
                <span className="truncate pr-2">
                  <strong className="font-bold">{cartItem.quantity}x</strong> {cartItem.menuItem.name}
                </span>
                <span className="font-semibold text-[#57423d] flex-shrink-0">
                  {cartItem.menuItem.price * cartItem.quantity} DH
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#dec0b9]/30 font-['Plus_Jakarta_Sans'] text-sm font-extrabold text-[#001f29]">
            <span>Total</span>
            <span className="text-[#a33d23]">{order.totalPrice} DH</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            id="btn-choose-alternative-order-cancelled"
            onClick={() => onChooseAlternative(orderType)}
            className="w-full bg-[#a33d23] hover:bg-[#852e18] text-white py-3.5 px-4 rounded-2xl font-['Plus_Jakarta_Sans'] font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>
              {isTraiteur ? 'Choisir un autre Traiteur' : 'Choisir une autre Dada'}
            </span>
            <span className="material-symbols-outlined text-lg">arrow_forward</span>
          </button>

          <button
            type="button"
            id="btn-dismiss-order-cancelled-modal"
            onClick={onClose}
            className="w-full bg-white hover:bg-[#f3faff] text-[#57423d] hover:text-[#001f29] py-3 px-4 rounded-2xl font-['Be_Vietnam_Pro'] font-semibold text-xs border border-[#dec0b9]/60 transition-all cursor-pointer"
          >
            Compris, fermer
          </button>
        </div>
      </div>
    </div>
  );
};

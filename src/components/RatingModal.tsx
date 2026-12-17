import React, { useState } from 'react';
import { Order } from '../types';

interface RatingModalProps {
  order: Order;
  onClose: () => void;
  onSubmitRating: (orderId: string, rating: number, comment: string) => void;
}

export const RatingModal: React.FC<RatingModalProps> = ({
  order,
  onClose,
  onSubmitRating
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitRating(order.id, rating, comment);
    onClose();
  };

  const activeDisplayRating = hoverRating || rating;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Scrim Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#123441]/60 backdrop-blur-xs transition-opacity"
      ></div>

      {/* Modal Container */}
      <div className="relative z-10 bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        {/* Header Image */}
        <div className="w-full h-36 md:h-40 relative">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBKxid-WpZaRb8PJPfxzKcJ8nYblh8kSccva1gGJRpRh0dKqHdzBjgUJO02NlOQeYs9oANRx3QUAh7DzVcRJ2IbK9-HQzA-kS5uzqdmYciNhHpAvxXj-MeNqJ0Ccx_2QFHKHG53X274lkFhaNSZn2qCvAfsbpHoYtDkLbfrKw32X_igvUk5gHW8I9d1NGjlKaLyXlMGS52qYiF1MKEH32Z-JykExNUbsZT3K3isbJIkyzcyitNhRM0p"
            alt="Repas"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white to-transparent"></div>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-[#57423d] bg-white/80 rounded-full p-1.5 hover:bg-white transition-colors"
          >
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 flex flex-col items-center text-center -mt-8 relative z-10">
          {/* Delivered Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold uppercase tracking-wider mb-3 shadow-xs">
            <span className="material-symbols-outlined text-sm text-emerald-600">check_circle</span>
            <span>Commande livrée !</span>
          </div>

          <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-2xl text-[#001f29] mb-1">
            Notez votre commande
          </h3>
          <p className="font-['Be_Vietnam_Pro'] text-xs sm:text-sm text-[#57423d] mb-4 max-w-sm">
            Votre commande <strong className="text-[#a33d23]">#{order.id}</strong> préparée par <strong className="text-[#001f29]">{order.dadaName}</strong> vient d'être livrée. Qu'en avez-vous pensé ?
          </p>

          {/* Dish / Items summary */}
          {order.items && order.items.length > 0 && (
            <div className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-2xl p-2.5 mb-5 flex items-center gap-2.5 text-left">
              {order.items[0]?.menuItem?.image ? (
                <img
                  src={order.items[0].menuItem.image}
                  alt={order.items[0].menuItem.name}
                  className="w-11 h-11 rounded-xl object-cover shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-[#ffeed9] flex items-center justify-center text-[#e76f51] shrink-0">
                  <span className="material-symbols-outlined text-xl">restaurant</span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-['Plus_Jakarta_Sans'] font-bold text-xs text-[#001f29] truncate">
                  {order.items[0]?.menuItem?.name} {order.items.length > 1 ? `+ ${order.items.length - 1} autre(s)` : ''}
                </p>
                <p className="font-['Be_Vietnam_Pro'] text-[11px] text-[#57423d]">
                  {order.totalPrice} DH • Préparé par {order.dadaName}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full flex flex-col items-center">
            {/* Rating Stars */}
            <div className="flex justify-center gap-1.5 sm:gap-2 mb-2">
              {[1, 2, 3, 4, 5].map((starValue) => {
                const isFilled = starValue <= activeDisplayRating;
                return (
                  <button
                    key={starValue}
                    type="button"
                    id={`rating-star-${starValue}`}
                    onMouseEnter={() => setHoverRating(starValue)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(starValue)}
                    className="p-1 transition-transform hover:scale-115 active:scale-95 focus:outline-none cursor-pointer"
                  >
                    <span
                      className={`material-symbols-outlined text-3xl sm:text-4xl transition-colors ${
                        isFilled ? 'text-[#e76f51]' : 'text-[#dec0b9]'
                      }`}
                      style={{ fontVariationSettings: isFilled ? "'FILL' 1" : "'FILL' 0" }}
                    >
                      star
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Star label */}
            <span className="text-xs font-bold font-['Plus_Jakarta_Sans'] text-[#a33d23] mb-4">
              {activeDisplayRating === 5 && '🌟 Exceptionnel !'}
              {activeDisplayRating === 4 && '✨ Très bon !'}
              {activeDisplayRating === 3 && '👍 Bon'}
              {activeDisplayRating === 2 && 'Moyen'}
              {activeDisplayRating === 1 && 'Décevant'}
            </span>

            {/* Comment Text Area */}
            <div className="w-full text-left mb-5">
              <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block mb-1.5" htmlFor="feedback">
                Votre avis pour {order.dadaName} (optionnel)
              </label>
              <textarea
                id="feedback"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Parlez-nous de la saveur, de la cuisson, de la présentation..."
                className="w-full bg-[#f3faff] border-2 border-[#dec0b9]/40 focus:border-[#e76f51] focus:bg-white rounded-2xl p-3 font-['Be_Vietnam_Pro'] text-xs sm:text-sm text-[#001f29] resize-none outline-none transition-colors"
                rows={3}
              />
            </div>

            {/* Buttons */}
            <div className="w-full flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-bold font-['Plus_Jakarta_Sans'] text-[#57423d] hover:bg-slate-100 rounded-xl transition-colors"
              >
                Plus tard
              </button>
              <button
                type="submit"
                id="btn-submit-rating"
                className="flex-1 bg-[#e76f51] hover:bg-[#a33d23] text-white font-['Plus_Jakarta_Sans'] font-bold text-sm py-3 px-6 rounded-2xl active:scale-95 transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">send</span>
                <span>Envoyer mon avis</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

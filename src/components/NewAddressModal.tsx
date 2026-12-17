import React, { useState } from 'react';
import { Address } from '../types';
import { MapLocationPickerModal } from './MapLocationPickerModal';

interface NewAddressModalProps {
  onClose: () => void;
  onSaveAddress: (address: Address) => void;
}

export const NewAddressModal: React.FC<NewAddressModalProps> = ({ onClose, onSaveAddress }) => {
  const [name, setName] = useState('');
  const [city, setCity] = useState('Casablanca');
  const [district, setDistrict] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({});
  const [showMapPicker, setShowMapPicker] = useState<boolean>(false);
  const [deliveryTier, setDeliveryTier] = useState<'dada' | 'traiteur' | 'out_of_range' | null>(null);
  const [hasSpecialInstructions, setHasSpecialInstructions] = useState(false);
  const [specialInstructions, setSpecialInstructions] = useState('');

  const handleLocationPicked = (result: {
    fullAddress: string;
    district: string;
    city: string;
    lat: number;
    lng: number;
    isDadaEligible?: boolean;
    isTraiteurEligible?: boolean;
  }) => {
    setCoords({ lat: result.lat, lng: result.lng });
    if (result.isDadaEligible) {
      setDeliveryTier('dada');
    } else if (result.isTraiteurEligible) {
      setDeliveryTier('traiteur');
    } else {
      setDeliveryTier('out_of_range');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !fullAddress.trim()) return;

    const newAddress: Address = {
      id: 'addr-' + Date.now(),
      name: name || 'Nouvelle adresse',
      city,
      district: district || 'Casablanca',
      fullAddress: `${fullAddress}, ${district ? district + ', ' : ''}${city}`,
      type: 'home',
      lat: coords.lat,
      lng: coords.lng,
      hasSpecialInstructions: hasSpecialInstructions && !!specialInstructions.trim(),
      specialInstructions: hasSpecialInstructions ? specialInstructions.trim() : undefined
    };

    onSaveAddress(newAddress);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end md:items-center justify-center p-4">
      {/* Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#001f29]/40 backdrop-blur-xs transition-opacity"
      ></div>

      {/* Modal Container */}
      <div className="relative z-10 bg-white w-full max-w-md rounded-t-[24px] md:rounded-[24px] shadow-2xl overflow-hidden transform transition-all animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#d8f2ff] flex items-center justify-between shrink-0">
          <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-xl text-[#001f29]">
            Nouvelle adresse
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-[#57423d] hover:text-[#001f29] transition-colors p-2 rounded-full hover:bg-[#e6f6ff] cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-4 overflow-y-auto">
          {/* Nom de l'adresse */}
          <div>
            <label htmlFor="address-name" className="block font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] mb-1.5">
              Nom de l'adresse
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="material-symbols-outlined text-[#8a716c] text-sm">label</span>
              </div>
              <input
                id="address-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Maison, Bureau"
                className="block w-full pl-10 pr-3 py-3 border-none bg-white border-b-2 border-[#d8f2ff] focus:border-[#33a395] text-sm text-[#001f29] placeholder-[#dec0b9] font-['Be_Vietnam_Pro'] outline-none"
                required
              />
            </div>
          </div>

          {/* Ville */}
          <div>
            <label htmlFor="city" className="block font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] mb-1.5">
              Ville
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="material-symbols-outlined text-[#8a716c] text-sm">location_city</span>
              </div>
              <input
                id="city"
                type="text"
                value={city}
                readOnly
                className="block w-full pl-10 pr-3 py-3 border-none bg-[#f3faff] border-b-2 border-[#d8f2ff] text-sm text-[#001f29] font-['Be_Vietnam_Pro'] outline-none"
              />
            </div>
          </div>

          {/* Quartier */}
          <div>
            <label htmlFor="district" className="block font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] mb-1.5">
              Quartier
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="material-symbols-outlined text-[#8a716c] text-sm">my_location</span>
              </div>
              <input
                id="district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Ex: Gauthier, Maarif"
                className="block w-full pl-10 pr-3 py-3 border-none bg-white border-b-2 border-[#d8f2ff] focus:border-[#33a395] text-sm text-[#001f29] placeholder-[#dec0b9] font-['Be_Vietnam_Pro'] outline-none"
                required
              />
            </div>
          </div>

          {/* Adresse complète */}
          <div>
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <label htmlFor="full-address" className="block font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] pt-1">
                Adresse complète
              </label>
              <div className="flex flex-col items-end gap-1">
                <button
                  type="button"
                  onClick={() => setShowMapPicker(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-['Plus_Jakarta_Sans'] transition-all shadow-2xs border cursor-pointer active:scale-95 ${
                    typeof coords.lat === 'number' && typeof coords.lng === 'number'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                      : 'bg-[#fff4e5] hover:bg-[#ffe7cf] text-[#e65100] border-[#ffab69]/40'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {typeof coords.lat === 'number' && typeof coords.lng === 'number' ? 'check_circle' : 'map'}
                  </span>
                  <span>Sélectionner sur la carte</span>
                </button>
                {typeof coords.lat === 'number' && typeof coords.lng === 'number' && (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-sm text-emerald-600 shrink-0">check_circle</span>
                    <span className="font-mono tabular-nums">
                      {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 pt-3 pointer-events-none">
                <span className="material-symbols-outlined text-[#8a716c] text-sm">home_pin</span>
              </div>
              <textarea
                id="full-address"
                rows={3}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Rue, n° de bâtiment, étage..."
                className="block w-full pl-10 pr-3 py-3 border-none bg-white border-b-2 border-[#d8f2ff] focus:border-[#33a395] text-sm text-[#001f29] placeholder-[#dec0b9] font-['Be_Vietnam_Pro'] resize-none outline-none"
                required
              />
            </div>
            {deliveryTier && (
              <div
                className={`mt-2 p-2 rounded-xl text-xs font-['Be_Vietnam_Pro'] flex items-center gap-2 ${
                  deliveryTier === 'dada'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : deliveryTier === 'traiteur'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-red-50 text-red-800 border border-red-200'
                }`}
              >
                <span className="material-symbols-outlined text-base shrink-0">
                  {deliveryTier === 'dada' ? 'verified' : deliveryTier === 'traiteur' ? 'event_available' : 'warning'}
                </span>
                <span>
                  {deliveryTier === 'dada'
                    ? 'Zone vérifiée : Éligible Dadas (Express midi) & Traiteurs'
                    : deliveryTier === 'traiteur'
                    ? 'Zone vérifiée : Éligible Traiteurs (Grand Casablanca) — Hors zone Express Dadas'
                    : 'Attention : Cette adresse est en dehors du périmètre de livraison'}
                </span>
              </div>
            )}
          </div>

          {/* Instructions spéciales de livraison */}
          <div className="pt-1">
            <label className="flex items-center gap-2 cursor-pointer mb-2">
              <input
                type="checkbox"
                checked={hasSpecialInstructions}
                onChange={(e) => setHasSpecialInstructions(e.target.checked)}
                className="w-4 h-4 rounded text-[#e65100] border-[#dec0b9] focus:ring-[#e65100]"
              />
              <span className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d]">
                Ajouter des instructions spéciales de livraison
              </span>
            </label>

            {hasSpecialInstructions && (
              <div className="relative mt-2 animate-in fade-in-50 duration-200">
                <div className="absolute inset-y-0 left-0 pl-3 pt-3 pointer-events-none">
                  <span className="material-symbols-outlined text-[#8a716c] text-sm">local_shipping</span>
                </div>
                <textarea
                  rows={2}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Ex : Sonner à l'interphone #4, laisser chez le gardien si absent, code porte 1234..."
                  className="block w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#dec0b9]/60 bg-[#fffbf9] focus:border-[#e65100] text-xs text-[#001f29] placeholder-[#8a716c]/70 font-['Be_Vietnam_Pro'] resize-none outline-none"
                />
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full flex justify-center items-center py-3.5 px-4 rounded-xl text-white font-['Plus_Jakarta_Sans'] font-bold text-sm bg-[#e76f51] hover:bg-[#a33d23] shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined mr-2" style={{ fontVariationSettings: "'FILL' 1" }}>
                save
              </span>
              Enregistrer
            </button>
          </div>
        </form>
      </div>

      {showMapPicker && (
        <MapLocationPickerModal
          isOpen={showMapPicker}
          onClose={() => setShowMapPicker(false)}
          onSelectLocation={handleLocationPicked}
          initialAddress={fullAddress}
          initialLat={coords.lat}
          initialLng={coords.lng}
          title="Sélectionner l'adresse sur la carte"
        />
      )}
    </div>
  );
};

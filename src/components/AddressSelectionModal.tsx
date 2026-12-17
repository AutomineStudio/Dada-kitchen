import React, { useState, useEffect } from 'react';
import { Address } from '../types';

interface AddressSelectionModalProps {
  addresses: Address[];
  selectedAddressId: string;
  onSelectAddress: (address: Address) => void;
  onOpenAddNewAddress: () => void;
  onClose: () => void;
  onConfirm: () => void;
  onEditAddress?: (address: Address) => void;
}

export const AddressSelectionModal: React.FC<AddressSelectionModalProps> = ({
  addresses,
  selectedAddressId,
  onSelectAddress,
  onOpenAddNewAddress,
  onClose,
  onConfirm,
  onEditAddress
}) => {
  const [currentId, setCurrentId] = useState<string>(
    selectedAddressId || (addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? '')
  );

  useEffect(() => {
    if (selectedAddressId && addresses.some((a) => a.id === selectedAddressId)) {
      setCurrentId(selectedAddressId);
    } else if (addresses.length > 0) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setCurrentId(def.id);
      onSelectAddress(def);
    }
  }, [selectedAddressId, addresses]);

  const handleRadioChange = (address: Address) => {
    setCurrentId(address.id);
    onSelectAddress(address);
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end">
      {/* Dimmed Background Overlay */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 transition-opacity"
      ></div>

      {/* Bottom Sheet Modal */}
      <div className="relative z-10 w-full max-w-md mx-auto bg-white rounded-t-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in slide-in-from-bottom duration-300">
        {/* Drag Handle */}
        <div className="w-full flex justify-center pt-3 pb-1">
          <div className="w-12 h-1.5 bg-[#e76f51]/40 rounded-full"></div>
        </div>

        {/* Header */}
        <header className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold font-['Plus_Jakarta_Sans'] text-[#001f29]">
              Adresse de livraison
            </h2>
            <p className="text-xs font-['Be_Vietnam_Pro'] text-[#7d6e68] mt-0.5">
              Sélectionnez ou modifiez votre adresse principale
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="text-gray-500 hover:text-[#a33d23] transition-colors p-2 rounded-full hover:bg-gray-100 cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </header>

        {/* Address List */}
        <main className="flex-1 overflow-y-auto p-6 space-y-4">
          {addresses.length === 0 ? (
            <div className="py-8 text-center bg-[#fff8f5] rounded-2xl border border-dashed border-[#ffab69]/50 p-6">
              <span className="material-symbols-outlined text-4xl text-[#e65100] mb-2">location_off</span>
              <p className="text-sm font-bold text-[#001f29] font-['Plus_Jakarta_Sans']">
                Aucune adresse enregistrée
              </p>
              <p className="text-xs text-[#7d6e68] font-['Be_Vietnam_Pro'] mt-1 mb-4">
                Veuillez ajouter votre adresse de livraison pour continuer votre commande.
              </p>
              <button
                type="button"
                onClick={onOpenAddNewAddress}
                className="bg-[#e65100] hover:bg-[#a33d23] text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 mx-auto transition-colors cursor-pointer shadow-sm"
              >
                <span className="material-symbols-outlined text-sm">add_location_alt</span>
                <span>Ajouter mon adresse</span>
              </button>
            </div>
          ) : (
            addresses.map((addr, idx) => {
              const isSelected = currentId === addr.id;
              const isPrimary = addr.isDefault || idx === 0;

              return (
                <div
                  key={addr.id}
                  onClick={() => handleRadioChange(addr)}
                  className={`flex flex-col gap-2 p-4 border rounded-2xl bg-white shadow-xs cursor-pointer relative transition-all ${
                    isSelected ? 'border-[#e65100] ring-2 ring-[#e65100]/20 bg-[#fffdfa]' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 pt-0.5">
                      <input
                        type="radio"
                        name="address"
                        checked={isSelected}
                        onChange={() => handleRadioChange(addr)}
                        className="w-5 h-5 text-[#e65100] focus:ring-[#e65100] border-gray-300 cursor-pointer accent-[#e65100]"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                        <div className="flex items-center gap-1.5 text-[#001f29] font-bold text-sm tracking-wide font-['Plus_Jakarta_Sans']">
                          <span className="material-symbols-outlined text-[#e65100] text-base">
                            {addr.type === 'home' ? 'home' : addr.type === 'work' ? 'work' : 'location_on'}
                          </span>
                          <span>{addr.name}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isPrimary && (
                            <span className="px-2 py-0.5 bg-[#e6f4f1] text-[#006a60] text-[10px] font-bold rounded-full">
                              Adresse principale
                            </span>
                          )}
                          {onEditAddress && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditAddress(addr);
                              }}
                              className="p-1 rounded-lg text-[#57423d] hover:text-[#e65100] hover:bg-[#fff4ed] transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                              title="Modifier cette adresse"
                            >
                              <span className="material-symbols-outlined text-sm">edit</span>
                              <span>Modifier</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-[#57423d] font-['Be_Vietnam_Pro'] text-xs leading-relaxed">
                        {addr.fullAddress}
                      </p>
                      {addr.hasSpecialInstructions && addr.specialInstructions && (
                        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#e65100] font-['Be_Vietnam_Pro'] bg-[#fff8f5] px-2.5 py-1 rounded-lg border border-[#ffab69]/30">
                          <span className="material-symbols-outlined text-[13px] shrink-0">local_shipping</span>
                          <span className="italic truncate">{addr.specialInstructions}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Add New Address Button */}
          {addresses.length > 0 && (
            <button
              type="button"
              onClick={onOpenAddNewAddress}
              className="w-full flex items-center justify-center gap-2 p-3.5 border-2 border-dashed border-[#e65100]/40 rounded-2xl text-[#e65100] font-bold text-xs tracking-wide hover:bg-[#e65100]/5 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              <span>AJOUTER UNE NOUVELLE ADRESSE</span>
            </button>
          )}
        </main>

        {/* Footer Actions */}
        <footer className="p-6 pt-3 pb-8 bg-white/90 border-t border-gray-100">
          <button
            type="button"
            onClick={addresses.length === 0 ? onOpenAddNewAddress : onConfirm}
            className="w-full bg-[#e65100] hover:bg-[#cf4700] text-white font-bold py-3.5 px-6 rounded-xl shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 text-xs tracking-widest uppercase cursor-pointer"
          >
            <span>{addresses.length === 0 ? 'AJOUTER UNE ADRESSE' : 'CONFIRMER LA LIVRAISON'}</span>
            <span className="material-symbols-outlined text-lg">
              {addresses.length === 0 ? 'add_location' : 'check_circle'}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { User } from '../types';

interface NotificationsModalProps {
  user: User;
  onClose: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  user,
  onClose
}) => {
  const isDada = user.role === 'dada';
  const isTraiteur = user.role === 'traiteur';
  const isProfessional = isDada || isTraiteur;

  const [orderAlerts, setOrderAlerts] = useState<boolean>(true);
  const [soundAlerts, setSoundAlerts] = useState<boolean>(true);
  const [whatsappAlerts, setWhatsappAlerts] = useState<boolean>(true);
  const [stockAlerts, setStockAlerts] = useState<boolean>(true);
  const [savedToast, setSavedToast] = useState<boolean>(false);

  const handleSave = () => {
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 600);
  };

  const handlePreviewSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#dec0b9]/40 relative my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#dec0b9]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fff4e5] text-[#e65100] flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">notifications</span>
            </div>
            <div>
              <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29]">
                Notifications & Alertes
              </h2>
              <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d]">
                {isProfessional
                  ? 'Gérez la réception des nouvelles commandes en direct'
                  : 'Paramétrez vos alertes de commande et promotions'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#57423d] hover:bg-[#f3faff] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto pr-1 py-4 space-y-4 flex-1 font-['Be_Vietnam_Pro']">
          {savedToast && (
            <div className="p-3 bg-[#e8f7ed] text-[#0d7d40] rounded-2xl border border-[#82d6a6]/40 flex items-center gap-2 text-xs font-bold">
              <span className="material-symbols-outlined text-base">check_circle</span>
              <span>Préférences enregistrées avec succès !</span>
            </div>
          )}

          {/* Alert Toggles */}
          <div className="space-y-3">
            {/* Toggle 1: Nouvelles commandes */}
            <div className="flex items-center justify-between p-3.5 bg-[#faf6f0] rounded-2xl border border-[#dec0b9]/40">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#e65100] text-xl">
                  {isProfessional ? 'receipt_long' : 'local_shipping'}
                </span>
                <div>
                  <span className="font-bold text-xs text-[#001f29] block">
                    {isProfessional ? 'Nouvelles commandes en direct' : 'Statut de livraison'}
                  </span>
                  <span className="text-[11px] text-[#57423d] block">
                    {isProfessional
                      ? 'Recevoir une alerte immédiate lors d’une commande client'
                      : 'Suivi de la préparation et arrivée du livreur'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOrderAlerts(!orderAlerts)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  orderAlerts ? 'bg-[#0d7d40]' : 'bg-[#dec0b9]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-transform ${
                    orderAlerts ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 2: Sonnerie d'alerte */}
            <div className="flex items-center justify-between p-3.5 bg-[#faf6f0] rounded-2xl border border-[#dec0b9]/40">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#e76f51] text-xl">volume_up</span>
                <div>
                  <span className="font-bold text-xs text-[#001f29] block">
                    Sonnerie d’alerte sonore
                  </span>
                  <span className="text-[11px] text-[#57423d] block">
                    Signal sonore puissant pour ne manquer aucun plat
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePreviewSound}
                  className="px-2.5 py-1 bg-white hover:bg-[#ffeedb] text-[#a33d23] text-[10px] font-bold rounded-lg border border-[#dec0b9] transition-colors cursor-pointer"
                  title="Écouter la sonnerie"
                >
                  Écouter
                </button>
                <button
                  type="button"
                  onClick={() => setSoundAlerts(!soundAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    soundAlerts ? 'bg-[#0d7d40]' : 'bg-[#dec0b9]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-transform ${
                      soundAlerts ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Toggle 3: WhatsApp / SMS */}
            <div className="flex items-center justify-between p-3.5 bg-[#faf6f0] rounded-2xl border border-[#dec0b9]/40">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#25D366] text-xl">chat</span>
                <div>
                  <span className="font-bold text-xs text-[#001f29] block">
                    Alertes WhatsApp & SMS ({user.phone || '06 XX XX XX XX'})
                  </span>
                  <span className="text-[11px] text-[#57423d] block">
                    Récapitulatif des commandes envoyé sur WhatsApp
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWhatsappAlerts(!whatsappAlerts)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  whatsappAlerts ? 'bg-[#0d7d40]' : 'bg-[#dec0b9]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-transform ${
                    whatsappAlerts ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 4: Stock faible (Uniquement pour les Dadas) */}
            {isDada && (
              <div className="flex items-center justify-between p-3.5 bg-[#faf6f0] rounded-2xl border border-[#dec0b9]/40">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#e65100] text-xl">inventory_2</span>
                  <div>
                    <span className="font-bold text-xs text-[#001f29] block">
                      Alerte portions restantes faibles
                    </span>
                    <span className="text-[11px] text-[#57423d] block">
                      Notifier quand un plat a moins de 3 portions disponibles
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStockAlerts(!stockAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    stockAlerts ? 'bg-[#0d7d40]' : 'bg-[#dec0b9]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-0.5 transition-transform ${
                      stockAlerts ? 'left-[22px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Footer buttons / end of toggles */}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#dec0b9]/30">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#57423d] hover:bg-[#f3faff] transition-colors cursor-pointer"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-6 py-2.5 bg-[#e76f51] hover:bg-[#a33d23] text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">check</span>
            <span>Enregistrer</span>
          </button>
        </div>
      </div>
    </div>
  );
};

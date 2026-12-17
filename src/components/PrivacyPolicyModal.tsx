import React from 'react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-[#dec0b9]/40 flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-modal-title"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#dec0b9]/30 flex items-center justify-between bg-[#fffaf0] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fff4e5] text-[#e65100] flex items-center justify-center border border-[#ffab69]/30">
              <span className="material-symbols-outlined text-xl">policy</span>
            </div>
            <div>
              <h2
                id="privacy-modal-title"
                className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#2d1b00]"
              >
                Politique de Confidentialité
              </h2>
              <p className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c]">
                Dada Kitchen Maroc • Dernière mise à jour : Février 2026
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#f8f3ee] hover:bg-[#ffdad6] text-[#57423d] hover:text-[#ba1a1a] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-[#3d2e29] font-['Be_Vietnam_Pro'] text-sm leading-relaxed">
          {/* Summary Box */}
          <div className="p-4 bg-[#fff4e5]/80 rounded-2xl border border-[#ffab69]/40 text-xs text-[#7c3700] space-y-1.5">
            <p className="font-bold font-['Plus_Jakarta_Sans'] text-sm flex items-center gap-1.5 text-[#e65100]">
              <span className="material-symbols-outlined text-base">verified_user</span>
              Engagement de protection de vos données
            </p>
            <p>
              Dada Kitchen s’engage à protéger la vie privée de ses utilisateurs (Clients, Cuisinières Dadas et Traiteurs).
              Conformément à la <strong>loi marocaine n° 09-08</strong> relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel, vos informations ne sont utilisées que pour le bon déroulement de vos commandes et ne sont jamais revendues.
            </p>
          </div>

          {/* Section 1 */}
          <section className="space-y-2">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#e65100]/10 text-[#e65100] text-xs font-bold flex items-center justify-center">1</span>
              Données collectées
            </h3>
            <p className="text-xs text-[#57423d]">
              Lors de votre inscription et de votre utilisation de la plateforme Dada Kitchen, nous pouvons recueillir :
            </p>
            <ul className="list-disc list-inside text-xs space-y-1 text-[#57423d] ml-1">
              <li><strong>Coordonnées d'identification :</strong> Nom complet, numéro de téléphone portable, adresse email.</li>
              <li><strong>Informations de livraison :</strong> Adresse de livraison à Casablanca, quartier de résidence, instructions de livraison.</li>
              <li><strong>Informations professionnelles (Dadas & Traiteurs) :</strong> Nom de la cuisine/enseigne, spécialités culinaires, années d'expérience, photo de profil et zone couverte.</li>
              <li><strong>Données de transactions & commandes :</strong> Historique des plats commandés, dates, montants et statut de préparation.</li>
              <li><strong>Avis & Évaluations :</strong> Notes et commentaires laissés sur les plats et services des cuisinières et traiteurs.</li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-2">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#e65100]/10 text-[#e65100] text-xs font-bold flex items-center justify-center">2</span>
              Utilisation de vos données
            </h3>
            <p className="text-xs text-[#57423d]">
              Vos données sont traitées pour les finalités suivantes :
            </p>
            <ul className="list-disc list-inside text-xs space-y-1 text-[#57423d] ml-1">
              <li>Authentification sécurisée et gestion de votre compte utilisateur.</li>
              <li>Transmission des détails de commande à la cuisinière Dada ou au traiteur sélectionné pour la préparation.</li>
              <li>Acheminement et livraison de vos repas à votre adresse à Casablanca.</li>
              <li>Calcul en temps réel des notes moyennes et avis vérifiés sur les fiches des cuisines.</li>
              <li>Support client et résolution d'éventuels incidents de commande ou de livraison.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-2">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#e65100]/10 text-[#e65100] text-xs font-bold flex items-center justify-center">3</span>
              Partage et confidentialité
            </h3>
            <p className="text-xs text-[#57423d]">
              Nous ne vendons ni ne louons vos informations personnelles à des tiers. Les données de contact et de livraison sont uniquement partagées avec le partenaire préparateur et le livreur assigné pour la bonne exécution de la commande.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-2">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#e65100]/10 text-[#e65100] text-xs font-bold flex items-center justify-center">4</span>
              Sécurité et stockage
            </h3>
            <p className="text-xs text-[#57423d]">
              Vos données sont stockées de façon sécurisée sur notre infrastructure Cloud hautement protégée avec chiffrement des données en transit (HTTPS/TLS) et au repos. Des règles de sécurité strictes empêchent tout accès non autorisé.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-2">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#e65100]/10 text-[#e65100] text-xs font-bold flex items-center justify-center">5</span>
              Vos droits (Loi 09-08)
            </h3>
            <p className="text-xs text-[#57423d]">
              Vous disposez à tout moment d’un <strong>droit d’accès, de rectification et de suppression</strong> de vos données personnelles. Vous pouvez modifier directement vos informations dans l’onglet « Profil » de l’application ou demander la suppression intégrale de votre compte.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-2">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#e65100]/10 text-[#e65100] text-xs font-bold flex items-center justify-center">6</span>
              Contact & Délégué à la Protection
            </h3>
            <p className="text-xs text-[#57423d]">
              Pour toute question relative à cette politique ou pour exercer vos droits, contactez notre équipe :
            </p>
            <div className="p-3 bg-[#f8f3ee] rounded-xl text-xs space-y-0.5 border border-[#dec0b9]/30">
              <p><strong>Email :</strong> privacy@dadakitchen.ma / contact@dadakitchen.ma</p>
              <p><strong>Localisation :</strong> Casablanca, Royaume du Maroc</p>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#fffaf0] border-t border-[#dec0b9]/30 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-[#e65100] hover:bg-[#cf4800] text-white font-['Plus_Jakarta_Sans'] font-bold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
          >
            J'ai compris
          </button>
        </div>
      </div>
    </div>
  );
};

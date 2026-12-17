import React, { useRef, useState } from 'react';
import { User } from '../types';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';

interface ProfileTabProps {
  user: User;
  onOpenAddressBook: () => void;
  onLogout: () => void;
  onOpenPersonalInfo: () => void;
  onOpenNotifications?: () => void;
  onUpdateAvatar?: (avatarUrl: string) => void;
  onToggleDriverOnline?: () => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  user,
  onOpenAddressBook,
  onLogout,
  onOpenPersonalInfo,
  onOpenNotifications,
  onUpdateAvatar,
  onToggleDriverOnline
}) => {
  const isDada = user.role === 'dada';
  const isTraiteur = user.role === 'traiteur';
  const isDriver = user.role === 'driver';
  const isProfessional = isDada || isTraiteur;
  const isDriverOnline = user.isOnline !== false;
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);
  const [showSupportBanner, setShowSupportBanner] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result && onUpdateAvatar) {
          onUpdateAvatar(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  /* ========================================================================= */
  /* DEDICATED DRIVER (LIVREUR) PROFILE INTERFACE                              */
  /* ========================================================================= */
  if (isDriver) {
    return (
      <div className="pb-24 pt-4 px-4 md:px-8 max-w-4xl mx-auto space-y-6 zellige-pattern">
        {/* Hidden file input */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleAvatarFileChange}
        />

        {/* 1. Driver Profile Hero Card */}
        <section className="relative overflow-hidden rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 bg-white shadow-xs border border-[#dec0b9]/30">
          <div className="relative group">
            <div
              onClick={handleAvatarClick}
              className="w-28 h-28 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-[#006a60] shadow-md transition-transform group-hover:scale-105 duration-300 bg-[#f8f3ee] cursor-pointer relative"
              title="Appuyez pour changer la photo de profil livreur"
            >
              <img
                src={
                  user.avatar ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300'
                }
                alt={user.fullName || 'Livreur'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                <span className="material-symbols-outlined text-white text-2xl">photo_camera</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAvatarClick}
              className="absolute bottom-0 right-0 bg-[#006a60] text-white p-2.5 rounded-full shadow-md transition-transform hover:scale-110 active:scale-95 cursor-pointer"
              title="Changer la photo"
            >
              <span className="material-symbols-outlined text-base">edit</span>
            </button>
          </div>

          <div className="text-center md:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#e6f4f1] text-[#006a60] border border-[#006a60]/30">
                <span className="material-symbols-outlined text-sm">sports_motorsports</span>
                <span>Livreur Partenaire Dada</span>
              </span>

              {onToggleDriverOnline && (
                <button
                  type="button"
                  onClick={onToggleDriverOnline}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all border cursor-pointer active:scale-95 ${
                    isDriverOnline
                      ? 'bg-[#e8f7ed] text-[#0d7d40] border-[#82d6a6]/50 shadow-2xs'
                      : 'bg-[#f4efe9] text-[#7d6e68] border-[#dec0b9]/50'
                  }`}
                  title="Changer de statut"
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${isDriverOnline ? 'bg-[#00a86b] animate-pulse' : 'bg-[#9e8b85]'}`} />
                  <span>{isDriverOnline ? '🟢 En service / Disponible' : '⚪ En pause'}</span>
                </button>
              )}
            </div>

            <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl md:text-3xl text-[#001f29] truncate">
              {user.fullName || 'Livreur Partenaire'}
            </h2>

            <p className="font-['Be_Vietnam_Pro'] text-sm text-[#57423d] mt-1 flex items-center justify-center md:justify-start gap-1">
              <span className="material-symbols-outlined text-sm text-[#006a60]">call</span>
              <span>{user.phone || 'Non renseigné'}</span>
              <span className="mx-1">•</span>
              <span>{user.email || 'Email non renseigné'}</span>
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#e6f6ff] text-[#006a60] font-['Be_Vietnam_Pro'] text-xs font-bold rounded-full">
                <span className="material-symbols-outlined text-sm">location_on</span>
                <span>{user.city || 'Casablanca'}</span>
              </span>

              {user.motorcycleRegistration && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#fff4e5] text-[#e65100] font-['Be_Vietnam_Pro'] text-xs font-bold rounded-full border border-[#ffab69]/40">
                  <span className="material-symbols-outlined text-sm">two_wheeler</span>
                  <span>Matricule : {user.motorcycleRegistration}</span>
                </span>
              )}

              {user.nationalId && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#f8f3ee] text-[#57423d] font-['Be_Vietnam_Pro'] text-xs font-medium rounded-full border border-[#dec0b9]/40">
                  <span className="material-symbols-outlined text-sm">badge</span>
                  <span>CIN : {user.nationalId}</span>
                </span>
              )}
            </div>
          </div>

          <button
            onClick={onOpenPersonalInfo}
            className="hidden md:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#e6f4f1] hover:bg-[#cceedd] text-[#006a60] text-xs font-bold font-['Be_Vietnam_Pro'] border border-[#006a60]/30 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">edit</span>
            <span>Modifier</span>
          </button>
        </section>

        {/* 2. Driver Performance & Delivery Stats */}
        <section className="space-y-3">
          <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29] flex items-center gap-2">
            <span className="material-symbols-outlined text-[#006a60]">analytics</span>
            <span>Performances & Statistiques Livreur</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-[#dec0b9]/30 shadow-2xs text-center">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#e6f4f1] text-[#006a60] flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-xl">moped</span>
              </div>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl text-[#001f29] block">
                {user.deliveriesCount ?? 0}
              </span>
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] font-medium">
                Courses livrées
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#dec0b9]/30 shadow-2xs text-center">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#fff4e5] text-[#e65100] flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-xl">star</span>
              </div>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl text-[#001f29] block">
                {(user.deliveriesCount ?? 0) > 0 ? `${user.driverRating || 4.9} / 5` : '5.0 / 5'}
              </span>
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] font-medium">
                {(user.deliveriesCount ?? 0) > 0 ? 'Satisfaction client' : 'Nouveau livreur'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#dec0b9]/30 shadow-2xs text-center">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#e8f7ed] text-[#0d7d40] flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-xl">timer</span>
              </div>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl text-[#001f29] block">
                100%
              </span>
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] font-medium">
                {(user.deliveriesCount ?? 0) > 0 ? 'Taux de ponctualité' : 'Ponctualité'}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#dec0b9]/30 shadow-2xs text-center">
              <div className="w-10 h-10 mx-auto rounded-xl bg-[#f0f9ff] text-[#0284c7] flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-xl">verified</span>
              </div>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl text-[#006a60] block">
                {(user.deliveriesCount ?? 0) > 0 ? 'Actif' : 'Nouveau'}
              </span>
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] font-medium">
                {(user.deliveriesCount ?? 0) > 0 ? 'Partenaire Certifié' : 'Compte Certifié'}
              </span>
            </div>
          </div>
        </section>

        {/* 3. Driver Vehicle & Assigned Zone Card */}
        <section className="bg-white rounded-3xl p-5 md:p-6 border border-[#dec0b9]/30 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#001f29] flex items-center gap-2">
              <span className="material-symbols-outlined text-[#006a60]">two_wheeler</span>
              <span>Informations Véhicule & Zone</span>
            </h3>
            <button
              onClick={onOpenPersonalInfo}
              className="text-xs font-bold text-[#006a60] hover:underline font-['Be_Vietnam_Pro'] flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">edit</span>
              <span>Modifier</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-['Be_Vietnam_Pro']">
            <div className="p-3.5 bg-[#f8f3ee] rounded-2xl border border-[#dec0b9]/30">
              <span className="text-[#8a716c] block mb-0.5">Type de véhicule</span>
              <span className="font-bold text-[#001f29] text-sm flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base text-[#006a60]">moped</span>
                Moto / Scooter de livraison
              </span>
            </div>

            <div className="p-3.5 bg-[#f8f3ee] rounded-2xl border border-[#dec0b9]/30">
              <span className="text-[#8a716c] block mb-0.5">Immatriculation / Matricule</span>
              <span className="font-bold text-[#e65100] text-sm font-['Plus_Jakarta_Sans']">
                {user.motorcycleRegistration || 'Non renseigné'}
              </span>
            </div>

            <div className="p-3.5 bg-[#f8f3ee] rounded-2xl border border-[#dec0b9]/30">
              <span className="text-[#8a716c] block mb-0.5">Carte Nationale (CIN)</span>
              <span className="font-bold text-[#001f29] text-sm">
                {user.nationalId || 'Non renseignée'}
              </span>
            </div>

            <div className="p-3.5 bg-[#f8f3ee] rounded-2xl border border-[#dec0b9]/30">
              <span className="text-[#8a716c] block mb-0.5">Ville & Secteur d'affectation</span>
              <span className="font-bold text-[#001f29] text-sm">
                {user.city || 'Casablanca'} (Réseau Cuisines Dadas)
              </span>
            </div>
          </div>
        </section>

        {/* 4. Driver Settings & Dispatcher Support */}
        <section className="space-y-3">
          <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29]">
            Paramètres & Assistance Livreur
          </h3>

          <div className="bg-white rounded-3xl overflow-hidden border border-[#dec0b9]/30 divide-y divide-[#dec0b9]/20 shadow-xs">
            {/* Edit Driver Info */}
            <button
              onClick={onOpenPersonalInfo}
              className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#e6f4f1] flex items-center justify-center text-[#006a60] shrink-0">
                  <span className="material-symbols-outlined text-xl">badge</span>
                </div>
                <div>
                  <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                    Informations du Livreur & Véhicule
                  </p>
                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                    Modifier nom, matricule moto, CIN, email et ville de service
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#006a60] hidden sm:inline font-['Be_Vietnam_Pro']">
                  Modifier
                </span>
                <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                  chevron_right
                </span>
              </div>
            </button>

            {/* Delivery Notifications & Alerts */}
            {onOpenNotifications && (
              <button
                onClick={onOpenNotifications}
                className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#fff4e5] flex items-center justify-center text-[#e65100] shrink-0">
                    <span className="material-symbols-outlined text-xl">notifications_active</span>
                  </div>
                  <div>
                    <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                      Alertes & Notifications de courses
                    </p>
                    <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                      Sonneries d’alerte pour les plats prêts à récupérer chez les Dadas
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#e65100] hidden sm:inline font-['Be_Vietnam_Pro']">
                    Configurer
                  </span>
                  <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                    chevron_right
                  </span>
                </div>
              </button>
            )}

            {/* Direct Dispatcher / Support Line */}
            <div className="p-4.5 bg-[#f0fdf4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#006a60] flex items-center justify-center text-white shrink-0">
                  <span className="material-symbols-outlined text-xl">support_agent</span>
                </div>
                <div>
                  <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                    Assistance Dispatcher Dada Kitchen
                  </p>
                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                    Ligne directe 7j/7 pour aide en course ou urgence client
                  </p>
                </div>
              </div>
              <a
                href="tel:0522001122"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#006a60] text-white rounded-xl text-xs font-bold font-['Plus_Jakarta_Sans'] hover:bg-[#004d46] transition-colors shadow-2xs"
              >
                <span className="material-symbols-outlined text-sm">call</span>
                <span>Appeler Dispatcher (05 22 00 11 22)</span>
              </a>
            </div>

            {/* Privacy Policy */}
            <button
              onClick={() => setShowPrivacyModal(true)}
              className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#f0f9ff] flex items-center justify-center text-[#0284c7] shrink-0">
                  <span className="material-symbols-outlined text-xl">policy</span>
                </div>
                <div>
                  <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                    Charte & Politique de Confidentialité
                  </p>
                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                    Règles de sécurité et protection des données partenaires
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#0284c7] hidden sm:inline font-['Be_Vietnam_Pro']">
                  Consulter
                </span>
                <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                  chevron_right
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* 5. Logout */}
        <section className="pt-2 flex flex-col items-center">
          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-8 py-3 rounded-full text-[#ba1a1a] border border-[#ba1a1a]/20 hover:bg-[#ffdad6]/20 active:scale-95 transition-all font-['Be_Vietnam_Pro'] font-semibold text-sm cursor-pointer"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Se déconnecter de la session Livreur</span>
          </button>
          <p className="mt-6 font-['Be_Vietnam_Pro'] text-xs text-[#57423d]/60">
            Dada Kitchen • Réseau de livraison culinaire artisanale
          </p>
        </section>

        <PrivacyPolicyModal
          isOpen={showPrivacyModal}
          onClose={() => setShowPrivacyModal(false)}
        />
      </div>
    );
  }

  /* ========================================================================= */
  /* CLIENT / DADA / TRAITEUR STANDARD PROFILE INTERFACE                       */
  /* ========================================================================= */

  return (
    <div className="pb-24 pt-4 px-4 md:px-8 max-w-4xl mx-auto space-y-6 zellige-pattern">
      {/* Hidden file input for phone gallery/camera */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFileChange}
      />

      {/* Hero Profile Card */}
      <section className="relative overflow-hidden rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center gap-6 bg-white shadow-xs border border-[#dec0b9]/30">
        <div className="relative group">
          <div
            onClick={handleAvatarClick}
            className="w-28 h-28 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-[#e76f51] shadow-md transition-transform group-hover:scale-105 duration-300 bg-[#f8f3ee] cursor-pointer relative"
            title="Appuyez pour changer la photo depuis votre téléphone"
          >
            <img
              src={
                user.avatar ||
                'https://lh3.googleusercontent.com/aida-public/AB6AXuD_z4E55MUwGDvGIpRhY74Apvft1V0uosGxOG7Yzp6QifFJ5vWLOq2sjtpFK_3G6k2IPBbgCh4-W41oR2Ns9hgyHWadEETVO8Ybu4oi51UFwNy5K_6bcPwE9nF355_xJu3lhryuDsDHmBWqTOzgIcXkLuo_k6hZR1kD9NoqB-s9gfIx0seCiqTij44pX52faPgUI4dAXWXsuKUCghm9KBUSDJ6sUJSwg1YlRez9CGb04wLFnPT-aISjty6bfoldmYZ4GOshOnIXnCg'
              }
              alt={user.fullName}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
              <span className="material-symbols-outlined text-white text-2xl">photo_camera</span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAvatarClick}
            className="absolute bottom-0 right-0 bg-[#a33d23] text-white p-2.5 rounded-full shadow-md transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            title="Changer la photo depuis votre téléphone"
          >
            <span className="material-symbols-outlined text-base">edit</span>
          </button>
        </div>

        <div className="text-center md:text-left flex-1">
          {user.role && user.role !== 'client' && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-2 ${
                isDriver
                  ? 'bg-[#e6f4f1] text-[#006a60] border border-[#006a60]/30'
                  : 'bg-[#fff4e5] border border-[#ffab69]/50 text-[#e65100]'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                {isDriver ? 'sports_motorsports' : user.role === 'dada' ? 'soup_kitchen' : 'dinner_dining'}
              </span>
              <span>
                {isDriver
                  ? 'Livreur Partenaire Dada'
                  : user.role === 'dada'
                  ? 'Compte Dada Cuisinière'
                  : 'Compte Traiteur Professionnel'}
              </span>
            </div>
          )}

          <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-2xl text-[#001f29]">
            {user.fullName || 'Sidi Ahmed'}
          </h2>

          {user.cuisineName && (
            <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#e65100] mt-0.5 flex items-center justify-center md:justify-start gap-1">
              <span className="material-symbols-outlined text-base">restaurant</span>
              <span>{user.cuisineName}</span>
            </p>
          )}

          <p className="font-['Be_Vietnam_Pro'] text-sm text-[#57423d] mt-1">
            {user.email || 'Non renseigné'} • {user.phone}
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#e6f6ff] text-[#006a60] font-['Be_Vietnam_Pro'] text-xs font-semibold rounded-full">
              <span className="material-symbols-outlined text-sm">location_on</span>
              <span>{user.city}</span>
            </div>
            {user.deliveryAddress && (
              <span className="text-xs font-['Be_Vietnam_Pro'] text-[#57423d] bg-[#f8f3ee] px-3 py-1 rounded-full border border-[#dec0b9]/40 truncate max-w-[260px]">
                {user.deliveryAddress}
              </span>
            )}
            {isDriver && user.motorcycleRegistration && (
              <span className="text-xs font-['Be_Vietnam_Pro'] text-[#006a60] bg-[#e6f4f1] font-semibold px-3 py-1 rounded-full border border-[#006a60]/30 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">two_wheeler</span>
                <span>Matricule : {user.motorcycleRegistration}</span>
              </span>
            )}
            {isDriver && user.nationalId && (
              <span className="text-xs font-['Be_Vietnam_Pro'] text-[#57423d] bg-[#f8f3ee] font-medium px-3 py-1 rounded-full border border-[#dec0b9]/40 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">badge</span>
                <span>CIN : {user.nationalId}</span>
              </span>
            )}
          </div>
        </div>

        <button
          onClick={onOpenPersonalInfo}
          className="hidden md:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f8f3ee] hover:bg-[#ffeedb] text-[#a33d23] text-xs font-bold font-['Be_Vietnam_Pro'] border border-[#dec0b9]/40 transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm">edit</span>
          <span>Modifier</span>
        </button>
      </section>

      {/* Account Settings & Personal Info Card */}
      <section className="space-y-3">
        <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29]">
          {isProfessional ? 'Gestion du compte & Cuisine' : 'Paramètres du compte'}
        </h3>

        <div className="bg-white rounded-3xl overflow-hidden border border-[#dec0b9]/30 divide-y divide-[#dec0b9]/20 shadow-xs">
          {/* Personal / Professional Info Row */}
          <button
            onClick={onOpenPersonalInfo}
            className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#fef2e6] flex items-center justify-center text-[#e76f51] shrink-0">
                <span className="material-symbols-outlined text-xl">
                  {isDada ? 'soup_kitchen' : isTraiteur ? 'dinner_dining' : 'person'}
                </span>
              </div>
              <div>
                <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                  {isDada
                    ? 'Informations professionnelles & Cuisine'
                    : isTraiteur
                    ? 'Informations Traiteur & Coordonnées'
                    : 'Informations personnelles'}
                </p>
                <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                  {isDada
                    ? 'Gérer le nom de votre cuisine, téléphone, adresse d’atelier et bio'
                    : isTraiteur
                    ? 'Gérer votre enseigne traiteur, téléphone, laboratoire et zone'
                    : 'Gérer nom complet, email, téléphone et adresse principale'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#e76f51] hidden sm:inline font-['Be_Vietnam_Pro']">
                Modifier
              </span>
              <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                chevron_right
              </span>
            </div>
          </button>

          {/* Notifications / Address Book */}
          {isProfessional ? (
            <button
              onClick={onOpenNotifications}
              className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#fff4e5] flex items-center justify-center text-[#e65100] shrink-0">
                  <span className="material-symbols-outlined text-xl">notifications</span>
                </div>
                <div>
                  <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                    Notifications & Alertes
                  </p>
                  <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                    Commandes en direct, alertes sonores, WhatsApp et stock faible
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#e65100] hidden sm:inline font-['Be_Vietnam_Pro']">
                  Paramétrer
                </span>
                <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                  chevron_right
                </span>
              </div>
            </button>
          ) : (
            <>
              <button
                onClick={onOpenNotifications}
                className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#fff4e5] flex items-center justify-center text-[#e65100] shrink-0">
                    <span className="material-symbols-outlined text-xl">notifications</span>
                  </div>
                  <div>
                    <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                      Notifications & Suivi
                    </p>
                    <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                      Alertes de livraison et offres spéciales
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#e65100] hidden sm:inline font-['Be_Vietnam_Pro']">
                    Paramétrer
                  </span>
                  <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                    chevron_right
                  </span>
                </div>
              </button>

              <button
                onClick={onOpenAddressBook}
                className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#e6f6ff] flex items-center justify-center text-[#006a60] shrink-0">
                    <span className="material-symbols-outlined text-xl">location_on</span>
                  </div>
                  <div>
                    <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                      Carnet d'adresses
                    </p>
                    <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                      Gérer vos adresses de livraison (Maison, Bureau, Famille...)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#006a60] hidden sm:inline font-['Be_Vietnam_Pro']">
                    Gérer
                  </span>
                  <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                    chevron_right
                  </span>
                </div>
              </button>
            </>
          )}

          {/* Privacy Policy Row */}
          <button
            onClick={() => setShowPrivacyModal(true)}
            className="w-full flex items-center justify-between p-4.5 hover:bg-[#fffbf7] transition-colors group text-left cursor-pointer"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#f0f9ff] flex items-center justify-center text-[#0284c7] shrink-0">
                <span className="material-symbols-outlined text-xl">policy</span>
              </div>
              <div>
                <p className="font-['Be_Vietnam_Pro'] font-bold text-sm text-[#001f29]">
                  Politique de Confidentialité
                </p>
                <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-0.5">
                  Protection des données personnelles (Loi 09-08 / CNDP)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#0284c7] hidden sm:inline font-['Be_Vietnam_Pro']">
                Consulter
              </span>
              <span className="material-symbols-outlined text-[#8a716c] group-hover:translate-x-1 transition-transform">
                chevron_right
              </span>
            </div>
          </button>
        </div>
      </section>


      {/* Log Out Action */}
      <section className="pt-2 flex flex-col items-center">
        <button
          onClick={onLogout}
          className="flex items-center gap-2 px-8 py-3 rounded-full text-[#ba1a1a] border border-[#ba1a1a]/20 hover:bg-[#ffdad6]/20 active:scale-95 transition-all font-['Be_Vietnam_Pro'] font-semibold text-sm cursor-pointer"
        >
          <span className="material-symbols-outlined">logout</span>
          <span>Se déconnecter</span>
        </button>
        <p className="mt-6 font-['Be_Vietnam_Pro'] text-xs text-[#57423d]/60">
          Dada Kitchen • Plateforme culinaire marocaine authentique
        </p>
      </section>

      {/* Privacy Policy Modal */}
      <PrivacyPolicyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
    </div>
  );
};

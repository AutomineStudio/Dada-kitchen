import React, { useState } from 'react';
import { User } from '../types';
import { SUPPORT_CONTACT_EMAIL } from '../lib/firestoreService';

interface PartnerPendingScreenProps {
  user: User;
  onLogout: () => void;
}

export const PartnerPendingScreen: React.FC<PartnerPendingScreenProps> = ({
  user,
  onLogout
}) => {
  const [copiedSupport, setCopiedSupport] = useState(false);

  const isDriver = user.role === 'driver';
  const isTraiteur = user.role === 'traiteur';

  const roleLabel = isDriver
    ? 'Livreur Partenaire'
    : isTraiteur
    ? 'Service Traiteur'
    : 'Cuisinière Dada';

  const roleIcon = isDriver
    ? 'two_wheeler'
    : isTraiteur
    ? 'dinner_dining'
    : 'soup_kitchen';

  const accentBg = isDriver ? 'bg-[#e6f4f1] text-[#006a60] border-[#006a60]/25' : 'bg-[#fff4e5] text-[#e65100] border-[#ffab69]/40';
  const mailSubject = encodeURIComponent(
    `[Dada Kitchen] Demande d'assistance vérification compte (${roleLabel}) - ${user.fullName || user.email}`
  );
  const mailBody = encodeURIComponent(
    `Bonjour l'équipe Dada Kitchen,\n\nJe souhaite obtenir des informations concernant la vérification de mon compte partenaire.\n\nNom : ${user.fullName || ''}\nRôle : ${roleLabel}\nEmail : ${user.email || ''}\nTéléphone : ${user.phone || ''}\n\nMerci d'avance.`
  );
  const supportHref = `mailto:${SUPPORT_CONTACT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;

  const handleCopyEmail = () => {
    try {
      navigator.clipboard?.writeText(SUPPORT_CONTACT_EMAIL);
      setCopiedSupport(true);
      setTimeout(() => setCopiedSupport(false), 2500);
    } catch (e) {}
  };

  return (
    <div className="min-h-full flex-1 bg-[#fffaf0] zellige-pattern flex flex-col items-center justify-center px-4 py-8 text-[#001f29] font-['Be_Vietnam_Pro',sans-serif]">
      <div className="w-full max-w-[460px] space-y-5">
        {/* Top Brand Row */}
        <div className="flex flex-col items-center text-center">
          <img
            src="/assets/aistudio/logoapp_43698ae0.png"
            alt="Dada Kitchen Logo"
            className="w-20 h-20 rounded-2xl object-cover shadow-md shadow-[#2d1b00]/15 mb-3"
            referrerPolicy="no-referrer"
          />
          <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl text-[#e65100] tracking-tight">
            Dada Kitchen
          </span>
        </div>

        {/* Calm Verification Card - Identical for both PENDING and REJECTED partners */}
        <section className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-[#dec0b9]/50 space-y-5">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#fff4e5] border border-[#ffab69]/50 flex items-center justify-center text-[#e65100] shadow-2xs">
              <span className="material-symbols-outlined text-3xl">hourglass_top</span>
            </div>

            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${accentBg}`}>
              <span className="material-symbols-outlined text-sm">{roleIcon}</span>
              <span>{roleLabel}</span>
            </div>

            <h1 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl sm:text-2xl text-[#001f29] leading-snug">
              Compte en attente de vérification
            </h1>

            <p className="text-xs sm:text-sm text-[#57423d] leading-relaxed">
              Merci <span className="font-bold text-[#001f29]">{user.cuisineName || user.fullName || 'partenaire'}</span>. Votre dossier est actuellement en cours de vérification par notre équipe d'administration. Vous aurez automatiquement accès à votre espace dès que votre compte sera validé.
            </p>
          </div>

          {/* Account Summary Box */}
          <div className="bg-[#f8f3ee] rounded-2xl p-4 border border-[#dec0b9]/40 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#dec0b9]/30">
              <span className="text-[#8a716c] font-medium">Statut du dossier</span>
              <span className="inline-flex items-center gap-1.5 font-['Plus_Jakarta_Sans'] font-bold text-[#b45309] bg-[#fff4e5] px-2.5 py-0.5 rounded-full border border-[#ffab69]/50">
                <span className="w-1.5 h-1.5 rounded-full bg-[#e65100] animate-pulse"></span>
                En cours de vérification
              </span>
            </div>

            {user.email && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8a716c]">Compte Google</span>
                <span className="font-semibold text-[#001f29] truncate max-w-[230px]">{user.email}</span>
              </div>
            )}

            {user.phone && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8a716c]">Téléphone</span>
                <span className="font-semibold text-[#001f29] tabular-nums">{user.phone}</span>
              </div>
            )}

            {(user.role === 'dada' || user.role === 'traiteur') && user.cuisineName && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8a716c]">Enseigne</span>
                <span className="font-semibold text-[#001f29] truncate max-w-[220px]">{user.cuisineName}</span>
              </div>
            )}

            {isDriver && user.nationalId && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#8a716c]">CIN / Matricule</span>
                <span className="font-semibold text-[#001f29] font-mono">
                  {user.nationalId}{user.motorcycleRegistration ? ` • ${user.motorcycleRegistration}` : ''}
                </span>
              </div>
            )}
          </div>

          {/* Support Contact Section */}
          <div className="bg-[#f3faff] rounded-2xl p-4 border border-[#0284c7]/20 space-y-3">
            <div className="flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[#0284c7] text-lg shrink-0 mt-0.5">
                support_agent
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-['Plus_Jakarta_Sans'] font-bold text-xs text-[#001f29]">
                  Besoin d'aide ou d'un suivi de dossier ?
                </p>
                <p className="text-[11px] text-[#57423d] mt-0.5 leading-relaxed">
                  Notre équipe support est disponible pour répondre à vos questions concernant votre inscription.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <a
                id="btn-partner-contact-support"
                href={supportHref}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#006a60] hover:bg-[#004d46] text-white font-['Plus_Jakarta_Sans'] font-bold text-xs transition-all active:scale-[0.98] shadow-2xs"
              >
                <span className="material-symbols-outlined text-base">mail</span>
                <span>Contacter le support</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#dec0b9]/60 hover:border-[#006a60]/50 text-[#001f29] font-['Plus_Jakarta_Sans'] font-semibold text-xs transition-colors cursor-pointer"
                title={SUPPORT_CONTACT_EMAIL}
              >
                <span className="material-symbols-outlined text-sm text-[#006a60]">
                  {copiedSupport ? 'check' : 'content_copy'}
                </span>
                <span>{copiedSupport ? 'Email copié' : SUPPORT_CONTACT_EMAIL}</span>
              </button>
            </div>
          </div>

          {/* Logout Action */}
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              id="btn-pending-logout"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-[#ba1a1a] bg-[#fff4f2] border border-[#ffdad6] hover:bg-[#ffdad6]/60 active:scale-[0.98] transition-all font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">logout</span>
              <span>Se déconnecter</span>
            </button>
          </div>
        </section>

        <p className="text-center text-[11px] text-[#8a716c]">
          Dada Kitchen • Plateforme partenaire vérifiée à Casablanca
        </p>
      </div>
    </div>
  );
};

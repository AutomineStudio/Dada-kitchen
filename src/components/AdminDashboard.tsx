import React, { useEffect, useMemo, useState } from 'react';
import { AdminPartnerRecord, ApprovalStatus, User } from '../types';
import {
  subscribeToAllPartnersForAdmin,
  updatePartnerApprovalDecision
} from '../lib/firestoreService';

interface AdminDashboardProps {
  adminUser: User;
  onLogout: () => void;
}

type StatusTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';
type RoleFilter = 'ALL' | 'dada' | 'traiteur' | 'driver';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminUser,
  onLogout
}) => {
  const [partners, setPartners] = useState<AdminPartnerRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusTab, setStatusTab] = useState<StatusTab>('PENDING');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [processingKey, setProcessingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ src: string; name: string } | null>(null);
  const [showConsoleInfo, setShowConsoleInfo] = useState<boolean>(false);
  const [copiedCoordsKey, setCopiedCoordsKey] = useState<string | null>(null);

  const handleCopyCoords = (key: string, lat: number, lng: number) => {
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCoordsKey(key);
    setTimeout(() => {
      setCopiedCoordsKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  useEffect(() => {
    setLoading(true);
    setErrorMsg('');

    const unsub = subscribeToAllPartnersForAdmin(
      (list) => {
        setPartners(list);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const showToastMessage = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const counts = useMemo(() => {
    const pending = partners.filter((p) => p.approvalStatus === 'PENDING').length;
    const approved = partners.filter((p) => p.approvalStatus === 'APPROVED').length;
    const rejected = partners.filter((p) => p.approvalStatus === 'REJECTED').length;
    const dadas = partners.filter((p) => p.role === 'dada').length;
    const traiteurs = partners.filter((p) => p.role === 'traiteur').length;
    const drivers = partners.filter((p) => p.role === 'driver').length;

    return {
      total: partners.length,
      pending,
      approved,
      rejected,
      dadas,
      traiteurs,
      drivers
    };
  }, [partners]);

  const filteredPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return partners.filter((p) => {
      if (statusTab !== 'ALL' && p.approvalStatus !== statusTab) {
        return false;
      }
      if (roleFilter !== 'ALL' && p.role !== roleFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          p.fullName,
          p.cuisineName,
          p.specialty,
          p.email,
          p.phone,
          p.city,
          p.deliveryAddress,
          p.nationalId,
          p.motorcycleRegistration
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [partners, statusTab, roleFilter, searchQuery]);

  const handleDecision = async (
    partner: AdminPartnerRecord,
    decision: 'APPROVED' | 'REJECTED'
  ) => {
    setProcessingKey(partner.key);
    try {
      await updatePartnerApprovalDecision(partner, decision, adminUser.email);
      const label = partner.cuisineName || partner.fullName;
      if (decision === 'APPROVED') {
        showToastMessage('success', `${label} a été approuvé(e) et activé(e).`);
      } else {
        showToastMessage('success', `${label} a été désapprouvé(e).`);
      }
    } catch (err: any) {
      console.warn('Admin decision update failed:', err);
      showToastMessage(
        'error',
        err?.message || "Impossible d'enregistrer la décision dans Firestore."
      );
    } finally {
      setProcessingKey(null);
    }
  };

  const formatTimestamp = (value?: number | string) => {
    if (!value) return '—';
    const d = typeof value === 'number' ? new Date(value) : new Date(value);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleMeta = (role: AdminPartnerRecord['role']) => {
    if (role === 'dada') {
      return {
        label: 'Cuisinière Dada',
        icon: 'soup_kitchen',
        badgeClass: 'bg-[#fff4e5] text-[#a33d23] border-[#ffab69]/50'
      };
    }
    if (role === 'traiteur') {
      return {
        label: 'Traiteur',
        icon: 'dinner_dining',
        badgeClass: 'bg-[#fef3c7] text-[#b45309] border-[#f59e0b]/40'
      };
    }
    return {
      label: 'Livreur',
      icon: 'two_wheeler',
      badgeClass: 'bg-[#e6f4f1] text-[#006a60] border-[#006a60]/30'
    };
  };

  const getStatusMeta = (status: ApprovalStatus) => {
    if (status === 'APPROVED') {
      return {
        label: 'Approuvé',
        badgeClass: 'bg-[#e8f7ed] text-[#0d7d40] border-[#82d6a6]/60',
        dotClass: 'bg-[#16A34A]'
      };
    }
    if (status === 'REJECTED') {
      return {
        label: 'Désapprouvé',
        badgeClass: 'bg-[#ffdad2]/60 text-[#ba1a1a] border-[#ba1a1a]/30',
        dotClass: 'bg-[#DC2626]'
      };
    }
    return {
      label: 'En attente',
      badgeClass: 'bg-[#fff4e5] text-[#b45309] border-[#f59e0b]/40',
      dotClass: 'bg-[#D97706]'
    };
  };

  return (
    <div className="min-h-screen bg-[#fffaf0] text-[#001f29] font-['Be_Vietnam_Pro',sans-serif] flex flex-col">
      {/* Top Executive Admin Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#dec0b9]/50 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/logoapp_43698ae0.png"
              alt="Dada Kitchen"
              className="w-10 h-10 rounded-xl object-cover shadow-xs shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-['Plus_Jakarta_Sans'] font-extrabold text-base sm:text-lg text-[#2d1b00] tracking-tight truncate">
                  Dada Kitchen Admin
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2d1b00] text-[#fffaf0] font-['Plus_Jakarta_Sans'] text-[10px] font-bold uppercase tracking-wider shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]"></span>
                  Administration
                </span>
              </div>
              <p className="text-[11px] text-[#57423d] truncate">
                {adminUser.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowConsoleInfo((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#f8f3ee] hover:bg-[#ffeedb] text-[#57423d] border border-[#dec0b9]/50 text-xs font-['Plus_Jakarta_Sans'] font-semibold transition-colors cursor-pointer"
              title="Gestion des administrateurs"
            >
              <span className="material-symbols-outlined text-base text-[#e65100]">admin_panel_settings</span>
              <span className="hidden md:inline">Accès Admins</span>
            </button>

            <button
              type="button"
              id="btn-admin-logout"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fff4f2] hover:bg-[#ffdad6] text-[#ba1a1a] border border-[#ffdad6] text-xs font-['Plus_Jakarta_Sans'] font-bold transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-base">logout</span>
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Console Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        {/* Optional Info Drawer: Firebase Console Multi-Admin Note */}
        {showConsoleInfo && (
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dec0b9]/60 shadow-xs flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#fff4e5] text-[#e65100] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">verified_user</span>
              </div>
              <div className="space-y-1 text-xs text-[#57423d]">
                <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-sm text-[#2d1b00]">
                  Contrôle d'accès Administrateur (Firebase Console)
                </h2>
                <p className="leading-relaxed">
                  Le compte principal <span className="font-bold text-[#001f29]">admin.dadakitchen@gmail.com</span> dispose d'un accès administrateur permanent sur Web et Mobile. Pour ajouter d'autres administrateurs en toute sécurité, créez un document dans la collection Firestore <code className="px-1.5 py-0.5 rounded bg-[#f8f3ee] font-mono text-[11px] text-[#a33d23]">admins</code> avec leur adresse email en minuscules comme ID de document (ex: <code className="px-1.5 py-0.5 rounded bg-[#f8f3ee] font-mono text-[11px]">email@gmail.com</code>) et le champ <code className="px-1.5 py-0.5 rounded bg-[#f8f3ee] font-mono text-[11px]">active: true</code>.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowConsoleInfo(false)}
              className="p-1.5 rounded-lg text-[#8a716c] hover:text-[#001f29] hover:bg-[#f8f3ee] cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-2xl shadow-lg border flex items-center gap-2.5 text-xs font-['Plus_Jakarta_Sans'] font-bold ${
              toast.type === 'success'
                ? 'bg-[#006a60] text-white border-[#004d46]'
                : 'bg-[#ba1a1a] text-white border-[#93000a]'
            }`}
          >
            <span className="material-symbols-outlined text-lg">
              {toast.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{toast.text}</span>
          </div>
        )}

        {/* Title & Summary Header */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-['Plus_Jakarta_Sans'] font-bold uppercase tracking-wider text-[#e65100]">
              Validation des Partenaires
            </p>
            <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl sm:text-3xl text-[#2d1b00] tracking-tight mt-0.5">
              Approbation Dadas, Traiteurs & Livreurs
            </h2>
            <p className="text-xs sm:text-sm text-[#57423d] mt-1">
              Les clients accèdent librement à la plateforme. Tous les partenaires doivent être validés ici avant publication ou prise de course.
            </p>
          </div>
        </section>

        {/* 4-Card KPI Strip (tabular-nums) */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setStatusTab('PENDING')}
            className={`text-left bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
              statusTab === 'PENDING'
                ? 'border-[#e65100] ring-2 ring-[#e65100]/15'
                : 'border-[#dec0b9]/50 hover:border-[#e65100]/50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#57423d]">En attente</span>
              <span className="w-8 h-8 rounded-xl bg-[#fff4e5] text-[#d97706] flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">pending_actions</span>
              </span>
            </div>
            <p className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl sm:text-3xl text-[#2d1b00] tabular-nums">
              {counts.pending}
            </p>
            <p className="text-[11px] text-[#8a716c] mt-0.5">À vérifier</p>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab('APPROVED')}
            className={`text-left bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
              statusTab === 'APPROVED'
                ? 'border-[#006a60] ring-2 ring-[#006a60]/15'
                : 'border-[#dec0b9]/50 hover:border-[#006a60]/50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#57423d]">Approuvés</span>
              <span className="w-8 h-8 rounded-xl bg-[#e8f7ed] text-[#16A34A] flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">verified</span>
              </span>
            </div>
            <p className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl sm:text-3xl text-[#006a60] tabular-nums">
              {counts.approved}
            </p>
            <p className="text-[11px] text-[#8a716c] mt-0.5">Partenaires actifs</p>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab('REJECTED')}
            className={`text-left bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
              statusTab === 'REJECTED'
                ? 'border-[#ba1a1a] ring-2 ring-[#ba1a1a]/15'
                : 'border-[#dec0b9]/50 hover:border-[#ba1a1a]/50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#57423d]">Désapprouvés</span>
              <span className="w-8 h-8 rounded-xl bg-[#ffdad2]/60 text-[#DC2626] flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">block</span>
              </span>
            </div>
            <p className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl sm:text-3xl text-[#ba1a1a] tabular-nums">
              {counts.rejected}
            </p>
            <p className="text-[11px] text-[#8a716c] mt-0.5">Accès bloqués</p>
          </button>

          <button
            type="button"
            onClick={() => setStatusTab('ALL')}
            className={`text-left bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
              statusTab === 'ALL'
                ? 'border-[#2d1b00] ring-2 ring-[#2d1b00]/10'
                : 'border-[#dec0b9]/50 hover:border-[#2d1b00]/40'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#57423d]">Total Partenaires</span>
              <span className="w-8 h-8 rounded-xl bg-[#f8f3ee] text-[#2d1b00] flex items-center justify-center">
                <span className="material-symbols-outlined text-lg">groups</span>
              </span>
            </div>
            <p className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl sm:text-3xl text-[#2d1b00] tabular-nums">
              {counts.total}
            </p>
            <p className="text-[11px] text-[#8a716c] mt-0.5 tabular-nums">
              {counts.dadas} Dadas • {counts.traiteurs} Traiteurs • {counts.drivers} Livreurs
            </p>
          </button>
        </section>

        {/* Filter Controls: Status Tabs + Role Filter + Search */}
        <section className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#dec0b9]/50 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Status Segmented Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[#f8f3ee] p-1 rounded-xl border border-[#dec0b9]/30 self-start">
              {(
                [
                  { id: 'PENDING', label: 'À vérifier', count: counts.pending },
                  { id: 'APPROVED', label: 'Approuvés', count: counts.approved },
                  { id: 'REJECTED', label: 'Désapprouvés', count: counts.rejected },
                  { id: 'ALL', label: 'Tous', count: counts.total }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  id={`admin-status-tab-${tab.id.toLowerCase()}`}
                  onClick={() => setStatusTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-['Plus_Jakarta_Sans'] font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    statusTab === tab.id
                      ? 'bg-[#2d1b00] text-white shadow-2xs'
                      : 'text-[#57423d] hover:text-[#2d1b00] hover:bg-white/70'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                      statusTab === tab.id ? 'bg-white/20 text-white' : 'bg-[#dec0b9]/30 text-[#57423d]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative flex-1 lg:max-w-sm">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#a33d23] text-lg">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher nom, enseigne, email, téléphone, CIN..."
                className="w-full bg-[#f8f3ee] border border-[#dec0b9]/50 rounded-xl pl-10 pr-8 py-2 text-xs sm:text-sm outline-none focus:bg-white focus:border-[#e65100] transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a716c] hover:text-[#001f29] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>
          </div>

          {/* Role Filter Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#dec0b9]/25">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a716c] mr-1">
              Catégorie :
            </span>
            {(
              [
                { id: 'ALL', label: 'Tous les partenaires', icon: 'apps' },
                { id: 'dada', label: 'Cuisinières Dada', icon: 'soup_kitchen' },
                { id: 'traiteur', label: 'Traiteurs', icon: 'dinner_dining' },
                { id: 'driver', label: 'Livreurs', icon: 'two_wheeler' }
              ] as const
            ).map((rf) => (
              <button
                key={rf.id}
                type="button"
                id={`admin-role-filter-${rf.id}`}
                onClick={() => setRoleFilter(rf.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Plus_Jakarta_Sans'] font-semibold border transition-colors cursor-pointer ${
                  roleFilter === rf.id
                    ? 'bg-[#e65100] text-white border-[#e65100]'
                    : 'bg-white text-[#57423d] border-[#dec0b9]/50 hover:border-[#e65100]/50'
                }`}
              >
                <span className="material-symbols-outlined text-sm">{rf.icon}</span>
                <span>{rf.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Error Banner */}
        {errorMsg && (
          <div className="bg-[#fff4f2] border border-[#ffdad6] rounded-2xl p-4 text-xs text-[#ba1a1a] flex items-center gap-2.5">
            <span className="material-symbols-outlined text-lg">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Partner List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl p-5 border border-[#dec0b9]/40 animate-pulse space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#f8f3ee]"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-[#f8f3ee] rounded w-1/2"></div>
                    <div className="h-3 bg-[#f8f3ee] rounded w-1/3"></div>
                  </div>
                </div>
                <div className="h-16 bg-[#f8f3ee] rounded-xl"></div>
                <div className="flex gap-2">
                  <div className="h-10 bg-[#f8f3ee] rounded-xl flex-1"></div>
                  <div className="h-10 bg-[#f8f3ee] rounded-xl flex-1"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-dashed border-[#dec0b9]">
            <div className="w-14 h-14 rounded-2xl bg-[#f8f3ee] text-[#8a716c] flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-3xl">inventory_2</span>
            </div>
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg text-[#2d1b00]">
              Aucun dossier partenaire dans cette vue
            </h3>
            <p className="text-xs sm:text-sm text-[#57423d] max-w-md mx-auto mt-1">
              {statusTab === 'PENDING'
                ? 'Toutes les demandes partenaires ont déjà été traitées pour ce filtre.'
                : 'Modifiez vos filtres ou votre recherche pour consulter les autres dossiers partenaires.'}
            </p>
            {(statusTab !== 'ALL' || roleFilter !== 'ALL' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusTab('ALL');
                  setRoleFilter('ALL');
                  setSearchQuery('');
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2d1b00] text-white text-xs font-['Plus_Jakarta_Sans'] font-bold hover:opacity-90 cursor-pointer"
              >
                <span>Afficher tous les partenaires</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPartners.map((partner) => {
              const roleMeta = getRoleMeta(partner.role);
              const statusMeta = getStatusMeta(partner.approvalStatus);
              const isBusy = processingKey === partner.key;
              const displayTitle = partner.cuisineName || partner.fullName || 'Partenaire';
              const cleanPhoneForWa = (partner.phone || '').replace(/\D/g, '').replace(/^0/, '212');

              return (
                <article
                  key={partner.key}
                  id={`admin-partner-card-${partner.key}`}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-[#dec0b9]/60 flex flex-col justify-between gap-4 transition-colors hover:border-[#e65100]/45"
                >
                  <div className="space-y-3.5">
                    {/* Top Row: Avatar + Name + Badges */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            partner.avatar &&
                            setPreviewPhoto({ src: partner.avatar, name: displayTitle })
                          }
                          disabled={!partner.avatar}
                          className={`w-14 h-14 rounded-2xl overflow-hidden border border-[#dec0b9]/60 bg-[#f8f3ee] shrink-0 flex items-center justify-center ${
                            partner.avatar ? 'cursor-zoom-in hover:opacity-90' : 'cursor-default'
                          }`}
                          title={partner.avatar ? 'Agrandir la photo' : 'Aucune photo'}
                        >
                          {partner.avatar ? (
                            <img
                              src={partner.avatar}
                              alt={displayTitle}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="material-symbols-outlined text-2xl text-[#8a716c]">
                              {roleMeta.icon}
                            </span>
                          )}
                        </button>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${roleMeta.badgeClass}`}
                            >
                              <span className="material-symbols-outlined text-[13px]">
                                {roleMeta.icon}
                              </span>
                              <span>{roleMeta.label}</span>
                            </span>

                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold border ${statusMeta.badgeClass}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}></span>
                              <span>{statusMeta.label}</span>
                            </span>
                          </div>

                          <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base sm:text-lg text-[#001f29] truncate">
                            {displayTitle}
                          </h3>

                          {partner.cuisineName && partner.fullName && partner.cuisineName !== partner.fullName && (
                            <p className="text-xs text-[#57423d] truncate">
                              Responsable : <span className="font-semibold">{partner.fullName}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Verification Details Grid */}
                    <div className="bg-[#f8f3ee]/80 rounded-xl p-3.5 border border-[#dec0b9]/35 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[#8a716c] flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-sm text-[#e65100]">mail</span>
                          Email Google
                        </span>
                        <span className="font-semibold text-[#001f29] truncate max-w-[230px]">
                          {partner.email || 'Non renseigné'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[#8a716c] flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-sm text-[#006a60]">call</span>
                          Téléphone
                        </span>
                        {partner.phone ? (
                          <div className="flex items-center gap-2">
                            <a
                              href={`tel:${partner.phone.replace(/\s+/g, '')}`}
                              className="font-bold text-[#006a60] hover:underline tabular-nums"
                            >
                              {partner.phone}
                            </a>
                            {cleanPhoneForWa.length >= 9 && (
                              <a
                                href={`https://wa.me/${cleanPhoneForWa}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-0.5 rounded-md bg-[#25D366]/15 text-[#128C7E] font-bold text-[10px] hover:bg-[#25D366]/25"
                              >
                                WhatsApp
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#8a716c]">Non renseigné</span>
                        )}
                      </div>

                      {partner.deliveryAddress && (
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-[#8a716c] flex items-center gap-1.5 shrink-0">
                            <span className="material-symbols-outlined text-sm text-[#a33d23]">location_on</span>
                            Adresse
                          </span>
                          <span className="font-medium text-[#001f29] text-right max-w-[240px]">
                            {partner.deliveryAddress}
                          </span>
                        </div>
                      )}

                      {typeof partner.lat === 'number' && typeof partner.lng === 'number' ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[#8a716c] flex items-center gap-1.5 shrink-0">
                            <span className="material-symbols-outlined text-sm text-[#006a60]">my_location</span>
                            Coordonnées GPS
                          </span>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyCoords(partner.key, partner.lat!, partner.lng!)}
                              title="Copier les coordonnées"
                              className="px-2 py-0.5 rounded-md bg-white border border-[#dec0b9]/60 hover:border-[#006a60] text-[#001f29] font-mono text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer tabular-nums"
                            >
                              <span>
                                {partner.lat.toFixed(6)}, {partner.lng.toFixed(6)}
                              </span>
                              <span className="material-symbols-outlined text-[13px] text-[#006a60]">
                                {copiedCoordsKey === partner.key ? 'check' : 'content_copy'}
                              </span>
                            </button>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${partner.lat},${partner.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-0.5 rounded-md bg-[#006a60]/12 hover:bg-[#006a60]/20 text-[#006a60] font-bold text-[10px] inline-flex items-center gap-1 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[13px]">map</span>
                              <span>Google Maps</span>
                            </a>
                          </div>
                        </div>
                      ) : partner.deliveryAddress && (partner.role === 'dada' || partner.role === 'traiteur') ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[#8a716c] flex items-center gap-1.5 shrink-0">
                            <span className="material-symbols-outlined text-sm text-[#8a716c]">my_location</span>
                            Coordonnées GPS
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-[#8a716c] italic">Non épinglé</span>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(partner.deliveryAddress)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-0.5 rounded-md bg-[#f0eae4] hover:bg-[#e7ded6] text-[#57423d] font-semibold text-[10px] inline-flex items-center gap-1 transition-colors"
                            >
                              <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                              <span>Rechercher</span>
                            </a>
                          </div>
                        </div>
                      ) : null}

                      {(partner.role === 'dada' || partner.role === 'traiteur') && (
                        <>
                          {partner.specialty && (
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <span className="text-[#8a716c] flex items-center gap-1.5 shrink-0">
                                <span className="material-symbols-outlined text-sm text-[#e65100]">restaurant</span>
                                Spécialité
                              </span>
                              <span className="font-semibold text-[#8e4e14] text-right max-w-[240px]">
                                {partner.specialty}
                              </span>
                            </div>
                          )}
                          {partner.experienceYears !== undefined && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#8a716c] flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-sm text-[#a33d23]">history_edu</span>
                                Expérience
                              </span>
                              <span className="font-semibold text-[#001f29] tabular-nums">
                                {partner.experienceYears} ans
                              </span>
                            </div>
                          )}
                          {partner.bio && (
                            <p className="text-[11px] text-[#57423d] pt-1.5 border-t border-[#dec0b9]/30 leading-relaxed line-clamp-3">
                              {partner.bio}
                            </p>
                          )}
                        </>
                      )}

                      {partner.role === 'driver' && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#8a716c] flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-sm text-[#006a60]">badge</span>
                              Numéro CIN
                            </span>
                            <span className="font-mono font-bold text-[#001f29]">
                              {partner.nationalId || 'Non renseigné'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#8a716c] flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-sm text-[#e65100]">two_wheeler</span>
                              Matricule moto
                            </span>
                            <span className="font-mono font-bold text-[#e65100]">
                              {partner.motorcycleRegistration || 'Non renseigné'}
                            </span>
                          </div>
                        </>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#dec0b9]/30 text-[11px] text-[#8a716c]">
                        <span>Inscrit / mis à jour</span>
                        <span className="tabular-nums">
                          {formatTimestamp(partner.createdAt || partner.updatedAt)}
                        </span>
                      </div>

                      {partner.reviewedAt && (
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#8a716c]">
                          <span>Dernière décision</span>
                          <span className="tabular-nums">
                            {formatTimestamp(partner.reviewedAt)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      id={`btn-admin-disapprove-${partner.key}`}
                      disabled={isBusy || partner.approvalStatus === 'REJECTED'}
                      onClick={() => handleDecision(partner, 'REJECTED')}
                      className={`flex-1 py-2.5 px-3 rounded-xl font-['Plus_Jakarta_Sans'] font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${
                        partner.approvalStatus === 'REJECTED'
                          ? 'bg-[#f4efe9] text-[#9e8b85] border-[#dec0b9]/40 cursor-not-allowed opacity-60'
                          : 'bg-[#fff4f2] hover:bg-[#ffdad6] text-[#ba1a1a] border-[#ffdad6] cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      {isBusy ? (
                        <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined text-base">close</span>
                      )}
                      <span>
                        {partner.approvalStatus === 'REJECTED' ? 'Désapprouvé' : 'Désapprouver'}
                      </span>
                    </button>

                    <button
                      type="button"
                      id={`btn-admin-approve-${partner.key}`}
                      disabled={isBusy || partner.approvalStatus === 'APPROVED'}
                      onClick={() => handleDecision(partner, 'APPROVED')}
                      className={`flex-1 py-2.5 px-3 rounded-xl font-['Plus_Jakarta_Sans'] font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                        partner.approvalStatus === 'APPROVED'
                          ? 'bg-[#e8f7ed] text-[#0d7d40] border border-[#82d6a6]/60 cursor-not-allowed opacity-75'
                          : 'bg-[#006a60] hover:bg-[#004d46] text-white shadow-xs cursor-pointer active:scale-[0.98]'
                      }`}
                    >
                      {isBusy ? (
                        <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                      ) : (
                        <span className="material-symbols-outlined text-base">check_circle</span>
                      )}
                      <span>
                        {partner.approvalStatus === 'APPROVED' ? 'Approuvé' : 'Approuver'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Photo Inspection Lightbox */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl p-4 max-w-md w-full space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-['Plus_Jakarta_Sans'] font-bold text-sm text-[#001f29] truncate">
                {previewPhoto.name}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1.5 rounded-full hover:bg-[#f8f3ee] text-[#57423d] cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden bg-[#f8f3ee] max-h-[65vh] flex items-center justify-center">
              <img
                src={previewPhoto.src}
                alt={previewPhoto.name}
                className="w-full h-full object-contain max-h-[65vh]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

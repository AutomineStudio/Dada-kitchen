import React, { useState } from 'react';
import { Order, CartItem, User, Dada } from '../types';

interface OrdersTabProps {
  orders: Order[];
  user?: User;
  dadas?: Dada[];
  traiteurs?: Dada[];
  onOpenRatingModal: (order: Order) => void;
  onReorder: (order: Order) => void;
  onValidateOrder?: (orderId: string) => void;
  onDeleteOrder?: (orderId: string) => void;
  onAcceptOrder?: (orderId: string) => void;
  onRefuseOrder?: (orderId: string) => void;
  onDeliverOrder?: (orderId: string) => void;
  onSelectOtherDada?: () => void;
  onSelectOtherTraiteur?: () => void;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  user,
  dadas,
  traiteurs,
  onOpenRatingModal,
  onReorder,
  onValidateOrder,
  onDeleteOrder,
  onAcceptOrder,
  onRefuseOrder,
  onDeliverOrder,
  onSelectOtherDada,
  onSelectOtherTraiteur
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null);

  const isDada = user?.role === 'dada';
  const isTraiteur = user?.role === 'traiteur';
  const isDriver = user?.role === 'driver';
  const isProfessional = isDada || isTraiteur;

  // Helper to identify initial mock orders
  const isMockOrder = (o: Order): boolean => {
    return ['ORD-8942', 'ORD-7210', 'ORD-5100', 'ORD-4820'].includes(o.id);
  };

  // Helper to determine if an order belongs to Traiteur vs Dada
  const isOrderTraiteur = (o: Order): boolean => {
    if (o.type === 'traiteur') return true;
    if (o.type === 'dada') return false;
    if (o.dadaId && o.dadaId.startsWith('traiteur')) return true;
    if (o.dadaId && o.dadaId.startsWith('dada')) return false;
    if (o.dadaName && /traiteur/i.test(o.dadaName)) return true;
    return o.items.some(
      (i) =>
        (i.menuItem.dadaId && i.menuItem.dadaId.startsWith('traiteur')) ||
        (i.dadaName && /traiteur/i.test(i.dadaName))
    );
  };

  // Normalization for matching
  const normalizePhone = (p: string) => (p || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
  const userKitchenId = user?.dadaId || ((isDada ? 'dada-' : 'traiteur-') + (normalizePhone(user?.phone || '') || 'custom'));

  // Helper to retrieve Dada's address and phone number
  const getDadaDetails = (order: Order) => {
    // 1. Direct properties on the order
    if (order.dadaAddress && order.dadaPhone) {
      return { address: order.dadaAddress, phone: order.dadaPhone };
    }

    // 2. Lookup in passed dadas / traiteurs
    const allKitchens = [...(dadas || []), ...(traiteurs || [])];
    const found = allKitchens.find(
      (k) =>
        (order.dadaId && k.id === order.dadaId) ||
        (order.dadaName && k.name.toLowerCase() === order.dadaName.toLowerCase())
    );
    if (found) {
      return {
        address: order.dadaAddress || found.location || 'Maarif, Casablanca',
        phone: order.dadaPhone || found.phone || '06 61 00 00 01'
      };
    }

    // 3. Fallback map based on ID
    const fallbackMap: Record<string, { address: string; phone: string }> = {
      'dada-1': { address: '18 Rue Jean Jaurès, Quartier Maarif, Casablanca', phone: '06 61 00 00 01' },
      'dada-2': { address: '45 Rue Moussa Ibn Noussair, Quartier Gauthier, Casablanca', phone: '06 61 00 00 02' },
      'dada-3': { address: '12 Boulevard Al Qods, Sidi Maarouf, Casablanca', phone: '06 61 00 00 03' },
      'dada-4': { address: '8 Rue des Papillons, Quartier Californie, Casablanca', phone: '06 61 00 00 04' },
      'traiteur-1': { address: '24 Boulevard Massira Al Khadra, Maarif, Casablanca', phone: '06 61 00 00 11' },
      'traiteur-2': { address: '45 Rue Moussa Ibn Noussair, Gauthier, Casablanca', phone: '06 61 00 00 12' },
      'traiteur-3': { address: '12 Boulevard Al Qods, Sidi Maarouf, Casablanca', phone: '06 61 00 00 13' },
      'traiteur-4': { address: '8 Rue des Papillons, Californie, Casablanca', phone: '06 61 00 00 14' }
    };

    if (order.dadaId && fallbackMap[order.dadaId]) {
      return {
        address: order.dadaAddress || fallbackMap[order.dadaId].address,
        phone: order.dadaPhone || fallbackMap[order.dadaId].phone
      };
    }

    // 4. Fallback based on name keywords
    const nameLower = (order.dadaName || '').toLowerCase();
    if (nameLower.includes('malika')) {
      return { address: order.dadaAddress || '18 Rue Jean Jaurès, Quartier Maarif, Casablanca', phone: order.dadaPhone || '06 61 00 00 01' };
    }
    if (nameLower.includes('fatima')) {
      return { address: order.dadaAddress || '45 Rue Moussa Ibn Noussair, Quartier Gauthier, Casablanca', phone: order.dadaPhone || '06 61 00 00 02' };
    }
    if (nameLower.includes('rachida')) {
      return { address: order.dadaAddress || '12 Boulevard Al Qods, Sidi Maarouf, Casablanca', phone: order.dadaPhone || '06 61 00 00 03' };
    }
    if (nameLower.includes('amina')) {
      return { address: order.dadaAddress || '8 Rue des Papillons, Quartier Californie, Casablanca', phone: order.dadaPhone || '06 61 00 00 04' };
    }

    return {
      address: order.dadaAddress || 'Atelier Dada, Maarif, Casablanca',
      phone: order.dadaPhone || '06 61 00 00 01'
    };
  };

  const matchesKitchen = (o: Order) => {
    return (
      o.dadaName === user?.cuisineName ||
      o.dadaName === user?.fullName ||
      (user?.dadaId && (o.dadaName === user.dadaId || o.dadaId === user.dadaId || o.items.some((i) => i.menuItem.dadaId === user.dadaId))) ||
      o.items.some(
        (i) =>
          i.dadaName === user?.cuisineName ||
          i.dadaName === user?.fullName ||
          i.menuItem.dadaId === userKitchenId ||
          i.menuItem.dadaId === user?.phone ||
          (user?.dadaId && i.menuItem.dadaId === user.dadaId)
      )
    );
  };

  // Strictly separate orders by profile
  let displayOrders: Order[] = [];

  if (isDada) {
    // STRICTLY DADA ORDERS ONLY - never show Traiteur orders
    const pool = orders.filter((o) => !isOrderTraiteur(o));
    const myOrders = pool.filter((o) => matchesKitchen(o));
    displayOrders = myOrders.length > 0 ? myOrders : (user?.cuisineName ? [] : pool);
  } else if (isTraiteur) {
    // STRICTLY TRAITEUR ORDERS ONLY - never show Dada orders
    const pool = orders.filter((o) => isOrderTraiteur(o));
    const myOrders = pool.filter((o) => matchesKitchen(o));
    displayOrders = myOrders.length > 0 ? myOrders : (user?.cuisineName ? [] : pool);
  } else if (isDriver) {
    // DRIVER: Strictly Dada orders to be delivered, completely excluding mock/sample orders
    displayOrders = orders.filter((o) => !isOrderTraiteur(o) && !isMockOrder(o));
  } else {
    // CLIENT PROFILE: Isolate orders so each user strictly sees their own orders
    const userPhoneNorm = normalizePhone(user?.phone || '');
    const userNameNorm = (user?.fullName || '').toLowerCase().trim();
    const userIdNorm = user?.id || '';

    displayOrders = orders.filter((o) => {
      // 1. Direct ID / User match
      if (userIdNorm && o.userId === userIdNorm) {
        return true;
      }
      // 2. Phone match
      if (userPhoneNorm) {
        if (o.userId && normalizePhone(o.userId) === userPhoneNorm) return true;
        if (o.customerPhone && normalizePhone(o.customerPhone) === userPhoneNorm) return true;
      }
      // 3. Name match
      if (userNameNorm && o.customerName && o.customerName.toLowerCase().trim() === userNameNorm) {
        return true;
      }
      // 4. Default client created orders
      if (o.userId === 'client-default') {
        return true;
      }
      // 5. Demo client Sidi Ahmed fallback
      if (userPhoneNorm === '661234567' || !userPhoneNorm || userNameNorm === 'sidi ahmed' || !userNameNorm) {
        if (!o.userId || o.customerName === 'Sidi Ahmed' || o.userId === 'client-default') {
          return true;
        }
      }
      return false;
    });
  }

  // Helper to extract a numeric timestamp for accurate chronological sorting
  const getOrderTimestamp = (o: Order): number => {
    if (typeof o.createdAt === 'number' && !isNaN(o.createdAt)) {
      return o.createdAt;
    }
    if (o.date) {
      if (o.date === "Aujourd'hui") {
        const numId = parseInt(o.id.replace(/\D/g, ''), 10) || 0;
        return Date.now() - (10000000 - (numId % 10000000));
      }
      if (o.date === 'Hier') {
        return Date.now() - 86400000;
      }
      const parsed = Date.parse(o.date);
      if (!isNaN(parsed)) {
        return parsed;
      }
    }
    const numFallback = parseInt(o.id.replace(/\D/g, ''), 10);
    return !isNaN(numFallback) ? numFallback : 0;
  };

  // Helper to format exact date when order was made along with its delivery slot (without the terms 'Créneau', 'Aujourd\'hui', or time hh:mm)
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

  const cleanSlot = (slot?: string) => {
    if (!slot) return '';
    return slot
      .replace(/aujourd'?hui\s*(à|,)?\s*/gi, '')
      .replace(/hier\s*(à|,)?\s*/gi, '')
      .replace(/créneau\s*:?\s*/gi, '')
      .replace(/creneau\s*:?\s*/gi, '')
      .replace(/^à\s*/i, '')
      .trim();
  };

  const getOrderDateAndSlot = (order: Order) => {
    let exactDateStr = '';
    if (order.createdAt && !isNaN(Number(order.createdAt))) {
      const d = new Date(Number(order.createdAt));
      exactDateStr = d.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } else if (order.date && !order.date.toLowerCase().includes("aujourd'hui") && order.date !== 'Hier') {
      exactDateStr = cleanDate(order.date);
    } else {
      const now = new Date();
      exactDateStr = now.toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }

    const cleanedOrderSlot = cleanSlot(order.deliverySlot);
    const cleanedItemSlot = cleanSlot(order.items?.[0]?.deliverySlot);
    const finalSlot = cleanedOrderSlot || cleanedItemSlot || '12h - 13h';

    return {
      exactDate: exactDateStr,
      creneau: finalSlot
    };
  };

  const rawActiveOrders = displayOrders.filter((o) => {
    if (o.isArchived || o.status === 'CANCELLED' || o.status === 'DELIVERED') {
      return false;
    }
    if (isDriver) {
      return Boolean(o.isAccepted) && !o.isRejected && !isMockOrder(o);
    }
    if (o.status === 'CONFIRMED' && !o.isRejected) {
      return true;
    }
    // If rejected but not yet archived, only show in active if no other active confirmed order was placed
    if (o.status === 'CONFIRMED' && o.isRejected) {
      const hasOtherActiveOrder = displayOrders.some(
        (other) => other.id !== o.id && other.status === 'CONFIRMED' && !other.isRejected && !other.isArchived
      );
      return !hasOtherActiveOrder;
    }
    return false;
  });

  // Split active orders: "En attente" pinned at top, validated orders follow chronologically
  const isOrderPending = (o: Order) => {
    if (isProfessional) {
      return !o.isAccepted && !o.isRejected;
    }
    if (isDriver) {
      return true;
    }
    return !o.isValidated && !o.isRejected;
  };

  const pendingActiveOrders = rawActiveOrders
    .filter((o) => isOrderPending(o))
    .sort((a, b) => getOrderTimestamp(b) - getOrderTimestamp(a));

  const validatedActiveOrders = rawActiveOrders
    .filter((o) => !isOrderPending(o))
    .sort((a, b) => getOrderTimestamp(b) - getOrderTimestamp(a));

  const activeOrders = [...pendingActiveOrders, ...validatedActiveOrders];

  const historyOrders = displayOrders
    .filter((o) => {
      if (isDriver) {
        // Driver only sees deliveries completed by THIS specific driver
        const driverIdNorm = user?.id || '';
        const driverPhoneNorm = normalizePhone(user?.phone || '');
        const orderDriverId = o.driverId || o.deliveredByDriverId || '';
        const orderDriverPhone = normalizePhone(o.driverPhone || '');

        const isMyDelivery =
          Boolean(driverIdNorm && orderDriverId && orderDriverId === driverIdNorm) ||
          Boolean(driverPhoneNorm && orderDriverPhone && orderDriverPhone === driverPhoneNorm) ||
          Boolean(driverIdNorm && o.deliveredByDriverId && o.deliveredByDriverId === driverIdNorm);

        return o.status === 'DELIVERED' && isMyDelivery && !isMockOrder(o);
      }
      if (o.status === 'DELIVERED' || o.status === 'CANCELLED' || o.isArchived || o.isRejected) {
        return true;
      }
      return false;
    })
    .sort((a, b) => getOrderTimestamp(b) - getOrderTimestamp(a));

  return (
    <div className="pb-24 pt-3 sm:pt-4 px-3 sm:px-4 md:px-8 max-w-4xl mx-auto zellige-pattern">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl sm:text-2xl md:text-3xl text-[#e76f51] tracking-tight">
              {isDriver
                ? 'Commandes à Livrer (Dadas)'
                : isTraiteur
                ? 'Commandes Traiteur'
                : isDada
                ? 'Commandes Dada'
                : 'Mes Commandes'}
            </h2>
            {isDriver ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#e6f4f1] text-[#006a60] border border-[#006a60]/30 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs sm:text-sm">sports_motorsports</span>
                <span>Espace Livreur</span>
              </span>
            ) : isProfessional ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] sm:text-xs font-bold bg-[#fff4e5] text-[#e65100] border border-[#ffab69]/50 flex items-center gap-1">
                <span className="material-symbols-outlined text-xs sm:text-sm">
                  {isTraiteur ? 'dinner_dining' : 'soup_kitchen'}
                </span>
                <span>{isTraiteur ? 'Espace Traiteur' : 'Espace Dada'}</span>
              </span>
            ) : null}
          </div>

          {isDriver && (activeOrders.length > 0 || historyOrders.length > 0) && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Voulez-vous réinitialiser et supprimer toutes les commandes du profil livreur ?')) {
                  [...activeOrders, ...historyOrders].forEach((o) => {
                    if (onDeleteOrder) onDeleteOrder(o.id);
                  });
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#fff4f2] text-[#ba1a1a] border border-[#ffdad6] rounded-xl text-xs font-bold font-['Plus_Jakarta_Sans'] hover:bg-[#ffdad6] transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              <span className="material-symbols-outlined text-base">delete_sweep</span>
              <span>Supprimer toutes les commandes livreur</span>
            </button>
          )}
        </div>
        <p className="font-['Be_Vietnam_Pro'] text-xs sm:text-sm text-[#57423d] leading-relaxed">
          {isDriver
            ? 'Récupérez les repas fraîchement préparés chez les Dadas et livrez-les aux clients.'
            : isTraiteur
            ? 'Gérez et acceptez en direct les commandes de réceptions, buffets et grands événements.'
            : isDada
            ? 'Gérez et acceptez en direct les commandes de repas quotidiens de vos clients.'
            : 'Suivez vos repas préparés par nos Dadas et vos réceptions Traiteur.'}
        </p>
      </div>


      {/* Tabs Header */}
      <div className="flex border-b border-[#dec0b9] mb-4 sm:mb-6">
        <button
          onClick={() => setActiveTab('active')}
          className={`flex-1 py-2.5 sm:py-3 text-center font-['Be_Vietnam_Pro'] text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'active'
              ? 'border-b-2 sm:border-b-3 border-[#e76f51] text-[#e76f51]'
              : 'text-[#57423d] hover:text-[#001f29]'
          }`}
        >
          {isDriver ? 'À Livrer' : isProfessional ? 'À Traiter' : 'En cours'} ({activeOrders.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2.5 sm:py-3 text-center font-['Be_Vietnam_Pro'] text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'border-b-2 sm:border-b-3 border-[#e76f51] text-[#e76f51]'
              : 'text-[#57423d] hover:text-[#001f29]'
          }`}
        >
          {isDriver ? 'Livrées' : 'Historique'} ({historyOrders.length})
        </button>
      </div>

      {/* Active Orders Content */}
      {activeTab === 'active' && (
        <div className="space-y-4 sm:space-y-6">
          {activeOrders.length > 0 ? (
            activeOrders.map((order) => {
              const isValidated = Boolean(order.isValidated);
              const isAccepted = Boolean(order.isAccepted);
              const isRejected = Boolean(order.isRejected);
              const isTraiteurOrderType = isOrderTraiteur(order);

              /* ========================================================= */
              /* DRIVER ORDER CARD VIEW                                    */
              /* ========================================================= */
              if (isDriver) {
                const orderMeta = getOrderDateAndSlot(order);
                const dadaInfo = getDadaDetails(order);
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl overflow-hidden shadow-sm border border-[#dec0b9]/50 hover:shadow-md transition-all p-3.5 sm:p-5 md:p-6"
                  >
                    {/* Top Order Badge & ID */}
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-3 pb-2.5 border-b border-[#dec0b9]/30">
                      <div>
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#006a60] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">sports_motorsports</span>
                            À Récupérer & Livrer
                          </span>
                          <span className="text-[11px] sm:text-xs font-bold text-[#8a716c] font-['Plus_Jakarta_Sans']">
                            #{order.id}
                          </span>
                        </div>
                        {/* Date & Slot under status without mentioning "créneau" and "aujourd'hui" */}
                        <div className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs font-semibold text-[#e76f51] mt-1 flex items-center gap-1.5">
                          <span>{orderMeta.exactDate}</span>
                          <span>•</span>
                          <span>{orderMeta.creneau}</span>
                        </div>
                      </div>
                    </div>

                    {/* Step 1: Dada Kitchen Pickup Info */}
                    <div className="mb-2.5 sm:mb-3.5 p-3 rounded-xl bg-[#fffaf5] border border-[#ffab69]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-start gap-2.5 sm:gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-[#ffab69] shrink-0 mt-0.5">
                          <img
                            src={order.dadaAvatar}
                            alt={order.dadaName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-[9.5px] sm:text-[10px] uppercase font-bold text-[#a33d23] tracking-wider block">
                            1. RÉCUPÉRER CHEZ LA DADA
                          </span>
                          <h4 className="font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm text-[#001f29] truncate">
                            {order.dadaName}
                          </h4>
                          <p className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs font-semibold text-[#001f29] mt-0.5 flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs sm:text-sm text-[#e65100]">location_on</span>
                            <span>{dadaInfo.address}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-center">
                        {dadaInfo.phone && (
                          <a
                            href={`tel:${dadaInfo.phone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-[#ffab69] text-[#a33d23] rounded-xl text-xs font-bold font-['Plus_Jakarta_Sans'] hover:bg-[#fff4e5] transition-colors shadow-2xs"
                          >
                            <span className="material-symbols-outlined text-sm text-emerald-600">call</span>
                            <span>Appeler ({dadaInfo.phone})</span>
                          </a>
                        )}

                        {dadaInfo.address && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              dadaInfo.address.includes('Casablanca') ? dadaInfo.address : `${dadaInfo.address}, Casablanca`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#e76f51] text-white rounded-xl text-xs font-bold font-['Plus_Jakarta_Sans'] hover:bg-[#a33d23] transition-colors shadow-2xs"
                            title="Ouvrir l'itinéraire Google Maps"
                          >
                            <span className="material-symbols-outlined text-sm">directions</span>
                            <span className="hidden sm:inline">Itinéraire</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Step 2: Client Delivery Info */}
                    <div className="mb-3 sm:mb-4 p-3 rounded-xl bg-[#f0f9ff] border border-[#0284c7]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-start gap-2.5 sm:gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0284c7] text-white flex items-center justify-center shrink-0 mt-0.5">
                          <span className="material-symbols-outlined text-lg sm:text-xl">person_pin_circle</span>
                        </div>
                        <div>
                          <span className="text-[9.5px] sm:text-[10px] uppercase font-bold text-[#0284c7] tracking-wider block">
                            2. LIVRER AU CLIENT
                          </span>
                          <h4 className="font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm text-[#001f29]">
                            {order.customerName || 'Client Dada'}
                          </h4>
                          <p className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs font-semibold text-[#001f29] mt-0.5">
                            {order.deliveryAddress || 'Adresse fournie par le client'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-center">
                        {order.customerPhone && (
                          <a
                            href={`tel:${order.customerPhone}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-[#0284c7]/40 text-[#0284c7] rounded-xl text-xs font-bold font-['Plus_Jakarta_Sans'] hover:bg-[#e0f2fe] transition-colors shadow-2xs"
                          >
                            <span className="material-symbols-outlined text-sm text-emerald-600">call</span>
                            <span>Appeler ({order.customerPhone})</span>
                          </a>
                        )}

                        {order.deliveryAddress && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              order.deliveryAddress + ', Casablanca'
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#0284c7] text-white rounded-xl text-xs font-bold font-['Plus_Jakarta_Sans'] hover:bg-[#0369a1] transition-colors shadow-2xs"
                            title="Ouvrir l'itinéraire Google Maps"
                          >
                            <span className="material-symbols-outlined text-sm">directions</span>
                            <span className="hidden sm:inline">Itinéraire</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Ordered Dishes Summary */}
                    <div className="space-y-1.5 sm:space-y-2 mb-3 sm:mb-4">
                      {order.items.map((cartItem) => (
                        <div key={cartItem.id} className="flex justify-between items-center text-[11px] sm:text-xs">
                          <span className="font-['Plus_Jakarta_Sans'] font-bold text-[#001f29]">
                            {cartItem.menuItem.name} <span className="text-[#a33d23]">x{cartItem.quantity}</span>
                          </span>
                          <span className="font-['Plus_Jakarta_Sans'] font-semibold text-[#57423d]">
                            {cartItem.menuItem.price * cartItem.quantity} DH
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Total & LIVRÉE / Delete Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-2.5 sm:pt-3 border-t border-[#dec0b9]/30">
                      <div className="font-['Plus_Jakarta_Sans'] font-extrabold text-base sm:text-xl text-[#e76f51]">
                        Total : {order.totalPrice} DH
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOrderToDelete(order)}
                          className="p-2.5 sm:p-3 rounded-xl border border-[#ffdad6] bg-[#fff4f2] text-[#ba1a1a] hover:bg-[#ffdad6] active:scale-95 cursor-pointer shadow-2xs flex items-center justify-center transition-all"
                          title="Supprimer cette livraison de mon profil"
                        >
                          <span className="material-symbols-outlined text-lg sm:text-xl">delete</span>
                        </button>

                        <button
                          type="button"
                          id={`btn-deliver-order-${order.id}`}
                          onClick={() => onDeliverOrder && onDeliverOrder(order.id)}
                          className="w-full sm:w-auto px-5 sm:px-7 py-2.5 sm:py-3 bg-[#006a60] hover:bg-[#004d46] text-white font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer active:scale-95"
                        >
                          <span className="material-symbols-outlined text-lg sm:text-xl">task_alt</span>
                          <span>LIVRÉE</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              /* ========================================================= */
              /* STANDARD CLIENT / DADA / TRAITEUR CARD                    */
              /* ========================================================= */
              const orderMeta = getOrderDateAndSlot(order);
              return (
                <div
                  key={order.id}
                  className={`bg-white rounded-2xl overflow-hidden shadow-xs border transition-all p-3.5 sm:p-5 md:p-6 ${
                    isRejected ? 'border-[#ffdad6] bg-[#fffbfb]' : 'border-[#dec0b9]/40 hover:shadow-md'
                  }`}
                >
                  <div className="mb-2.5 sm:mb-3">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {/* Category Badge for Client Profile */}
                      {!isProfessional && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold flex items-center gap-1 ${
                            isTraiteurOrderType
                              ? 'bg-[#fff4e5] text-[#e65100] border border-[#ffab69]/60'
                              : 'bg-[#fdf2e9] text-[#a33d23] border border-[#dec0b9]/60'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[12px] sm:text-[13px]">
                            {isTraiteurOrderType ? 'dinner_dining' : 'soup_kitchen'}
                          </span>
                          <span>{isTraiteurOrderType ? 'Traiteur' : 'Dada'}</span>
                        </span>
                      )}

                      {/* Status Badges: ONLY displayed for client profile, hidden for Dada/Traiteur */}
                      {!isProfessional ? (
                        isRejected ? (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#ba1a1a] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">cancel</span>
                            Refusée
                          </span>
                        ) : isAccepted ? (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#006a60] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">check_circle</span>
                            Acceptée
                          </span>
                        ) : isValidated ? (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#e65100] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">progress_activity</span>
                            En cours de traitement
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#f59e0b] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">hourglass_empty</span>
                            En attente
                          </span>
                        )
                      ) : (
                        /* Professional (Dada / Traiteur) view status indicators */
                        isAccepted ? (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#006a60] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">check_circle</span>
                            Acceptée
                          </span>
                        ) : isRejected ? (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#ba1a1a] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">cancel</span>
                            Refusée
                          </span>
                        ) : isValidated ? (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#e65100] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">progress_activity</span>
                            En cours de traitement
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 bg-[#f59e0b] text-white">
                            <span className="material-symbols-outlined text-[13px] sm:text-[14px]">hourglass_empty</span>
                            En attente
                          </span>
                        )
                      )}
                    </div>

                    {/* Date and Slot under status without "créneau" and "aujourd'hui" */}
                    <div className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs font-bold text-[#e76f51] mt-1.5 flex items-center gap-1.5">
                      <span>{orderMeta.exactDate}</span>
                      <span>•</span>
                      <span>{orderMeta.creneau}</span>
                    </div>
                  </div>

                  {/* Refusal Notice for Client */}
                  {!isProfessional && isRejected && (
                    <div className="mb-3 sm:mb-4 p-3 rounded-xl bg-[#fff4f2] border border-[#ffdad6] text-[#ba1a1a] flex items-start gap-2">
                      <span className="material-symbols-outlined text-base sm:text-lg shrink-0 mt-0.5 text-[#ba1a1a]">warning</span>
                      <div className="flex-1">
                        <p className="font-['Be_Vietnam_Pro'] text-[11px] sm:text-xs font-semibold leading-relaxed text-[#ba1a1a]">
                          {isTraiteurOrderType
                            ? 'La commande a été annulée pour des raisons techniques, prière de choisir un autre traiteur.'
                            : 'La commande a été annulée pour des raisons techniques, prière de choisir une autre dada.'}
                        </p>
                        {isTraiteurOrderType ? (
                          onSelectOtherTraiteur && (
                            <button
                              type="button"
                              onClick={onSelectOtherTraiteur}
                              className="mt-1.5 text-xs font-bold underline font-['Plus_Jakarta_Sans'] text-[#ba1a1a] hover:text-[#93000a] flex items-center gap-1 cursor-pointer"
                            >
                              <span>Choisir un autre Traiteur</span>
                              <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span>
                            </button>
                          )
                        ) : (
                          onSelectOtherDada && (
                            <button
                              type="button"
                              onClick={onSelectOtherDada}
                              className="mt-1.5 text-xs font-bold underline font-['Plus_Jakarta_Sans'] text-[#ba1a1a] hover:text-[#93000a] flex items-center gap-1 cursor-pointer"
                            >
                              <span>Choisir une autre Dada</span>
                              <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-4">
                    {order.items.map((cartItem) => (
                      <div key={cartItem.id} className="flex justify-between items-center">
                        <div>
                          <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-sm sm:text-base md:text-lg text-[#001f29]">
                            {cartItem.menuItem.name} x{cartItem.quantity}
                          </h3>
                          {cartItem.specialInstructions && (
                            <p className="text-[11px] sm:text-xs text-[#57423d] italic">
                              "{cartItem.specialInstructions}"
                            </p>
                          )}
                        </div>
                        <span className="font-['Plus_Jakarta_Sans'] font-bold text-sm sm:text-base text-[#e76f51]">
                          {cartItem.menuItem.price * cartItem.quantity} DH
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 mb-3 sm:mb-4 pt-2 border-t border-[#dec0b9]/20">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden border border-[#ffab69]">
                      <img
                        src={order.dadaAvatar}
                        alt={order.dadaName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="font-['Be_Vietnam_Pro'] text-xs sm:text-sm font-medium text-[#57423d]">
                      {order.dadaName}
                    </span>
                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-2.5 sm:gap-3 pt-2.5 sm:pt-3 border-t border-[#dec0b9]/30">
                    <div className="font-['Plus_Jakarta_Sans'] font-extrabold text-base sm:text-xl text-[#e76f51]">
                      Total: {order.totalPrice} DH
                    </div>

                    {/* Actions: Professional (Dada/Traiteur) vs Client */}
                    {isProfessional ? (
                      /* PROFESSIONAL PROFILE: Refuser & Accepter buttons */
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        {isRejected ? (
                          <>
                            {/* Refuser Button (Greyed out / Disabled) */}
                            <button
                              type="button"
                              disabled
                              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl border border-[#dec0b9]/40 bg-[#f4efe9] text-[#9e8b85] font-['Plus_Jakarta_Sans'] font-bold text-xs flex items-center gap-1 opacity-50 cursor-not-allowed"
                            >
                              <span className="material-symbols-outlined text-sm sm:text-base">close</span>
                              <span>Refuser</span>
                            </button>

                            {/* Accepter Button (Greyed out / Disabled) */}
                            <button
                              type="button"
                              disabled
                              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl border border-[#dec0b9]/40 bg-[#f4efe9] text-[#9e8b85] font-['Plus_Jakarta_Sans'] font-bold text-xs flex items-center gap-1 opacity-50 cursor-not-allowed"
                            >
                              <span className="material-symbols-outlined text-sm sm:text-base">check</span>
                              <span>Accepter</span>
                            </button>
                          </>
                        ) : isAccepted ? (
                          <>
                            {/* Refuser Button (Disabled) */}
                            <button
                              type="button"
                              disabled
                              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl border border-[#dec0b9]/40 bg-[#f4efe9] text-[#9e8b85] font-['Plus_Jakarta_Sans'] font-bold text-xs flex items-center gap-1 opacity-50 cursor-not-allowed"
                            >
                              <span className="material-symbols-outlined text-sm sm:text-base">close</span>
                              <span>Refuser</span>
                            </button>

                            {/* Accepter Button (Accepted state) */}
                            <button
                              type="button"
                              disabled
                              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#006a60] text-white font-['Plus_Jakarta_Sans'] font-bold text-xs flex items-center gap-1 opacity-90 cursor-default shadow-2xs"
                            >
                              <span className="material-symbols-outlined text-sm sm:text-base">check_circle</span>
                              <span>Acceptée</span>
                            </button>
                          </>
                        ) : (
                          <>
                            {/* Refuser Button */}
                            <button
                              type="button"
                              onClick={() => onRefuseOrder && onRefuseOrder(order.id)}
                              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl border border-[#ffdad6] bg-[#fff4f2] text-[#ba1a1a] hover:bg-[#ffdad6] font-['Plus_Jakarta_Sans'] font-bold text-xs active:scale-95 transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                            >
                              <span className="material-symbols-outlined text-sm sm:text-base">close</span>
                              <span>Refuser</span>
                            </button>

                            {/* Accepter Button */}
                            <button
                              type="button"
                              onClick={() => onAcceptOrder && onAcceptOrder(order.id)}
                              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-[#006a60] hover:bg-[#004d46] text-white font-['Plus_Jakarta_Sans'] font-bold text-xs active:scale-95 transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-sm sm:text-base">check</span>
                              <span>Accepter</span>
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      /* CLIENT PROFILE: Trash & Valider */
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        {/* Trash / Delete Button */}
                        <button
                          type="button"
                          onClick={() => {
                            if (!isValidated) {
                              setOrderToDelete(order);
                            }
                          }}
                          disabled={isValidated}
                          title={
                            isValidated
                              ? "Commande validée et en cours de traitement : suppression impossible"
                              : "Supprimer cette commande"
                          }
                          aria-label="Supprimer la commande"
                          className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-center transition-all ${
                            isValidated
                              ? 'bg-[#f4efe9] border-[#e4dcd6] text-[#b3a199] opacity-40 cursor-not-allowed'
                              : 'bg-[#fff4f2] border-[#ffdad6] text-[#ba1a1a] hover:bg-[#ffdad6] active:scale-95 cursor-pointer shadow-2xs'
                          }`}
                        >
                          <span className="material-symbols-outlined text-lg sm:text-xl">delete</span>
                        </button>

                        {/* Valider / Validée / Acceptée Button */}
                        {!isRejected && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!isValidated && onValidateOrder) {
                                onValidateOrder(order.id);
                              }
                            }}
                            disabled={isValidated || isAccepted}
                            className={`px-4 sm:px-5 py-2 sm:py-3 rounded-xl font-['Plus_Jakarta_Sans'] font-bold text-xs sm:text-sm transition-all shadow-xs flex items-center gap-1.5 ${
                              isAccepted
                                ? 'bg-[#006a60] text-white cursor-default'
                                : isValidated
                                ? 'bg-[#e6f4f1] text-[#006a60] border border-[#006a60]/30 cursor-default'
                                : 'bg-[#e76f51] text-white hover:bg-[#a33d23] active:scale-95 cursor-pointer'
                            }`}
                          >
                            {isAccepted ? (
                              <>
                                <span className="material-symbols-outlined text-base sm:text-lg">check_circle</span>
                                <span>Acceptée</span>
                              </>
                            ) : isValidated ? (
                              <>
                                <span className="material-symbols-outlined text-base sm:text-lg">check</span>
                                <span>Validée</span>
                              </>
                            ) : (
                              <>
                                <span className="material-symbols-outlined text-base sm:text-lg">done_all</span>
                                <span>Valider</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#dec0b9] p-8">
              <span className="material-symbols-outlined text-4xl text-[#8a716c] mb-2">
                {isDriver ? 'sports_motorsports' : isTraiteur ? 'dinner_dining' : 'receipt_long'}
              </span>
              <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[#001f29]">
                {isDriver
                  ? 'Aucune commande à livrer pour le moment'
                  : isTraiteur
                  ? 'Aucune commande traiteur reçue à traiter'
                  : isDada
                  ? 'Aucune commande reçue à traiter'
                  : 'Aucune commande en cours'}
              </p>
              <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mt-1">
                {isDriver
                  ? 'Les commandes de repas préparés par les Dadas à livrer apparaîtront ici.'
                  : isTraiteur
                  ? 'Les commandes pour réceptions et événements passées par vos clients apparaîtront ici.'
                  : isDada
                  ? 'Les nouvelles commandes passées par vos clients apparaîtront ici.'
                  : 'Explorez le menu de nos Dadas ou de nos Traiteurs et passez votre commande.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* History Orders Content */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          {historyOrders.length > 0 ? (
            historyOrders.map((order) => {
              const isTraiteurOrderType = isOrderTraiteur(order);
              const historyMeta = getOrderDateAndSlot(order);
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-xs border border-[#dec0b9]/40 p-5 md:p-6 opacity-95"
                >
                  <div className="mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isProfessional && !isDriver && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                            isTraiteurOrderType
                              ? 'bg-[#fff4e5] text-[#e65100] border border-[#ffab69]/60'
                              : 'bg-[#fdf2e9] text-[#a33d23] border border-[#dec0b9]/60'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[12px]">
                            {isTraiteurOrderType ? 'dinner_dining' : 'soup_kitchen'}
                          </span>
                          <span>{isTraiteurOrderType ? 'Traiteur' : 'Dada'}</span>
                        </span>
                      )}

                      {order.isRejected || order.status === 'CANCELLED' ? (
                        <div className="flex items-center gap-1.5 text-[#ba1a1a]">
                          <span className="material-symbols-outlined text-base">cancel</span>
                          <span className="text-xs font-bold uppercase tracking-wider">Refusée</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-[#006a60]">
                          <span className="material-symbols-outlined text-base">check_circle</span>
                          <span className="text-xs font-bold uppercase tracking-wider">Livrée</span>
                        </div>
                      )}
                    </div>

                    {/* Date and Slot under status without "créneau" and "aujourd'hui" */}
                    <div className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] mt-1.5 flex items-center gap-1.5 font-medium">
                      <span>{historyMeta.exactDate}</span>
                      <span>•</span>
                      <span>{historyMeta.creneau}</span>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    {order.items.map((cartItem) => (
                      <div key={cartItem.id} className="flex justify-between items-center">
                        <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#001f29]">
                          {cartItem.menuItem.name}
                        </h3>
                        <span className="font-['Plus_Jakarta_Sans'] font-semibold text-sm text-[#001f29]">
                          {cartItem.menuItem.price * cartItem.quantity} DH
                        </span>
                      </div>
                    ))}
                    <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d]">
                      Préparé par {order.dadaName} {isTraiteurOrderType ? '(Traiteur)' : ''}
                    </p>
                    {isDriver && order.customerName && (
                      <p className="font-['Be_Vietnam_Pro'] text-xs text-[#006a60] font-semibold">
                        Client : {order.customerName} • {order.deliveryAddress || 'Casablanca'}
                      </p>
                    )}
                    {(order.isRejected || order.status === 'CANCELLED') && (
                      <p className="font-['Be_Vietnam_Pro'] text-xs text-[#ba1a1a] bg-[#fff4f2] p-2 rounded-lg border border-[#ffdad6]/60">
                        Commande refusée (archivée).
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#dec0b9]/30">
                    <span className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#e76f51]">
                      {order.totalPrice} DH
                    </span>

                    {isDriver && (
                      <button
                        type="button"
                        onClick={() => setOrderToDelete(order)}
                        className="px-3 py-2 rounded-xl border border-[#ffdad6] bg-[#fff4f2] text-[#ba1a1a] hover:bg-[#ffdad6] active:scale-95 cursor-pointer shadow-2xs flex items-center gap-1 text-xs font-bold font-['Plus_Jakarta_Sans'] transition-all"
                        title="Supprimer cette livraison de l'historique"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                        <span>Supprimer</span>
                      </button>
                    )}

                    {!isProfessional && !isDriver && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => onReorder(order)}
                          className="px-4 py-2 rounded-xl bg-[#ffab69] text-[#783d01] font-['Be_Vietnam_Pro'] font-semibold text-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                        >
                          Commander à nouveau
                        </button>
                        {!order.isRejected && order.status !== 'CANCELLED' && (
                          order.rated ? (
                            <button
                              type="button"
                              disabled
                              className="px-4 py-2 rounded-xl border border-[#dec0b9]/40 bg-[#f4efe9] text-[#9e8b85] font-['Be_Vietnam_Pro'] font-semibold text-xs opacity-60 cursor-not-allowed flex items-center gap-1.5"
                            >
                              <span className="material-symbols-outlined text-[14px]">star</span>
                              <span>Avis donné</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenRatingModal(order)}
                              className="px-4 py-2 rounded-xl bg-[#e76f51] text-white font-['Be_Vietnam_Pro'] font-semibold text-xs hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                            >
                              Noter
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#dec0b9] p-8">
              <p className="font-['Plus_Jakarta_Sans'] font-semibold text-[#001f29]">
                {isDriver
                  ? 'Aucune livraison terminée dans l\'historique'
                  : isTraiteur
                  ? 'Aucun historique de commande traiteur'
                  : isDada
                  ? 'Aucun historique de commande'
                  : 'Aucun historique de commande'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Delete Order Confirmation Dialog */}
      {orderToDelete && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-[#001f29]/50 backdrop-blur-xs transition-opacity"
            onClick={() => setOrderToDelete(null)}
          />
          <div className="relative bg-white rounded-[28px] p-6 max-w-sm w-full border border-[#dec0b9]/40 shadow-2xl z-10 animate-in zoom-in-95 duration-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center mx-auto mb-3.5">
              <span className="material-symbols-outlined text-2xl">delete_forever</span>
            </div>
            <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29] mb-1.5">
              {isDriver ? 'Supprimer de vos livraisons ?' : 'Supprimer la commande ?'}
            </h3>
            <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] mb-5 leading-relaxed">
              {isDriver ? (
                <>
                  Voulez-vous retirer la commande #{orderToDelete.id} de votre profil livreur ?
                </>
              ) : (
                <>
                  Voulez-vous vraiment supprimer votre commande chez{' '}
                  <strong className="text-[#001f29]">{orderToDelete.dadaName}</strong> pour un montant de{' '}
                  <strong className="text-[#e76f51]">{orderToDelete.totalPrice} DH</strong> ?
                </>
              )}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setOrderToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#dec0b9]/60 text-xs font-bold font-['Plus_Jakarta_Sans'] text-[#57423d] hover:bg-[#f8f3ee] transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteOrder) {
                    onDeleteOrder(orderToDelete.id);
                  }
                  setOrderToDelete(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#ba1a1a] hover:bg-[#93000a] text-white text-xs font-bold font-['Plus_Jakarta_Sans'] transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">delete</span>
                <span>Supprimer</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};



import { useState, useEffect, useMemo } from 'react';
import {
  AuthStep,
  User,
  Dada,
  MenuItem,
  CartItem,
  Order,
  Address,
  ActiveTab,
  Review
} from './types';
import {
  INITIAL_DADAS,
  INITIAL_TRAITEURS,
  INITIAL_MENU_ITEMS,
  INITIAL_ADDRESSES,
  INITIAL_ORDERS,
  INITIAL_REVIEWS
} from './data/mockData';
import { Header, BottomBar } from './components/Navigation';
import { AuthScreen } from './components/AuthScreen';
import { DadasTab } from './components/DadasTab';
import { TraiteursTab } from './components/TraiteursTab';
import { DadaDetailScreen } from './components/DadaDetailScreen';
import { ItemCustomizeModal } from './components/ItemCustomizeModal';
import { ScheduleDay } from './lib/dateSchedule';
import { OrdersTab } from './components/OrdersTab';
import { RatingModal } from './components/RatingModal';
import { AddressSelectionModal } from './components/AddressSelectionModal';
import { NewAddressModal } from './components/NewAddressModal';
import { EditAddressModal } from './components/EditAddressModal';
import { AddressBookScreen } from './components/AddressBookScreen';
import { ProfileTab } from './components/ProfileTab';
import { PersonalInfoModal } from './components/PersonalInfoModal';
import { NotificationsModal } from './components/NotificationsModal';
import { MenuManagementTab } from './components/MenuManagementTab';
import { OrderCancelledModal } from './components/OrderCancelledModal';
import { MobileFrame } from './components/MobileFrame';
import { AdminDashboard } from './components/AdminDashboard';
import { PartnerPendingScreen } from './components/PartnerPendingScreen';
import { auth, logOutFirebase, onAuthStateChanged } from './lib/firebase';
import { seedAllFirestoreData } from './lib/seedFirestore';
import {
  saveDadaProfile,
  saveTraiteurProfile,
  saveMenuItemToFirestore,
  deleteMenuItemFromFirestore,
  subscribeToFirestoreSync,
  saveUserProfile,
  saveOrderToFirestore,
  deleteOrderFromFirestore,
  saveAddressToFirestore,
  deleteAddressFromFirestore,
  saveReviewToFirestore,
  calculateKitchenRating,
  checkIsAdminUser,
  isPartnerApproved,
  isPartnerRole,
  normalizePartnerApprovalStatus,
  subscribeToOwnPartnerApprovalStatus
} from './lib/firestoreService';

export default function App() {
  // Auth & User State
  const [user, setUser] = useState<User>(() => {
    const purgeKey = 'dada_kitchen_purge_all_v5';
    if (!localStorage.getItem(purgeKey)) {
      try {
        localStorage.removeItem('dada_kitchen_user');
        localStorage.removeItem('dada_kitchen_accounts');
        localStorage.removeItem('dada_kitchen_addresses');
        localStorage.removeItem('dada_kitchen_orders');
        localStorage.removeItem('dada_kitchen_menu_items');
        localStorage.removeItem('dada_kitchen_dadas_list');
        localStorage.removeItem('dada_kitchen_traiteurs_list');
        localStorage.removeItem('dada_kitchen_reviews');
        localStorage.removeItem('dada_kitchen_favorites');
        localStorage.removeItem('dada_kitchen_seen_cancellations');
        localStorage.removeItem('dada_kitchen_dismissed_rating_prompts');
        localStorage.removeItem('dada_kitchen_pending_rating_order_id');
        localStorage.removeItem('dada_kitchen_pending_rating_time');
        localStorage.setItem(purgeKey, 'true');
      } catch (e) {}
      return {
        fullName: '',
        email: '',
        phone: '',
        city: 'Casablanca',
        deliveryAddress: '',
        isLoggedIn: false,
        role: 'client'
      };
    }
    const saved = localStorage.getItem('dada_kitchen_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && parsed.fullName && parsed.isLoggedIn) {
          const pNorm = (parsed.phone || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
          const isAiStudio = (parsed.role === 'dada' || parsed.role === 'traiteur') && [
            '661000001', '661000002', '661000003', '661000004',
            '661000011', '661000012', '661000013', '661000014'
          ].includes(pNorm);
          if (!isAiStudio) {
            let cleanAddr = parsed.deliveryAddress || '';
            if (cleanAddr.includes('Appartement 12, Résidence Les Almohades')) {
              cleanAddr = '';
            }
            const role = parsed.role || 'client';
            return {
              ...parsed,
              deliveryAddress: cleanAddr,
              role,
              approvalStatus: isPartnerRole(role)
                ? normalizePartnerApprovalStatus(parsed.approvalStatus)
                : 'APPROVED'
            };
          }
        }
      } catch (e) {
        // fallback
      }
    }
    return {
      fullName: '',
      email: '',
      phone: '',
      city: 'Casablanca',
      deliveryAddress: '',
      isLoggedIn: false,
      role: 'client'
    };
  });
  const [authStep, setAuthStep] = useState<AuthStep>(() => user.isLoggedIn ? 'AUTHENTICATED' : 'LOGIN');
  const [adminVerified, setAdminVerified] = useState<boolean>(false);
  const [authResolved, setAuthResolved] = useState<boolean>(false);

  // App Navigation
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (user.role === 'driver') return 'ORDERS';
    if (user.role === 'dada' || user.role === 'traiteur') return 'MENU';
    return 'DADAS';
  });
  const [selectedDada, setSelectedDada] = useState<Dada | null>(null);
  const [subScreen, setSubScreen] = useState<'CARNET_ADDRESSES' | null>(null);

  // Ensure driver always lands on ORDERS tab (Commandes) and never on Dadas list
  useEffect(() => {
    if (user.role === 'driver') {
      if (selectedDada) {
        setSelectedDada(null);
      }
      if (activeTab !== 'ORDERS' && activeTab !== 'PROFILE') {
        setActiveTab('ORDERS');
      }
    }
  }, [user.role, activeTab, selectedDada]);

  // App Data & Lists
  const [dadas, setDadas] = useState<Dada[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_dadas_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const aiDadaIds = ['dada-1', 'dada-2', 'dada-3', 'dada-4'];
          return parsed.filter((d: Dada) => !aiDadaIds.includes(d.id));
        }
      } catch (e) {}
    }
    return [];
  });
  const [traiteurs, setTraiteurs] = useState<Dada[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_traiteurs_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const aiTraiteurIds = ['traiteur-1', 'traiteur-2', 'traiteur-3', 'traiteur-4'];
          return parsed.filter((t: Dada) => !aiTraiteurIds.includes(t.id));
        }
      } catch (e) {}
    }
    return [];
  });
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_menu_items');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((item: MenuItem) => item.dadaId !== 'dada-2' && !item.id.startsWith('menu-dada2-'));
        }
      } catch (e) {}
    }
    return INITIAL_MENU_ITEMS;
  });
  const [addresses, setAddresses] = useState<Address[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_addresses');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out legacy AI Studio mock addresses (addr-1, addr-2, addr-3)
          return parsed.filter((a: Address) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id));
        }
      } catch (e) {}
    }
    return INITIAL_ADDRESSES;
  });
  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_orders');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return INITIAL_ORDERS;
  });
  const [reviews, setReviews] = useState<Review[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_reviews');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {}
    }
    return INITIAL_REVIEWS;
  });

  // Verify Firebase Auth session (protects Admin role from localStorage spoofing & tracks Firebase sign-in)
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const isAdmin = await checkIsAdminUser(fbUser.email, fbUser.uid);
        if (isAdmin) {
          setAdminVerified(true);
        } else {
          setAdminVerified(false);
          if (user.role === 'admin') {
            setUser({
              fullName: '',
              email: '',
              phone: '',
              city: 'Casablanca',
              deliveryAddress: '',
              isLoggedIn: false,
              role: 'client'
            });
            localStorage.removeItem('dada_kitchen_user');
            setAuthStep('LOGIN');
          }
        }
      } else {
        setAdminVerified(false);
        if (user.role === 'admin') {
          setUser({
            fullName: '',
            email: '',
            phone: '',
            city: 'Casablanca',
            deliveryAddress: '',
            isLoggedIn: false,
            role: 'client'
          });
          localStorage.removeItem('dada_kitchen_user');
          setAuthStep('LOGIN');
        }
      }
      setAuthResolved(true);
    });
    return () => unsubAuth();
  }, [user.role]);

  // Real-time Firestore Sync & Cleanup
  useEffect(() => {
    if (user.isLoggedIn && auth.currentUser) {
      seedAllFirestoreData().catch((err) => {
        console.warn('Initial seeding caught:', err);
      });
    }

    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = subscribeToFirestoreSync(
        {
          onDadasUpdate: (remoteDadas) => {
            if (remoteDadas) {
              const aiDadaIds = ['dada-1', 'dada-2', 'dada-3', 'dada-4'];
              setDadas(remoteDadas.filter((d: Dada) => !aiDadaIds.includes(d.id)));
            }
          },
          onTraiteursUpdate: (remoteTraiteurs) => {
            if (remoteTraiteurs) {
              const aiTraiteurIds = ['traiteur-1', 'traiteur-2', 'traiteur-3', 'traiteur-4'];
              setTraiteurs(remoteTraiteurs.filter((t: Dada) => !aiTraiteurIds.includes(t.id)));
            }
          },
          onMenuItemsUpdate: (remoteItems) => {
            if (remoteItems) {
              const cleanItems = remoteItems.filter((i) => i.dadaId !== 'dada-2' && !i.id.startsWith('menu-dada2-'));
              setMenuItems(cleanItems);
            }
          },
          onOrdersUpdate: (remoteOrders) => {
            if (remoteOrders && remoteOrders.length > 0) {
              setOrders(remoteOrders);
            }
          },
          onAddressesUpdate: (remoteAddresses) => {
            if (remoteAddresses) {
              const cleanAddresses = remoteAddresses.filter(
                (a: Address) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id)
              );
              setAddresses(cleanAddresses);
            }
          },
          onReviewsUpdate: (remoteReviews) => {
            if (remoteReviews && remoteReviews.length > 0) {
              setReviews(remoteReviews);
            }
          }
        },
        {
          isAuthenticated: Boolean(user.isLoggedIn && authStep === 'AUTHENTICATED'),
          includeUnapprovedCatalog: Boolean(user.role === 'admin' && adminVerified)
        }
      );
    } catch (err) {
      console.warn('Firestore subscription caught:', err);
    }

    return () => {
      if (unsubscribe) {
        try {
          unsubscribe();
        } catch (e) {}
      }
    };
  }, [user.isLoggedIn, user.role, authStep, adminVerified]);

  // Live Partner Approval Synchronization: unlocks/locks immediately when Admin approves or disapproves
  useEffect(() => {
    if (!user.isLoggedIn || authStep !== 'AUTHENTICATED' || !isPartnerRole(user.role)) {
      return;
    }
    const partnerRole = user.role;
    const unsubApproval = subscribeToOwnPartnerApprovalStatus(
      {
        uid: user.id || auth.currentUser?.uid,
        docId: user.docId,
        role: partnerRole,
        dadaId: user.dadaId
      },
      (nextStatus) => {
        setUser((prev) => {
          if (prev.role !== partnerRole || prev.approvalStatus === nextStatus) {
            return prev;
          }
          const updated = { ...prev, approvalStatus: nextStatus };
          try {
            localStorage.setItem('dada_kitchen_user', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      }
    );
    return () => unsubApproval();
  }, [user.isLoggedIn, user.role, user.id, user.docId, user.dadaId, authStep]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customizingItem, setCustomizingItem] = useState<{ item: MenuItem; dada: Dada; selectedDay?: ScheduleDay } | null>(null);
  const [showAddressSelectionModal, setShowAddressSelectionModal] = useState<boolean>(false);
  const [showNewAddressModal, setShowNewAddressModal] = useState<boolean>(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [showPersonalInfoModal, setShowPersonalInfoModal] = useState<boolean>(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState<boolean>(false);
  const [ratingOrder, setRatingOrder] = useState<Order | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(() => {
    const saved = localStorage.getItem('dada_kitchen_addresses');
    if (saved) {
      try {
        const parsed: Address[] = JSON.parse(saved);
        const nonMock = parsed.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id));
        const def = nonMock.find((a) => a.isDefault) || nonMock[0];
        if (def) return def.id;
      } catch (e) {}
    }
    return '';
  });

  // Cancelled order modal state for client alerts
  const [seenCancellationIds, setSeenCancellationIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_seen_cancellations');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch (e) {}
    }
    return [];
  });

  const [cancelledOrderForModal, setCancelledOrderForModal] = useState<Order | null>(null);

  // Helper to determine if an order belongs to the client user
  const isOrderBelongingToClient = (order: Order, clientUser: User): boolean => {
    if (clientUser.role !== 'client') return false;

    const normalizePhone = (p: string) => (p || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
    const userPhoneNorm = normalizePhone(clientUser.phone || '');
    const userNameNorm = (clientUser.fullName || '').toLowerCase().trim();
    const userIdNorm = clientUser.id || '';

    // 1. Direct ID match
    if (userIdNorm && order.userId === userIdNorm) return true;

    // 2. Phone match
    if (userPhoneNorm) {
      if (order.userId && normalizePhone(order.userId) === userPhoneNorm) return true;
      if (order.customerPhone && normalizePhone(order.customerPhone) === userPhoneNorm) return true;
      if (order.clientPhone && normalizePhone(order.clientPhone) === userPhoneNorm) return true;
    }

    // 3. Name match
    if (userNameNorm) {
      if (order.customerName && order.customerName.toLowerCase().trim() === userNameNorm) return true;
      if (order.clientName && order.clientName.toLowerCase().trim() === userNameNorm) return true;
    }

    // 4. Default client created orders
    if (order.userId === 'client-default' || order.userId === 'user-ahmed') return true;

    // 5. Demo client Sidi Ahmed fallback
    if (userPhoneNorm === '661234567' || !userPhoneNorm || userNameNorm === 'sidi ahmed' || !userNameNorm) {
      if (!order.userId || order.customerName === 'Sidi Ahmed' || order.clientName === 'Sidi Ahmed' || order.userId === 'client-default') {
        return true;
      }
    }

    return false;
  };

  // State to track which delivered orders have had their auto-rating prompt dismissed by client
  const [dismissedRatingPromptIds, setDismissedRatingPromptIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('dada_kitchen_dismissed_rating_prompts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch (e) {}
    }
    return [];
  });

  // Cross-tab real-time sync for order delivery and ratings
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel('dada_kitchen_sync');
      channel.onmessage = (event) => {
        if (event.data?.type === 'ORDER_DELIVERED') {
          const orderId = event.data.orderId;
          const timestamp = event.data.timestamp || Date.now();
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    status: 'DELIVERED',
                    isValidated: true,
                    isArchived: true,
                    deliveredAt: timestamp,
                    needsClientRating: true,
                    rated: false
                  }
                : o
            )
          );
          // If this tab is a client tab, un-dismiss so rating pop-up triggers immediately
          setDismissedRatingPromptIds((prev) => prev.filter((id) => id !== orderId));
        }
      };
    } catch (e) {}

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dada_kitchen_pending_rating_order_id' && e.newValue) {
        const orderId = e.newValue;
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'DELIVERED',
                  isValidated: true,
                  isArchived: true,
                  needsClientRating: true,
                  rated: false
                }
              : o
          )
        );
        setDismissedRatingPromptIds((prev) => prev.filter((id) => id !== orderId));
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      try {
        channel?.close();
      } catch (e) {}
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Auto-detect delivered unrated orders for the client:
  // - If client is already connected when driver clicks "LIVRÉE", prompts immediately
  // - If client logs into their account after delivery, prompts right after connecting
  useEffect(() => {
    if (user.role !== 'client' || !user.isLoggedIn || authStep !== 'AUTHENTICATED') {
      return;
    }

    if (ratingOrder) {
      return;
    }

    const deliveredUnratedOrders = orders.filter((o) => {
      const isDelivered = o.status === 'DELIVERED';
      const isNotRated = !o.rated;
      const isNotDismissed = !dismissedRatingPromptIds.includes(o.id);
      return isDelivered && isNotRated && isNotDismissed && isOrderBelongingToClient(o, user);
    });

    if (deliveredUnratedOrders.length > 0) {
      const pendingOrderId = localStorage.getItem('dada_kitchen_pending_rating_order_id');
      const targetOrder =
        (pendingOrderId && deliveredUnratedOrders.find((o) => o.id === pendingOrderId)) ||
        deliveredUnratedOrders.find((o) => o.needsClientRating) ||
        [...deliveredUnratedOrders].sort((a, b) => {
          const timeA = a.deliveredAt || a.createdAt || 0;
          const timeB = b.deliveredAt || b.createdAt || 0;
          return timeB - timeA;
        })[0];

      if (targetOrder) {
        setRatingOrder(targetOrder);
      }
    }
  }, [orders, user, authStep, dismissedRatingPromptIds, ratingOrder]);

  const handleCloseRatingModal = () => {
    if (ratingOrder) {
      const targetId = ratingOrder.id;
      setDismissedRatingPromptIds((prev) => {
        if (prev.includes(targetId)) return prev;
        const next = [...prev, targetId];
        try {
          localStorage.setItem('dada_kitchen_dismissed_rating_prompts', JSON.stringify(next));
        } catch (e) {}
        return next;
      });
      try {
        if (localStorage.getItem('dada_kitchen_pending_rating_order_id') === targetId) {
          localStorage.removeItem('dada_kitchen_pending_rating_order_id');
        }
      } catch (e) {}
    }
    setRatingOrder(null);
  };

  // Detect unacknowledged cancelled orders when client opens/views application
  useEffect(() => {
    // Only trigger modal for clients, not for kitchen managers during menu handling
    if (user.role === 'dada' || user.role === 'traiteur') {
      return;
    }

    const unacknowledged = orders.find((o) => {
      const isRefusedOrCancelled = o.isRejected || o.status === 'CANCELLED' || o.cancelledByKitchen;
      return isRefusedOrCancelled && !seenCancellationIds.includes(o.id);
    });

    if (unacknowledged && (!cancelledOrderForModal || cancelledOrderForModal.id !== unacknowledged.id)) {
      setCancelledOrderForModal(unacknowledged);
    }
  }, [orders, seenCancellationIds, user.role, cancelledOrderForModal]);

  const handleDismissCancellationModal = (orderId?: string) => {
    const idToMark = orderId || cancelledOrderForModal?.id;
    if (idToMark) {
      setSeenCancellationIds((prev) => {
        if (prev.includes(idToMark)) return prev;
        const next = [...prev, idToMark];
        try {
          localStorage.setItem('dada_kitchen_seen_cancellations', JSON.stringify(next));
        } catch (e) {}
        return next;
      });
    }
    setCancelledOrderForModal(null);
  };

  const handleChooseAlternativeFromCancellationModal = (type: 'dada' | 'traiteur') => {
    if (cancelledOrderForModal) {
      const idToMark = cancelledOrderForModal.id;
      setSeenCancellationIds((prev) => {
        if (prev.includes(idToMark)) return prev;
        const next = [...prev, idToMark];
        try {
          localStorage.setItem('dada_kitchen_seen_cancellations', JSON.stringify(next));
        } catch (e) {}
        return next;
      });
    }
    setCancelledOrderForModal(null);
    setSelectedDada(null);
    setSubScreen(null);
    setActiveTab(type === 'traiteur' ? 'TRAITEURS' : 'DADAS');
  };

  // Favorites state for Dadas & Traiteurs
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    const aiIds = ['dada-1', 'dada-2', 'dada-3', 'dada-4', 'traiteur-1', 'traiteur-2', 'traiteur-3', 'traiteur-4'];
    const saved = localStorage.getItem('dada_kitchen_favorites');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id) => !aiIds.includes(id));
        }
      } catch (e) {}
    }
    return (user.favorites || []).filter((id) => !aiIds.includes(id));
  });

  // Purge any AI Studio Dada and Traiteur profiles from browser localStorage
  useEffect(() => {
    try {
      const aiDadaIds = ['dada-1', 'dada-2', 'dada-3', 'dada-4'];
      const aiTraiteurIds = ['traiteur-1', 'traiteur-2', 'traiteur-3', 'traiteur-4'];
      const aiPhones = [
        '661000001', '661000002', '661000003', '661000004',
        '661000011', '661000012', '661000013', '661000014'
      ];

      const rawDadas = localStorage.getItem('dada_kitchen_dadas_list');
      if (rawDadas) {
        const parsed: Dada[] = JSON.parse(rawDadas);
        const filtered = parsed.filter((d) => !aiDadaIds.includes(d.id));
        localStorage.setItem('dada_kitchen_dadas_list', JSON.stringify(filtered));
      }

      const rawTraiteurs = localStorage.getItem('dada_kitchen_traiteurs_list');
      if (rawTraiteurs) {
        const parsed: Dada[] = JSON.parse(rawTraiteurs);
        const filtered = parsed.filter((t) => !aiTraiteurIds.includes(t.id));
        localStorage.setItem('dada_kitchen_traiteurs_list', JSON.stringify(filtered));
      }

      const rawAccounts = localStorage.getItem('dada_kitchen_accounts');
      if (rawAccounts) {
        const parsed: User[] = JSON.parse(rawAccounts);
        const filtered = parsed.filter((acc) => {
          if (acc.role === 'dada' || acc.role === 'traiteur') {
            const pNorm = (acc.phone || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
            if (aiPhones.includes(pNorm)) return false;
            if (acc.dadaId && (aiDadaIds.includes(acc.dadaId) || aiTraiteurIds.includes(acc.dadaId))) return false;
          }
          return true;
        });
        localStorage.setItem('dada_kitchen_accounts', JSON.stringify(filtered));
      }

      const rawFavs = localStorage.getItem('dada_kitchen_favorites');
      if (rawFavs) {
        const parsed: string[] = JSON.parse(rawFavs);
        const filtered = parsed.filter((id) => !aiDadaIds.includes(id) && !aiTraiteurIds.includes(id));
        localStorage.setItem('dada_kitchen_favorites', JSON.stringify(filtered));
      }

      // Purge legacy AI Studio mock addresses (addr-1, addr-2, addr-3)
      const rawAddresses = localStorage.getItem('dada_kitchen_addresses');
      if (rawAddresses) {
        const parsed: Address[] = JSON.parse(rawAddresses);
        const filtered = parsed.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id));
        localStorage.setItem('dada_kitchen_addresses', JSON.stringify(filtered));
      }

      // Purge legacy AI Studio mock orders
      const rawOrders = localStorage.getItem('dada_kitchen_orders');
      if (rawOrders) {
        const parsed: Order[] = JSON.parse(rawOrders);
        const filtered = parsed.filter((o) => !['ORD-8942', 'ORD-7210', 'ORD-5100', 'ORD-4820'].includes(o.id));
        localStorage.setItem('dada_kitchen_orders', JSON.stringify(filtered));
      }

      // Purge legacy mock address from current user storage
      const rawUser = localStorage.getItem('dada_kitchen_user');
      if (rawUser) {
        const parsed: User = JSON.parse(rawUser);
        if (parsed && parsed.deliveryAddress && parsed.deliveryAddress.includes('Appartement 12, Résidence Les Almohades')) {
          parsed.deliveryAddress = '';
          localStorage.setItem('dada_kitchen_user', JSON.stringify(parsed));
          setUser((u) => ({ ...u, deliveryAddress: '' }));
        }
      }
    } catch (e) {}
  }, []);

  // Ensure client registered address is always set as the primary address in addresses and checkout
  useEffect(() => {
    if (user.isLoggedIn && user.role === 'client' && user.deliveryAddress) {
      const regAddress = user.deliveryAddress.trim();
      if (!regAddress || regAddress.includes('Appartement 12, Résidence Les Almohades')) return;

      setAddresses((prev) => {
        const nonMock = prev.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id));
        const existing = nonMock.find(
          (a) => a.fullAddress.toLowerCase() === regAddress.toLowerCase() || a.name === 'Adresse principale'
        );

        if (existing) {
          if (!selectedAddressId || ['addr-1', 'addr-2', 'addr-3'].includes(selectedAddressId)) {
            setSelectedAddressId(existing.id);
          }
          return nonMock.map((a) => ({
            ...a,
            fullAddress: a.id === existing.id ? regAddress : a.fullAddress,
            isDefault: a.id === existing.id
          }));
        }

        const primaryAddr: Address = {
          id: 'addr-client-' + (user.id || user.phone?.replace(/\D/g, '') || 'main'),
          name: 'Adresse principale',
          city: user.city || 'Casablanca',
          district: regAddress.split(',')[1]?.trim() || 'Casablanca',
          fullAddress: regAddress,
          isDefault: true,
          type: 'home'
        };

        setSelectedAddressId(primaryAddr.id);
        saveAddressToFirestore(primaryAddr).catch(() => {});
        return [primaryAddr, ...nonMock.map((a) => ({ ...a, isDefault: false }))];
      });
    }
  }, [user.isLoggedIn, user.role, user.deliveryAddress, user.id, user.phone, selectedAddressId]);

  const handleToggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('dada_kitchen_favorites', JSON.stringify(next));
      } catch (e) {}

      // Update user in memory and Firestore if logged in
      setUser((prevUser) => {
        const updated = { ...prevUser, favorites: next };
        try {
          localStorage.setItem('dada_kitchen_user', JSON.stringify(updated));
        } catch (e) {}
        if (updated.phone) {
          saveUserProfile(updated).catch((err) => console.warn('Background saveUserProfile error:', err));
        }
        return updated;
      });

      return next;
    });
  };

  // Sync Local Storage safely
  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_user', JSON.stringify(user));
    } catch (e) {
      console.warn('localStorage save user error:', e);
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_addresses', JSON.stringify(addresses));
    } catch (e) {
      console.warn('localStorage save addresses error:', e);
    }
  }, [addresses]);

  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_orders', JSON.stringify(orders));
    } catch (e) {
      console.warn('localStorage save orders error:', e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_menu_items', JSON.stringify(menuItems));
    } catch (e) {
      console.warn('localStorage save menu_items error:', e);
    }
  }, [menuItems]);

  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_dadas_list', JSON.stringify(dadas));
    } catch (e) {
      console.warn('localStorage save dadas error:', e);
    }
  }, [dadas]);

  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_traiteurs_list', JSON.stringify(traiteurs));
    } catch (e) {
      console.warn('localStorage save traiteurs error:', e);
    }
  }, [traiteurs]);

  useEffect(() => {
    try {
      localStorage.setItem('dada_kitchen_reviews', JSON.stringify(reviews));
    } catch (e) {
      console.warn('localStorage save reviews error:', e);
    }
  }, [reviews]);

  // Compute live ratings and review counts from true database reviews, exposing ONLY approved kitchens to clients
  const computedDadas = useMemo(() => {
    return dadas
      .filter((d) => d.approvalStatus === 'APPROVED')
      .map((d) => {
        const stats = calculateKitchenRating(d, reviews);
        return {
          ...d,
          rating: stats.reviewCount > 0 ? stats.rating : d.rating,
          reviewCount: stats.reviewCount > 0 ? stats.reviewCount : (d.reviewCount || 0)
        };
      });
  }, [dadas, reviews]);

  const computedTraiteurs = useMemo(() => {
    return traiteurs
      .filter((t) => t.approvalStatus === 'APPROVED')
      .map((t) => {
        const stats = calculateKitchenRating(t, reviews);
        return {
          ...t,
          rating: stats.reviewCount > 0 ? stats.rating : t.rating,
          reviewCount: stats.reviewCount > 0 ? stats.reviewCount : (t.reviewCount || 0)
        };
      });
  }, [traiteurs, reviews]);

  const currentSelectedDada = useMemo(() => {
    if (!selectedDada) return null;
    const list = selectedDada.type === 'traiteur' ? computedTraiteurs : computedDadas;
    const found = list.find(
      (k) => k.id === selectedDada.id || k.name === selectedDada.name || (k.phone && k.phone === selectedDada.phone)
    );
    return found || null;
  }, [selectedDada, computedDadas, computedTraiteurs]);

  // Ensure Dadas & Traiteurs default to MENU when on invalid tabs
  useEffect(() => {
    if ((user.role === 'dada' || user.role === 'traiteur') && (activeTab === 'DADAS' || activeTab === 'TRAITEURS')) {
      setActiveTab('MENU');
    }
  }, [user.role, activeTab]);

  // Determine current kitchen active status
  const currentKitchenId = user.role === 'traiteur' ? (user.cuisineName ? user.phone : 'traiteur-1') : (user.cuisineName ? user.phone : 'dada-1');
  
  const currentDada = dadas.find(
    (d) => d.id === currentKitchenId || d.id === user.phone || d.name === user.cuisineName || d.name === user.fullName || d.id === 'dada-1'
  );
  const currentTraiteur = traiteurs.find(
    (t) => t.id === currentKitchenId || t.id === user.phone || t.name === user.cuisineName || t.name === user.fullName || t.id === 'traiteur-1'
  );

  const isCurrentKitchenActive = user.role === 'traiteur'
    ? currentTraiteur?.isActive !== false
    : currentDada?.isActive !== false;

  const handleToggleKitchenActive = (nextActive: boolean) => {
    if (user.approvalStatus !== 'APPROVED') return;
    if (user.role === 'traiteur') {
      setTraiteurs((prev) => {
        let found = false;
        let targetTraiteur: Dada | null = null;
        const updated = prev.map((t) => {
          if ((user.dadaId && t.id === user.dadaId) || t.id === currentKitchenId || t.id === user.phone || t.name === (user.cuisineName || user.fullName)) {
            found = true;
            targetTraiteur = { ...t, isActive: nextActive, approvalStatus: 'APPROVED' };
            return targetTraiteur;
          }
          return t;
        });
        if (!found) {
          const newTraiteur: Dada = {
            id: user.dadaId || user.phone || 'traiteur-custom',
            ownerUid: user.id,
            name: user.cuisineName || user.fullName || 'Traiteur Réceptions',
            type: 'traiteur',
            rating: 5.0,
            reviewCount: 0,
            experienceYears: user.experienceYears || 15,
            avatar: user.avatar || 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=200',
            specialty: user.specialty || 'Buffets marocains & Grands événements',
            location: user.deliveryAddress || 'Casablanca & Régions',
            bio: user.bio || `Service traiteur d'exception dirigé par ${user.fullName}.`,
            approvalStatus: 'APPROVED',
            isActive: nextActive
          };
          saveTraiteurProfile(newTraiteur).catch((err) => console.warn('saveTraiteurProfile err:', err));
          return [newTraiteur, ...prev];
        }
        if (targetTraiteur) {
          saveTraiteurProfile(targetTraiteur).catch((err) => console.warn('saveTraiteurProfile err:', err));
        }
        return updated;
      });
    } else {
      setDadas((prev) => {
        let found = false;
        let targetDada: Dada | null = null;
        const updated = prev.map((d) => {
          if ((user.dadaId && d.id === user.dadaId) || d.id === currentKitchenId || d.id === user.phone || d.name === (user.cuisineName || user.fullName)) {
            found = true;
            targetDada = { ...d, isActive: nextActive, approvalStatus: 'APPROVED' };
            return targetDada;
          }
          return d;
        });
        if (!found) {
          const newDada: Dada = {
            id: user.dadaId || user.phone || 'dada-custom',
            ownerUid: user.id,
            name: user.cuisineName || user.fullName || 'Dada Cuisinière',
            type: 'dada',
            rating: 5.0,
            reviewCount: 0,
            experienceYears: user.experienceYears || 10,
            avatar: user.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
            specialty: user.specialty || 'Plats traditionnels faits maison',
            location: user.deliveryAddress || 'Casablanca',
            bio: user.bio || `Cuisine marocaine authentique et généreuse préparée par ${user.fullName}.`,
            approvalStatus: 'APPROVED',
            isActive: nextActive
          };
          saveDadaProfile(newDada).catch((err) => console.warn('saveDadaProfile err:', err));
          return [newDada, ...prev];
        }
        if (targetDada) {
          saveDadaProfile(targetDada).catch((err) => console.warn('saveDadaProfile err:', err));
        }
        return updated;
      });
    }
  };

  // Menu Handlers
  const handleAddMenuItem = (newItemData: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...newItemData,
      id: 'menu-' + Date.now()
    };
    setMenuItems((prev) => [newItem, ...prev]);
    saveMenuItemToFirestore(newItem).catch((err) => {
      console.warn('Background saveMenuItemToFirestore error:', err);
    });
  };

  const handleUpdateMenuItem = (updatedItem: MenuItem) => {
    setMenuItems((prev) => prev.map((item) => (item.id === updatedItem.id ? updatedItem : item)));
    saveMenuItemToFirestore(updatedItem).catch((err) => {
      console.warn('Background updateMenuItemToFirestore error:', err);
    });
  };

  const handleDeleteMenuItem = (id: string) => {
    setMenuItems((prev) => prev.filter((item) => item.id !== id));
    deleteMenuItemFromFirestore(id).catch((err) => {
      console.warn('Background deleteMenuItemFromFirestore error:', err);
    });
  };

  // Auth Handlers
  const handleLoginSuccess = (partialUser: Partial<User>) => {
    const targetRole = partialUser.role || 'client';

    if (targetRole === 'admin') {
      const adminUser: User = {
        id: partialUser.id,
        fullName: partialUser.fullName || 'Administrateur Dada Kitchen',
        email: (partialUser.email || '').trim().toLowerCase(),
        phone: '',
        city: 'Casablanca',
        deliveryAddress: '',
        avatar: partialUser.avatar,
        role: 'admin',
        approvalStatus: 'APPROVED',
        isLoggedIn: true
      };
      setAdminVerified(true);
      setAuthResolved(true);
      setUser(adminUser);
      localStorage.setItem('dada_kitchen_user', JSON.stringify(adminUser));
      setAuthStep('AUTHENTICATED');
      return;
    }

    const cleanPhone = (partialUser.phone || '06 61 23 45 67').trim();
    const normalized = cleanPhone.replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '') || 'custom';
    const isProf = targetRole === 'dada' || targetRole === 'traiteur';
    const kitchenId = partialUser.dadaId || (isProf ? ((targetRole === 'dada' ? 'dada-' : 'traiteur-') + normalized) : undefined);
    const partnerApprovalStatus = isPartnerRole(targetRole)
      ? normalizePartnerApprovalStatus(partialUser.approvalStatus)
      : 'APPROVED';

    const updatedUser: User = {
      id: partialUser.id,
      docId: partialUser.docId || (partialUser.id ? `${targetRole}_${partialUser.id}` : undefined),
      fullName: partialUser.fullName || '',
      email: (partialUser.email || '').trim().toLowerCase(),
      phone: cleanPhone,
      city: partialUser.city || 'Casablanca',
      deliveryAddress: partialUser.deliveryAddress || '',
      avatar: partialUser.avatar,
      cuisineName: isProf ? (partialUser.cuisineName || partialUser.fullName) : undefined,
      specialty: partialUser.specialty,
      experienceYears: partialUser.experienceYears,
      bio: partialUser.bio,
      dadaId: kitchenId,
      nationalId: partialUser.nationalId,
      motorcycleRegistration: partialUser.motorcycleRegistration,
      role: targetRole,
      approvalStatus: partnerApprovalStatus,
      reviewedAt: partialUser.reviewedAt,
      reviewedBy: partialUser.reviewedBy,
      createdAt: partialUser.createdAt,
      isLoggedIn: true
    };
    setAdminVerified(false);
    setUser(updatedUser);
    localStorage.setItem('dada_kitchen_user', JSON.stringify(updatedUser));
    setAuthStep('AUTHENTICATED');

    if (updatedUser.role === 'dada') {
      setActiveTab('MENU');
      const dadaId = kitchenId || 'dada-' + normalized;
      const existingDada = dadas.find((d) => d.id === dadaId || (d.phone && d.phone.replace(/\D/g, '') === normalized) || d.name === updatedUser.cuisineName);
      const isApproved = partnerApprovalStatus === 'APPROVED';

      const newDada: Dada = {
        id: existingDada?.id || dadaId,
        ownerUid: updatedUser.id,
        name: updatedUser.cuisineName || updatedUser.fullName || existingDada?.name || 'Dada Cuisinière',
        type: 'dada',
        phone: updatedUser.phone || existingDada?.phone,
        email: updatedUser.email || existingDada?.email,
        rating: existingDada?.rating || 5.0,
        reviewCount: existingDada?.reviewCount || 0,
        experienceYears: updatedUser.experienceYears || existingDada?.experienceYears || 10,
        avatar: updatedUser.avatar || existingDada?.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
        specialty: updatedUser.specialty || existingDada?.specialty || 'Plats traditionnels faits maison',
        location: updatedUser.deliveryAddress || existingDada?.location || 'Casablanca',
        bio: updatedUser.bio || existingDada?.bio || `Cuisine marocaine authentique et généreuse préparée par ${updatedUser.fullName}.`,
        approvalStatus: partnerApprovalStatus,
        isActive: isApproved ? (existingDada?.isActive !== false) : false
      };

      if (isApproved) {
        setDadas((prev) => {
          const existsIdx = prev.findIndex((d) => d.id === newDada.id || (d.phone && d.phone.replace(/\D/g, '') === normalized) || d.name === newDada.name);
          if (existsIdx >= 0) {
            const clone = [...prev];
            clone[existsIdx] = { ...clone[existsIdx], ...newDada };
            return clone;
          }
          return [newDada, ...prev];
        });
      }
      if (!existingDada || isApproved) {
        saveDadaProfile(newDada);
      }
    } else if (updatedUser.role === 'traiteur') {
      setActiveTab('MENU');
      const traiteurId = kitchenId || 'traiteur-' + normalized;
      const existingTraiteur = traiteurs.find((t) => t.id === traiteurId || (t.phone && t.phone.replace(/\D/g, '') === normalized) || t.name === updatedUser.cuisineName);
      const isApproved = partnerApprovalStatus === 'APPROVED';

      const newTraiteur: Dada = {
        id: existingTraiteur?.id || traiteurId,
        ownerUid: updatedUser.id,
        name: updatedUser.cuisineName || updatedUser.fullName || existingTraiteur?.name || 'Traiteur Réceptions',
        type: 'traiteur',
        phone: updatedUser.phone || existingTraiteur?.phone,
        email: updatedUser.email || existingTraiteur?.email,
        rating: existingTraiteur?.rating || 5.0,
        reviewCount: existingTraiteur?.reviewCount || 0,
        experienceYears: updatedUser.experienceYears || existingTraiteur?.experienceYears || 15,
        avatar: updatedUser.avatar || existingTraiteur?.avatar || 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=200',
        specialty: updatedUser.specialty || existingTraiteur?.specialty || 'Buffets marocains & Grands événements',
        location: updatedUser.deliveryAddress || existingTraiteur?.location || 'Casablanca & Régions',
        bio: updatedUser.bio || existingTraiteur?.bio || `Service traiteur d'exception dirigé par ${updatedUser.fullName}.`,
        approvalStatus: partnerApprovalStatus,
        isActive: isApproved ? (existingTraiteur?.isActive !== false) : false
      };

      if (isApproved) {
        setTraiteurs((prev) => {
          const existsIdx = prev.findIndex((t) => t.id === newTraiteur.id || (t.phone && t.phone.replace(/\D/g, '') === normalized) || t.name === newTraiteur.name);
          if (existsIdx >= 0) {
            const clone = [...prev];
            clone[existsIdx] = { ...clone[existsIdx], ...newTraiteur };
            return clone;
          }
          return [newTraiteur, ...prev];
        });
      }
      if (!existingTraiteur || isApproved) {
        saveTraiteurProfile(newTraiteur);
      }
    } else if (updatedUser.role === 'driver') {
      setSelectedDada(null);
      setActiveTab('ORDERS');
    } else {
      setActiveTab('DADAS');
      // If the client registered or has a deliveryAddress, set it as their primary address immediately
      if (updatedUser.deliveryAddress && updatedUser.deliveryAddress.trim()) {
        const fullAddr = updatedUser.deliveryAddress.trim();
        if (!fullAddr.includes('Appartement 12, Résidence Les Almohades')) {
          setAddresses((prev) => {
            const nonMock = prev.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id));
            const existing = nonMock.find(
              (a) => a.fullAddress.toLowerCase() === fullAddr.toLowerCase() || a.name === 'Adresse principale'
            );
            if (existing) {
              setSelectedAddressId(existing.id);
              return nonMock.map((a) => ({
                ...a,
                fullAddress: a.id === existing.id ? fullAddr : a.fullAddress,
                isDefault: a.id === existing.id
              }));
            }
            const primaryAddr: Address = {
              id: 'addr-client-' + (updatedUser.id || normalized || Date.now()),
              name: 'Adresse principale',
              city: updatedUser.city || 'Casablanca',
              district: fullAddr.split(',')[1]?.trim() || 'Casablanca',
              fullAddress: fullAddr,
              isDefault: true,
              type: 'home'
            };
            setSelectedAddressId(primaryAddr.id);
            saveAddressToFirestore(primaryAddr).catch((e) => console.warn('saveAddress err:', e));
            return [primaryAddr, ...nonMock.map((a) => ({ ...a, isDefault: false }))];
          });
        }
      }

      // Direct check: immediately trigger rating pop-up if a delivered unrated order exists for this client
      setTimeout(() => {
        const pendingOrderId = localStorage.getItem('dada_kitchen_pending_rating_order_id');
        setOrders((currentOrders) => {
          const deliveredUnratedOrders = currentOrders.filter((o) => {
            const isDelivered = o.status === 'DELIVERED';
            const isNotRated = !o.rated;
            const isNotDismissed = !dismissedRatingPromptIds.includes(o.id);
            return isDelivered && isNotRated && isNotDismissed && isOrderBelongingToClient(o, updatedUser);
          });
          if (deliveredUnratedOrders.length > 0) {
            const targetOrder =
              (pendingOrderId && deliveredUnratedOrders.find((o) => o.id === pendingOrderId)) ||
              deliveredUnratedOrders.find((o) => o.needsClientRating) ||
              [...deliveredUnratedOrders].sort((a, b) => {
                const timeA = a.deliveredAt || a.createdAt || 0;
                const timeB = b.deliveredAt || b.createdAt || 0;
                return timeB - timeA;
              })[0];
            if (targetOrder) {
              setRatingOrder(targetOrder);
            }
          }
          return currentOrders;
        });
      }, 250);
    }
    saveUserProfile(updatedUser);
  };

  const handleLogout = () => {
    logOutFirebase().catch(() => {});
    const loggedOutUser: User = {
      fullName: '',
      email: '',
      phone: '',
      city: 'Casablanca',
      deliveryAddress: '',
      isLoggedIn: false,
      role: 'client'
    };
    setAdminVerified(false);
    setUser(loggedOutUser);
    localStorage.removeItem('dada_kitchen_user');
    setAuthStep('LOGIN');
    setActiveTab('DADAS');
  };

  // Cart Handlers
  const handleAddToCart = (
    item: MenuItem,
    dadaName: string,
    quantity: number,
    deliverySlot: string,
    specialInstructions: string,
    deliveryDate?: string
  ) => {
    const newItem: CartItem = {
      id: 'cart-' + Date.now(),
      menuItem: item,
      dadaName,
      deliverySlot,
      deliveryDate,
      quantity,
      specialInstructions
    };
    setCart((prev) => [...prev, newItem]);
  };

  // Checkout Handler
  const handleConfirmCheckout = () => {
    if (cart.length === 0) return;

    const cleanAddrs = addresses.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id));
    const chosenAddr =
      cleanAddrs.find((a) => a.id === selectedAddressId) ||
      cleanAddrs.find((a) => a.isDefault) ||
      cleanAddrs[0];
    const totalCartPrice = cart.reduce((acc, c) => acc + c.menuItem.price * c.quantity, 0);

    const firstDish = cart[0]?.menuItem;
    const targetKitchen = [...dadas, ...traiteurs].find(
      (k) => k.id === firstDish?.dadaId || k.name === cart[0]?.dadaName
    );
    const orderType: 'dada' | 'traiteur' =
      selectedDada?.type === 'traiteur' || targetKitchen?.type === 'traiteur' || (firstDish?.dadaId && firstDish.dadaId.startsWith('traiteur'))
        ? 'traiteur'
        : 'dada';
    const orderDadaId = selectedDada?.id || targetKitchen?.id || firstDish?.dadaId || '';

    const kitchenAddress =
      targetKitchen?.location ||
      selectedDada?.location ||
      (orderType === 'traiteur' ? '24 Boulevard Massira Al Khadra, Maarif, Casablanca' : '18 Rue Jean Jaurès, Maarif, Casablanca');
    const kitchenPhone =
      targetKitchen?.phone ||
      selectedDada?.phone ||
      (orderType === 'traiteur' ? '06 61 00 00 11' : '06 61 00 00 01');

    const newOrder: Order = {
      id: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
      userId: user.id || user.phone || 'client-default',
      customerName: user.fullName || 'Client Dada',
      customerPhone: user.phone || '0661234567',
      deliveryAddress: chosenAddr?.fullAddress || user.deliveryAddress || 'Casablanca',
      date: orderType === 'traiteur' && cart[0]?.deliveryDate ? cart[0].deliveryDate : "Aujourd'hui",
      deliverySlot:
        orderType === 'traiteur'
          ? (cart[0]?.deliveryDate
              ? `Livraison le ${cart[0].deliveryDate}`
              : 'Sur commande / Événement')
          : (cart[0]?.deliverySlot || '12h - 13h'),
      items: [...cart],
      totalPrice: totalCartPrice,
      status: 'CONFIRMED',
      isValidated: false,
      isAccepted: false,
      isRejected: false,
      isArchived: false,
      dadaName: cart[0]?.dadaName || (orderType === 'traiteur' ? 'Traiteur Réceptions' : 'Dada Kitchen'),
      dadaAvatar: selectedDada?.avatar || targetKitchen?.avatar || 'https://lh3.googleusercontent.com/aida-public/AB6AXuDwBmQdaXykA3KXbNc5LF7w56kFWjYGsMCyMArP-EnLaa0sezuh8L_D25IahG0fsDtBztQpZqMZBzBJtiJxl-bc7WWDICcbF09DqzogMPWoPpvzJdjVEF2zLCbm_A8Yxtjv31Q2T2OeyL86ur6nD1yV_FRHA96Pm5lBv2lFnTBHn_SnCawLs_VQtBJ3F2C1npFfSHsVd5kEK6jr0EOUdXXZrYVQpRCEpYUAehWQXfvCcXwG-JeeSiM2OlY0RrKIG1rv0jI7q5Vk0IE',
      dadaId: orderDadaId,
      dadaAddress: kitchenAddress,
      dadaPhone: kitchenPhone,
      type: orderType,
      createdAt: Date.now()
    };

    // Save order to Firestore
    saveOrderToFirestore(newOrder).catch((err) => {
      console.warn('saveOrderToFirestore error:', err);
    });

    // Synchronize Menu Items stock: Deduct ordered quantities from available dishes and save to Firestore
    setMenuItems((prevMenuItems) => {
      return prevMenuItems.map((item) => {
        const cartMatches = cart.filter(
          (c) => c.menuItem.id === item.id || (c.menuItem.name === item.name && c.menuItem.dadaId === item.dadaId)
        );
        const orderedQty = cartMatches.reduce((sum, c) => sum + c.quantity, 0);

        if (orderedQty > 0) {
          const currentCount = item.remainingCount !== undefined ? item.remainingCount : 20;
          const nextCount = Math.max(0, currentCount - orderedQty);
          const updatedItem = {
            ...item,
            remainingCount: nextCount
          };
          saveMenuItemToFirestore(updatedItem).catch((err) => {
            console.warn('saveMenuItemToFirestore stock update error:', err);
          });
          return updatedItem;
        }
        return item;
      });
    });

    // Automatically archive any unaccepted / refused order into history
    setOrders((prev) => {
      const updatedPrev = prev.map((o) => {
        if (o.isRejected && !o.isArchived) {
          const archived: Order = {
            ...o,
            isArchived: true,
            status: 'CANCELLED'
          };
          saveOrderToFirestore(archived).catch((err) => console.warn('archive order error:', err));
          return archived;
        }
        return o;
      });
      return [newOrder, ...updatedPrev];
    });

    setCart([]);
    setShowAddressSelectionModal(false);
    setSelectedDada(null);
    setActiveTab('ORDERS');

    if (chosenAddr) {
      setUser((prev) => ({ ...prev, deliveryAddress: chosenAddr.fullAddress }));
    }
  };

  // Rating Submit Handler - persists review in Firestore and updates kitchen stats
  const handleSubmitRating = (orderId: string, rating: number, comment: string) => {
    const targetOrder = orders.find((o) => o.id === orderId);

    // Mark as dismissed and clear pending rating prompt
    setDismissedRatingPromptIds((prev) => {
      if (prev.includes(orderId)) return prev;
      const next = [...prev, orderId];
      try {
        localStorage.setItem('dada_kitchen_dismissed_rating_prompts', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
    try {
      if (localStorage.getItem('dada_kitchen_pending_rating_order_id') === orderId) {
        localStorage.removeItem('dada_kitchen_pending_rating_order_id');
      }
    } catch (e) {}

    // 1. Update Order in state and Firestore
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated: Order = {
            ...o,
            rated: true,
            userRating: rating,
            userComment: comment,
            needsClientRating: false
          };
          saveOrderToFirestore(updated).catch((err) => console.warn('saveOrder rating err:', err));
          return updated;
        }
        return o;
      })
    );

    // 2. Create and persist new Review record in Firestore & local state
    const dish = targetOrder?.items?.[0]?.menuItem;
    const targetDadaId = dish?.dadaId || '';
    const newReview: Review = {
      id: 'rev-' + Date.now(),
      dadaId: targetDadaId,
      dadaName: targetOrder?.dadaName || 'Dada Kitchen',
      userName: user.fullName || 'Client vérifié',
      userAvatar: user.avatar,
      rating,
      comment: comment.trim() || 'Repas savoureux préparé avec soin et authenticité.',
      date: "Aujourd'hui",
      orderId,
      dishName: dish?.name
    };

    // Save review to Firestore
    saveReviewToFirestore(newReview).catch((err) => console.warn('saveReviewToFirestore err:', err));

    // Update local reviews list immediately
    const nextReviews = [newReview, ...reviews];
    setReviews(nextReviews);

    // 3. Update target kitchen rating & reviewCount in Firestore
    const targetKitchen = [...dadas, ...traiteurs].find(
      (k) => k.id === targetDadaId || k.name === targetOrder?.dadaName || (k.phone && k.phone === targetDadaId)
    );
    if (targetKitchen) {
      const stats = calculateKitchenRating(targetKitchen, nextReviews);
      const updatedKitchen: Dada = {
        ...targetKitchen,
        rating: stats.rating,
        reviewCount: stats.reviewCount
      };
      if (targetKitchen.type === 'traiteur') {
        saveTraiteurProfile(updatedKitchen).catch((err) => console.warn('saveTraiteur rating sync err:', err));
      } else {
        saveDadaProfile(updatedKitchen).catch((err) => console.warn('saveDada rating sync err:', err));
      }
    }
  };

  // Reorder Handler
  const handleReorder = (order: Order) => {
    const reorderedItems: CartItem[] = order.items.map((item, idx) => ({
      ...item,
      id: 'cart-reorder-' + Date.now() + '-' + idx
    }));
    setCart(reorderedItems);
    setShowAddressSelectionModal(true);
  };

  // Validate Order Handler
  const handleValidateOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated = { ...o, isValidated: true };
          saveOrderToFirestore(updated).catch((err) => console.warn('saveOrder validate err:', err));
          return updated;
        }
        return o;
      })
    );
  };

  // Accept Order Handler (for Dada / Traiteur)
  const handleAcceptOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated: Order = {
            ...o,
            isAccepted: true,
            isRejected: false
          };
          saveOrderToFirestore(updated).catch((err) => console.warn('saveOrder accept err:', err));
          return updated;
        }
        return o;
      })
    );
  };

  // Refuse Order Handler (for Dada / Traiteur)
  const handleRefuseOrder = (orderId: string) => {
    const orderToRefuse = orders.find((o) => o.id === orderId);
    if (orderToRefuse) {
      // Restore remainingCount in menuItems
      setMenuItems((prevMenuItems) => {
        return prevMenuItems.map((item) => {
          const itemMatches = orderToRefuse.items.filter(
            (c) => c.menuItem.id === item.id || (c.menuItem.name === item.name && c.menuItem.dadaId === item.dadaId)
          );
          const qtyToRestore = itemMatches.reduce((sum, c) => sum + c.quantity, 0);
          if (qtyToRestore > 0 && item.remainingCount !== undefined) {
            const restored = {
              ...item,
              remainingCount: item.remainingCount + qtyToRestore
            };
            saveMenuItemToFirestore(restored).catch((err) => console.warn('restore stock on refusal err:', err));
            return restored;
          }
          return item;
        });
      });
    }

    const isTraiteurOrder = orderToRefuse
      ? orderToRefuse.type === 'traiteur' ||
        (orderToRefuse.dadaId && orderToRefuse.dadaId.startsWith('traiteur')) ||
        (orderToRefuse.dadaName && /traiteur/i.test(orderToRefuse.dadaName))
      : false;

    const rejectionMsg = isTraiteurOrder
      ? 'La commande a été annulée pour des raisons techniques, prière de choisir un autre traiteur.'
      : 'La commande a été annulée pour des raisons techniques, prière de choisir une autre dada.';

    // Clear this order from seen cancellations so the client will receive the popup
    setSeenCancellationIds((prev) => {
      const next = prev.filter((id) => id !== orderId);
      try {
        localStorage.setItem('dada_kitchen_seen_cancellations', JSON.stringify(next));
      } catch (e) {}
      return next;
    });

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated: Order = {
            ...o,
            isRejected: true,
            isAccepted: false,
            status: 'CANCELLED',
            isArchived: true,
            cancelledByKitchen: true,
            rejectionMessage: rejectionMsg
          };
          saveOrderToFirestore(updated).catch((err) => console.warn('saveOrder refuse err:', err));
          return updated;
        }
        return o;
      })
    );
  };

  // Delete Order Handler
  const handleDeleteOrder = (orderId: string) => {
    const orderToDelete = orders.find((o) => o.id === orderId);
    if (orderToDelete) {
      // Restore remainingCount in menuItems if appropriate
      setMenuItems((prevMenuItems) => {
        return prevMenuItems.map((item) => {
          const itemMatches = orderToDelete.items.filter(
            (c) => c.menuItem.id === item.id || (c.menuItem.name === item.name && c.menuItem.dadaId === item.dadaId)
          );
          const qtyToRestore = itemMatches.reduce((sum, c) => sum + c.quantity, 0);
          if (qtyToRestore > 0 && item.remainingCount !== undefined) {
            const restored = {
              ...item,
              remainingCount: item.remainingCount + qtyToRestore
            };
            saveMenuItemToFirestore(restored).catch((err) => console.warn('restore stock err:', err));
            return restored;
          }
          return item;
        });
      });
    }

    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    deleteOrderFromFirestore(orderId).catch((err) => console.warn('deleteOrder err:', err));
  };

  // Deliver Order Handler (for Driver)
  const handleDeliverOrder = (orderId: string) => {
    const now = Date.now();

    // Mark as pending rating so that client receives it immediately (if logged in) or right after logging in
    try {
      localStorage.setItem('dada_kitchen_pending_rating_order_id', orderId);
      localStorage.setItem('dada_kitchen_pending_rating_time', String(now));
    } catch (e) {}

    // Ensure order is not marked dismissed so client gets prompted
    setDismissedRatingPromptIds((prev) => {
      const next = prev.filter((id) => id !== orderId);
      try {
        localStorage.setItem('dada_kitchen_dismissed_rating_prompts', JSON.stringify(next));
      } catch (e) {}
      return next;
    });

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated: Order = {
            ...o,
            status: 'DELIVERED',
            isValidated: true,
            isArchived: true,
            deliveredAt: now,
            needsClientRating: true,
            rated: false,
            driverId: user?.id || user?.phone || 'driver-current',
            driverPhone: user?.phone,
            driverName: user?.fullName || 'Livreur Dada',
            deliveredByDriverId: user?.id || user?.phone || 'driver-current',
            deliveredByDriverName: user?.fullName || 'Livreur Dada'
          };
          saveOrderToFirestore(updated).catch((err) => console.warn('saveOrder deliver err:', err));
          return updated;
        }
        return o;
      })
    );

    if (user.role === 'driver') {
      const nextCount = (user.deliveriesCount ?? 0) + 1;
      const updatedUser = {
        ...user,
        deliveriesCount: nextCount
      };
      setUser(updatedUser);
      saveUserProfile(updatedUser).catch((err) => console.warn('saveUserProfile driver count err:', err));
    }

    // Cross-tab broadcast to notify any open client tab immediately
    try {
      const channel = new BroadcastChannel('dada_kitchen_sync');
      channel.postMessage({ type: 'ORDER_DELIVERED', orderId, timestamp: now });
      channel.close();
    } catch (e) {}
  };

  const handleSavePersonalInfo = (updatedUserData: Partial<User>, updatedDadaData?: Partial<Dada>) => {
    const oldPhone = user.phone;
    const updatedUser = {
      ...user,
      ...updatedUserData
    };
    setUser(updatedUser);
    localStorage.setItem('dada_kitchen_user', JSON.stringify(updatedUser));
    saveUserProfile(updatedUser).catch((err) => console.warn('saveUserProfile err:', err));

    // Update in stored accounts list
    try {
      const raw = localStorage.getItem('dada_kitchen_accounts');
      if (raw) {
        const accounts: User[] = JSON.parse(raw);
        const updatedAccounts = accounts.map((acc) => {
          if (acc.phone === oldPhone || acc.email === user.email || acc.fullName === user.fullName) {
            return { ...acc, ...updatedUserData };
          }
          return acc;
        });
        localStorage.setItem('dada_kitchen_accounts', JSON.stringify(updatedAccounts));
      }
    } catch (e) {
      console.error(e);
    }

    if (updatedDadaData) {
      if (user.role === 'traiteur') {
        setTraiteurs((prev) => {
          const matchIdx = prev.findIndex(
            (t) => t.id === currentKitchenId || t.id === user.phone || t.name === user.cuisineName || t.name === user.fullName
          );
          if (matchIdx >= 0) {
            const next = [...prev];
            const updated = { ...next[matchIdx], ...updatedDadaData };
            next[matchIdx] = updated;
            saveTraiteurProfile(updated).catch((err) => console.warn('saveTraiteurProfile err:', err));
            return next;
          }
          return prev;
        });
      } else if (user.role === 'dada') {
        setDadas((prev) => {
          const matchIdx = prev.findIndex(
            (d) => d.id === currentKitchenId || d.id === user.phone || d.name === user.cuisineName || d.name === user.fullName
          );
          if (matchIdx >= 0) {
            const next = [...prev];
            const updated = { ...next[matchIdx], ...updatedDadaData };
            next[matchIdx] = updated;
            saveDadaProfile(updated).catch((err) => console.warn('saveDadaProfile err:', err));
            return next;
          }
          return prev;
        });
      }
    }
  };

  const handleToggleDriverOnline = () => {
    setUser((prev) => {
      const updated: User = {
        ...prev,
        isOnline: prev.isOnline === false ? true : false
      };
      localStorage.setItem('dada_kitchen_user', JSON.stringify(updated));
      saveUserProfile(updated).catch((err) => console.warn('saveUserProfile online err:', err));
      return updated;
    });
  };

  // Address Handlers
  const handleSaveNewAddress = (newAddr: Address) => {
    setAddresses((prev) => [newAddr, ...prev]);
    setSelectedAddressId(newAddr.id);
    saveAddressToFirestore(newAddr).catch((err) => console.warn('saveAddressToFirestore err:', err));
  };

  const handleUpdateAddress = (updatedAddr: Address) => {
    setAddresses((prev) =>
      prev.map((a) => (a.id === updatedAddr.id ? updatedAddr : a))
    );
    saveAddressToFirestore(updatedAddr).catch((err) => console.warn('saveAddressToFirestore err:', err));
    // If updating the active user's delivery address
    if (updatedAddr.isDefault || addresses.find((a) => a.id === updatedAddr.id)?.isDefault) {
      setUser((prev) => {
        const updated = {
          ...prev,
          deliveryAddress: updatedAddr.fullAddress,
          city: updatedAddr.city,
          ...(typeof updatedAddr.lat === 'number' && typeof updatedAddr.lng === 'number'
            ? { lat: updatedAddr.lat, lng: updatedAddr.lng }
            : {})
        };
        saveUserProfile(updated).catch((err) => console.warn('saveUserProfile err:', err));
        return updated;
      });
    }
  };

  const handleDeleteAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    deleteAddressFromFirestore(id).catch((err) => console.warn('deleteAddressFromFirestore err:', err));
  };

  const handleSetDefaultAddress = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => {
        const updated = {
          ...a,
          isDefault: a.id === id
        };
        saveAddressToFirestore(updated).catch((err) => console.warn('saveAddressToFirestore err:', err));
        return updated;
      })
    );
  };

  // Unauthenticated Flow
  if (!user.isLoggedIn || authStep !== 'AUTHENTICATED') {
    return (
      <MobileFrame>
        <AuthScreen
          authStep={authStep}
          setAuthStep={setAuthStep}
          onLoginSuccess={handleLoginSuccess}
        />
      </MobileFrame>
    );
  }

  // Separated Administration Platform (Auto-detected via Google Sign-In on Web & Mobile)
  if (user.role === 'admin') {
    if (!adminVerified) {
      return (
        <div className="min-h-screen bg-[#fffaf0] flex flex-col items-center justify-center gap-3 p-6 text-center font-['Be_Vietnam_Pro',sans-serif]">
          <span className="material-symbols-outlined text-4xl text-[#e65100] animate-spin">
            progress_activity
          </span>
          <p className="text-sm font-semibold text-[#57423d]">
            {authResolved ? 'Redirection en cours...' : 'Vérification de la session administrateur...'}
          </p>
        </div>
      );
    }
    return <AdminDashboard adminUser={user} onLogout={handleLogout} />;
  }

  // Partner Verification Gate: BOTH PENDING and REJECTED partners see the identical calm waiting screen
  if (isPartnerRole(user.role) && !isPartnerApproved(user)) {
    return (
      <MobileFrame>
        <PartnerPendingScreen user={user} onLogout={handleLogout} />
      </MobileFrame>
    );
  }

  // Active Orders Count
  const activeOrdersCount = orders.filter((o) => {
    if (o.isArchived || o.status === 'CANCELLED' || o.status === 'DELIVERED') {
      return false;
    }
    const isOrderTraiteur =
      o.type === 'traiteur' ||
      (o.dadaId && o.dadaId.startsWith('traiteur')) ||
      (o.dadaName && /traiteur/i.test(o.dadaName)) ||
      o.items.some((i) => (i.menuItem.dadaId && i.menuItem.dadaId.startsWith('traiteur')) || (i.dadaName && /traiteur/i.test(i.dadaName)));

    if (user.role === 'dada') {
      if (isOrderTraiteur) return false;
      const match =
        o.dadaName === user.cuisineName ||
        o.dadaName === user.fullName ||
        (user.dadaId && (o.dadaName === user.dadaId || o.dadaId === user.dadaId)) ||
        o.items.some(
          (i) =>
            i.dadaName === user.cuisineName ||
            i.dadaName === user.fullName ||
            i.menuItem.dadaId === user.dadaId ||
            i.menuItem.dadaId === user.phone
        );
      return match ? o.status === 'CONFIRMED' && !o.isAccepted && !o.isRejected : false;
    }

    if (user.role === 'traiteur') {
      if (!isOrderTraiteur) return false;
      const match =
        o.dadaName === user.cuisineName ||
        o.dadaName === user.fullName ||
        (user.dadaId && (o.dadaName === user.dadaId || o.dadaId === user.dadaId)) ||
        o.items.some(
          (i) =>
            i.dadaName === user.cuisineName ||
            i.dadaName === user.fullName ||
            i.menuItem.dadaId === user.dadaId ||
            i.menuItem.dadaId === user.phone
        );
      return match ? o.status === 'CONFIRMED' && !o.isAccepted && !o.isRejected : false;
    }

    if (user.role === 'driver') {
      // Driver counts only actual active orders ready to be delivered (accepted by Dada, not mock, not rejected/delivered)
      const isMock = ['ORD-8942', 'ORD-7210', 'ORD-5100', 'ORD-4820'].includes(o.id);
      if (isMock) return false;
      return !isOrderTraiteur && Boolean(o.isAccepted) && !o.isRejected && o.status === 'CONFIRMED';
    }

    // Client profile: count only their own active orders
    const userPhoneNorm = (user.phone || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
    const isMyOrder =
      (o.userId && (o.userId === user.id || (userPhoneNorm && o.userId.replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '') === userPhoneNorm))) ||
      (o.customerPhone && userPhoneNorm && o.customerPhone.replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '') === userPhoneNorm) ||
      ((userPhoneNorm === '661234567' || !userPhoneNorm) && (!o.userId || o.customerName === 'Sidi Ahmed'));

    return isMyOrder && o.status === 'CONFIRMED';
  }).length;

  return (
    <div className="min-h-screen bg-[#fffaf0] text-[#001f29] font-['Be_Vietnam_Pro',sans-serif]">
      {/* Top Header */}
      {!selectedDada && !subScreen && (
        <Header
          user={user}
          title="Dada Kitchen"
          onOpenProfile={() => {
            setSubScreen(null);
            setActiveTab('PROFILE');
          }}
          onOpenAddressModal={user.role === 'client' ? () => setShowAddressSelectionModal(true) : undefined}
          onToggleDriverOnline={handleToggleDriverOnline}
        />
      )}

      {/* Main Screen Views */}
      <main>
        {/* Sub-Screen: Carnet d'adresses */}
        {subScreen === 'CARNET_ADDRESSES' ? (
          <AddressBookScreen
            addresses={addresses.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id))}
            onBack={() => setSubScreen(null)}
            onOpenAddNewAddress={() => setShowNewAddressModal(true)}
            onEditAddress={(addr) => setEditingAddress(addr)}
            onDeleteAddress={handleDeleteAddress}
            onSetDefaultAddress={handleSetDefaultAddress}
          />
        ) : currentSelectedDada ? (
          /* Sub-Screen: Dada/Traiteur Detail & Menu */
          <DadaDetailScreen
            dada={currentSelectedDada}
            menuItems={menuItems}
            reviews={reviews}
            cart={cart}
            isFavorite={favoriteIds.includes(currentSelectedDada.id)}
            onToggleFavorite={handleToggleFavorite}
            onBack={() => setSelectedDada(null)}
            onSelectItem={(item, selectedDay) => setCustomizingItem({ item, dada: currentSelectedDada, selectedDay })}
            onViewBasket={() => setShowAddressSelectionModal(true)}
          />
        ) : (
          /* Client & Dada/Traiteur Primary Tabs */
          <>
            {activeTab === 'DADAS' && (
              <DadasTab
                dadas={computedDadas}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                onSelectDada={(dada) => setSelectedDada(dada)}
              />
            )}

            {activeTab === 'TRAITEURS' && (
              <TraiteursTab
                traiteurs={computedTraiteurs}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                onSelectTraiteur={(traiteur) => setSelectedDada(traiteur)}
              />
            )}

            {activeTab === 'ORDERS' && (
              <OrdersTab
                orders={orders}
                user={user}
                dadas={computedDadas}
                traiteurs={computedTraiteurs}
                onOpenRatingModal={(order) => setRatingOrder(order)}
                onReorder={handleReorder}
                onValidateOrder={handleValidateOrder}
                onDeleteOrder={handleDeleteOrder}
                onAcceptOrder={handleAcceptOrder}
                onRefuseOrder={handleRefuseOrder}
                onDeliverOrder={handleDeliverOrder}
                onSelectOtherDada={() => setActiveTab('DADAS')}
                onSelectOtherTraiteur={() => setActiveTab('TRAITEURS')}
              />
            )}

            {activeTab === 'MENU' && (
              <MenuManagementTab
                user={user}
                menuItems={menuItems}
                reviews={reviews}
                onAddMenuItem={handleAddMenuItem}
                onUpdateMenuItem={handleUpdateMenuItem}
                onDeleteMenuItem={handleDeleteMenuItem}
                isKitchenActive={isCurrentKitchenActive}
                onToggleKitchenActive={handleToggleKitchenActive}
              />
            )}

            {activeTab === 'PROFILE' && (
              <ProfileTab
                user={user}
                onOpenAddressBook={() => setSubScreen('CARNET_ADDRESSES')}
                onLogout={handleLogout}
                onOpenPersonalInfo={() => setShowPersonalInfoModal(true)}
                onOpenNotifications={() => setShowNotificationsModal(true)}
                onUpdateAvatar={(newAvatar) => handleSavePersonalInfo({ avatar: newAvatar }, { avatar: newAvatar })}
                onToggleDriverOnline={handleToggleDriverOnline}
              />
            )}
          </>
        )}
      </main>

      {/* Modals & Bottom Sheets */}

      {/* 1. Personal Info Edit Modal */}
      {showPersonalInfoModal && (
        <PersonalInfoModal
          user={user}
          onClose={() => setShowPersonalInfoModal(false)}
          onSave={handleSavePersonalInfo}
        />
      )}

      {/* 2. Notifications Modal */}
      {showNotificationsModal && (
        <NotificationsModal
          user={user}
          onClose={() => setShowNotificationsModal(false)}
        />
      )}

      {/* 2. Item Customization Bottom Sheet */}
      {customizingItem && (
        <ItemCustomizeModal
          item={customizingItem.item}
          dada={customizingItem.dada}
          selectedDay={customizingItem.selectedDay}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={handleAddToCart}
          cart={cart}
        />
      )}

      {/* 2. Address Selection Modal */}
      {showAddressSelectionModal && (
        <AddressSelectionModal
          addresses={addresses.filter((a) => !['addr-1', 'addr-2', 'addr-3'].includes(a.id))}
          selectedAddressId={selectedAddressId}
          onSelectAddress={(addr) => setSelectedAddressId(addr.id)}
          onOpenAddNewAddress={() => setShowNewAddressModal(true)}
          onEditAddress={(addr) => setEditingAddress(addr)}
          onClose={() => setShowAddressSelectionModal(false)}
          onConfirm={handleConfirmCheckout}
        />
      )}

      {/* 3. New Address Modal */}
      {showNewAddressModal && (
        <NewAddressModal
          onClose={() => setShowNewAddressModal(false)}
          onSaveAddress={handleSaveNewAddress}
        />
      )}

      {/* 3b. Edit Address Modal */}
      {editingAddress && (
        <EditAddressModal
          address={editingAddress}
          onClose={() => setEditingAddress(null)}
          onSaveAddress={handleUpdateAddress}
        />
      )}

      {/* 4. Rating Modal */}
      {ratingOrder && (
        <RatingModal
          order={ratingOrder}
          onClose={handleCloseRatingModal}
          onSubmitRating={handleSubmitRating}
        />
      )}

      {/* 5. Order Cancelled by Dada/Traiteur Modal Alert */}
      {cancelledOrderForModal && (
        <OrderCancelledModal
          order={cancelledOrderForModal}
          onClose={() => handleDismissCancellationModal()}
          onChooseAlternative={(type) => handleChooseAlternativeFromCancellationModal(type)}
        />
      )}

      {/* Bottom Navigation Shell */}
      {!selectedDada && !subScreen && (
        <BottomBar
          activeTab={activeTab}
          userRole={user.role}
          onTabChange={(tab) => {
            setSubScreen(null);
            setSelectedDada(null);
            setActiveTab(tab);
          }}
          orderCount={activeOrdersCount}
        />
      )}
    </div>
  );
}

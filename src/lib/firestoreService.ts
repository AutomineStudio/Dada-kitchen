import { db, auth } from './firebase';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import {
  Dada,
  MenuItem,
  User,
  Order,
  Address,
  Review,
  ApprovalStatus,
  AdminPartnerRecord
} from '../types';
import { INITIAL_ACCOUNTS } from '../data/mockData';

export const BOOTSTRAP_ADMIN_EMAIL = 'admin.dadakitchen@gmail.com';
export const SUPPORT_CONTACT_EMAIL = 'admin.dadakitchen@gmail.com';

export function normalizePartnerApprovalStatus(status?: string | null): ApprovalStatus {
  if (status === 'APPROVED') return 'APPROVED';
  if (status === 'REJECTED') return 'REJECTED';
  return 'PENDING';
}

export function isPartnerRole(role?: string | null): role is 'dada' | 'traiteur' | 'driver' {
  return role === 'dada' || role === 'traiteur' || role === 'driver';
}

export function isPartnerApproved(record?: { role?: string; approvalStatus?: string } | null): boolean {
  if (!record) return false;
  if (record.role === 'client' || record.role === 'admin') return true;
  if (isPartnerRole(record.role)) {
    return record.approvalStatus === 'APPROVED';
  }
  return record.approvalStatus === 'APPROVED';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const isOffline = error instanceof Error && (
    error.message.includes('offline') ||
    error.message.includes('unavailable') ||
    error.message.includes('failed to get document')
  );

  if (isOffline) {
    return null;
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Operation Info: ', JSON.stringify(errInfo));
  return errInfo;
}

// Check if signed-in Google account is an administrator (Method 3: bootstrap email OR Firebase Console `admins` collection)
export async function checkIsAdminUser(email?: string | null, uid?: string | null): Promise<boolean> {
  const normEmail = (email || '').trim().toLowerCase();
  if (!normEmail && !uid) return false;

  if (normEmail === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }

  try {
    if (normEmail) {
      const adminEmailDoc = await getDoc(doc(db, 'admins', normEmail));
      if (adminEmailDoc.exists() && adminEmailDoc.data()?.active !== false) {
        return true;
      }
    }
    if (uid) {
      const adminUidDoc = await getDoc(doc(db, 'admins', uid));
      if (adminUidDoc.exists() && adminUidDoc.data()?.active !== false) {
        return true;
      }
    }
  } catch (e) {
    // Non-admins querying non-existent admin doc or offline will safely resolve false
    return false;
  }

  return false;
}

// Helper to save document to firestore
async function saveToFirestore(collectionName: string, docId: string, data: any, opType: OperationType = OperationType.WRITE) {
  const payload = {
    ...data,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, collectionName, docId), payload, { merge: true });
  } catch (e) {
    handleFirestoreError(e, opType, `${collectionName}/${docId}`);
  }
}

// Helper to delete document from firestore
async function deleteFromFirestore(collectionName: string, docId: string) {
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (e) {
    handleFirestoreError(e, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

// 1. Save / Update Dada Profile in Firestore
export async function saveDadaProfile(dada: Dada) {
  const uid = auth.currentUser?.uid;
  const payload: Dada = {
    ...dada,
    ownerUid: dada.ownerUid || uid,
    approvalStatus: normalizePartnerApprovalStatus(dada.approvalStatus),
    isActive: dada.approvalStatus === 'APPROVED' ? dada.isActive !== false : false
  };
  await saveToFirestore('dadas', dada.id, payload, OperationType.WRITE);
}

// 2. Save / Update Traiteur Profile in Firestore
export async function saveTraiteurProfile(traiteur: Dada) {
  const uid = auth.currentUser?.uid;
  const payload: Dada = {
    ...traiteur,
    ownerUid: traiteur.ownerUid || uid,
    approvalStatus: normalizePartnerApprovalStatus(traiteur.approvalStatus),
    isActive: traiteur.approvalStatus === 'APPROVED' ? traiteur.isActive !== false : false
  };
  await saveToFirestore('traiteurs', traiteur.id, payload, OperationType.WRITE);
}

// Normalize phone string by stripping non-digits and leading country code / leading zero
export function normalizePhoneDigits(phone: string): string {
  if (!phone) return '';
  return phone.replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
}

const AI_STUDIO_DADA_IDS = ['dada-1', 'dada-2', 'dada-3', 'dada-4'];
const AI_STUDIO_TRAITEUR_IDS = ['traiteur-1', 'traiteur-2', 'traiteur-3', 'traiteur-4'];
const AI_STUDIO_PHONES = [
  '661000001', '661000002', '661000003', '661000004',
  '661000011', '661000012', '661000013', '661000014'
];

// Synchronous local & preloaded account lookup
export function findKnownAccountSynchronous(
  phone: string,
  targetRole?: 'client' | 'dada' | 'traiteur' | 'driver'
): User | null {
  const target = normalizePhoneDigits(phone);
  if (!target) return null;

  if ((targetRole === 'dada' || targetRole === 'traiteur') && AI_STUDIO_PHONES.includes(target)) {
    return null;
  }

  const fromInit = INITIAL_ACCOUNTS.find((a) => {
    const phoneMatch = normalizePhoneDigits(a.phone) === target;
    if (!phoneMatch) return false;
    return targetRole ? (a.role || 'client') === targetRole : true;
  });
  if (fromInit) return { ...fromInit, isLoggedIn: true };

  try {
    const rawAccounts = localStorage.getItem('dada_kitchen_accounts');
    if (rawAccounts) {
      const accounts: User[] = JSON.parse(rawAccounts);
      const found = accounts.find((acc) => {
        const phoneMatch = normalizePhoneDigits(acc.phone) === target;
        if (!phoneMatch) return false;
        if ((acc.role === 'dada' || acc.role === 'traiteur') && (
          AI_STUDIO_PHONES.includes(target) ||
          (acc.dadaId && (AI_STUDIO_DADA_IDS.includes(acc.dadaId) || AI_STUDIO_TRAITEUR_IDS.includes(acc.dadaId)))
        )) {
          return false;
        }
        return targetRole ? (acc.role || 'client') === targetRole : true;
      });
      if (found) return { ...found, isLoggedIn: true };
    }
  } catch (e) {}

  try {
    const rawUser = localStorage.getItem('dada_kitchen_user');
    if (rawUser) {
      const u: User = JSON.parse(rawUser);
      if (u.phone && normalizePhoneDigits(u.phone) === target) {
        if (!targetRole || (u.role || 'client') === targetRole) {
          if (!((u.role === 'dada' || u.role === 'traiteur') && AI_STUDIO_PHONES.includes(target))) {
            return { ...u, isLoggedIn: true };
          }
        }
      }
    }
  } catch (e) {}

  return null;
}

export async function lookupAccountByPhone(
  phone: string,
  targetRole?: 'client' | 'dada' | 'traiteur' | 'driver',
  firebaseUid?: string
): Promise<User | null> {
  const target = normalizePhoneDigits(phone);
  if (!target) return null;

  const localMatch = findKnownAccountSynchronous(phone, targetRole);

  try {
    if (targetRole && firebaseUid) {
      const roleDoc = await getDoc(doc(db, 'users', `${targetRole}_${firebaseUid}`));
      if (roleDoc.exists()) {
        const data = roleDoc.data() as User;
        const status = isPartnerRole(targetRole)
          ? normalizePartnerApprovalStatus(data.approvalStatus)
          : 'APPROVED';
        const userObj: User = {
          ...data,
          id: firebaseUid || data.id,
          docId: roleDoc.id,
          isLoggedIn: true,
          phone: data.phone || phone,
          role: targetRole,
          approvalStatus: status
        };
        cacheUserAccount(userObj);
        return userObj;
      }
    }

    if (firebaseUid) {
      const qUid = query(collection(db, 'users'), where('id', '==', firebaseUid));
      const snap = await getDocs(qUid);
      for (const d of snap.docs) {
        const data = d.data() as User;
        const docRole = data.role || 'client';
        if (!targetRole || docRole === targetRole) {
          const status = isPartnerRole(docRole)
            ? normalizePartnerApprovalStatus(data.approvalStatus)
            : 'APPROVED';
          const userObj: User = {
            ...data,
            id: firebaseUid,
            docId: d.id,
            isLoggedIn: true,
            phone: data.phone || phone,
            role: docRole,
            approvalStatus: status
          };
          cacheUserAccount(userObj);
          return userObj;
        }
      }
    }
  } catch (err) {
    console.warn('lookupAccountByPhone firestore lookup notice:', err);
  }

  if (localMatch) {
    if (firebaseUid && !localMatch.id) localMatch.id = firebaseUid;
    if (isPartnerRole(localMatch.role)) {
      localMatch.approvalStatus = normalizePartnerApprovalStatus(localMatch.approvalStatus);
    }
    cacheUserAccount(localMatch);
    return localMatch;
  }

  return null;
}

export function cacheUserAccount(user: User) {
  if (user.role === 'admin') return;
  try {
    const raw = localStorage.getItem('dada_kitchen_accounts');
    const list: User[] = raw ? JSON.parse(raw) : [];
    const norm = normalizePhoneDigits(user.phone);
    const userRole = user.role || 'client';
    const userEmail = (user.email || '').trim().toLowerCase();
    const userId = user.id;

    const idx = list.findIndex((a) => {
      const roleMatch = (a.role || 'client') === userRole;
      if (!roleMatch) return false;
      if (userId && a.id === userId) return true;
      if (norm && normalizePhoneDigits(a.phone) === norm) return true;
      if (userEmail && a.email && a.email.toLowerCase() === userEmail) return true;
      return false;
    });
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...user };
    } else {
      list.push(user);
    }
    localStorage.setItem('dada_kitchen_accounts', JSON.stringify(list));
  } catch (e) {}
}

// Helper to hydrate User from Firestore user doc + partner kitchen status
function mapFirestoreUserDoc(dId: string, data: User, firebaseUid?: string): User {
  const docRole = data.role || 'client';
  const status = isPartnerRole(docRole)
    ? normalizePartnerApprovalStatus(data.approvalStatus)
    : 'APPROVED';
  return {
    ...data,
    id: firebaseUid || data.id,
    docId: dId,
    isLoggedIn: true,
    role: docRole,
    approvalStatus: status
  };
}

// Lookup account by Google email or Firebase UID for a specific role
// Always checks Firestore FIRST so approvalStatus stays synchronized with Admin decisions!
export async function lookupAccountByGoogle(
  email: string,
  firebaseUid?: string,
  targetRole?: 'client' | 'dada' | 'traiteur' | 'driver'
): Promise<User | null> {
  const rawEmail = (email || '').trim();
  const normEmail = rawEmail.toLowerCase();
  if (!normEmail && !firebaseUid) return null;

  try {
    // 1. Direct role doc `${targetRole}_${firebaseUid}`
    if (targetRole && firebaseUid) {
      const directDocId = `${targetRole}_${firebaseUid}`;
      const directDoc = await getDoc(doc(db, 'users', directDocId));
      if (directDoc.exists()) {
        const userObj = mapFirestoreUserDoc(directDoc.id, directDoc.data() as User, firebaseUid);
        cacheUserAccount(userObj);
        return userObj;
      }
    }

    // 2. Targeted query by id == firebaseUid
    if (firebaseUid) {
      const qByUid = query(collection(db, 'users'), where('id', '==', firebaseUid));
      const uidSnap = await getDocs(qByUid);
      for (const d of uidSnap.docs) {
        const data = d.data() as User;
        const docRole = data.role || 'client';
        if (!targetRole || docRole === targetRole) {
          const userObj = mapFirestoreUserDoc(d.id, data, firebaseUid);
          cacheUserAccount(userObj);
          return userObj;
        }
      }
    }

    // 3. Targeted query by email
    const emailsToTry = Array.from(new Set([rawEmail, normEmail].filter(Boolean)));
    for (const candidateEmail of emailsToTry) {
      try {
        const qByEmail = query(collection(db, 'users'), where('email', '==', candidateEmail));
        const emailSnap = await getDocs(qByEmail);
        for (const d of emailSnap.docs) {
          const data = d.data() as User;
          const docRole = data.role || 'client';
          if (!targetRole || docRole === targetRole) {
            const userObj = mapFirestoreUserDoc(d.id, data, firebaseUid);
            cacheUserAccount(userObj);
            return userObj;
          }
        }
      } catch (innerErr) {
        // Fallback if email casing differs from token email in rules
      }
    }

    // 4. Fallback for legacy Dada / Traiteur kitchens stored directly in dadas / traiteurs collections
    if (targetRole === 'dada' || targetRole === 'traiteur') {
      const colName = targetRole === 'dada' ? 'dadas' : 'traiteurs';
      if (firebaseUid) {
        try {
          const qKitchenUid = query(collection(db, colName), where('ownerUid', '==', firebaseUid));
          const snap = await getDocs(qKitchenUid);
          if (!snap.empty) {
            const kd = snap.docs[0];
            const data = kd.data();
            const userObj: User = {
              id: firebaseUid,
              docId: `${targetRole}_${firebaseUid}`,
              fullName: data.name || (targetRole === 'dada' ? 'Dada Cuisinière' : 'Traiteur Réceptions'),
              cuisineName: data.name,
              specialty: data.specialty || '',
              experienceYears: data.experienceYears || 10,
              bio: data.bio || '',
              email: data.email || normEmail,
              phone: data.phone || '',
              city: 'Casablanca',
              deliveryAddress: data.location || 'Casablanca',
              lat: typeof data.lat === 'number' ? data.lat : undefined,
              lng: typeof data.lng === 'number' ? data.lng : undefined,
              role: targetRole,
              approvalStatus: normalizePartnerApprovalStatus(data.approvalStatus),
              reviewedAt: data.reviewedAt,
              reviewedBy: data.reviewedBy,
              isLoggedIn: true,
              dadaId: kd.id,
              avatar: data.avatar || ''
            };
            cacheUserAccount(userObj);
            return userObj;
          }
        } catch (e) {}
      }

      for (const candidateEmail of emailsToTry) {
        try {
          const qKitchenEmail = query(collection(db, colName), where('email', '==', candidateEmail));
          const snap = await getDocs(qKitchenEmail);
          if (!snap.empty) {
            const kd = snap.docs[0];
            const data = kd.data();
            const userObj: User = {
              id: firebaseUid || data.ownerUid,
              docId: firebaseUid ? `${targetRole}_${firebaseUid}` : undefined,
              fullName: data.name || (targetRole === 'dada' ? 'Dada Cuisinière' : 'Traiteur Réceptions'),
              cuisineName: data.name,
              specialty: data.specialty || '',
              experienceYears: data.experienceYears || 10,
              bio: data.bio || '',
              email: data.email || normEmail,
              phone: data.phone || '',
              city: 'Casablanca',
              deliveryAddress: data.location || 'Casablanca',
              lat: typeof data.lat === 'number' ? data.lat : undefined,
              lng: typeof data.lng === 'number' ? data.lng : undefined,
              role: targetRole,
              approvalStatus: normalizePartnerApprovalStatus(data.approvalStatus),
              reviewedAt: data.reviewedAt,
              reviewedBy: data.reviewedBy,
              isLoggedIn: true,
              dadaId: kd.id,
              avatar: data.avatar || ''
            };
            cacheUserAccount(userObj);
            return userObj;
          }
        } catch (e) {}
      }
    }
  } catch (err) {
    console.warn('lookupAccountByGoogle firestore lookup notice:', err);
  }

  // Fallback to localStorage only when Firestore lookup yielded nothing (offline cache)
  try {
    const rawAccounts = localStorage.getItem('dada_kitchen_accounts');
    if (rawAccounts) {
      const accounts: User[] = JSON.parse(rawAccounts);
      const found = accounts.find((acc) => {
        const emailMatch = normEmail && acc.email && acc.email.toLowerCase() === normEmail;
        const uidMatch = firebaseUid && (acc.id === firebaseUid || (acc as any).firebaseUid === firebaseUid);
        if (!emailMatch && !uidMatch) return false;
        return targetRole ? (acc.role || 'client') === targetRole : true;
      });
      if (found) {
        const docRole = found.role || 'client';
        return {
          ...found,
          isLoggedIn: true,
          approvalStatus: isPartnerRole(docRole)
            ? normalizePartnerApprovalStatus(found.approvalStatus)
            : 'APPROVED'
        };
      }
    }
  } catch (e) {}

  try {
    const rawUser = localStorage.getItem('dada_kitchen_user');
    if (rawUser) {
      const u: User = JSON.parse(rawUser);
      const emailMatch = normEmail && u.email && u.email.toLowerCase() === normEmail;
      const uidMatch = firebaseUid && (u.id === firebaseUid || (u as any).firebaseUid === firebaseUid);
      if (emailMatch || uidMatch) {
        if (!targetRole || (u.role || 'client') === targetRole) {
          const docRole = u.role || 'client';
          return {
            ...u,
            isLoggedIn: true,
            approvalStatus: isPartnerRole(docRole)
              ? normalizePartnerApprovalStatus(u.approvalStatus)
              : 'APPROVED'
          };
        }
      }
    }
  } catch (e) {}

  return null;
}

// 3. Save / Update User in Firestore
export async function saveUserProfile(user: User) {
  if (user.role === 'admin') return; // Admins are managed strictly in Firebase Console / admins collection
  const role = user.role || 'client';
  const uid = user.id || auth.currentUser?.uid;
  const primaryDocId = user.docId || (uid ? `${role}_${uid}` : `${role}_${Date.now()}`);

  const normalizedStatus: ApprovalStatus = isPartnerRole(role)
    ? normalizePartnerApprovalStatus(user.approvalStatus)
    : 'APPROVED';

  const payload: any = {
    ...user,
    id: uid || user.id,
    docId: primaryDocId,
    role,
    email: (user.email || '').trim().toLowerCase(),
    approvalStatus: normalizedStatus,
    createdAt: user.createdAt || new Date().toISOString()
  };

  await saveToFirestore('users', primaryDocId, payload, OperationType.WRITE);
  cacheUserAccount({ ...user, id: uid || user.id, docId: primaryDocId, approvalStatus: normalizedStatus });
}

// 4. Save / Update Menu Item in Firestore
export async function saveMenuItemToFirestore(item: MenuItem) {
  await saveToFirestore('menuItems', item.id, item, OperationType.WRITE);
}

// 5. Delete Menu Item from Firestore
export async function deleteMenuItemFromFirestore(itemId: string) {
  await deleteFromFirestore('menuItems', itemId);
}

// 6. Save Order to Firestore
export async function saveOrderToFirestore(order: Order) {
  await saveToFirestore('orders', order.id, order, OperationType.WRITE);
}

// 7. Delete Order from Firestore
export async function deleteOrderFromFirestore(orderId: string) {
  await deleteFromFirestore('orders', orderId);
}

// 8. Save Address to Firestore
export async function saveAddressToFirestore(address: Address) {
  const uid = auth.currentUser?.uid;
  const payload = uid ? { ...address, userId: (address as any).userId || uid } : address;
  await saveToFirestore('addresses', address.id, payload, OperationType.WRITE);
}

// 9. Delete Address from Firestore
export async function deleteAddressFromFirestore(addressId: string) {
  await deleteFromFirestore('addresses', addressId);
}

// 10. Save Review to Firestore
export async function saveReviewToFirestore(review: Review) {
  await saveToFirestore('reviews', review.id, review, OperationType.WRITE);
}

// 11. Delete Review from Firestore
export async function deleteReviewFromFirestore(reviewId: string) {
  await deleteFromFirestore('reviews', reviewId);
}

// Helper to calculate rating and review count from a reviews list for a given Dada or Traiteur
export function calculateKitchenRating(
  kitchen: { id?: string; name?: string; phone?: string; type?: 'dada' | 'traiteur' },
  allReviews: Review[]
): { rating: number; reviewCount: number; reviews: Review[] } {
  const normalize = (s?: string) => (s || '').toLowerCase().trim().replace(/^dada\s+/i, '').replace(/^traiteur\s+/i, '');
  const kitchenNameNorm = normalize(kitchen.name);
  const kitchenId = kitchen.id || '';
  const kitchenPhone = kitchen.phone || '';

  const matched = allReviews.filter((r) => {
    if (!r) return false;
    if (r.dadaId && kitchenId && r.dadaId === kitchenId) return true;
    if (r.dadaId && kitchenPhone && r.dadaId === kitchenPhone) return true;
    if (r.dadaName && kitchen.name && r.dadaName === kitchen.name) return true;
    const reviewNameNorm = normalize(r.dadaName);
    if (reviewNameNorm && kitchenNameNorm && reviewNameNorm === kitchenNameNorm) return true;
    return false;
  });

  if (matched.length === 0) {
    return {
      rating: 5.0,
      reviewCount: 0,
      reviews: []
    };
  }

  const sum = matched.reduce((acc, curr) => acc + (Number(curr.rating) || 5), 0);
  const avg = Math.round((sum / matched.length) * 10) / 10;

  return {
    rating: avg,
    reviewCount: matched.length,
    reviews: matched
  };
}

// ============================================================================
// ADMIN PLATFORM HELPERS (Method 3: Approved Admin Only)
// ============================================================================

export function subscribeToAllPartnersForAdmin(
  onUpdate: (partners: AdminPartnerRecord[]) => void,
  onError?: (errMsg: string) => void
): () => void {
  let latestUsersDocs: { id: string; data: any }[] = [];
  let latestDadaDocs: { id: string; data: any }[] = [];
  let latestTraiteurDocs: { id: string; data: any }[] = [];

  const rebuildAndEmit = () => {
    const recordsMap = new Map<string, AdminPartnerRecord>();

    const kitchenById = new Map<string, { id: string; role: 'dada' | 'traiteur'; data: any }>();
    const kitchenByOwnerUid = new Map<string, { id: string; role: 'dada' | 'traiteur'; data: any }>();
    const kitchenByPhone = new Map<string, { id: string; role: 'dada' | 'traiteur'; data: any }>();

    for (const d of latestDadaDocs) {
      if (AI_STUDIO_DADA_IDS.includes(d.id)) continue;
      const entry = { id: d.id, role: 'dada' as const, data: d.data };
      kitchenById.set(d.id, entry);
      if (d.data.ownerUid) kitchenByOwnerUid.set(`dada_${d.data.ownerUid}`, entry);
      const pNorm = normalizePhoneDigits(d.data.phone || '');
      if (pNorm && !AI_STUDIO_PHONES.includes(pNorm)) kitchenByPhone.set(`dada_${pNorm}`, entry);
    }

    for (const t of latestTraiteurDocs) {
      if (AI_STUDIO_TRAITEUR_IDS.includes(t.id)) continue;
      const entry = { id: t.id, role: 'traiteur' as const, data: t.data };
      kitchenById.set(t.id, entry);
      if (t.data.ownerUid) kitchenByOwnerUid.set(`traiteur_${t.data.ownerUid}`, entry);
      const pNorm = normalizePhoneDigits(t.data.phone || '');
      if (pNorm && !AI_STUDIO_PHONES.includes(pNorm)) kitchenByPhone.set(`traiteur_${pNorm}`, entry);
    }

    const matchedKitchenIds = new Set<string>();

    for (const u of latestUsersDocs) {
      const data = u.data as User;
      const role = data.role;
      if (!isPartnerRole(role)) continue;

      const phoneNorm = normalizePhoneDigits(data.phone || '');
      if ((role === 'dada' || role === 'traiteur') && AI_STUDIO_PHONES.includes(phoneNorm)) continue;
      if (data.dadaId && (AI_STUDIO_DADA_IDS.includes(data.dadaId) || AI_STUDIO_TRAITEUR_IDS.includes(data.dadaId))) continue;

      let matchedKitchen: { id: string; role: 'dada' | 'traiteur'; data: any } | undefined;
      if (role === 'dada' || role === 'traiteur') {
        matchedKitchen =
          (data.dadaId ? kitchenById.get(data.dadaId) : undefined) ||
          (data.id ? kitchenByOwnerUid.get(`${role}_${data.id}`) : undefined) ||
          (phoneNorm ? kitchenByPhone.get(`${role}_${phoneNorm}`) : undefined);
        if (matchedKitchen) {
          matchedKitchenIds.add(`${matchedKitchen.role}_${matchedKitchen.id}`);
        }
      }

      // If either record has an explicit status, prefer userDoc status (or kitchen status if userDoc lacks one),
      // and treat missing status strictly as PENDING.
      const resolvedStatus = normalizePartnerApprovalStatus(
        data.approvalStatus || matchedKitchen?.data?.approvalStatus
      );

      const dedupeKey =
        (data.id ? `${role}_uid_${data.id}` : undefined) ||
        (matchedKitchen ? `${role}_kitchen_${matchedKitchen.id}` : undefined) ||
        `user_${u.id}`;

      recordsMap.set(dedupeKey, {
        key: dedupeKey,
        userDocId: u.id,
        kitchenDocId: matchedKitchen?.id || data.dadaId,
        uid: data.id,
        role,
        fullName: data.fullName || matchedKitchen?.data?.name || 'Partenaire',
        cuisineName: data.cuisineName || matchedKitchen?.data?.name,
        specialty: data.specialty || matchedKitchen?.data?.specialty,
        experienceYears: data.experienceYears ?? matchedKitchen?.data?.experienceYears,
        bio: data.bio || matchedKitchen?.data?.bio,
        email: data.email || matchedKitchen?.data?.email || '',
        phone: data.phone || matchedKitchen?.data?.phone || '',
        city: data.city || 'Casablanca',
        deliveryAddress: data.deliveryAddress || matchedKitchen?.data?.location || '',
        lat: typeof data.lat === 'number' ? data.lat : (typeof matchedKitchen?.data?.lat === 'number' ? matchedKitchen.data.lat : undefined),
        lng: typeof data.lng === 'number' ? data.lng : (typeof matchedKitchen?.data?.lng === 'number' ? matchedKitchen.data.lng : undefined),
        avatar: data.avatar || matchedKitchen?.data?.avatar || '',
        nationalId: data.nationalId,
        motorcycleRegistration: data.motorcycleRegistration,
        approvalStatus: resolvedStatus,
        isActive: matchedKitchen?.data?.isActive,
        reviewedAt: data.reviewedAt ?? matchedKitchen?.data?.reviewedAt,
        reviewedBy: data.reviewedBy ?? matchedKitchen?.data?.reviewedBy,
        createdAt: data.createdAt || matchedKitchen?.data?.createdAt,
        updatedAt: data.updatedAt || matchedKitchen?.data?.updatedAt
      });
    }

    // Include any legacy Dada / Traiteur records that have no `users` document
    for (const d of latestDadaDocs) {
      if (AI_STUDIO_DADA_IDS.includes(d.id)) continue;
      if (matchedKitchenIds.has(`dada_${d.id}`)) continue;
      const key = `dada_kitchen_${d.id}`;
      recordsMap.set(key, {
        key,
        kitchenDocId: d.id,
        uid: d.data.ownerUid,
        role: 'dada',
        fullName: d.data.name || 'Dada Cuisinière',
        cuisineName: d.data.name,
        specialty: d.data.specialty,
        experienceYears: d.data.experienceYears,
        bio: d.data.bio,
        email: d.data.email || '',
        phone: d.data.phone || '',
        city: 'Casablanca',
        deliveryAddress: d.data.location || 'Casablanca',
        lat: typeof d.data.lat === 'number' ? d.data.lat : undefined,
        lng: typeof d.data.lng === 'number' ? d.data.lng : undefined,
        avatar: d.data.avatar || '',
        approvalStatus: normalizePartnerApprovalStatus(d.data.approvalStatus),
        isActive: d.data.isActive,
        reviewedAt: d.data.reviewedAt,
        reviewedBy: d.data.reviewedBy,
        createdAt: d.data.createdAt,
        updatedAt: d.data.updatedAt
      });
    }

    for (const t of latestTraiteurDocs) {
      if (AI_STUDIO_TRAITEUR_IDS.includes(t.id)) continue;
      if (matchedKitchenIds.has(`traiteur_${t.id}`)) continue;
      const key = `traiteur_kitchen_${t.id}`;
      recordsMap.set(key, {
        key,
        kitchenDocId: t.id,
        uid: t.data.ownerUid,
        role: 'traiteur',
        fullName: t.data.name || 'Traiteur Réceptions',
        cuisineName: t.data.name,
        specialty: t.data.specialty,
        experienceYears: t.data.experienceYears,
        bio: t.data.bio,
        email: t.data.email || '',
        phone: t.data.phone || '',
        city: 'Casablanca',
        deliveryAddress: t.data.location || 'Casablanca & Régions',
        lat: typeof t.data.lat === 'number' ? t.data.lat : undefined,
        lng: typeof t.data.lng === 'number' ? t.data.lng : undefined,
        avatar: t.data.avatar || '',
        approvalStatus: normalizePartnerApprovalStatus(t.data.approvalStatus),
        isActive: t.data.isActive,
        reviewedAt: t.data.reviewedAt,
        reviewedBy: t.data.reviewedBy,
        createdAt: t.data.createdAt,
        updatedAt: t.data.updatedAt
      });
    }

    const statusOrder: Record<ApprovalStatus, number> = {
      PENDING: 0,
      APPROVED: 1,
      REJECTED: 2
    };

    const sorted = Array.from(recordsMap.values()).sort((a, b) => {
      if (statusOrder[a.approvalStatus] !== statusOrder[b.approvalStatus]) {
        return statusOrder[a.approvalStatus] - statusOrder[b.approvalStatus];
      }
      const timeA = Date.parse(String(a.updatedAt || a.createdAt || '')) || Number(a.reviewedAt || 0) || 0;
      const timeB = Date.parse(String(b.updatedAt || b.createdAt || '')) || Number(b.reviewedAt || 0) || 0;
      return timeB - timeA;
    });

    onUpdate(sorted);
  };

  const unsubUsers = onSnapshot(
    collection(db, 'users'),
    (snap) => {
      latestUsersDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
      rebuildAndEmit();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'users');
      if (onError) onError(err?.message || 'Erreur lors du chargement des comptes partenaires.');
    }
  );

  const unsubDadas = onSnapshot(
    collection(db, 'dadas'),
    (snap) => {
      latestDadaDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
      rebuildAndEmit();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'dadas');
    }
  );

  const unsubTraiteurs = onSnapshot(
    collection(db, 'traiteurs'),
    (snap) => {
      latestTraiteurDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
      rebuildAndEmit();
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'traiteurs');
    }
  );

  return () => {
    unsubUsers();
    unsubDadas();
    unsubTraiteurs();
  };
}

export async function updatePartnerApprovalDecision(
  partner: AdminPartnerRecord,
  decision: 'APPROVED' | 'REJECTED',
  adminEmail: string
): Promise<void> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const reviewer = (adminEmail || BOOTSTRAP_ADMIN_EMAIL).trim().toLowerCase();

  // 1. Update matching users document(s)
  if (partner.userDocId) {
    await setDoc(
      doc(db, 'users', partner.userDocId),
      {
        approvalStatus: decision,
        reviewedAt: now,
        reviewedBy: reviewer,
        updatedAt: nowIso
      },
      { merge: true }
    );
  } else if (partner.uid) {
    const fallbackUserDocId = `${partner.role}_${partner.uid}`;
    await setDoc(
      doc(db, 'users', fallbackUserDocId),
      {
        id: partner.uid,
        docId: fallbackUserDocId,
        role: partner.role,
        fullName: partner.fullName,
        cuisineName: partner.cuisineName,
        specialty: partner.specialty,
        experienceYears: partner.experienceYears,
        bio: partner.bio,
        email: partner.email,
        phone: partner.phone,
        city: partner.city || 'Casablanca',
        deliveryAddress: partner.deliveryAddress || 'Casablanca',
        ...(typeof partner.lat === 'number' && typeof partner.lng === 'number'
          ? { lat: partner.lat, lng: partner.lng }
          : {}),
        avatar: partner.avatar,
        dadaId: partner.kitchenDocId,
        approvalStatus: decision,
        reviewedAt: now,
        reviewedBy: reviewer,
        updatedAt: nowIso
      },
      { merge: true }
    );
  }

  // 2. Update corresponding dadas or traiteurs catalog record
  if (partner.role === 'dada' || partner.role === 'traiteur') {
    const colName = partner.role === 'dada' ? 'dadas' : 'traiteurs';
    const normPhone = normalizePhoneDigits(partner.phone);
    const targetKitchenId =
      partner.kitchenDocId ||
      (normPhone ? `${partner.role}-${normPhone}` : `${partner.role}-${partner.uid || Date.now()}`);

    await setDoc(
      doc(db, colName, targetKitchenId),
      {
        id: targetKitchenId,
        ownerUid: partner.uid || undefined,
        name: partner.cuisineName || partner.fullName,
        type: partner.role,
        phone: partner.phone || undefined,
        email: partner.email || undefined,
        specialty: partner.specialty || (partner.role === 'dada' ? 'Plats traditionnels faits maison' : 'Buffets marocains'),
        experienceYears: partner.experienceYears || 10,
        location: partner.deliveryAddress || 'Casablanca',
        ...(typeof partner.lat === 'number' && typeof partner.lng === 'number'
          ? { lat: partner.lat, lng: partner.lng }
          : {}),
        bio: partner.bio || '',
        avatar: partner.avatar || '',
        approvalStatus: decision,
        isActive: decision === 'APPROVED',
        reviewedAt: now,
        reviewedBy: reviewer,
        updatedAt: nowIso
      },
      { merge: true }
    );
  }
}

// Live listener for a logged-in partner's own approval status
export function subscribeToOwnPartnerApprovalStatus(
  params: {
    uid?: string;
    docId?: string;
    role: 'dada' | 'traiteur' | 'driver';
    dadaId?: string;
  },
  onStatusChange: (status: ApprovalStatus) => void
): () => void {
  const unsubs: (() => void)[] = [];
  const userDocId = params.docId || (params.uid ? `${params.role}_${params.uid}` : '');

  if (userDocId) {
    try {
      const unsubUser = onSnapshot(
        doc(db, 'users', userDocId),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            onStatusChange(normalizePartnerApprovalStatus(data?.approvalStatus));
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${userDocId}`)
      );
      unsubs.push(unsubUser);
    } catch (e) {}
  } else if (params.uid) {
    try {
      const q = query(collection(db, 'users'), where('id', '==', params.uid));
      const unsubQuery = onSnapshot(
        q,
        (snap) => {
          const match = snap.docs.find((d) => (d.data()?.role || 'client') === params.role);
          if (match) {
            onStatusChange(normalizePartnerApprovalStatus(match.data()?.approvalStatus));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );
      unsubs.push(unsubQuery);
    } catch (e) {}
  }

  if ((params.role === 'dada' || params.role === 'traiteur') && params.dadaId) {
    const colName = params.role === 'dada' ? 'dadas' : 'traiteurs';
    try {
      const unsubKitchen = onSnapshot(
        doc(db, colName, params.dadaId),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            if (data?.approvalStatus) {
              onStatusChange(normalizePartnerApprovalStatus(data.approvalStatus));
            }
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `${colName}/${params.dadaId}`)
      );
      unsubs.push(unsubKitchen);
    } catch (e) {}
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

// 12. Real-time Subscription to Dadas, Traiteurs, MenuItems, Orders, Addresses, and Reviews
export function subscribeToFirestoreSync(
  callbacks: {
    onDadasUpdate?: (dadas: Dada[]) => void;
    onTraiteursUpdate?: (traiteurs: Dada[]) => void;
    onMenuItemsUpdate?: (items: MenuItem[]) => void;
    onOrdersUpdate?: (orders: Order[]) => void;
    onAddressesUpdate?: (addresses: Address[]) => void;
    onReviewsUpdate?: (reviews: Review[]) => void;
  },
  options?: {
    isAuthenticated?: boolean;
    includeUnapprovedCatalog?: boolean;
  }
) {
  const unsubs: (() => void)[] = [];
  const isAuthenticated = Boolean(options?.isAuthenticated);
  const includeUnapproved = Boolean(options?.includeUnapprovedCatalog);

  // Listen to dadas (public/clients only receive APPROVED kitchens so rules and UI match)
  try {
    const dadasQuery = includeUnapproved
      ? collection(db, 'dadas')
      : query(collection(db, 'dadas'), where('approvalStatus', '==', 'APPROVED'));

    const unsubDadas = onSnapshot(
      dadasQuery,
      (snapshot) => {
        if (callbacks.onDadasUpdate) {
          const list: Dada[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              ownerUid: data.ownerUid,
              name: data.name || 'Dada Cuisinière',
              type: data.type || 'dada',
              rating: data.rating ?? 5.0,
              reviewCount: data.reviewCount ?? 0,
              experienceYears: data.experienceYears ?? 10,
              avatar: data.avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200',
              bio: data.bio || '',
              specialty: data.specialty || 'Cuisine marocaine traditionnelle',
              location: data.location || 'Casablanca',
              lat: typeof data.lat === 'number' ? data.lat : undefined,
              lng: typeof data.lng === 'number' ? data.lng : undefined,
              phone: data.phone,
              email: data.email,
              approvalStatus: normalizePartnerApprovalStatus(data.approvalStatus),
              isActive: data.isActive !== false && normalizePartnerApprovalStatus(data.approvalStatus) === 'APPROVED',
            };
          });
          callbacks.onDadasUpdate(list);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'dadas')
    );
    unsubs.push(unsubDadas);
  } catch (e) {
    handleFirestoreError(e, OperationType.GET, 'dadas');
  }

  // Listen to traiteurs (public/clients only receive APPROVED kitchens)
  try {
    const traiteursQuery = includeUnapproved
      ? collection(db, 'traiteurs')
      : query(collection(db, 'traiteurs'), where('approvalStatus', '==', 'APPROVED'));

    const unsubTraiteurs = onSnapshot(
      traiteursQuery,
      (snapshot) => {
        if (callbacks.onTraiteursUpdate) {
          const list: Dada[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              ownerUid: data.ownerUid,
              name: data.name || 'Traiteur Réceptions',
              type: data.type || 'traiteur',
              rating: data.rating ?? 5.0,
              reviewCount: data.reviewCount ?? 0,
              experienceYears: data.experienceYears ?? 15,
              avatar: data.avatar || 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=200',
              bio: data.bio || '',
              specialty: data.specialty || 'Buffets marocains & Grands événements',
              location: data.location || 'Casablanca & Régions',
              lat: typeof data.lat === 'number' ? data.lat : undefined,
              lng: typeof data.lng === 'number' ? data.lng : undefined,
              phone: data.phone,
              email: data.email,
              approvalStatus: normalizePartnerApprovalStatus(data.approvalStatus),
              isActive: data.isActive !== false && normalizePartnerApprovalStatus(data.approvalStatus) === 'APPROVED',
            };
          });
          callbacks.onTraiteursUpdate(list);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'traiteurs')
    );
    unsubs.push(unsubTraiteurs);
  } catch (e) {
    handleFirestoreError(e, OperationType.GET, 'traiteurs');
  }

  // Listen to menuItems
  try {
    const unsubMenu = onSnapshot(
      collection(db, 'menuItems'),
      (snapshot) => {
        if (callbacks.onMenuItemsUpdate) {
          const list: MenuItem[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              dadaId: data.dadaId || '',
              name: data.name || '',
              category: data.category || 'Plats principaux',
              subtitle: data.subtitle || '',
              description: data.description || '',
              price: Number(data.price) || 0,
              remainingCount: data.remainingCount !== undefined ? Number(data.remainingCount) : 20,
              image: data.image || '',
              day: data.day || undefined,
            };
          });
          callbacks.onMenuItemsUpdate(list);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'menuItems')
    );
    unsubs.push(unsubMenu);
  } catch (e) {
    handleFirestoreError(e, OperationType.GET, 'menuItems');
  }

  // Listen to reviews
  try {
    const unsubReviews = onSnapshot(
      collection(db, 'reviews'),
      (snapshot) => {
        if (callbacks.onReviewsUpdate) {
          const list: Review[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              dadaId: data.dadaId || '',
              dadaName: data.dadaName || '',
              userName: data.userName || 'Client vérifié',
              userAvatar: data.userAvatar || '',
              rating: Number(data.rating) || 5,
              comment: data.comment || '',
              date: data.date || 'Récemment',
              orderId: data.orderId || undefined,
              dishName: data.dishName || undefined,
            };
          });
          callbacks.onReviewsUpdate(list);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'reviews')
    );
    unsubs.push(unsubReviews);
  } catch (e) {
    handleFirestoreError(e, OperationType.GET, 'reviews');
  }

  // Authenticated-only collections (orders, addresses)
  if (isAuthenticated) {
    try {
      const unsubOrders = onSnapshot(
        collection(db, 'orders'),
        (snapshot) => {
          if (callbacks.onOrdersUpdate && !snapshot.empty) {
            const list: Order[] = snapshot.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                id: docSnap.id,
                date: data.date || "Aujourd'hui",
                deliverySlot: data.deliverySlot || '12h - 13h',
                items: Array.isArray(data.items) ? data.items : [],
                totalPrice: Number(data.totalPrice) || 0,
                status: data.status || 'CONFIRMED',
                dadaName: data.dadaName || 'Dada Kitchen',
                dadaAvatar: data.dadaAvatar || '',
                dadaId: data.dadaId,
                type: data.type || (data.dadaId?.startsWith('traiteur') ? 'traiteur' : 'dada'),
                userRating: data.userRating,
                userComment: data.userComment,
                rated: !!data.rated,
                isValidated: !!data.isValidated,
                isAccepted: !!data.isAccepted,
                isRejected: !!data.isRejected,
                rejectionMessage: data.rejectionMessage || '',
                isArchived: !!data.isArchived,
                createdAt: data.createdAt ? Number(data.createdAt) : undefined,
                userId: data.userId || undefined,
                customerName: data.customerName || undefined,
                customerPhone: data.customerPhone || undefined,
                deliveryAddress: data.deliveryAddress || undefined,
                isReadyForDelivery: !!data.isReadyForDelivery,
                readyForDeliveryAt: data.readyForDeliveryAt ? Number(data.readyForDeliveryAt) : undefined,
                cancelledByKitchen: !!data.cancelledByKitchen,
                clientNotifiedOfCancellation: !!data.clientNotifiedOfCancellation,
                deliveredAt: data.deliveredAt ? Number(data.deliveredAt) : undefined,
              };
            });
            callbacks.onOrdersUpdate(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'orders')
      );
      unsubs.push(unsubOrders);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, 'orders');
    }

    try {
      const unsubAddresses = onSnapshot(
        collection(db, 'addresses'),
        (snapshot) => {
          if (callbacks.onAddressesUpdate && !snapshot.empty) {
            const list: Address[] = snapshot.docs.map((docSnap) => {
              const data = docSnap.data();
              return {
                id: docSnap.id,
                name: data.name || data.label || 'Maison',
                city: data.city || 'Casablanca',
                district: data.district || 'Gauthier',
                fullAddress: data.fullAddress || '',
                isDefault: !!data.isDefault,
                hasSpecialInstructions: !!data.hasSpecialInstructions,
                specialInstructions: data.specialInstructions || data.instructions || '',
                type: data.type || 'home',
                lat: typeof data.lat === 'number' ? data.lat : undefined,
                lng: typeof data.lng === 'number' ? data.lng : undefined,
              };
            });
            callbacks.onAddressesUpdate(list);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'addresses')
      );
      unsubs.push(unsubAddresses);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, 'addresses');
    }
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

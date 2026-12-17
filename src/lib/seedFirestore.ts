import { db } from './firebase';
import { doc, writeBatch } from 'firebase/firestore';

export async function seedAllFirestoreData() {
  try {
    // Clean up any remaining legacy mock profiles, menus, addresses, orders
    const cleanupBatch = writeBatch(db);
    const aiDadaIds = ['dada-1', 'dada-2', 'dada-3', 'dada-4'];
    const aiTraiteurIds = ['traiteur-1', 'traiteur-2', 'traiteur-3', 'traiteur-4'];
    const aiPhones = ['0661000001', '0661000002', '0661000003', '0661000004', '0661000011', '0661000012', '0661000013', '0661000014', '0661000099', '0661234567'];

    for (const id of aiDadaIds) {
      cleanupBatch.delete(doc(db, 'dadas', id));
    }
    for (const id of aiTraiteurIds) {
      cleanupBatch.delete(doc(db, 'traiteurs', id));
    }
    for (const p of aiPhones) {
      cleanupBatch.delete(doc(db, 'users', p));
      cleanupBatch.delete(doc(db, 'users', `dada_${p}`));
      cleanupBatch.delete(doc(db, 'users', `traiteur_${p}`));
    }

    // Clean up legacy mock addresses
    const oldMockAddressIds = ['addr-1', 'addr-2', 'addr-3'];
    for (const oldId of oldMockAddressIds) {
      cleanupBatch.delete(doc(db, 'addresses', oldId));
    }

    // Clean up legacy mock orders
    const oldMockOrderIds = ['ORD-8942', 'ORD-7210', 'ORD-5100', 'ORD-4820'];
    for (const oldId of oldMockOrderIds) {
      cleanupBatch.delete(doc(db, 'orders', oldId));
    }

    await cleanupBatch.commit();
  } catch (err) {
    // Offline local persistence will sync whenever online
    console.warn('seedAllFirestoreData warning:', err);
  }
}


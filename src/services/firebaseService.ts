import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  setDoc,
  deleteDoc,
  limit,
  query,
  writeBatch,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage, isFirebaseEnabled } from '../firebase';

export const MASTER_ADMIN_EMAIL = 'amarjeetsingh62990@gmail.com';
export const DEFAULT_MASTER_ADMIN_PIN = '9693779263';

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!isFirebaseEnabled || !db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore offline or unconfigured. Using local fallback.');
    }
    return false;
  }
}

export async function firebaseSignIn(email: string, password: string) {
  if (!isFirebaseEnabled || !auth) return null;
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  } catch (error: any) {
    // If Master Admin logs in for the first time on a fresh Firebase project,
    // attempt to bootstrap their Firebase Auth user directly without Google popup
    if (
      email.trim().toLowerCase() === MASTER_ADMIN_EMAIL &&
      (error?.code === 'auth/user-not-found' || error?.code === 'auth/invalid-credential')
    ) {
      try {
        const created = await createUserWithEmailAndPassword(auth, email, password);
        return created.user;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function firebaseRegister(email: string, password: string) {
  if (!isFirebaseEnabled || !auth) return null;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user;
  } catch {
    return null;
  }
}

export async function firebaseUpdatePassword(newPassword: string) {
  if (!isFirebaseEnabled || !auth?.currentUser) return false;
  try {
    await updatePassword(auth.currentUser, newPassword);
    return true;
  } catch {
    return false;
  }
}

export async function firebaseSignOut() {
  if (!isFirebaseEnabled || !auth) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors in fallback mode
  }
}

export async function saveFirestoreDoc(collectionName: string, docId: string, data: Record<string, any>) {
  if (!isFirebaseEnabled || !db) return;
  try {
    await setDoc(doc(db, collectionName, docId), data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${docId}`);
  }
}

export async function deleteFirestoreDoc(collectionName: string, docId: string) {
  if (!isFirebaseEnabled || !db) return;
  try {
    await deleteDoc(doc(db, collectionName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${docId}`);
  }
}

export async function fetchFirestoreCollection<T>(collectionName: string, maxItems = 100): Promise<T[] | null> {
  if (!isFirebaseEnabled || !db) return null;
  try {
    const q = query(collection(db, collectionName), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as T[];
  } catch (error) {
    console.warn(`Failed to fetch ${collectionName} from Firestore:`, error);
    return null;
  }
}

export async function clearFirestoreCollection(collectionName: string) {
  if (!isFirebaseEnabled || !db) return;
  try {
    const snap = await getDocs(query(collection(db, collectionName), limit(100)));
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, collectionName);
  }
}

/**
 * Uploads an image or PDF file to Firebase Storage (when configured)
 * and falls back cleanly to a local Data URL when Firebase keys aren't set yet.
 */
export async function uploadFileToStorage(file: File, folder: string): Promise<string> {
  if (isFirebaseEnabled && storage) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(storage, `${folder}/${Date.now()}_${safeName}`);
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  }

  // Seamless client-side fallback when Firebase Storage is not yet configured
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, Firestore } from 'firebase/firestore';
import {
  getAuth,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signOut,
  UserCredential,
  ConfirmationResult
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export { onAuthStateChanged };

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with robust long-polling transport for iframe sandbox compatibility
let firestoreDb: Firestore;
try {
  firestoreDb = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    ignoreUndefinedProperties: true
  }, firebaseConfig.firestoreDatabaseId || undefined);
} catch (e) {
  firestoreDb = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    ignoreUndefinedProperties: true
  });
}

export const db = firestoreDb;
export const auth = getAuth(app);

// Configure language for SMS and Auth messages
auth.languageCode = 'fr';

// Google Auth Provider setup
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Sign in using Google Auth Popup
 */
export async function signInWithGoogle(): Promise<UserCredential> {
  return await signInWithPopup(auth, googleProvider);
}

/**
 * Sign in using Email and Password
 */
export async function signInWithEmail(email: string, password: string): Promise<UserCredential> {
  return await signInWithEmailAndPassword(auth, email.trim(), password);
}

/**
 * Register a new user using Email and Password
 */
export async function signUpWithEmail(email: string, password: string): Promise<UserCredential> {
  return await createUserWithEmailAndPassword(auth, email.trim(), password);
}

/**
 * Send password reset email
 */
export async function sendPasswordReset(email: string): Promise<void> {
  return await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Sign out of Firebase Auth
 */
export async function logOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch (e) {
    console.warn('Firebase signOut notice:', e);
  }
}

/**
 * Format a phone number to standard international E.164 format.
 * Defaults to Morocco (+212) if no country code is provided.
 */
export function formatToE164(phone: string): string {
  const trimmed = phone.trim().replace(/[\s\-\(\)\.]/g, '');
  if (!trimmed) return '';

  if (trimmed.startsWith('+')) {
    return trimmed;
  }
  if (trimmed.startsWith('00')) {
    return `+${trimmed.slice(2)}`;
  }
  if (trimmed.startsWith('212')) {
    return `+${trimmed}`;
  }
  if (trimmed.startsWith('0')) {
    return `+212${trimmed.slice(1)}`;
  }
  return `+212${trimmed}`;
}

let globalRecaptchaVerifier: RecaptchaVerifier | null = null;

/**
 * Reset and clear any existing RecaptchaVerifier
 */
export function clearRecaptchaVerifier() {
  if (globalRecaptchaVerifier) {
    try {
      globalRecaptchaVerifier.clear();
    } catch (e) {
      // Ignore clear errors
    }
    globalRecaptchaVerifier = null;
  }

  // Clear container DOM children if any leftover reCAPTCHA iframes exist
  const container = document.getElementById('recaptcha-container');
  if (container) {
    container.innerHTML = '';
  }
}

/**
 * Setup a RecaptchaVerifier for live Firebase SMS
 */
export function getOrCreateRecaptchaVerifier(
  containerId: string = 'recaptcha-container',
  size: 'invisible' | 'normal' = 'invisible'
): RecaptchaVerifier {
  clearRecaptchaVerifier();

  const container = document.getElementById(containerId);
  const target = container || document.body;

  globalRecaptchaVerifier = new RecaptchaVerifier(auth, target, {
    size,
    callback: () => {
      // reCAPTCHA solved
    },
    'expired-callback': () => {
      console.warn('reCAPTCHA expired, clearing verifier.');
      clearRecaptchaVerifier();
    }
  });

  return globalRecaptchaVerifier;
}

/**
 * Translates Firebase Auth error codes to friendly French explanations
 */
export function formatFirebaseAuthError(error: any): string {
  const code = error?.code || '';
  const message = error?.message || String(error);

  if (code === 'auth/error-code:-39' || code.includes('-39') || message.includes('-39') || message.includes('error-code:-39')) {
    return "L'envoi de SMS réels a été refusé par Firebase (erreur -39). Vérifiez que l'authentification par téléphone est active dans votre console Firebase, que le domaine actuel est ajouté dans 'Domaines autorisés', et que la région Maroc (+212) est bien autorisée dans Authentication > Settings > SMS Region Policy.";
  }

  switch (code) {
    case 'auth/operation-not-allowed':
      return "L'authentification par SMS (Téléphone) n'est pas activée dans votre projet Firebase. Veuillez vous rendre sur Firebase Console > Authentication > Sign-in method et activer le fournisseur 'Téléphone'.";
    case 'auth/unauthorized-domain':
      return "Ce domaine web n'est pas encore autorisé dans Firebase. Ajoutez l'URL de votre application dans Firebase Console > Authentication > Settings > Authorized domains.";
    case 'auth/invalid-phone-number':
      return "Le numéro de téléphone est invalide. Veuillez vérifier le format (ex: 0612345678, 0712345678 ou +212612345678).";
    case 'auth/quota-exceeded':
      return "Le quota quotidien de SMS Firebase a été atteint. Pour des tests sans frais, ajoutez votre numéro de test dans Firebase Console > Authentication > Sign-in method > Phone > Phone numbers for testing.";
    case 'auth/too-many-requests':
      return "Trop de tentatives d'envoi de SMS ont été effectuées. Veuillez patienter quelques minutes avant de réessayer.";
    case 'auth/captcha-check-failed':
      return "La vérification de sécurité reCAPTCHA n'a pas pu être validée. Veuillez cocher la case 'Je ne suis pas un robot' et réessayer.";
    case 'auth/app-not-authorized':
      return "L'application n'est pas autorisée à utiliser le service SMS Firebase. Vérifiez la configuration du projet.";
    case 'auth/invalid-app-credential':
      return "La configuration de sécurité Firebase Phone Auth requiert la validation reCAPTCHA.";
    case 'auth/invalid-verification-code':
      return "Code SMS incorrect. Veuillez vérifier le code à 6 chiffres reçu sur votre mobile.";
    case 'auth/code-expired':
      return "Le code SMS a expiré. Veuillez cliquer sur 'Renvoyer le code SMS' pour en recevoir un nouveau.";
    case 'auth/popup-closed-by-user':
      return "La fenêtre de connexion Google a été fermée avant la finalisation de la connexion.";
    case 'auth/cancelled-popup-request':
      return "Une seule tentative de connexion Google peut être effectuée à la fois. Veuillez réessayer.";
    case 'auth/popup-blocked':
      return "La fenêtre contextuelle de connexion Google a été bloquée par votre navigateur. Veuillez autoriser les fenêtres pop-up pour cette page.";
    case 'auth/user-not-found':
      return "Aucun compte n'a été trouvé avec cette adresse email.";
    case 'auth/wrong-password':
      return "Mot de passe incorrect. Veuillez vérifier votre saisie.";
    case 'auth/invalid-credential':
      return "Adresse email ou mot de passe incorrect. Veuillez vérifier vos identifiants.";
    case 'auth/invalid-email':
      return "Le format de l'adresse email est invalide.";
    case 'auth/email-already-in-use':
      return "Cette adresse email est déjà associée à un compte. Veuillez vous connecter ou réinitialiser votre mot de passe.";
    case 'auth/weak-password':
      return "Le mot de passe doit comporter au moins 6 caractères.";
    case 'auth/missing-password':
      return "Veuillez renseigner votre mot de passe.";
    case 'auth/user-disabled':
      return "Ce compte a été désactivé par l'administrateur.";
    case 'auth/account-exists-with-different-credential':
      return "Un compte existe déjà avec cette adresse email mais une autre méthode de connexion.";
    case 'auth/network-request-failed':
      return "Erreur de connexion au serveur Firebase. Vérifiez votre connexion internet.";
    default:
      if (message.includes('timeout') || message.includes('Timeout')) {
        return "Le délai d'attente pour l'envoi du SMS a expiré. Veuillez vérifier votre connexion ou réessayer.";
      }
      return message || "Une erreur est survenue lors de l'envoi du SMS.";
  }
}

/**
 * Sends a live SMS OTP via Firebase Authentication with a timeout guard
 */
export async function sendLiveFirebaseSms(
  phoneNumber: string,
  containerId: string = 'recaptcha-container',
  recaptchaSize: 'invisible' | 'normal' = 'invisible',
  timeoutMs: number = 45000
): Promise<ConfirmationResult> {
  const formatted = formatToE164(phoneNumber);
  if (!formatted) {
    throw new Error('Numéro de téléphone invalide.');
  }

  const verifier = getOrCreateRecaptchaVerifier(containerId, recaptchaSize);

  if (recaptchaSize === 'normal') {
    try {
      await verifier.render();
    } catch (renderErr) {
      console.warn('reCAPTCHA render notice:', renderErr);
    }
  }

  const smsPromise = signInWithPhoneNumber(auth, formatted, verifier);
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new Error("Le délai d'attente pour l'envoi du SMS a expiré."));
    }, timeoutMs);
  });

  try {
    const confirmationResult = await Promise.race([smsPromise, timeoutPromise]);
    return confirmationResult;
  } catch (err) {
    clearRecaptchaVerifier();
    throw err;
  }
}

export type { ConfirmationResult };
export default app;

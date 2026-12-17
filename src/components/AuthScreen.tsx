import React, { useState } from 'react';
import { AuthStep, User, Dada } from '../types';
import {
  saveDadaProfile,
  saveTraiteurProfile,
  saveUserProfile,
  lookupAccountByPhone,
  lookupAccountByGoogle,
  findKnownAccountSynchronous,
  normalizePhoneDigits,
  checkIsAdminUser,
  normalizePartnerApprovalStatus,
  isPartnerRole
} from '../lib/firestoreService';
import {
  signInWithGoogle,
  formatToE164,
  formatFirebaseAuthError
} from '../lib/firebase';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { MapLocationPickerModal } from './MapLocationPickerModal';

interface AuthScreenProps {
  authStep: AuthStep;
  setAuthStep: (step: AuthStep) => void;
  onLoginSuccess: (user: Partial<User>) => void;
  onBackToPhone?: () => void;
}

const PRESET_DADA_AVATARS = [
  {
    label: 'Dada Traditionnelle',
    url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=300'
  },
  {
    label: 'Dada Souriante',
    url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=300'
  },
  {
    label: 'Chef Cuisinière',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300'
  },
  {
    label: 'Maître Épices',
    url: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&q=80&w=300'
  }
];

const PRESET_TRAITEUR_AVATARS = [
  {
    label: 'Chef Traiteur Prestige',
    url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=300'
  },
  {
    label: 'Service Buffet Royal',
    url: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&q=80&w=300'
  },
  {
    label: 'Atelier Gastronomique',
    url: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=300'
  }
];


export const AuthScreen: React.FC<AuthScreenProps> = ({
  authStep,
  setAuthStep,
  onLoginSuccess,
}) => {
  // Login State
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loginRole, setLoginRole] = useState<'client' | 'dada' | 'traiteur' | 'driver'>('client');
  const [currentFirebaseUid, setCurrentFirebaseUid] = useState<string>('');
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);
  const [showMapPicker, setShowMapPicker] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string>('Connexion réussie !');

  // Helper: Normalize phone number digits
  const normalizePhone = (p: string) => normalizePhoneDigits(p);

  // Helper: Find existing user account (synchronous check, role-specific if specified)
  const findExistingAccount = (
    phone: string,
    targetRole?: 'client' | 'dada' | 'traiteur' | 'driver'
  ): User | null => {
    return findKnownAccountSynchronous(phone, targetRole);
  };

  // Register / Profile Creation State
  const [fullName, setFullName] = useState('');
  const [cuisineName, setCuisineName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [experienceYears, setExperienceYears] = useState<number>(12);
  const [bio, setBio] = useState('');
  const [email, setEmail] = useState('');
  const [city] = useState('Casablanca');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [locationCoords, setLocationCoords] = useState<{ lat?: number; lng?: number }>({});
  const [avatar, setAvatar] = useState<string>(PRESET_DADA_AVATARS[0].url);
  const [motorcycleRegistration, setMotorcycleRegistration] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [zoneAck, setZoneAck] = useState(true);
  const [termsAck, setTermsAck] = useState(true);
  const [registerError, setRegisterError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Google Authentication State
  const [googleEmail, setGoogleEmail] = useState<string>('');
  const [googleDisplayName, setGoogleDisplayName] = useState<string>('');
  const [isLoggingInWithGoogle, setIsLoggingInWithGoogle] = useState<boolean>(false);
  const [googleAuthError, setGoogleAuthError] = useState<string>('');

  // Primary Authentication: Google Sign-in
  const handleGoogleSignIn = async (forcedRole?: 'client' | 'dada' | 'traiteur' | 'driver') => {
    const targetRole = forcedRole || loginRole;
    setIsLoggingInWithGoogle(true);
    setGoogleAuthError('');
    setLoginRole(targetRole);

    try {
      const cred = await signInWithGoogle();
      const gUser = cred.user;
      const uid = gUser.uid;
      const userEmail = gUser.email || '';
      const userDisplayName = gUser.displayName || '';
      const userPhotoURL = gUser.photoURL || '';

      setCurrentFirebaseUid(uid);
      setGoogleEmail(userEmail);
      setGoogleDisplayName(userDisplayName);

      // 0. Check Admin identity first (Method 3: Works seamlessly on Web & Mobile from any login button)
      const isAdmin = await checkIsAdminUser(userEmail, uid);
      if (isAdmin) {
        onLoginSuccess({
          id: uid,
          email: userEmail.trim().toLowerCase(),
          fullName: userDisplayName || 'Administrateur Dada Kitchen',
          phone: '',
          avatar: userPhotoURL || undefined,
          role: 'admin',
          approvalStatus: 'APPROVED',
          isLoggedIn: true
        });
        return;
      }

      // Check whether that specific profile exists for the authenticated user and selected role
      const existingAccount = await lookupAccountByGoogle(userEmail, uid, targetRole);

      if (existingAccount && (existingAccount.role || 'client') === targetRole && existingAccount.phone) {
        // Existing profile found for this specific role -> Hydrate live approvalStatus from Firestore
        const resolvedApproval = isPartnerRole(targetRole)
          ? normalizePartnerApprovalStatus(existingAccount.approvalStatus)
          : 'APPROVED';
        const title = existingAccount.cuisineName || existingAccount.fullName || userDisplayName || 'Bienvenue';
        setSuccessMsg(`Bon retour ${title} ! Connexion réussie...`);
        setTimeout(() => {
          onLoginSuccess({
            ...existingAccount,
            id: uid,
            docId: existingAccount.docId || `${targetRole}_${uid}`,
            email: (userEmail || existingAccount.email || '').trim().toLowerCase(),
            role: targetRole,
            approvalStatus: resolvedApproval,
            isLoggedIn: true
          });
        }, 300);
        return;
      }

      // Profile does NOT exist for this specific role -> Show registration process for this role!
      // Never automatically redirect the user to another profile!
      setFullName(userDisplayName || '');
      setEmail(userEmail);
      setPhoneNumber('');

      setLocationCoords({});
      if (targetRole === 'driver') {
        setMotorcycleRegistration('');
        setNationalId('');
        setDeliveryAddress('');
        setAvatar(userPhotoURL || '');
      } else if (targetRole === 'dada' || targetRole === 'traiteur') {
        setCuisineName('');
        setSpecialty(targetRole === 'dada' ? 'Plats traditionnels faits maison & Pastillas' : 'Buffets marocains & Grands événements');
        setExperienceYears(targetRole === 'dada' ? 10 : 15);
        setBio('');
        setDeliveryAddress('');
        setAvatar(userPhotoURL || (targetRole === 'dada' ? PRESET_DADA_AVATARS[0].url : PRESET_TRAITEUR_AVATARS[0].url));
      } else {
        setDeliveryAddress('');
        setAvatar(userPhotoURL || '');
      }

      setAuthStep('REGISTER');
    } catch (err: any) {
      console.warn('Google sign-in error:', err);
      const friendly = formatFirebaseAuthError(err);
      setGoogleAuthError(friendly || "Impossible de se connecter avec Google. Veuillez réessayer.");
    } finally {
      setIsLoggingInWithGoogle(false);
    }
  };

  // Handle Register / Add Profile Form Submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');

    if (!fullName.trim()) {
      setRegisterError('Veuillez renseigner votre nom complet.');
      return;
    }
    if (!phoneNumber.trim() || normalizePhone(phoneNumber).length < 9) {
      setRegisterError('Veuillez renseigner un numéro de téléphone marocain valide (ex: 06 12 34 56 78).');
      return;
    }
    if ((loginRole === 'dada' || loginRole === 'traiteur') && !cuisineName.trim()) {
      setRegisterError(
        loginRole === 'dada'
          ? 'Veuillez indiquer le nom de votre cuisine / enseigne.'
          : 'Veuillez indiquer le nom de votre service traiteur.'
      );
      return;
    }
    if (loginRole === 'driver') {
      if (!motorcycleRegistration.trim()) {
        setRegisterError("Veuillez renseigner l'immatriculation de votre moto.");
        return;
      }
      if (!nationalId.trim()) {
        setRegisterError('Veuillez renseigner votre numéro de CIN (Carte Nationale).');
        return;
      }
    }
    if (!termsAck) {
      setRegisterError("Veuillez accepter les conditions d'utilisation.");
      return;
    }

    setIsSubmitting(true);

    const isProf = loginRole === 'dada' || loginRole === 'traiteur';
    const cleanPhone = phoneNumber.trim() || '06 61 00 00 00';
    const normalized = normalizePhone(cleanPhone) || 'custom';
    const kitchenId = isProf ? ((loginRole === 'dada' ? 'dada-' : 'traiteur-') + normalized) : undefined;

    const resolvedAvatar = avatar || (
      loginRole === 'dada'
        ? PRESET_DADA_AVATARS[0].url
        : loginRole === 'traiteur'
        ? PRESET_TRAITEUR_AVATARS[0].url
        : loginRole === 'driver'
        ? ''
        : 'https://lh3.googleusercontent.com/aida-public/AB6AXuD_z4E55MUwGDvGIpRhY74Apvft1V0uosGxOG7Yzp6QifFJ5vWLOq2sjtpFK_3G6k2IPBbgCh4-W41oR2Ns9hgyHWadEETVO8Ybu4oi51UFwNy5K_6bcPwE9nF355_xJu3lhryuDsDHmBWqTOzgIcXkLuo_k6hZR1kD9NoqB-s9gfIx0seCiqTij44pX52faPgUI4dAXWXsuKUCghm9KBUSDJ6sUJSwg1YlRez9CGb04wLFnPT-aISjty6bfoldmYZ4GOshOnIXnCg'
    );

    const initialApprovalStatus = isPartnerRole(loginRole) ? 'PENDING' : 'APPROVED';
    const docId = currentFirebaseUid ? `${loginRole}_${currentFirebaseUid}` : `${loginRole}_${Date.now()}`;

    const newUser: User = {
      id: currentFirebaseUid || undefined,
      docId,
      fullName: fullName.trim(),
      cuisineName: isProf ? cuisineName.trim() : undefined,
      specialty: isProf ? (specialty.trim() || (loginRole === 'dada' ? 'Plats traditionnels faits maison' : 'Buffets marocains')) : undefined,
      experienceYears: isProf ? (Number(experienceYears) || 10) : undefined,
      bio: isProf ? (bio.trim() || `Cuisine marocaine authentique préparée par ${fullName}.`) : undefined,
      email: (googleEmail || email || `${normalized}@dadakitchen.ma`).trim().toLowerCase(),
      phone: cleanPhone,
      city: 'Casablanca',
      deliveryAddress: loginRole === 'driver' ? '' : (deliveryAddress.trim() || (isProf ? 'Casablanca' : 'Appartement, Casablanca')),
      lat: loginRole === 'driver' ? undefined : locationCoords.lat,
      lng: loginRole === 'driver' ? undefined : locationCoords.lng,
      role: loginRole,
      approvalStatus: initialApprovalStatus,
      createdAt: new Date().toISOString(),
      isLoggedIn: true,
      avatar: resolvedAvatar,
      dadaId: kitchenId,
      motorcycleRegistration: loginRole === 'driver' ? motorcycleRegistration.trim().toUpperCase() : undefined,
      nationalId: loginRole === 'driver' ? nationalId.trim().toUpperCase() : undefined
    };

    // Save to accounts registry in localStorage (profile separated by phone AND role)
    try {
      const rawAccounts = localStorage.getItem('dada_kitchen_accounts');
      const accounts: User[] = rawAccounts ? JSON.parse(rawAccounts) : [];
      const existsIdx = accounts.findIndex(
        (a) => normalizePhone(a.phone) === normalized && (a.role || 'client') === loginRole
      );
      if (existsIdx >= 0) {
        accounts[existsIdx] = newUser;
      } else {
        accounts.push(newUser);
      }
      localStorage.setItem('dada_kitchen_accounts', JSON.stringify(accounts));
    } catch (e) {
      console.error(e);
    }

    // Save user to Firestore asynchronously
    saveUserProfile(newUser).catch((err) => {
      console.warn('Background saveUserProfile caught:', err);
    });

    // If professional (Dada or Traiteur), create establishment as PENDING and inactive until Admin approves
    if (loginRole === 'dada' && kitchenId) {
      const newDadaProfile: Dada = {
        id: kitchenId,
        ownerUid: currentFirebaseUid || undefined,
        name: cuisineName.trim() || fullName.trim(),
        type: 'dada',
        phone: cleanPhone,
        email: newUser.email,
        rating: 5.0,
        reviewCount: 0,
        experienceYears: Number(experienceYears) || 10,
        avatar: resolvedAvatar,
        specialty: specialty.trim() || 'Plats traditionnels faits maison',
        location: deliveryAddress.trim() || 'Casablanca',
        lat: locationCoords.lat,
        lng: locationCoords.lng,
        bio: bio.trim() || `Cuisine marocaine authentique et généreuse préparée avec amour par ${fullName}.`,
        approvalStatus: 'PENDING',
        isActive: false
      };

      saveDadaProfile(newDadaProfile).catch((err) => {
        console.warn('Background saveDadaProfile caught:', err);
      });
    } else if (loginRole === 'traiteur' && kitchenId) {
      const newTraiteurProfile: Dada = {
        id: kitchenId,
        ownerUid: currentFirebaseUid || undefined,
        name: cuisineName.trim() || fullName.trim(),
        type: 'traiteur',
        phone: cleanPhone,
        email: newUser.email,
        rating: 5.0,
        reviewCount: 0,
        experienceYears: Number(experienceYears) || 15,
        avatar: resolvedAvatar,
        specialty: specialty.trim() || 'Buffets marocains & Grands événements',
        location: deliveryAddress.trim() || 'Casablanca & Régions',
        lat: locationCoords.lat,
        lng: locationCoords.lng,
        bio: bio.trim() || `Service traiteur d'exception dirigé par ${fullName}.`,
        approvalStatus: 'PENDING',
        isActive: false
      };

      saveTraiteurProfile(newTraiteurProfile).catch((err) => {
        console.warn('Background saveTraiteurProfile caught:', err);
      });
    }

    setTimeout(() => {
      setIsSubmitting(false);
      onLoginSuccess(newUser);
    }, 150);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 480;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            setAvatar(canvas.toDataURL('image/jpeg', 0.82));
          } else {
            setAvatar(dataUrl);
          }
        } catch {
          setAvatar(dataUrl);
        }
      };
      img.onerror = () => setAvatar(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const hasHeroBackground =
    authStep === 'LOGIN' &&
    (loginRole === 'client' ||
      loginRole === 'dada' ||
      loginRole === 'traiteur' ||
      loginRole === 'driver');

  const heroImageConfig =
    loginRole === 'dada'
      ? {
          src: '/assets/aistudio/Gemini_Generated_Image_lfxu2dlfxu2dlfxu_a28e3440.jpg',
          alt: 'Cuisinière Dada préparant le couscous traditionnel marocain'
        }
      : loginRole === 'traiteur'
        ? {
            src: '/assets/aistudio/Gemini_Generated_Image_dsdktgdsdktgdsdk_1423c098.jpg',
            alt: 'Service Traiteur Dada Kitchen avec pastilla marocaine traditionnelle'
          }
        : loginRole === 'driver'
          ? {
              src: '/assets/aistudio/Gemini_Generated_Image_p163oip163oip163_dc91c829.jpg',
              alt: 'Livreur Dada Kitchen à Casablanca avec sac isotherme'
            }
          : {
              src: '/assets/aistudio/Gemini_Generated_Image_ak8ae8ak8ae8ak8a_93a79465.jpg',
              alt: 'Table marocaine traditionnelle avec tajine, couscous, pain et thé à la menthe'
            };

  return (
    <div
      className={`min-h-full flex-1 text-[#2d1b00] flex flex-col items-center justify-center relative px-4 py-6 sm:py-8 overflow-hidden ${
        hasHeroBackground ? 'bg-[#2d1b00]' : 'bg-[#fffaf0] zellige-pattern'
      }`}
    >
      {/* Client, Dada, Traiteur & Driver Login Hero Background Image + App Color Palette Overlay */}
      {hasHeroBackground && (
        <div className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden">
          <img
            src={heroImageConfig.src}
            alt={heroImageConfig.alt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          {/* Application Color Palette Scrim: Espresso (#2d1b00) -> Terracotta/Saffron (#a33d23 / #e65100) -> Warm Cream (#fffaf0) */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(45, 27, 0, 0.68) 0%, rgba(163, 61, 35, 0.30) 30%, rgba(230, 81, 0, 0.10) 48%, rgba(255, 250, 240, 0.28) 72%, rgba(255, 250, 240, 0.72) 100%)'
            }}
          />
          {/* Subtle Warm Saffron Radial Glow */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 22%, rgba(255, 171, 105, 0.22) 0%, transparent 62%)'
            }}
          />
        </div>
      )}

      {/* Screen 1: LOGIN (Connexion) - Split into Client (default), Dada, and Traiteur dedicated views */}
      {authStep === 'LOGIN' && (
        <main className="relative z-10 w-full max-w-[460px] flex flex-col items-center py-4 sm:py-6">
          {/* ========================================================= */}
          {/* 1. PRINCIPAL DEFAULT SCREEN: NATURAL CLIENT LOGIN         */}
          {/* ========================================================= */}
          {loginRole === 'client' && (
            <div className="w-full flex flex-col items-center animate-in fade-in duration-200">
              {/* Header Branding over Hero Backdrop */}
              <header className="flex flex-col items-center mb-5 sm:mb-6 text-center pt-1">
                <div className="mb-3 relative group flex justify-center">
                  <div className="absolute -inset-4 bg-[#ffab69]/25 rounded-full blur-2xl group-hover:bg-[#ffab69]/40 transition-all duration-500"></div>
                  <img
                    src="/assets/aistudio/logoapp_43698ae0.png"
                    alt="Dada Kitchen Logo"
                    className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-2xl object-cover shadow-2xl shadow-[#2d1b00]/40 transition-transform duration-300 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <h1 className="font-['Plus_Jakarta_Sans'] font-extrabold text-3xl md:text-4xl text-[#fffaf0] tracking-tight mb-1.5 drop-shadow-[0_2px_10px_rgba(45,27,0,0.72)]">
                  Dada Kitchen
                </h1>
                <p className="font-['Be_Vietnam_Pro'] text-sm md:text-base font-medium text-[#ffeed9] max-w-[320px] [text-wrap:balance] drop-shadow-[0_1px_6px_rgba(45,27,0,0.8)]">
                  La cuisine marocaine authentique à Casablanca
                </p>
              </header>

              {/* Main Login Card (Translucent Frosted Glass over Hero Spread) */}
              <section className="w-full bg-white/30 backdrop-blur-md rounded-3xl p-5 sm:p-6 md:p-8 shadow-xl shadow-[#2d1b00]/15 border border-white/45">
                <div className="space-y-5">
                  <div>
                    <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-lg sm:text-xl text-[#2d1b00] drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]">
                      Connexion Client
                    </h2>
                    <p className="font-['Be_Vietnam_Pro'] text-xs text-[#2d1b00] font-medium mt-1 leading-relaxed drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]">
                      Connectez-vous avec votre compte Google pour commander vos repas traditionnels faits maison.
                    </p>
                  </div>

                  {googleAuthError && (
                    <div className="p-3.5 bg-red-50/95 border border-red-200 rounded-2xl flex items-start gap-2.5 text-xs text-red-700">
                      <span className="material-symbols-outlined text-base text-red-600 shrink-0">error</span>
                      <div className="flex-1">
                        <p className="font-bold">Erreur de connexion</p>
                        <p className="mt-0.5 text-[11px]">{googleAuthError}</p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      id="btn-google-signin-client"
                      onClick={() => handleGoogleSignIn('client')}
                      disabled={isLoggingInWithGoogle}
                      className="w-full h-14 bg-white/92 hover:bg-white text-[#1f1f1f] border border-white/80 hover:border-[#e65100]/50 font-['Plus_Jakarta_Sans'] font-bold text-base rounded-2xl shadow-md shadow-[#2d1b00]/10 hover:shadow-lg transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-70 active:scale-[0.99]"
                    >
                      {isLoggingInWithGoogle ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="material-symbols-outlined text-xl animate-spin text-[#e65100]">progress_activity</span>
                          <span>Connexion Google en cours...</span>
                        </span>
                      ) : (
                        <>
                          <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                          <span>Continuer avec Google</span>
                        </>
                      )}
                    </button>

                    <p className="text-center font-['Be_Vietnam_Pro'] text-[11px] text-[#2d1b00] font-medium pt-1 leading-normal drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]">
                      En continuant, vous acceptez notre{' '}
                      <button
                        type="button"
                        onClick={() => setShowPrivacyModal(true)}
                        className="text-[#9a3412] underline font-bold hover:opacity-80 transition-opacity cursor-pointer inline"
                      >
                        Politique de Confidentialité
                      </button>
                      .
                    </p>
                  </div>
                </div>
              </section>

              {/* Discreet Minimalist Partner Access Footer */}
              <footer className="w-full mt-6 pt-4 border-t border-[#2d1b00]/15 flex items-center justify-center text-center">
                <p className="font-['Be_Vietnam_Pro'] text-[11px] text-[#2d1b00]/90 font-medium flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
                  <span>Accès partenaires :</span>
                  <button
                    type="button"
                    id="btn-goto-dada-login"
                    onClick={() => setLoginRole('dada')}
                    className="text-[#2d1b00] hover:text-[#e65100] underline font-semibold transition-colors cursor-pointer"
                  >
                    Cuisinière Dada
                  </button>
                  <span className="text-[#57423d]/60">•</span>
                  <button
                    type="button"
                    id="btn-goto-traiteur-login"
                    onClick={() => setLoginRole('traiteur')}
                    className="text-[#2d1b00] hover:text-[#b45309] underline font-semibold transition-colors cursor-pointer"
                  >
                    Traiteur
                  </button>
                  <span className="text-[#57423d]/60">•</span>
                  <button
                    type="button"
                    id="btn-goto-driver-login"
                    onClick={() => setLoginRole('driver')}
                    className="text-[#2d1b00] hover:text-[#006a60] underline font-semibold transition-colors cursor-pointer"
                  >
                    Livreur
                  </button>
                </p>
              </footer>
            </div>
          )}

          {/* ========================================================= */}
          {/* 2. PARTNER LOGIN PAGES (DADA, TRAITEUR & DRIVER)          */}
          {/* ========================================================= */}
          {(loginRole === 'dada' || loginRole === 'traiteur' || loginRole === 'driver') && (() => {
            const partnerConfig = {
              dada: {
                kicker: 'Espace Partenaire',
                title: 'Espace Cuisinière Dada',
                subtitle: 'Portail professionnel dédié aux cuisinières à domicile',
                cardTitle: 'Connexion Dada',
                cardDesc: 'Connectez-vous avec votre compte Google pour gérer vos plats du jour, portions disponibles et commandes.',
                buttonId: 'btn-google-signin-dada',
                icon: 'soup_kitchen',
                titleColor: 'text-[#e65100]',
                glowBg: 'bg-[#e65100]/12 group-hover:bg-[#e65100]/20',
                logoShadow: 'shadow-[#e65100]/20',
                badgeBg: 'bg-[#e65100]',
                cardBorder: 'border-[#f4d9c6]/60',
                spinnerColor: 'text-[#e65100]',
                linkColor: 'text-[#e65100]',
                backHover: 'hover:text-[#e65100]',
                kickerColor: 'text-[#e65100]',
                footnote: 'Accès réservé aux cuisinières partenaires Dada Kitchen.'
              },
              traiteur: {
                kicker: 'Service Professionnel',
                title: 'Espace Service Traiteur',
                subtitle: 'Gestion des formules réceptions, buffets et événements',
                cardTitle: 'Connexion Traiteur',
                cardDesc: 'Connectez-vous avec votre compte Google pour gérer vos formules traiteur, devis et événements.',
                buttonId: 'btn-google-signin-traiteur',
                icon: 'dinner_dining',
                titleColor: 'text-[#b45309]',
                glowBg: 'bg-[#b45309]/12 group-hover:bg-[#b45309]/20',
                logoShadow: 'shadow-[#b45309]/20',
                badgeBg: 'bg-[#b45309]',
                cardBorder: 'border-[#f4d9c6]/70',
                spinnerColor: 'text-[#b45309]',
                linkColor: 'text-[#b45309]',
                backHover: 'hover:text-[#b45309]',
                kickerColor: 'text-[#b45309]',
                footnote: 'Accès réservé aux traiteurs partenaires Dada Kitchen.'
              },
              driver: {
                kicker: 'Flotte Partenaire',
                title: 'Espace Livreur',
                subtitle: 'Gestion des tournées et livraisons à Casablanca',
                cardTitle: 'Connexion Livreur',
                cardDesc: 'Connectez-vous avec votre compte Google pour accéder aux livraisons de repas à Casablanca.',
                buttonId: 'btn-google-signin-driver',
                icon: 'two_wheeler',
                titleColor: 'text-[#006a60]',
                glowBg: 'bg-[#006a60]/12 group-hover:bg-[#006a60]/20',
                logoShadow: 'shadow-[#006a60]/20',
                badgeBg: 'bg-[#006a60]',
                cardBorder: 'border-[#006a60]/15',
                spinnerColor: 'text-[#006a60]',
                linkColor: 'text-[#006a60]',
                backHover: 'hover:text-[#006a60]',
                kickerColor: 'text-[#006a60]',
                footnote: 'Accès réservé aux livreurs partenaires Dada Kitchen.'
              }
            }[loginRole];

            const isPartnerHero =
              loginRole === 'dada' || loginRole === 'traiteur' || loginRole === 'driver';

            return (
              <div
                key={loginRole}
                className="w-full flex flex-col items-center animate-in fade-in slide-in-from-right-4 duration-200"
              >
                {/* Top Navigation Row */}
                <div className="w-full flex items-center justify-between gap-2 mb-5">
                  <button
                    type="button"
                    onClick={() => setLoginRole('client')}
                    className={`inline-flex items-center gap-1.5 text-xs font-['Be_Vietnam_Pro'] font-semibold transition-colors cursor-pointer py-1 ${
                      isPartnerHero
                        ? 'text-[#fffaf0]/90 hover:text-white drop-shadow-[0_1px_4px_rgba(45,27,0,0.75)]'
                        : `text-[#57423d] ${partnerConfig.backHover}`
                    }`}
                  >
                    <span className="material-symbols-outlined text-base">arrow_back</span>
                    <span>Espace client</span>
                  </button>
                  <span
                    className={`font-['Plus_Jakarta_Sans'] text-[11px] font-bold uppercase tracking-wider ${
                      isPartnerHero
                        ? 'text-[#ffd09b] drop-shadow-[0_1px_4px_rgba(45,27,0,0.75)]'
                        : partnerConfig.kickerColor
                    }`}
                  >
                    {partnerConfig.kicker}
                  </span>
                </div>

                {/* Partner Branding Header (Matching Flagship Dada Kitchen Aesthetic) */}
                <header className="flex flex-col items-center mb-6 text-center px-2">
                  <div className="mb-4 relative group flex justify-center">
                    <div
                      className={`absolute -inset-4 rounded-full blur-2xl transition-all duration-500 ${
                        isPartnerHero ? 'bg-[#ffab69]/25 group-hover:bg-[#ffab69]/40' : partnerConfig.glowBg
                      }`}
                    ></div>
                    <img
                      src="/assets/aistudio/logoapp_43698ae0.png"
                      alt="Dada Kitchen Logo"
                      className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shadow-xl ${partnerConfig.logoShadow} transition-transform duration-300 group-hover:scale-105`}
                      referrerPolicy="no-referrer"
                    />
                    <div
                      className={`absolute -bottom-2 -right-2 w-9 h-9 rounded-xl ${partnerConfig.badgeBg} text-white flex items-center justify-center shadow-lg border-2 border-[#fffaf0]`}
                    >
                      <span className="material-symbols-outlined text-lg">{partnerConfig.icon}</span>
                    </div>
                  </div>
                  <h1
                    className={`font-['Plus_Jakarta_Sans'] font-extrabold text-2xl sm:text-3xl tracking-tight mb-1 ${
                      isPartnerHero
                        ? 'text-[#fffaf0] drop-shadow-[0_2px_10px_rgba(45,27,0,0.72)]'
                        : partnerConfig.titleColor
                    }`}
                  >
                    {partnerConfig.title}
                  </h1>
                  <p
                    className={`font-['Be_Vietnam_Pro'] text-xs sm:text-sm max-w-[330px] leading-relaxed ${
                      isPartnerHero
                        ? 'text-[#ffeed9] font-medium drop-shadow-[0_1px_6px_rgba(45,27,0,0.8)]'
                        : 'text-[#57423d]'
                    }`}
                  >
                    {partnerConfig.subtitle}
                  </p>
                </header>

                {/* Main Partner Login Card */}
                <section
                  className={`w-full rounded-3xl p-5 sm:p-6 md:p-8 ${
                    isPartnerHero
                      ? 'bg-white/30 backdrop-blur-md shadow-xl shadow-[#2d1b00]/15 border border-white/45'
                      : `bg-white shadow-sm border ${partnerConfig.cardBorder}`
                  }`}
                >
                  <div className="space-y-5">
                    <div>
                      <h2
                        className={`font-['Plus_Jakarta_Sans'] font-bold text-lg sm:text-xl text-[#2d1b00] ${
                          isPartnerHero ? 'drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]' : ''
                        }`}
                      >
                        {partnerConfig.cardTitle}
                      </h2>
                      <p
                        className={`font-['Be_Vietnam_Pro'] text-xs mt-1 leading-relaxed ${
                          isPartnerHero
                            ? 'text-[#2d1b00] font-medium drop-shadow-[0_1px_1px_rgba(255,255,255,0.6)]'
                            : 'text-[#8a716c]'
                        }`}
                      >
                        {partnerConfig.cardDesc}
                      </p>
                    </div>

                    {googleAuthError && (
                      <div className="p-3.5 bg-red-50/95 border border-red-200 rounded-2xl flex items-start gap-2.5 text-xs text-red-700">
                        <span className="material-symbols-outlined text-base text-red-600 shrink-0">error</span>
                        <div className="flex-1">
                          <p className="font-bold">Erreur de connexion</p>
                          <p className="mt-0.5 text-[11px]">{googleAuthError}</p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-3 pt-1">
                      <button
                        type="button"
                        id={partnerConfig.buttonId}
                        onClick={() => handleGoogleSignIn(loginRole)}
                        disabled={isLoggingInWithGoogle}
                        className={`w-full h-14 px-4 text-[#1f1f1f] font-['Plus_Jakarta_Sans'] font-bold text-sm sm:text-base rounded-2xl transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-70 active:scale-[0.99] ${
                          isPartnerHero
                            ? 'bg-white/92 hover:bg-white border border-white/80 hover:border-[#e65100]/50 shadow-md shadow-[#2d1b00]/10 hover:shadow-lg'
                            : 'bg-white hover:bg-neutral-50 border border-[#747775]/40 hover:border-[#747775] shadow-sm hover:shadow'
                        }`}
                      >
                        {isLoggingInWithGoogle ? (
                          <span className="inline-flex items-center gap-2 text-xs sm:text-sm">
                            <span
                              className={`material-symbols-outlined text-xl animate-spin ${partnerConfig.spinnerColor}`}
                            >
                              progress_activity
                            </span>
                            <span>Connexion Google en cours...</span>
                          </span>
                        ) : (
                          <>
                            <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                            </svg>
                            <span className="truncate">Continuer avec Google</span>
                          </>
                        )}
                      </button>

                      <p
                        className={`text-center font-['Be_Vietnam_Pro'] text-[11px] pt-1 leading-normal ${
                          isPartnerHero
                            ? 'text-[#2d1b00] font-medium drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]'
                            : 'text-[#8a716c]/90'
                        }`}
                      >
                        {partnerConfig.footnote}{' '}
                        <button
                          type="button"
                          onClick={() => setShowPrivacyModal(true)}
                          className={`underline hover:opacity-80 transition-opacity cursor-pointer inline ${
                            isPartnerHero ? 'text-[#9a3412] font-bold' : `${partnerConfig.linkColor} font-medium`
                          }`}
                        >
                          Confidentialité
                        </button>
                        .
                      </p>
                    </div>
                  </div>
                </section>

                {/* Clean Minimalist Space Switcher Footer */}
                <footer
                  className={`w-full mt-7 pt-4 border-t flex items-center justify-center text-center ${
                    isPartnerHero ? 'border-[#2d1b00]/15' : 'border-[#f0d9c8]/40'
                  }`}
                >
                  <p
                    className={`font-['Be_Vietnam_Pro'] text-[11px] flex flex-wrap items-center justify-center gap-x-2 gap-y-1 ${
                      isPartnerHero ? 'text-[#2d1b00]/90 font-medium' : 'text-[#8a716c]/80'
                    }`}
                  >
                    <span>Changer d'espace :</span>
                    <button
                      type="button"
                      onClick={() => setLoginRole('client')}
                      className={`underline transition-colors cursor-pointer ${
                        isPartnerHero
                          ? 'text-[#2d1b00] hover:text-[#e65100] font-semibold'
                          : 'text-[#8a716c] hover:text-[#2d1b00] font-medium'
                      }`}
                    >
                      Client
                    </button>
                    {loginRole !== 'dada' && (
                      <>
                        <span className={isPartnerHero ? 'text-[#57423d]/60' : 'text-[#8a716c]/40'}>•</span>
                        <button
                          type="button"
                          onClick={() => setLoginRole('dada')}
                          className={`underline transition-colors cursor-pointer ${
                            isPartnerHero
                              ? 'text-[#2d1b00] hover:text-[#e65100] font-semibold'
                              : 'text-[#8a716c] hover:text-[#e65100] font-medium'
                          }`}
                        >
                          Cuisinière Dada
                        </button>
                      </>
                    )}
                    {loginRole !== 'traiteur' && (
                      <>
                        <span className={isPartnerHero ? 'text-[#57423d]/60' : 'text-[#8a716c]/40'}>•</span>
                        <button
                          type="button"
                          onClick={() => setLoginRole('traiteur')}
                          className={`underline transition-colors cursor-pointer ${
                            isPartnerHero
                              ? 'text-[#2d1b00] hover:text-[#b45309] font-semibold'
                              : 'text-[#8a716c] hover:text-[#b45309] font-medium'
                          }`}
                        >
                          Traiteur
                        </button>
                      </>
                    )}
                    {loginRole !== 'driver' && (
                      <>
                        <span className={isPartnerHero ? 'text-[#57423d]/60' : 'text-[#8a716c]/40'}>•</span>
                        <button
                          type="button"
                          onClick={() => setLoginRole('driver')}
                          className={`underline transition-colors cursor-pointer ${
                            isPartnerHero
                              ? 'text-[#2d1b00] hover:text-[#006a60] font-semibold'
                              : 'text-[#8a716c] hover:text-[#006a60] font-medium'
                          }`}
                        >
                          Livreur
                        </button>
                      </>
                    )}
                  </p>
                </footer>
              </div>
            );
          })()}
        </main>
      )}

      {/* Screen 2: REGISTER (Créer un profil / Fiche Établissement / Profil Livreur) */}
      {authStep === 'REGISTER' && (
        <main className="relative z-10 w-full max-w-[560px] py-4">
          {/* Header */}
          <header className="w-full py-2 flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setAuthStep('LOGIN')}
              className="p-2 rounded-full text-[#57423d] hover:bg-[#ebe5e0] transition-all cursor-pointer"
              title="Retour à la connexion"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div className="flex-1 text-center pr-8">
              <h1
                className={`font-['Plus_Jakarta_Sans'] font-bold text-xl ${
                  loginRole === 'driver' ? 'text-[#006a60]' : 'text-[#e65100]'
                }`}
              >
                {loginRole === 'dada'
                  ? 'Nouveau Profil Dada Cuisinière'
                  : loginRole === 'traiteur'
                  ? 'Nouveau Profil Service Traiteur'
                  : loginRole === 'driver'
                  ? 'Inscription Livreur'
                  : 'Créer mon compte'}
              </h1>
            </div>
          </header>

          <div className="bg-white/95 backdrop-blur-md border border-black/10 rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden">
            {/* Connected Google Account Banner */}
            {(googleEmail || email) && (
              <div className="mb-5 p-3.5 bg-blue-50/90 border border-blue-200/90 rounded-2xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <div className="min-w-0">
                    <p className="font-bold text-[#001f29]">Compte Google associé</p>
                    <p className="text-[#57423d] text-[11px] truncate">{googleEmail || email}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full shrink-0 ml-2">
                  <span className="material-symbols-outlined text-xs">verified</span>
                  <span>Connecté</span>
                </span>
              </div>
            )}

            {/* Header Description */}
            <div className="mb-6 space-y-1.5">
              {loginRole === 'dada' || loginRole === 'traiteur' ? (
                <>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fff4e5] border border-[#ffab69]/40 text-[#e65100] text-xs font-bold mb-1">
                    <span className="material-symbols-outlined text-sm">
                      {loginRole === 'dada' ? 'soup_kitchen' : 'dinner_dining'}
                    </span>
                    <span>
                      {loginRole === 'dada'
                        ? 'Ajout de Profil • Espace Dada'
                        : 'Ajout de Profil • Espace Traiteur'}
                    </span>
                  </div>
                  <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-2xl text-[#001f29]">
                    Fiche de votre établissement
                  </h2>
                  <p className="text-[#57423d] font-['Be_Vietnam_Pro'] text-xs md:text-sm leading-relaxed">
                    Votre profil sera transmis à notre équipe pour vérification avant sa mise en ligne auprès des clients.
                  </p>
                </>
              ) : loginRole === 'driver' ? (
                <>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#006a60] text-xs font-bold mb-1">
                    <span className="material-symbols-outlined text-sm">two_wheeler</span>
                    <span>Inscription Livreur • Flotte Dada Kitchen</span>
                  </div>
                  <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-2xl text-[#001f29]">
                    Fiche Livreur Partenaire
                  </h2>
                  <p className="text-[#57423d] font-['Be_Vietnam_Pro'] text-xs md:text-sm leading-relaxed">
                    Renseignez vos informations de contact, votre immatriculation et votre CIN. Votre dossier sera vérifié avant l'activation de votre compte.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-2xl text-[#001f29]">
                    Bienvenue chez Dada Kitchen
                  </h2>
                  <p className="text-[#57423d] font-['Be_Vietnam_Pro'] text-sm">
                    Rejoignez notre communauté de passionnés du goût et des plats faits maison.
                  </p>
                </>
              )}
            </div>

            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              {registerError && (
                <div className="p-3.5 bg-[#fef3f2] border border-[#fecdca] rounded-2xl flex items-center gap-2.5 text-xs text-[#b42318] font-['Plus_Jakarta_Sans'] font-bold">
                  <span className="material-symbols-outlined text-lg text-[#d92d20]">error</span>
                  <span>{registerError}</span>
                </div>
              )}

              {/* Driver Photo Upload Only (No random preset images) */}
              {loginRole === 'driver' && (
                <div className="space-y-2 pb-1">
                  <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                    Photo de profil du livreur
                  </label>
                  <div className="flex items-center gap-4 p-3.5 bg-[#f4faf8] rounded-2xl border border-[#006a60]/20">
                    <label
                      className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#006a60] bg-white flex items-center justify-center flex-shrink-0 shadow-xs cursor-pointer relative group"
                      title="Ajouter ou modifier votre photo"
                    >
                      {avatar ? (
                        <>
                          <img src={avatar} alt="Photo livreur" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="material-symbols-outlined text-white text-xl">photo_camera</span>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-[#006a60]">
                          <span className="material-symbols-outlined text-2xl">add_a_photo</span>
                        </div>
                      )}
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#006a60] hover:bg-[#005048] text-white text-xs font-bold font-['Be_Vietnam_Pro'] shadow-2xs cursor-pointer transition-all active:scale-95">
                          <span className="material-symbols-outlined text-sm">photo_camera</span>
                          <span>{avatar ? 'Changer la photo' : 'Ajouter une photo'}</span>
                          <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                        </label>
                        {avatar && (
                          <button
                            type="button"
                            onClick={() => setAvatar('')}
                            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-[#57423d] hover:text-[#ba1a1a] hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            Retirer
                          </button>
                        )}
                      </div>
                      <p className="font-['Be_Vietnam_Pro'] text-[11px] text-[#57423d]/80 leading-snug">
                        Prenez un selfie ou choisissez une photo claire depuis votre téléphone.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Avatar Selector (For Dada / Traiteur) */}
              {(loginRole === 'dada' || loginRole === 'traiteur') && (
                <div className="space-y-2 pb-2">
                  <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                    Photo de profil / Avatar
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#e65100] flex-shrink-0 shadow-xs">
                      <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 flex flex-wrap gap-2">
                      {(loginRole === 'dada'
                        ? PRESET_DADA_AVATARS
                        : PRESET_TRAITEUR_AVATARS
                      ).map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAvatar(p.url)}
                          className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                            avatar === p.url ? 'border-[#e65100] scale-105 ring-2 ring-[#e65100]/30' : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                          title={p.label}
                        >
                          <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                      <label className="w-10 h-10 rounded-full bg-[#f8f3ee] border border-dashed border-[#dec0b9] flex items-center justify-center text-[#e65100] cursor-pointer hover:bg-[#fff4e5] transition-colors" title="Uploader une photo">
                        <span className="material-symbols-outlined text-sm">add_photo_alternate</span>
                        <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Full Name */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="full_name">
                  {loginRole === 'dada' || loginRole === 'traiteur'
                    ? 'Nom & Prénom du responsable / Chef'
                    : loginRole === 'driver'
                    ? 'Nom complet du livreur'
                    : 'Nom complet'}
                </label>
                <div className="relative group">
                  <span
                    className={`absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined ${
                      loginRole === 'driver' ? 'text-[#006a60]' : 'text-[#e65100]/80'
                    }`}
                  >
                    person
                  </span>
                  <input
                    id="full_name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={
                      loginRole === 'dada'
                        ? 'Ex: Fatema Zahra'
                        : loginRole === 'traiteur'
                        ? 'Ex: Karim Benjelloun'
                        : loginRole === 'driver'
                        ? 'Ex: Mehdi Bennani'
                        : 'Ex: Amina Alami'
                    }
                    className={`w-full bg-[#f8f3ee] border-b-2 border-transparent ${
                      loginRole === 'driver' ? 'focus:border-[#006a60]' : 'focus:border-[#e65100]'
                    } rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all`}
                    required
                  />
                </div>
              </div>

              {/* Driver-Specific Fields: Motorcycle Registration & National ID (CIN) */}
              {loginRole === 'driver' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="motorcycle_reg">
                      Immatriculation de la moto
                    </label>
                    <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#006a60]">
                        two_wheeler
                      </span>
                      <input
                        id="motorcycle_reg"
                        type="text"
                        value={motorcycleRegistration}
                        onChange={(e) => setMotorcycleRegistration(e.target.value.toUpperCase())}
                        placeholder="Ex: 12345-A-6"
                        className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#006a60] rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all uppercase"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="national_id">
                      Numéro de CIN
                    </label>
                    <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#006a60]">
                        badge
                      </span>
                      <input
                        id="national_id"
                        type="text"
                        value={nationalId}
                        onChange={(e) => setNationalId(e.target.value.toUpperCase())}
                        placeholder="Ex: BE123456"
                        className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#006a60] rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all uppercase"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Cuisine Name (Specific for Dada & Traiteur) */}
              {(loginRole === 'dada' || loginRole === 'traiteur') && (
                <div className="space-y-1">
                  <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="cuisine_name">
                    Nom de l'Enseigne / Cuisine
                  </label>
                  <div className="relative group">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#e65100]/80">
                      restaurant_menu
                    </span>
                    <input
                      id="cuisine_name"
                      type="text"
                      value={cuisineName}
                      onChange={(e) => setCuisineName(e.target.value)}
                      placeholder={loginRole === 'dada' ? 'Ex: Les Délices de Dada Fatema' : 'Ex: Traiteur Royale Réceptions'}
                      className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Specialty (Specific for Dada & Traiteur) */}
              {(loginRole === 'dada' || loginRole === 'traiteur') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="specialty">
                      Spécialité culinaire
                    </label>
                    <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#e65100]/80">
                        ramen_dining
                      </span>
                      <input
                        id="specialty"
                        type="text"
                        value={specialty}
                        onChange={(e) => setSpecialty(e.target.value)}
                        placeholder={loginRole === 'dada' ? 'Ex: Couscous, Tajines fassis & Pastillas' : 'Ex: Buffets marocains & Méchoui'}
                        className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="exp_years">
                      Années d'expérience
                    </label>
                    <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#e65100]/80">
                        history_edu
                      </span>
                      <input
                        id="exp_years"
                        type="number"
                        min="1"
                        max="50"
                        value={experienceYears}
                        onChange={(e) => setExperienceYears(Number(e.target.value))}
                        className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>
              )}


              {/* Phone Number */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="reg_phone">
                  Numéro de téléphone portable (Maroc +212)
                </label>
                <div className="relative group">
                  <span
                    className={`absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined ${
                      loginRole === 'driver' ? 'text-[#006a60]' : 'text-[#e65100]/80'
                    }`}
                  >
                    call
                  </span>
                  <input
                    id="reg_phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="06 12 34 56 78"
                    className={`w-full bg-[#f8f3ee] border-b-2 border-transparent ${
                      loginRole === 'driver' ? 'focus:border-[#006a60]' : 'focus:border-[#e65100]'
                    } rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all`}
                    required
                  />
                </div>
              </div>

              {/* Address / Location (Not needed for Driver) */}
              {loginRole !== 'driver' && (
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block pt-1" htmlFor="delivery_address">
                      {loginRole === 'dada' || loginRole === 'traiteur'
                        ? 'Adresse / Quartier à Casablanca'
                        : 'Adresse de livraison'}
                    </label>
                    <div className="flex flex-col items-end gap-1">
                      <button
                        type="button"
                        onClick={() => setShowMapPicker(true)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-['Plus_Jakarta_Sans'] transition-all shadow-2xs border cursor-pointer active:scale-95 ${
                          typeof locationCoords.lat === 'number' && typeof locationCoords.lng === 'number'
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                            : 'bg-[#fff4e5] hover:bg-[#ffe7cf] text-[#e65100] border-[#ffab69]/40'
                        }`}
                      >
                        <span className="material-symbols-outlined text-sm">
                          {typeof locationCoords.lat === 'number' && typeof locationCoords.lng === 'number' ? 'check_circle' : 'map'}
                        </span>
                        <span>Sélectionner sur la carte</span>
                      </button>
                      {typeof locationCoords.lat === 'number' && typeof locationCoords.lng === 'number' && (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-semibold">
                          <span className="material-symbols-outlined text-sm text-emerald-600 shrink-0">check_circle</span>
                          <span className="font-mono tabular-nums">
                            {locationCoords.lat.toFixed(6)}, {locationCoords.lng.toFixed(6)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="relative group">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#e65100]/80">
                      {loginRole === 'dada' || loginRole === 'traiteur' ? 'home_work' : 'home'}
                    </span>
                    <input
                      id="delivery_address"
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder={
                        loginRole === 'dada'
                          ? 'Ex: Quartier Gauthier, Maarif, Casablanca'
                          : loginRole === 'traiteur'
                          ? "Ex: Boulevard d'Anfa, Casablanca"
                          : 'Ex: Résidence Al Andalous, Maarif'
                      }
                      className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Bio (For Dada / Traiteur) */}
              {(loginRole === 'dada' || loginRole === 'traiteur') && (
                <div className="space-y-1">
                  <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="bio">
                    Présentation de votre cuisine / Histoire
                  </label>
                  <textarea
                    id="bio"
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Présentez votre passion, la fraîcheur de vos ingrédients et vos recettes transmises de génération en génération..."
                    className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl p-3 font-['Be_Vietnam_Pro'] text-xs outline-none transition-all resize-none"
                  />
                </div>
              )}

              {/* City (Always Casablanca) */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block" htmlFor="city">
                  {loginRole === 'driver' ? 'Zone de livraison (Ville)' : 'Ville'}
                </label>
                <div className="relative group">
                  <span
                    className={`absolute left-4 top-1/2 -translate-y-1/2 material-symbols-outlined ${
                      loginRole === 'driver' ? 'text-[#006a60]' : 'text-[#e65100]/80'
                    }`}
                  >
                    location_on
                  </span>
                  <input
                    id="city"
                    type="text"
                    value="Casablanca"
                    readOnly
                    className={`w-full bg-[#f8f3ee] border-b-2 ${
                      loginRole === 'driver' ? 'border-[#006a60]/40' : 'border-[#e65100]/40'
                    } rounded-xl pl-12 pr-4 py-3 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all text-[#001f29] font-bold cursor-not-allowed`}
                  />
                </div>
              </div>

              {/* Zone Acknowledgment Checkbox for Client */}
              {loginRole === 'client' && (
                <div className="flex items-start gap-3 p-3 bg-[#fff4e5] rounded-xl border border-[#ffab69]/30 mt-2">
                  <input
                    type="checkbox"
                    id="zone_ack"
                    checked={zoneAck}
                    onChange={(e) => setZoneAck(e.target.checked)}
                    className="mt-1 rounded border-[#dec0b9] text-[#e65100] focus:ring-[#e65100] h-4 w-4"
                    required
                  />
                  <label htmlFor="zone_ack" className="text-xs font-['Be_Vietnam_Pro'] text-[#57423d] leading-relaxed cursor-pointer">
                    <span className="font-bold text-[#e65100]">La section Dadas</span> est disponible dans les zones : Sidi Maarouf, Floride, Beausejour, CIL, Oasis, Maarif, Riviera.<br />
                    <span className="font-bold text-[#e65100]">La section Traiteurs</span> couvre tout le Grand Casablanca.
                  </label>
                </div>
              )}

              {/* Terms & Privacy Checkbox */}
              <div className="flex items-start gap-3 py-1">
                <input
                  type="checkbox"
                  id="terms"
                  checked={termsAck}
                  onChange={(e) => setTermsAck(e.target.checked)}
                  className={`mt-0.5 rounded border-[#dec0b9] ${
                    loginRole === 'driver'
                      ? 'text-[#006a60] focus:ring-[#006a60]'
                      : 'text-[#e65100] focus:ring-[#e65100]'
                  } h-4 w-4 shrink-0`}
                  required
                />
                <label htmlFor="terms" className="text-xs font-['Be_Vietnam_Pro'] text-[#57423d] cursor-pointer leading-relaxed">
                  J'accepte les conditions d'utilisation et la{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setShowPrivacyModal(true);
                    }}
                    className={`${
                      loginRole === 'driver' ? 'text-[#006a60]' : 'text-[#e65100]'
                    } underline font-semibold hover:opacity-80 transition-opacity cursor-pointer inline`}
                  >
                    Politique de Confidentialité
                  </button>{' '}
                  de Dada Kitchen.
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                id="btn-submit-register"
                disabled={isSubmitting}
                className={`w-full ${
                  loginRole === 'driver' ? 'bg-[#006a60] hover:bg-[#005048]' : 'bg-[#e65100]'
                } text-white py-4 rounded-xl font-['Plus_Jakarta_Sans'] font-bold text-base transition-all hover:shadow-lg active:scale-[0.98] flex items-center justify-center gap-2 group mt-3 cursor-pointer disabled:opacity-75`}
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Validation en cours...</span>
                  </div>
                ) : (
                  <>
                    <span>
                      {loginRole === 'dada' || loginRole === 'traiteur' || loginRole === 'driver'
                        ? 'Soumettre mon dossier pour vérification'
                        : "S'inscrire et commencer"}
                    </span>
                    <span className="material-symbols-outlined transition-transform group-hover:translate-x-1">
                      chevron_right
                    </span>
                  </>
                )}
              </button>

              {/* Mandatory Fine Print for App Stores & Privacy Regulations */}
              <p className="text-center font-['Be_Vietnam_Pro'] text-[11px] text-[#8a716c] pt-2 leading-relaxed">
                En créant un compte, vous confirmez que vous acceptez notre{' '}
                <button
                  type="button"
                  onClick={() => setShowPrivacyModal(true)}
                  className={`${
                    loginRole === 'driver' ? 'text-[#006a60]' : 'text-[#e65100]'
                  } underline font-semibold hover:opacity-80 transition-opacity cursor-pointer inline`}
                >
                  Politique de Confidentialité
                </button>{' '}
                et le traitement de vos données de livraison conformément à la loi 09-08.
              </p>
            </form>
          </div>
        </main>
      )}

      {/* Privacy Policy Modal */}
      <PrivacyPolicyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />

      {/* Interactive Map Location Picker */}
      {showMapPicker && (
        <MapLocationPickerModal
          isOpen={showMapPicker}
          onClose={() => setShowMapPicker(false)}
          onSelectLocation={(res) => {
            setLocationCoords({ lat: res.lat, lng: res.lng });
          }}
          initialAddress={deliveryAddress}
          initialLat={locationCoords.lat}
          initialLng={locationCoords.lng}
          title={
            loginRole === 'dada' || loginRole === 'traiteur'
              ? "Localiser votre cuisine sur la carte"
              : "Sélectionner votre adresse sur la carte"
          }
        />
      )}
    </div>
  );
};

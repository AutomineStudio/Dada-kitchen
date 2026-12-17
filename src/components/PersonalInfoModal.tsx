import React, { useState, useRef } from 'react';
import { User, Dada } from '../types';
import { MapLocationPickerModal } from './MapLocationPickerModal';

interface PersonalInfoModalProps {
  user: User;
  onClose: () => void;
  onSave: (updatedUser: Partial<User>, updatedDadaInfo?: Partial<Dada>) => void;
}

const MOROCCAN_CITIES = [
  'Casablanca',
  'Rabat',
  'Marrakech',
  'Fès',
  'Tanger',
  'Agadir',
  'Meknès',
  'Oujda',
  'Kénitra',
  'Tétouan',
  'Salé',
  'Mohammédia',
  'El Jadida',
  'Béni Mellal',
  'Nador',
  'Safi',
  'Essaouira'
];

export const PersonalInfoModal: React.FC<PersonalInfoModalProps> = ({
  user,
  onClose,
  onSave
}) => {
  const isDada = user.role === 'dada';
  const isTraiteur = user.role === 'traiteur';
  const isDriver = user.role === 'driver';
  const isProfessional = isDada || isTraiteur;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(user.fullName || '');
  const [cuisineName, setCuisineName] = useState(user.cuisineName || (isDada ? 'La Cuisine de ' + user.fullName : isTraiteur ? 'Traiteur ' + user.fullName : ''));
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [city, setCity] = useState(user.city || 'Casablanca');
  const [deliveryAddress, setDeliveryAddress] = useState(user.deliveryAddress || '');
  const [coords, setCoords] = useState<{ lat?: number; lng?: number }>({
    lat: user.lat,
    lng: user.lng
  });
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [motorcycleRegistration, setMotorcycleRegistration] = useState(user.motorcycleRegistration || '');
  const [nationalId, setNationalId] = useState(user.nationalId || '');
  const [specialty, setSpecialty] = useState(isDada ? 'Couscous, Pastillas & Tajines du terroir' : isTraiteur ? 'Buffets & Réceptions de mariage' : '');
  const [experienceYears, setExperienceYears] = useState(isDada ? '15' : isTraiteur ? '20' : '5');
  const [bio, setBio] = useState(
    isDada
      ? `Cuisine marocaine authentique et généreuse préparée avec amour par ${user.fullName}.`
      : isTraiteur
      ? `Service traiteur haut de gamme et organisation d'événements sous la direction de ${user.fullName}.`
      : ''
  );

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const isPhoneChanged = phone.trim() !== '' && phone.trim() !== user.phone;

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setAvatar(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTriggerPhotoUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedAvatar = avatar.trim();

    const updatedUserData: Partial<User> = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city: city.trim(),
      deliveryAddress: deliveryAddress.trim(),
      ...(typeof coords.lat === 'number' && typeof coords.lng === 'number'
        ? { lat: coords.lat, lng: coords.lng }
        : {}),
      avatar: selectedAvatar,
      ...(isProfessional ? { cuisineName: cuisineName.trim() } : {}),
      ...(isDriver ? { motorcycleRegistration: motorcycleRegistration.trim(), nationalId: nationalId.trim().toUpperCase() } : {})
    };

    const updatedDadaData: Partial<Dada> = isProfessional
      ? {
          name: cuisineName.trim() || fullName.trim(),
          specialty: specialty.trim(),
          location: `${city.trim()} (${deliveryAddress.trim()})`,
          ...(typeof coords.lat === 'number' && typeof coords.lng === 'number'
            ? { lat: coords.lat, lng: coords.lng }
            : {}),
          avatar: selectedAvatar,
          experienceYears: parseInt(experienceYears, 10) || 10,
          bio: bio.trim()
        }
      : undefined;

    onSave(updatedUserData, updatedDadaData);
    setSavedSuccess(true);
    setTimeout(() => {
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#dec0b9]/40 relative my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#dec0b9]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#fff4e5] text-[#e65100] flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">
                {isDriver ? 'sports_motorsports' : isDada ? 'soup_kitchen' : isTraiteur ? 'dinner_dining' : 'person'}
              </span>
            </div>
            <div>
              <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#001f29]">
                {isDriver
                  ? 'Profil Livreur Partenaire'
                  : isDada
                  ? 'Profil & Cuisine Dada'
                  : isTraiteur
                  ? 'Profil & Enseigne Traiteur'
                  : 'Informations personnelles'}
              </h2>
              <p className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d]">
                {isDriver
                  ? 'Matricule moto, CIN et coordonnées de livraison'
                  : isProfessional
                  ? 'Coordonnées professionnelles et visibilité auprès des clients'
                  : 'Gérez vos coordonnées de compte et de livraison'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#57423d] hover:bg-[#f3faff] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Scrollable Form Content */}
        <form onSubmit={handleSubmit} className="overflow-y-auto pr-1 py-4 space-y-4 flex-1">
          {savedSuccess && (
            <div className="p-3 bg-[#e8f7ed] text-[#0d7d40] rounded-2xl border border-[#82d6a6]/40 flex items-center gap-2 font-['Be_Vietnam_Pro'] text-xs font-bold">
              <span className="material-symbols-outlined text-base">check_circle</span>
              <span>Modifications enregistrées avec succès !</span>
            </div>
          )}

          {/* Profile Photo Picker via Native Gallery / Camera */}
          <div>
            <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-2">
              Photo de profil {isProfessional ? '/ Cuisine' : ''}
            </label>

            {/* Hidden native file input targeting user device pictures */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleAvatarFileChange}
            />

            <div className="flex items-center gap-4 p-3 bg-[#faf6f0] rounded-2xl border border-[#dec0b9]/40">
              <div
                onClick={handleTriggerPhotoUpload}
                className="relative group cursor-pointer shrink-0"
                title="Cliquer pour choisir une photo depuis vos fichiers"
              >
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#e76f51] shadow-sm bg-[#f8f3ee] transition-transform group-hover:scale-105">
                  <img
                    src={
                      avatar ||
                      'https://lh3.googleusercontent.com/aida-public/AB6AXuDwBmQdaXykA3KXbNc5LF7w56kFWjYGsMCyMArP-EnLaa0sezuh8L_D25IahG0fsDtBztQpZqMZBzBJtiJxl-bc7WWDICcbF09DqzogMPWoPpvzJdjVEF2zLCbm_A8Yxtjv31Q2T2OeyL86ur6nD1yV_FRHA96Pm5lBv2lFnTBHn_SnCawLs_VQtBJ3F2C1npFfSHsVd5kEK6jr0EOUdXXZrYVQpRCEpYUAehWQXfvCcXwG-JeeSiM2OlY0RrKIG1rv0jI7q5Vk0IE'
                    }
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleTriggerPhotoUpload();
                  }}
                  className="absolute bottom-0 right-0 bg-[#e76f51] text-white p-1.5 rounded-full shadow-md hover:bg-[#a33d23] transition-colors cursor-pointer"
                  title="Changer la photo"
                >
                  <span className="material-symbols-outlined text-sm block">edit</span>
                </button>
              </div>

              <div className="flex-1">
                <button
                  type="button"
                  onClick={handleTriggerPhotoUpload}
                  className="px-4 py-2 bg-white hover:bg-[#ffeedb] text-[#a33d23] border border-[#dec0b9] rounded-xl text-xs font-bold font-['Be_Vietnam_Pro'] shadow-2xs flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                >
                  <span className="material-symbols-outlined text-base text-[#e76f51]">photo_camera</span>
                  <span>Sélectionner depuis vos photos</span>
                </button>
                <p className="font-['Be_Vietnam_Pro'] text-[11px] text-[#8a716c] mt-1.5">
                  Appuyez pour accéder directement aux photos ou à l'appareil photo de votre téléphone.
                </p>
              </div>
            </div>
          </div>

          {/* Name & Cuisine Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                {isProfessional ? 'Nom & Prénom du responsable' : 'Nom complet'} *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Fatima Zahra"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
              />
            </div>

            {isProfessional && (
              <div>
                <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                  {isDada ? 'Nom commercial de la Cuisine' : "Nom de l'enseigne Traiteur"} *
                </label>
                <input
                  type="text"
                  required
                  value={cuisineName}
                  onChange={(e) => setCuisineName(e.target.value)}
                  placeholder={isDada ? 'Ex: La Cuisine de Dada Fatima' : 'Ex: Traiteur Al Baraka'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
                />
              </div>
            )}

            {isDriver && (
              <div>
                <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                  Matricule de la moto *
                </label>
                <input
                  type="text"
                  required
                  value={motorcycleRegistration}
                  onChange={(e) => setMotorcycleRegistration(e.target.value)}
                  placeholder="Ex: 12345-A-6"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
                />
              </div>
            )}
          </div>

          {isDriver && (
            <div>
              <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                Numéro de Carte Nationale (CIN) *
              </label>
              <input
                type="text"
                required
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value.toUpperCase())}
                placeholder="Ex: BK123456"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51] uppercase"
              />
            </div>
          )}

          {/* Contact Details (Phone & Email) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                Numéro de téléphone *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="06 XX XX XX XX"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border text-xs font-['Be_Vietnam_Pro'] focus:outline-none transition-colors ${
                    isPhoneChanged
                      ? 'border-[#e65100] bg-[#fffbf9] ring-1 ring-[#e65100]/20'
                      : 'border-[#dec0b9]/60 focus:border-[#e76f51]'
                  }`}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block">
                  Adresse Email Google
                </label>
                <span className="text-[10px] text-[#8a716c] flex items-center gap-1 font-medium">
                  <span className="material-symbols-outlined text-[13px] text-emerald-700">lock</span>
                  <span>Compte vérifié</span>
                </span>
              </div>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  readOnly
                  aria-readonly="true"
                  tabIndex={-1}
                  placeholder="contact@exemple.ma"
                  className="w-full px-3.5 py-2.5 pr-8 rounded-xl bg-[#eee7df]/85 border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] text-[#2d1b00] font-medium cursor-not-allowed select-none focus:outline-none"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 material-symbols-outlined text-[#8a716c] text-sm select-none" title="Lié à votre compte Google">
                  lock
                </span>
              </div>
              <p className="text-[10px] text-[#8a716c] mt-1">Lié à votre compte Google de connexion (non modifiable).</p>
            </div>
          </div>

          {/* City & Address */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                Ville *
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
              >
                {MOROCCAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <div className="flex items-start justify-between gap-2 mb-1">
                <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block pt-0.5">
                  {isProfessional ? "Adresse de l'atelier / cuisine" : 'Adresse principale'} *
                </label>
                <div className="flex flex-col items-end gap-1">
                  <button
                    type="button"
                    onClick={() => setShowMapPicker(true)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-['Plus_Jakarta_Sans'] transition-all border cursor-pointer active:scale-95 ${
                      typeof coords.lat === 'number' && typeof coords.lng === 'number'
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                        : 'bg-[#fff4e5] hover:bg-[#ffe7cf] text-[#e65100] border-[#ffab69]/40'
                    }`}
                  >
                    <span className="material-symbols-outlined text-xs">
                      {typeof coords.lat === 'number' && typeof coords.lng === 'number' ? 'check_circle' : 'map'}
                    </span>
                    <span>Sélectionner sur la carte</span>
                  </button>
                  {typeof coords.lat === 'number' && typeof coords.lng === 'number' && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-semibold">
                      <span className="material-symbols-outlined text-sm text-emerald-600 shrink-0">check_circle</span>
                      <span className="font-mono tabular-nums">
                        {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <input
                type="text"
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder={
                  isProfessional
                    ? 'Ex: Maârif, Rue Ibnou Sina, Casablanca'
                    : 'Ex: Résidence Al Yassamine, Étage 3, Appt 12'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
              />
            </div>
          </div>

          {/* Professional Fields for Dada/Traiteur */}
          {isProfessional && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#dec0b9]/30">
                <div className="sm:col-span-2">
                  <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                    Spécialité culinaire mise en avant
                  </label>
                  <input
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Ex: Couscous aux 7 légumes, Pastilla aux amandes"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                    Expérience (ans)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51]"
                  />
                </div>
              </div>

              <div>
                <label className="font-['Be_Vietnam_Pro'] font-bold text-xs text-[#001f29] block mb-1">
                  Présentation / Bio
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Décrivez votre savoir-faire, vos recettes et vos spécialités..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#f8f3ee] border border-[#dec0b9]/60 text-xs font-['Be_Vietnam_Pro'] focus:outline-none focus:border-[#e76f51] resize-none"
                />
              </div>
            </>
          )}

          {/* Action Buttons */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#dec0b9]/30">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-[#57423d] hover:bg-[#f3faff] transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#e76f51] hover:bg-[#a33d23] text-white rounded-xl text-xs font-bold shadow-md active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">check</span>
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </div>

      {showMapPicker && (
        <MapLocationPickerModal
          isOpen={showMapPicker}
          onClose={() => setShowMapPicker(false)}
          onSelectLocation={(res) => {
            setCoords({ lat: res.lat, lng: res.lng });
          }}
          initialAddress={deliveryAddress}
          initialLat={coords.lat}
          initialLng={coords.lng}
          title={
            isProfessional
              ? "Localiser votre cuisine sur la carte"
              : "Sélectionner votre adresse sur la carte"
          }
        />
      )}
    </div>
  );
};

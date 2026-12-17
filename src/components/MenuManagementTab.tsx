import React, { useState, useMemo } from 'react';
import { User, MenuItem, Review, Dada } from '../types';
import { compressImageFile } from '../lib/imageUtils';
import { calculateKitchenRating } from '../lib/firestoreService';

interface MenuManagementTabProps {
  user: User;
  menuItems: MenuItem[];
  reviews?: Review[];
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenuItem: (item: MenuItem) => void;
  onDeleteMenuItem: (id: string) => void;
  isKitchenActive?: boolean;
  onToggleKitchenActive?: (active: boolean) => void;
}

const DAYS = ['Tous', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'] as const;
const CATEGORIES = ['Tous', 'Plats principaux', 'Entrées', 'Pastillas', 'Buffets & Réceptions', 'Desserts', 'Boissons'] as const;

// Curated Moroccan food photos for quick selection
const DISH_PRESET_IMAGES = [
  {
    label: 'Tagine Poulet Citron',
    url: 'https://images.unsplash.com/photo-1541518763669-27fef04b14e8?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Couscous Beldi 7 Légumes',
    url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Pastilla Poulet Amandes',
    url: 'https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Rfissa Beldi au Poulet',
    url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Tagine Agneau Pruneaux',
    url: 'https://images.unsplash.com/photo-1574484284002-952d92456975?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Buffet Royal Traiteur',
    url: 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Harira & Dattes Beldi',
    url: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&q=80&w=600'
  },
  {
    label: 'Briouates & Salades',
    url: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=600'
  }
];

export const MenuManagementTab: React.FC<MenuManagementTabProps> = ({
  user,
  menuItems,
  reviews = [],
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  isKitchenActive = true,
  onToggleKitchenActive
}) => {
  const isDada = user.role === 'dada';
  const isTraiteur = user.role === 'traiteur';

  // Filter state
  const [selectedFilter, setSelectedFilter] = useState<string>('Tous');

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Plats principaux');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number>(65);
  const [remainingCount, setRemainingCount] = useState<number>(20);
  const [image, setImage] = useState(DISH_PRESET_IMAGES[0].url);
  const [day, setDay] = useState<'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi'>('Lundi');

  const toggleKitchenActive = () => {
    const nextVal = !isKitchenActive;
    if (onToggleKitchenActive) {
      onToggleKitchenActive(nextVal);
    }
  };

  const normalizePhone = (p: string) => (p || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0/, '');
  const userKitchenId = user.dadaId || ((isDada ? 'dada-' : 'traiteur-') + (normalizePhone(user.phone) || 'custom'));

  // Calculate live kitchen rating & reviews
  const kitchenRatingInfo = useMemo(() => {
    const dummyDada: Dada = {
      id: userKitchenId,
      name: user.cuisineName || user.fullName || '',
      phone: user.phone,
      type: isTraiteur ? 'traiteur' : 'dada',
      rating: 5.0,
      reviewCount: 0,
      experienceYears: user.experienceYears || 10,
      avatar: user.avatar || '',
      specialty: user.specialty || '',
      location: user.city || 'Casablanca',
      bio: user.bio || '',
      isActive: isKitchenActive
    };
    return calculateKitchenRating(dummyDada, reviews);
  }, [userKitchenId, user, isTraiteur, isKitchenActive, reviews]);

  // User's own items: match specifically by this kitchen's ID, phone, or cuisine name
  const myItems = menuItems.filter((item) => {
    return (
      item.dadaId === userKitchenId ||
      item.dadaId === user.phone ||
      (user.dadaId && item.dadaId === user.dadaId) ||
      (user.cuisineName && item.dadaId === user.cuisineName) ||
      (user.fullName && item.dadaId === user.fullName)
    );
  });

  // Filtered items displayed
  const filteredItems = myItems.filter((item) => {
    if (selectedFilter === 'Tous') return true;
    if (isDada) {
      return item.day === selectedFilter;
    }
    return item.category === selectedFilter;
  });

  const showToast = (message: string) => {
    setSuccessToast(message);
    setTimeout(() => {
      setSuccessToast(null);
    }, 3500);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsCompressingImage(true);
      try {
        const compressed = await compressImageFile(file, 800, 0.75);
        setImage(compressed);
      } catch (err) {
        console.warn('Image compression fallback:', err);
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setImage(reader.result);
          }
        };
        reader.readAsDataURL(file);
      } finally {
        setIsCompressingImage(false);
      }
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    setName('');
    setCategory('Plats principaux');
    setSubtitle('Fait maison avec des ingrédients frais');
    setDescription('Préparé selon la recette traditionnelle authentique.');
    setPrice(65);
    setRemainingCount(20);
    setImage(DISH_PRESET_IMAGES[0].url);
    setDay('Lundi');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setName(item.name);
    setCategory(item.category || 'Plats principaux');
    setSubtitle(item.subtitle || '');
    setDescription(item.description || '');
    setPrice(item.price);
    setRemainingCount(item.remainingCount ?? 20);
    setImage(item.image || DISH_PRESET_IMAGES[0].url);
    if (item.day) setDay(item.day);
    setIsModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const resolvedImage = image.trim() || DISH_PRESET_IMAGES[0].url;
    const resolvedPrice = Math.max(1, Number(price) || 50);
    const resolvedStock = Math.max(0, Number(remainingCount) || 0);

    try {
      if (editingItem) {
        onUpdateMenuItem({
          ...editingItem,
          name: name.trim(),
          category,
          subtitle: subtitle.trim(),
          description: description.trim(),
          price: resolvedPrice,
          remainingCount: isDada ? resolvedStock : undefined,
          image: resolvedImage,
          day: isDada ? day : undefined
        });
        showToast(`Plat "${name.trim()}" mis à jour avec succès !`);
      } else {
        onAddMenuItem({
          dadaId: userKitchenId,
          name: name.trim(),
          category,
          subtitle: subtitle.trim(),
          description: description.trim(),
          price: resolvedPrice,
          remainingCount: isDada ? resolvedStock : undefined,
          image: resolvedImage,
          day: isDada ? day : undefined
        });
        showToast(`Plat "${name.trim()}" ajouté avec succès au menu !`);
        // Switch filter to 'Tous' or that day so user immediately sees the newly added dish
        if (selectedFilter !== 'Tous' && selectedFilter !== day) {
          setSelectedFilter('Tous');
        }
      }
    } catch (err) {
      console.error('Error in handleSaveItem:', err);
    }

    setIsModalOpen(false);
  };

  const handleToggleStock = (item: MenuItem) => {
    const current = item.remainingCount ?? 0;
    onUpdateMenuItem({
      ...item,
      remainingCount: current > 0 ? 0 : 20
    });
  };

  const handleAdjustStock = (item: MenuItem, delta: number) => {
    const current = item.remainingCount ?? 0;
    const nextVal = Math.max(0, current + delta);
    onUpdateMenuItem({
      ...item,
      remainingCount: nextVal
    });
  };

  const availableDishesCount = myItems.filter((i) => (i.remainingCount ?? 0) > 0).length;
  const totalPortionsInStock = myItems.reduce((acc, i) => acc + (i.remainingCount ?? 0), 0);

  return (
    <div className="min-h-screen bg-[#faf6f0] pb-28 pt-4 px-4 md:px-8 max-w-5xl mx-auto">
      {/* Success Toast */}
      {successToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#0d7d40] text-white px-5 py-3 rounded-2xl shadow-xl border border-white/20 flex items-center gap-2.5 animate-in slide-in-from-top duration-200">
          <span className="material-symbols-outlined text-xl">check_circle</span>
          <span className="font-['Be_Vietnam_Pro'] text-xs font-bold">{successToast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-[#f4d9c6]/50 mb-6 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-[#e65100]/5 rounded-full blur-2xl"></div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fff4e5] border border-[#ffab69]/40 text-[#e65100] text-xs font-bold mb-2">
              <span className="material-symbols-outlined text-sm">
                {isDada ? 'soup_kitchen' : 'dinner_dining'}
              </span>
              <span>{isDada ? 'Menu Espace Dada' : 'Menu Espace Traiteur'}</span>
            </div>

            <h1 className="font-['Plus_Jakarta_Sans'] font-extrabold text-2xl md:text-3xl text-[#2d1b00]">
              Gestion de votre Menu
            </h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#8a716c]">
                Cuisine active :
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isKitchenActive}
                onClick={toggleKitchenActive}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isKitchenActive ? 'bg-[#0d7d40]' : 'bg-[#dec0b9]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    isKitchenActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              <span
                className={`text-xs font-['Plus_Jakarta_Sans'] font-bold ${
                  isKitchenActive ? 'text-[#0d7d40]' : 'text-[#8a716c]'
                }`}
              >
                {isKitchenActive ? 'Ouverte' : 'Fermée'}
              </span>
            </div>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#e65100] text-white font-['Plus_Jakarta_Sans'] font-bold text-sm shadow-md shadow-[#e65100]/20 hover:bg-[#cc4700] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">add_circle</span>
            <span>Ajouter un plat</span>
          </button>
        </div>

        {/* Quick Stats */}
        {isDada ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-[#f0d9c8]">
            <div className="bg-[#fff8f2] p-3 rounded-2xl border border-[#ffab69]/20">
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] block">Plats au catalogue</span>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl text-[#e65100] mt-0.5 block">
                {myItems.length} {myItems.length > 1 ? 'plats' : 'plat'}
              </span>
            </div>

            <div className="bg-[#f2f9f5] p-3 rounded-2xl border border-[#82d6a6]/30">
              <div className="flex items-center justify-between">
                <span className="font-['Be_Vietnam_Pro'] text-xs text-[#57423d] block">Disponibilité</span>
                <span className="text-[10px] font-bold text-[#0d7d40] bg-[#e8f7ed] px-1.5 py-0.5 rounded-md">
                  {availableDishesCount}/{myItems.length}
                </span>
              </div>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl text-[#0d7d40] mt-0.5 block">
                {totalPortionsInStock} portions
              </span>
            </div>

            <div className="bg-[#fef3eb] p-3 rounded-2xl border border-[#ffab69]/20">
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] block">Avis & Score</span>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-base text-[#2d1b00] mt-0.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-base text-[#e65100]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span>{kitchenRatingInfo.rating}</span>
                <span className="text-xs text-[#8a716c] font-medium font-['Be_Vietnam_Pro']">({kitchenRatingInfo.reviewCount})</span>
              </span>
            </div>

            <div className="bg-[#fef3eb] p-3 rounded-2xl border border-[#ffab69]/20">
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] block">Ville de service</span>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-base text-[#2d1b00] mt-0.5 flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-sm text-[#e65100]">location_on</span>
                <span className="truncate">{user.city || 'Casablanca'}</span>
              </span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-6 border-t border-[#f0d9c8]">
            <div className="bg-[#fff8f2] p-3.5 rounded-2xl border border-[#ffab69]/20">
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] block">Prestations & Formules</span>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-xl text-[#e65100] mt-0.5 block">
                {myItems.length} {myItems.length > 1 ? 'offres' : 'offre'}
              </span>
            </div>

            <div className="bg-[#fef3eb] p-3.5 rounded-2xl border border-[#ffab69]/20">
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] block">Note clients vérifiée</span>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-lg text-[#2d1b00] mt-0.5 flex items-center gap-1">
                <span className="material-symbols-outlined text-base text-[#e65100]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span>{kitchenRatingInfo.rating}</span>
                <span className="text-xs text-[#8a716c] font-medium font-['Be_Vietnam_Pro']">({kitchenRatingInfo.reviewCount} avis)</span>
              </span>
            </div>

            <div className="bg-[#fef3eb] p-3.5 rounded-2xl border border-[#ffab69]/20">
              <span className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] block">Zone d'activité traiteur</span>
              <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-base text-[#2d1b00] mt-0.5 flex items-center gap-1 truncate">
                <span className="material-symbols-outlined text-base text-[#e65100]">location_on</span>
                <span className="truncate">{user.city || 'Casablanca'} et env.</span>
              </span>
            </div>
          </div>
        )}

        {/* Specific Portions Per Dish Menu Bar (ONLY FOR DADAS) */}
        {isDada && (
          <div className="mt-5 pt-4 border-t border-[#f0d9c8]">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#e65100] text-base">inventory_2</span>
                <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-xs uppercase tracking-wider text-[#2d1b00]">
                  Portions restantes par plat
                </h3>
              </div>
              <span className="text-[11px] font-['Be_Vietnam_Pro'] text-[#8a716c]">
                Synchronisé en direct avec les commandes
              </span>
            </div>

            {myItems.length === 0 ? (
              <p className="text-xs text-[#8a716c] font-['Be_Vietnam_Pro'] italic py-2">
                Aucun plat enregistré. Cliquez sur "Ajouter un plat" pour garnir votre menu.
              </p>
            ) : (
              <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 no-scrollbar">
                {myItems.map((item) => {
                  const count = item.remainingCount ?? 0;
                  const isOutOfStock = count <= 0;

                  return (
                    <div
                      key={`bar-${item.id}`}
                      className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border transition-all ${
                        isOutOfStock
                          ? 'bg-[#fff5f5] border-[#f5c2c2] shadow-2xs'
                          : 'bg-white border-[#f0d9c8] hover:border-[#ffab69] shadow-2xs'
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-8 h-8 rounded-lg object-cover shrink-0 bg-[#f8f3ee]"
                      />
                      <div className="flex flex-col min-w-[110px] max-w-[150px]">
                        <span className="font-['Plus_Jakarta_Sans'] font-bold text-xs text-[#2d1b00] truncate">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                              isOutOfStock
                                ? 'bg-[#fde2e2] text-[#ba1a1a]'
                                : 'bg-[#e8f7ed] text-[#0d7d40]'
                            }`}
                          >
                            {isOutOfStock ? '0 (Épuisé)' : `${count} portion${count > 1 ? 's' : ''}`}
                          </span>
                        </div>
                      </div>

                      {/* Quick +/- micro adjustment */}
                      <div className="flex items-center gap-0.5 bg-[#f8f3ee] p-0.5 rounded-lg border border-[#f0d9c8]/70 ml-1">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item, -1)}
                          disabled={count <= 0}
                          className="w-5 h-5 rounded flex items-center justify-center text-[#57423d] hover:bg-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                          title="Diminuer d'une portion"
                        >
                          <span className="material-symbols-outlined text-[10px]">remove</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item, 1)}
                          className="w-5 h-5 rounded flex items-center justify-center text-[#57423d] hover:bg-white transition-colors cursor-pointer"
                          title="Ajouter une portion"
                        >
                          <span className="material-symbols-outlined text-[10px]">add</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="mb-6">
        <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-xs uppercase tracking-wider text-[#8a716c] mb-3 ml-1">
          {isDada ? 'Filtrer par jour de la semaine' : 'Filtrer par catégorie'}
        </h2>
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {(isDada ? DAYS : CATEGORIES).map((filter) => {
            const isSelected = selectedFilter === filter;
            return (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-4 py-2 rounded-xl font-['Be_Vietnam_Pro'] text-xs font-bold shrink-0 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#e65100] text-white shadow-xs'
                    : 'bg-white text-[#57423d] border border-[#f0d9c8] hover:bg-[#fff4e5]'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Menu List */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-[#f0d9c8] shadow-2xs">
          <div className="w-16 h-16 bg-[#fff4e5] text-[#e65100] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-3xl">restaurant_menu</span>
          </div>
          <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-lg text-[#2d1b00] mb-1">
            Aucun plat trouvé
          </h3>
          <p className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] max-w-sm mx-auto mb-5">
            {selectedFilter !== 'Tous'
              ? `Vous n'avez pas encore de plat configuré pour "${selectedFilter}".`
              : 'Commencez à remplir votre menu en ajoutant vos spécialités culinaires.'}
          </p>
          <button
            onClick={handleOpenAddModal}
            className="px-5 py-2.5 bg-[#e65100] text-white rounded-xl font-['Plus_Jakarta_Sans'] font-bold text-xs hover:bg-[#cc4700] transition-colors cursor-pointer"
          >
            + Ajouter mon premier plat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const isAvailable = (item.remainingCount ?? 0) > 0;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-4 border border-[#f0d9c8] shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div className="flex gap-3.5">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-24 h-24 rounded-xl object-cover shrink-0 bg-[#f8f3ee]"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-base text-[#2d1b00] truncate">
                        {item.name}
                      </h3>
                      <span className="font-['Plus_Jakarta_Sans'] font-extrabold text-base text-[#e65100] shrink-0">
                        {item.price} DH
                      </span>
                    </div>

                    <p className="font-['Be_Vietnam_Pro'] text-xs text-[#8a716c] line-clamp-1 mt-0.5">
                      {item.subtitle || item.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {isDada && item.day && (
                        <span className="px-2 py-0.5 rounded-md bg-[#fff4e5] text-[#e65100] text-[10px] font-bold border border-[#ffab69]/30">
                          {item.day}
                        </span>
                      )}
                      {item.category && (
                        <span className="px-2 py-0.5 rounded-md bg-[#f8f3ee] text-[#57423d] text-[10px] font-medium">
                          {item.category}
                        </span>
                      )}
                      {isDada ? (
                        item.remainingCount !== undefined ? (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isAvailable
                                ? 'bg-[#e8f7ed] text-[#0d7d40]'
                                : 'bg-[#fde2e2] text-[#ba1a1a]'
                            }`}
                          >
                            {isAvailable ? `${item.remainingCount} portions restantes` : 'Épuisé'}
                          </span>
                        ) : null
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#e8f7ed] text-[#0d7d40]">
                          Prestation sur commande
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Actions & Stock Controls */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between pt-3 mt-3 border-t border-[#f4e2d4]/60 gap-2">
                  <div className="flex items-center gap-2">
                    {isDada && (
                      <>
                        <button
                          onClick={() => handleToggleStock(item)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold font-['Be_Vietnam_Pro'] flex items-center gap-1 transition-colors cursor-pointer ${
                            isAvailable
                              ? 'bg-[#f8f3ee] text-[#57423d] hover:bg-[#fde2e2] hover:text-[#ba1a1a]'
                              : 'bg-[#e8f7ed] text-[#0d7d40] hover:bg-[#d0f2dc]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">
                            {isAvailable ? 'block' : 'check_circle'}
                          </span>
                          <span>{isAvailable ? 'Marquer Épuisé' : 'Remettre en Stock'}</span>
                        </button>

                        {item.remainingCount !== undefined && (
                          <div className="inline-flex items-center bg-[#f8f3ee] rounded-xl p-0.5 border border-[#f0d9c8]">
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(item, -1)}
                              disabled={!item.remainingCount || item.remainingCount <= 0}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#57423d] hover:bg-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                              title="Diminuer d'une portion"
                            >
                              <span className="material-symbols-outlined text-xs">remove</span>
                            </button>
                            <span className="px-2 font-['Plus_Jakarta_Sans'] font-bold text-xs text-[#2d1b00]">
                              {item.remainingCount}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdjustStock(item, 1)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#57423d] hover:bg-white transition-colors cursor-pointer"
                              title="Ajouter une portion"
                            >
                              <span className="material-symbols-outlined text-xs">add</span>
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    {!isDada && (
                      <span className="text-xs text-[#57423d] font-['Be_Vietnam_Pro'] flex items-center gap-1 font-medium">
                        <span className="material-symbols-outlined text-sm text-[#0d7d40]">verified</span>
                        <span>Offre active au catalogue</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => handleOpenEditModal(item)}
                      className="p-2 rounded-xl text-[#57423d] hover:bg-[#fff4e5] hover:text-[#e65100] transition-colors cursor-pointer"
                      title="Éditer le plat"
                    >
                      <span className="material-symbols-outlined text-lg">edit</span>
                    </button>
                    <button
                      onClick={() => onDeleteMenuItem(item.id)}
                      className="p-2 rounded-xl text-[#8a716c] hover:bg-[#fde2e2] hover:text-[#ba1a1a] transition-colors cursor-pointer"
                      title="Supprimer du menu"
                    >
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Dish Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl border border-[#f0d9c8] animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#f0d9c8] mb-5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-2xl text-[#e65100]">
                  {editingItem ? 'edit_note' : 'add_circle'}
                </span>
                <h3 className="font-['Plus_Jakarta_Sans'] font-bold text-xl text-[#2d1b00]">
                  {editingItem ? 'Éditer le plat' : 'Ajouter un plat au menu'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#8a716c] hover:bg-[#f8f3ee] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              {/* Dish Name */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                  Nom du plat *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Tagine de Poulet au Citron Confit"
                  className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-4 py-2.5 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                  required
                />
              </div>

              {/* Subtitle / Short description */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                  Résumé / Accompagnement
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ex: Servi avec pain beldi chaud et olives"
                  className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-4 py-2.5 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                />
              </div>

              {/* Price & Stock / Day */}
              <div className={isDada ? "grid grid-cols-2 gap-3" : "space-y-1"}>
                <div className="space-y-1">
                  <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                    Prix (DH) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-4 py-2.5 font-['Be_Vietnam_Pro'] text-sm font-bold text-[#e65100] outline-none transition-all"
                    required
                  />
                </div>

                {isDada && (
                  <div className="space-y-1">
                    <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                      Portions en stock
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={remainingCount}
                      onChange={(e) => setRemainingCount(Number(e.target.value))}
                      className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-4 py-2.5 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all"
                    />
                  </div>
                )}
              </div>

              {/* Day of Week (For Dadas) */}
              {isDada && (
                <div className="space-y-1">
                  <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                    Jour proposé au menu de la semaine
                  </label>
                  <select
                    value={day}
                    onChange={(e) => setDay(e.target.value as 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi')}
                    className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-3 py-2.5 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all text-[#2d1b00]"
                  >
                    <option value="Lundi">Lundi</option>
                    <option value="Mardi">Mardi</option>
                    <option value="Mercredi">Mercredi</option>
                    <option value="Jeudi">Jeudi</option>
                    <option value="Vendredi">Vendredi</option>
                  </select>
                </div>
              )}

              {/* Category */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                  Catégorie
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-3 py-2.5 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all text-[#2d1b00]"
                >
                  <option value="Plats principaux">Plats principaux</option>
                  <option value="Entrées">Entrées</option>
                  <option value="Pastillas">Pastillas</option>
                  <option value="Buffets & Réceptions">Buffets & Réceptions</option>
                  <option value="Desserts">Desserts</option>
                  <option value="Boissons">Boissons</option>
                </select>
              </div>

              {/* Photo du plat - Presets & Upload */}
              <div className="space-y-2">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                  Photo du plat
                </label>

                {/* Moroccan Presets Quick Picker */}
                <div className="space-y-1.5">
                  <span className="text-[11px] text-[#8a716c] font-['Be_Vietnam_Pro'] block">
                    Choisissez parmi nos photos traditionnelles marocaines :
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {DISH_PRESET_IMAGES.map((preset) => {
                      const isSelected = image === preset.url;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setImage(preset.url)}
                          className={`relative rounded-xl overflow-hidden aspect-square border-2 transition-all cursor-pointer group ${
                            isSelected
                              ? 'border-[#e65100] ring-2 ring-[#e65100]/30 shadow-xs'
                              : 'border-transparent hover:border-[#ffab69]/60 opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-black/60 text-[9px] text-white font-bold p-1 truncate text-center">
                            {preset.label.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Upload Alternative */}
                <div className="flex items-center gap-4 bg-[#f8f3ee]/60 p-3 rounded-2xl border border-[#f0d9c8] mt-2">
                  {image ? (
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#f0d9c8] group shrink-0">
                      <img src={image} alt="Aperçu" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImage(DISH_PRESET_IMAGES[0].url)}
                        className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Réinitialiser la photo"
                      >
                        <span className="material-symbols-outlined text-base">refresh</span>
                      </button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-white border-2 border-dashed border-[#ffab69]/60 flex flex-col items-center justify-center text-[#8a716c] shrink-0">
                      <span className="material-symbols-outlined text-xl text-[#e65100]">add_a_photo</span>
                    </div>
                  )}

                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#f0d9c8] text-[#57423d] font-['Plus_Jakarta_Sans'] font-bold text-xs cursor-pointer hover:bg-[#fff4e5] hover:text-[#e65100] active:scale-95 transition-all shadow-2xs">
                      <span className="material-symbols-outlined text-base text-[#e65100]">cloud_upload</span>
                      <span>{isCompressingImage ? 'Optimisation...' : 'Ou importer votre photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        className="hidden"
                        disabled={isCompressingImage}
                      />
                    </label>
                    <p className="text-[10px] text-[#8a716c] font-['Be_Vietnam_Pro']">
                      Optimisée et compressée automatiquement (JPG, PNG, WEBP)
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="font-['Be_Vietnam_Pro'] text-xs font-semibold text-[#57423d] block">
                  Description complète
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Ingrédients, secrets de préparation, épices utilisées..."
                  className="w-full bg-[#f8f3ee] border-b-2 border-transparent focus:border-[#e65100] rounded-xl px-4 py-2.5 font-['Be_Vietnam_Pro'] text-sm outline-none transition-all resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 rounded-xl border border-[#f0d9c8] font-['Plus_Jakarta_Sans'] font-bold text-sm text-[#57423d] hover:bg-[#f8f3ee] transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isCompressingImage}
                  className="flex-1 py-3 rounded-xl bg-[#e65100] text-white font-['Plus_Jakarta_Sans'] font-bold text-sm shadow-md shadow-[#e65100]/20 hover:bg-[#cc4700] active:scale-95 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">check</span>
                  <span>{editingItem ? 'Enregistrer les modifications' : 'Ajouter au menu'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


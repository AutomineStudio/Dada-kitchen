import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  useMap,
  Polygon,
  Circle
} from '@vis.gl/react-google-maps';
import firebaseConfig from '../../firebase-applet-config.json';

export interface LocationPickerResult {
  fullAddress: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  isDadaEligible: boolean;
  isTraiteurEligible: boolean;
  distanceFromCenterKm: number;
}

interface MapLocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (result: LocationPickerResult) => void;
  initialAddress?: string;
  initialLat?: number;
  initialLng?: number;
  title?: string;
}

// Center reference for Casablanca
export const CASABLANCA_CENTER = { lat: 33.5731, lng: -7.5898 };

// Maximum radius for Traiteurs (Grand Casablanca: Dar Bouazza, Bouskoura, Mohammedia, Ain Sebaa, etc.)
export const MAX_TRAITEUR_RADIUS_KM = 25;

// Default center inside the Dada Kitchen Express delivery polygon
const DADA_ZONE_CENTER = { lat: 33.555, lng: -7.642 };

// Dada Kitchen Express perimeter polygon (exact custom GeoJSON boundary)
export const DADA_DELIVERY_POLYGON: Array<{ lat: number; lng: number }> = [
  { lat: 33.5197827, lng: -7.6321575 },
  { lat: 33.520006, lng: -7.6319579 },
  { lat: 33.5202687, lng: -7.6317636 },
  { lat: 33.520597, lng: -7.6317321 },
  { lat: 33.5215726, lng: -7.6320104 },
  { lat: 33.5227766, lng: -7.6318266 },
  { lat: 33.5264832, lng: -7.6311362 },
  { lat: 33.5339319, lng: -7.6295993 },
  { lat: 33.5384977, lng: -7.6310589 },
  { lat: 33.5406715, lng: -7.6304918 },
  { lat: 33.5455008, lng: -7.6315794 },
  { lat: 33.5468038, lng: -7.6318266 },
  { lat: 33.5517162, lng: -7.6321037 },
  { lat: 33.5598096, lng: -7.628994 },
  { lat: 33.5604011, lng: -7.628293 },
  { lat: 33.5609456, lng: -7.6269403 },
  { lat: 33.5616028, lng: -7.6264936 },
  { lat: 33.5634046, lng: -7.627724 },
  { lat: 33.5662908, lng: -7.62637 },
  { lat: 33.5679638, lng: -7.6261153 },
  { lat: 33.5694991, lng: -7.6260427 },
  { lat: 33.5695422, lng: -7.6225094 },
  { lat: 33.569509, lng: -7.6221434 },
  { lat: 33.5692911, lng: -7.6211166 },
  { lat: 33.5692044, lng: -7.6190938 },
  { lat: 33.5692029, lng: -7.6186159 },
  { lat: 33.569213, lng: -7.6179161 },
  { lat: 33.5691621, lng: -7.6176162 },
  { lat: 33.5690747, lng: -7.616778 },
  { lat: 33.5689449, lng: -7.6163173 },
  { lat: 33.5689826, lng: -7.6152952 },
  { lat: 33.5690176, lng: -7.6148397 },
  { lat: 33.5690792, lng: -7.6140609 },
  { lat: 33.569116, lng: -7.613502 },
  { lat: 33.5690704, lng: -7.6127612 },
  { lat: 33.5690552, lng: -7.6123423 },
  { lat: 33.5690699, lng: -7.61193 },
  { lat: 33.5691838, lng: -7.6117609 },
  { lat: 33.5701275, lng: -7.6125003 },
  { lat: 33.5706135, lng: -7.6128451 },
  { lat: 33.5710828, lng: -7.613195 },
  { lat: 33.5738698, lng: -7.6150046 },
  { lat: 33.5747588, lng: -7.6152792 },
  { lat: 33.5750894, lng: -7.6154075 },
  { lat: 33.5761939, lng: -7.6154541 },
  { lat: 33.5772364, lng: -7.6153196 },
  { lat: 33.5806941, lng: -7.6151118 },
  { lat: 33.5814683, lng: -7.6150567 },
  { lat: 33.5829239, lng: -7.6150455 },
  { lat: 33.5831046, lng: -7.6150991 },
  { lat: 33.5830973, lng: -7.6153607 },
  { lat: 33.5829459, lng: -7.6165211 },
  { lat: 33.5826942, lng: -7.6190643 },
  { lat: 33.5839463, lng: -7.6264377 },
  { lat: 33.5844503, lng: -7.6277034 },
  { lat: 33.5856093, lng: -7.6295394 },
  { lat: 33.586323, lng: -7.6308201 },
  { lat: 33.5871049, lng: -7.6320717 },
  { lat: 33.587603, lng: -7.6327487 },
  { lat: 33.5886429, lng: -7.6338119 },
  { lat: 33.5893463, lng: -7.6344729 },
  { lat: 33.5910499, lng: -7.636005 },
  { lat: 33.5905127, lng: -7.6373695 },
  { lat: 33.5899856, lng: -7.6386275 },
  { lat: 33.5897297, lng: -7.6392088 },
  { lat: 33.5883443, lng: -7.6430273 },
  { lat: 33.588136, lng: -7.6437247 },
  { lat: 33.5879443, lng: -7.6443509 },
  { lat: 33.5878057, lng: -7.6451968 },
  { lat: 33.5871154, lng: -7.6485609 },
  { lat: 33.5870145, lng: -7.648974 },
  { lat: 33.5861967, lng: -7.6518974 },
  { lat: 33.5858273, lng: -7.6530185 },
  { lat: 33.5855186, lng: -7.653753 },
  { lat: 33.5846318, lng: -7.6554891 },
  { lat: 33.583662, lng: -7.6575794 },
  { lat: 33.5829481, lng: -7.6597322 },
  { lat: 33.5823502, lng: -7.6613526 },
  { lat: 33.5820575, lng: -7.66196 },
  { lat: 33.5807826, lng: -7.6650984 },
  { lat: 33.5781182, lng: -7.671382 },
  { lat: 33.5772625, lng: -7.6734603 },
  { lat: 33.5760343, lng: -7.6725148 },
  { lat: 33.5741006, lng: -7.6712458 },
  { lat: 33.5735936, lng: -7.670744 },
  { lat: 33.5731632, lng: -7.6702861 },
  { lat: 33.5725929, lng: -7.6698511 },
  { lat: 33.5710556, lng: -7.6687988 },
  { lat: 33.5705811, lng: -7.668443 },
  { lat: 33.5703042, lng: -7.6680939 },
  { lat: 33.5702222, lng: -7.6679633 },
  { lat: 33.5676445, lng: -7.6675879 },
  { lat: 33.5659353, lng: -7.6677913 },
  { lat: 33.5626753, lng: -7.6681435 },
  { lat: 33.5624019, lng: -7.6683059 },
  { lat: 33.5621061, lng: -7.6682793 },
  { lat: 33.5618677, lng: -7.6687257 },
  { lat: 33.5616788, lng: -7.6692368 },
  { lat: 33.5604007, lng: -7.6694389 },
  { lat: 33.5596486, lng: -7.6692955 },
  { lat: 33.5573542, lng: -7.6671712 },
  { lat: 33.5571558, lng: -7.6670294 },
  { lat: 33.5568789, lng: -7.6669611 },
  { lat: 33.5553701, lng: -7.6668088 },
  { lat: 33.554461, lng: -7.6665109 },
  { lat: 33.5534138, lng: -7.6658106 },
  { lat: 33.5527673, lng: -7.6653611 },
  { lat: 33.5522051, lng: -7.6648557 },
  { lat: 33.5515075, lng: -7.6638358 },
  { lat: 33.5507957, lng: -7.6625473 },
  { lat: 33.5499863, lng: -7.6613115 },
  { lat: 33.5477903, lng: -7.6579382 },
  { lat: 33.5472403, lng: -7.6571984 },
  { lat: 33.5437976, lng: -7.6535018 },
  { lat: 33.5435426, lng: -7.6533135 },
  { lat: 33.5434672, lng: -7.6532635 },
  { lat: 33.5438014, lng: -7.6536463 },
  { lat: 33.541208, lng: -7.6580507 },
  { lat: 33.53853, lng: -7.6626104 },
  { lat: 33.5377442, lng: -7.6615165 },
  { lat: 33.5368567, lng: -7.6604124 },
  { lat: 33.5348859, lng: -7.6570092 },
  { lat: 33.5332419, lng: -7.6533013 },
  { lat: 33.5317692, lng: -7.6480506 },
  { lat: 33.5299002, lng: -7.6488257 },
  { lat: 33.5280549, lng: -7.6493621 },
  { lat: 33.5254854, lng: -7.6509156 },
  { lat: 33.5247284, lng: -7.6512764 },
  { lat: 33.5222484, lng: -7.6519311 },
  { lat: 33.5205555, lng: -7.6522209 },
  { lat: 33.5189211, lng: -7.6529592 },
  { lat: 33.5141762, lng: -7.655554 },
  { lat: 33.5134993, lng: -7.6532732 },
  { lat: 33.5132608, lng: -7.6520642 },
  { lat: 33.5138987, lng: -7.6510989 },
  { lat: 33.5146826, lng: -7.6489625 },
  { lat: 33.5148314, lng: -7.6476632 },
  { lat: 33.5148139, lng: -7.6467635 },
  { lat: 33.514722, lng: -7.6460176 },
  { lat: 33.5149052, lng: -7.645018 },
  { lat: 33.5156553, lng: -7.6417516 },
  { lat: 33.5155631, lng: -7.63976 },
  { lat: 33.5154264, lng: -7.6379981 },
  { lat: 33.5153664, lng: -7.6368246 },
  { lat: 33.5154122, lng: -7.6357801 },
  { lat: 33.5155843, lng: -7.6341831 },
  { lat: 33.5156181, lng: -7.6326691 },
  { lat: 33.5156859, lng: -7.6320608 },
  { lat: 33.5170272, lng: -7.6329208 },
  { lat: 33.5182445, lng: -7.6334625 },
  { lat: 33.5184008, lng: -7.6338401 },
  { lat: 33.5186275, lng: -7.6339125 },
  { lat: 33.5187975, lng: -7.6336733 },
  { lat: 33.5187585, lng: -7.6334072 },
  { lat: 33.5190924, lng: -7.6328657 },
  { lat: 33.519399, lng: -7.6324558 },
  { lat: 33.5197827, lng: -7.6321575 }
];

/**
 * Point-in-Polygon (Ray-Casting Algorithm)
 * Determines if a geographical coordinate lies inside a closed polygon.
 * Complexity: O(N) where N is number of polygon vertices (executes in < 0.05ms in JavaScript).
 */
export function isPointInPolygon(
  point: { lat: number; lng: number },
  polygon: Array<{ lat: number; lng: number }>
): boolean {
  let inside = false;
  const x = point.lng;
  const y = point.lat;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Haversine distance formula between two GPS coordinates in kilometers
 */
export function getDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Popular Casablanca delivery districts with coordinates
export const CASABLANCA_DISTRICTS: Array<{
  name: string;
  lat: number;
  lng: number;
  streetExample: string;
  category: 'dada' | 'traiteur';
}> = [
  { name: 'Maarif', lat: 33.5852, lng: -7.6366, streetExample: 'Boulevard Al Massira Al Khadra', category: 'dada' },
  { name: 'Gauthier', lat: 33.5905, lng: -7.6256, streetExample: 'Rue Moussa Ibn Noussair', category: 'dada' },
  { name: 'Bourgogne', lat: 33.5978, lng: -7.6432, streetExample: 'Boulevard de Bourgogne', category: 'dada' },
  { name: 'CIL', lat: 33.5682, lng: -7.6548, streetExample: 'Avenue Yaacoub El Mansour', category: 'dada' },
  { name: 'Oasis', lat: 33.5614, lng: -7.6322, streetExample: 'Boulevard de La Mecque', category: 'dada' },
  { name: 'Sidi Maarouf', lat: 33.5350, lng: -7.6385, streetExample: 'Boulevard Al Qods, Zenith', category: 'dada' },
  { name: 'Aïn Diab', lat: 33.5946, lng: -7.6892, streetExample: 'Boulevard de la Corniche', category: 'dada' },
  { name: 'Anfa', lat: 33.5878, lng: -7.6631, streetExample: "Boulevard d'Anfa", category: 'dada' },
  { name: 'Palmier', lat: 33.5802, lng: -7.6254, streetExample: 'Rue Abou Dhabi', category: 'dada' },
  { name: 'Californie', lat: 33.5386, lng: -7.6225, streetExample: 'Boulevard Panoramique', category: 'dada' },
  { name: 'Beauséjour', lat: 33.5745, lng: -7.6492, streetExample: 'Boulevard Ghandi', category: 'dada' },
  { name: 'Centre-Ville', lat: 33.5928, lng: -7.6163, streetExample: 'Boulevard Mohammed V', category: 'dada' },
  { name: 'Dar Bouazza', lat: 33.5300, lng: -7.8200, streetExample: 'Route d’Azemmour', category: 'traiteur' },
  { name: 'Bouskoura', lat: 33.4500, lng: -7.6500, streetExample: 'Ville Verte Bouskoura', category: 'traiteur' },
  { name: 'Mohammedia', lat: 33.6800, lng: -7.3800, streetExample: 'Boulevard Hassan II', category: 'traiteur' }
];

// Inner Controller to handle panning and map navigation
const MapPanController: React.FC<{ targetCoords: { lat: number; lng: number } | null }> = ({ targetCoords }) => {
  const map = useMap();

  useEffect(() => {
    if (map && targetCoords) {
      map.panTo(targetCoords);
      map.setZoom(13);
    }
  }, [map, targetCoords]);

  return null;
};

export const MapLocationPickerModal: React.FC<MapLocationPickerModalProps> = ({
  isOpen,
  onClose,
  onSelectLocation,
  initialAddress = '',
  initialLat,
  initialLng
}) => {
  // Default to center of the Dada Express delivery zone or initial coordinates
  const defaultCenter = useMemo(
    () => ({
      lat: initialLat || DADA_ZONE_CENTER.lat,
      lng: initialLng || DADA_ZONE_CENTER.lng
    }),
    [initialLat, initialLng]
  );

  const [position, setPosition] = useState<{ lat: number; lng: number }>(defaultCenter);
  const [district, setDistrict] = useState<string>('Maarif');
  const [streetAddress, setStreetAddress] = useState<string>(initialAddress || 'Boulevard Al Massira Al Khadra, Maarif');
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocatingUser, setIsLocatingUser] = useState<boolean>(false);
  const [panTarget, setPanTarget] = useState<{ lat: number; lng: number } | null>(null);
  const [showZonesOverlay, setShowZonesOverlay] = useState<boolean>(true);

  const mapsApiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
    (firebaseConfig as any)?.apiKey ||
    '';

  // Calculate live delivery range status for the current pin position
  const deliveryStatus = useMemo(() => {
    const isDada = isPointInPolygon(position, DADA_DELIVERY_POLYGON);
    const distFromCenter = getDistanceKm(
      position.lat,
      position.lng,
      CASABLANCA_CENTER.lat,
      CASABLANCA_CENTER.lng
    );

    // Prevent points offshore in the open Atlantic
    const isOffshoreOcean = position.lat > 33.62 && position.lng < -7.58;

    const isTraiteur = !isOffshoreOcean && distFromCenter <= MAX_TRAITEUR_RADIUS_KM;

    let tier: 'dada_and_traiteur' | 'traiteur_only' | 'out_of_range';
    if (isDada) {
      tier = 'dada_and_traiteur';
    } else if (isTraiteur) {
      tier = 'traiteur_only';
    } else {
      tier = 'out_of_range';
    }

    return {
      tier,
      isDadaEligible: isDada,
      isTraiteurEligible: isTraiteur,
      distanceKm: Number(distFromCenter.toFixed(1))
    };
  }, [position]);

  // Find nearest district by Euclidean distance
  const findNearestDistrict = useCallback((lat: number, lng: number) => {
    let closest = CASABLANCA_DISTRICTS[0];
    let minDistance = Number.MAX_VALUE;

    for (const d of CASABLANCA_DISTRICTS) {
      const dist = Math.hypot(d.lat - lat, d.lng - lng);
      if (dist < minDistance) {
        minDistance = dist;
        closest = d;
      }
    }
    return closest;
  }, []);

  // Reverse geocoding helper (runs silently so callers receive complete address & district info)
  const resolveAddressFromCoords = useCallback(
    async (lat: number, lng: number) => {
      setGeoError(null);

      const nearest = findNearestDistrict(lat, lng);
      setDistrict(nearest.name);

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
          {
            headers: {
              'Accept-Language': 'fr'
            },
            signal: controller.signal
          }
        );
        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          const road = data.address?.road || data.address?.suburb || nearest.streetExample;
          const suburb = data.address?.suburb || data.address?.neighbourhood || nearest.name;
          const resolved = `${road}, ${suburb}`;
          setStreetAddress(resolved);
          if (suburb) setDistrict(suburb);
          return;
        }
      } catch {
        // Fallback gracefully on timeout or network error
      }

      // Proximity fallback
      setStreetAddress(`${nearest.streetExample}, ${nearest.name}`);
    },
    [findNearestDistrict]
  );

  // When initial props change or modal opens
  useEffect(() => {
    if (isOpen) {
      const target = {
        lat: initialLat || DADA_ZONE_CENTER.lat,
        lng: initialLng || DADA_ZONE_CENTER.lng
      };
      setPosition(target);
      setPanTarget(target);
      resolveAddressFromCoords(target.lat, target.lng);
    }
  }, [isOpen, initialLat, initialLng, resolveAddressFromCoords]);

  // Handle map click
  const handleMapClick = (e: any) => {
    if (e.detail?.latLng) {
      const nextPos = {
        lat: Number(e.detail.latLng.lat.toFixed(6)),
        lng: Number(e.detail.latLng.lng.toFixed(6))
      };
      setPosition(nextPos);
      resolveAddressFromCoords(nextPos.lat, nextPos.lng);
    }
  };

  // Handle live GPS geolocation
  const handleGeolocateUser = () => {
    if (!navigator.geolocation) {
      setGeoError("La géolocalisation n'est pas supportée par votre navigateur.");
      return;
    }

    setIsLocatingUser(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocatingUser(false);
        const userPos = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        };
        setPosition(userPos);
        setPanTarget(userPos);
        resolveAddressFromCoords(userPos.lat, userPos.lng);
      },
      (err) => {
        setIsLocatingUser(false);
        console.warn('Geolocation error:', err);
        setGeoError("Impossible d'obtenir votre position.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Confirm selection
  const handleConfirm = () => {
    const finalFormatted = `${streetAddress.trim()}, Casablanca`;
    onSelectLocation({
      fullAddress: finalFormatted,
      district: district || 'Casablanca',
      city: 'Casablanca',
      lat: position.lat,
      lng: position.lng,
      isDadaEligible: deliveryStatus.isDadaEligible,
      isTraiteurEligible: deliveryStatus.isTraiteurEligible,
      distanceFromCenterKm: deliveryStatus.distanceKm
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#001f29]/60 backdrop-blur-xs transition-opacity"
      />

      {/* Minimal Modal Dialog Card: Map + Buttons only */}
      <div className="relative z-10 bg-white w-full max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
        {/* Map Viewport Area */}
        <div className="relative w-full h-[380px] sm:h-[440px] bg-[#f0eae4] overflow-hidden">
          <APIProvider apiKey={mapsApiKey} language="fr" region="MA">
            <GoogleMap
              defaultCenter={defaultCenter}
              defaultZoom={13}
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              gestureHandling="greedy"
              disableDefaultUI={false}
              onClick={handleMapClick}
              style={{ width: '100%', height: '100%' }}
            >
              <MapPanController targetCoords={panTarget} />

              {/* Delivery Zone Boundaries Overlay */}
              {showZonesOverlay && (
                <>
                  <Circle
                    center={CASABLANCA_CENTER}
                    radius={MAX_TRAITEUR_RADIUS_KM * 1000}
                    strokeColor="#006a60"
                    strokeOpacity={0.65}
                    strokeWeight={1.5}
                    fillColor="#006a60"
                    fillOpacity={0.04}
                    clickable={false}
                  />
                  <Polygon
                    paths={DADA_DELIVERY_POLYGON}
                    strokeColor="#e65100"
                    strokeOpacity={0.95}
                    strokeWeight={2.5}
                    fillColor="#ff9800"
                    fillOpacity={0.16}
                    clickable={false}
                  />
                </>
              )}

              {/* Pin Marker */}
              <AdvancedMarker position={position} title="Emplacement sélectionné">
                <Pin
                  background={
                    deliveryStatus.tier === 'dada_and_traiteur'
                      ? '#006a60'
                      : deliveryStatus.tier === 'traiteur_only'
                      ? '#b26a00'
                      : '#ba1a1a'
                  }
                  borderColor="#ffffff"
                  glyphColor="#ffffff"
                  scale={1.2}
                />
              </AdvancedMarker>
            </GoogleMap>
          </APIProvider>

          {/* Floating Close Button (Top-Left) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-3 left-3 z-10 w-9 h-9 bg-white/95 hover:bg-white text-[#2d1b00] rounded-full shadow-md border border-black/10 flex items-center justify-center transition-all active:scale-95 cursor-pointer backdrop-blur-xs"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>

          {/* Floating Map Controls (Top-Right) */}
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleGeolocateUser}
              disabled={isLocatingUser}
              title="Utiliser ma position GPS actuelle"
              className="px-3 py-2 bg-white/95 hover:bg-white text-[#2d1b00] rounded-xl shadow-md border border-black/10 flex items-center gap-1.5 text-xs font-bold font-['Plus_Jakarta_Sans'] cursor-pointer transition-all active:scale-95 disabled:opacity-75 backdrop-blur-xs"
            >
              <span className={`material-symbols-outlined text-base ${isLocatingUser ? 'animate-spin text-[#e65100]' : 'text-[#006a60]'}`}>
                {isLocatingUser ? 'progress_activity' : 'my_location'}
              </span>
              <span>{isLocatingUser ? 'Recherche...' : 'Ma position'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowZonesOverlay((prev) => !prev)}
              title="Afficher/masquer les périmètres de livraison"
              className={`px-3 py-2 rounded-xl shadow-md border text-xs font-bold font-['Plus_Jakarta_Sans'] cursor-pointer transition-all flex items-center gap-1.5 backdrop-blur-xs ${
                showZonesOverlay
                  ? 'bg-[#2d1b00] text-white border-black/20'
                  : 'bg-white/95 hover:bg-white text-[#57423d] border-black/10'
              }`}
            >
              <span className="material-symbols-outlined text-base text-[#ffab69]">
                {showZonesOverlay ? 'layers' : 'layers_clear'}
              </span>
              <span>Zones</span>
            </button>
          </div>

          {geoError && (
            <button
              type="button"
              onClick={() => setGeoError(null)}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 bg-[#2d1b00]/90 text-white text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <span>{geoError}</span>
              <span className="material-symbols-outlined text-sm">close</span>
            </button>
          )}
        </div>

        {/* Footer Action Buttons */}
        <div className="px-4 py-3.5 bg-white border-t border-[#f4d9c6]/40 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 py-3 px-4 rounded-xl border border-[#dec0b9]/60 text-[#57423d] font-['Plus_Jakarta_Sans'] font-bold text-sm hover:bg-[#f8f3ee] transition-colors cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            id="btn-confirm-map-location"
            onClick={handleConfirm}
            className={`w-2/3 py-3 px-4 rounded-xl text-white font-['Plus_Jakarta_Sans'] font-bold text-sm shadow-sm hover:shadow active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer ${
              deliveryStatus.tier === 'out_of_range'
                ? 'bg-[#ba1a1a] hover:bg-[#93000a]'
                : 'bg-[#e65100] hover:bg-[#d44800]'
            }`}
          >
            <span className="material-symbols-outlined text-base">
              {deliveryStatus.tier === 'out_of_range' ? 'warning' : 'check_circle'}
            </span>
            <span>Confirmer</span>
          </button>
        </div>
      </div>
    </div>
  );
};

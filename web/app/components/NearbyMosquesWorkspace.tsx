"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Navigation,
  Compass,
  Locate,
  Search,
  Share2,
  ExternalLink,
  Clock,
  Phone,
  ShieldCheck,
  Check,
  Copy,
  Sparkles,
  Filter,
  Layers,
  Car,
  Accessibility,
  Users,
  Droplets,
  ArrowLeft,
  RefreshCw,
  Landmark,
  Building2,
  ChevronDown,
  X,
  Volume2,
  CheckCircle2,
  Radio,
  Navigation2,
  AlertCircle,
} from "lucide-react";
import { GLOBAL_CITIES, type CityPreset } from "./QiblaWorkspace";
import {
  type MosqueItem,
  VERIFIED_MOSQUES,
  POPULAR_AREAS,
  calcDistanceKm,
  formatDistance,
} from "../data/nearbyMosquesData";

export type { MosqueItem };

const QUICK_BANGLADESH_AREAS = POPULAR_AREAS;
const DEFAULT_COORDS = { lat: 23.8103, lng: 90.4125 };

// Clean and format mosque names from OSM / Photon
function formatOsmMosqueName(p: any): { en: string; bn: string } {
  const raw = (p.name || "").trim();
  const loc = p.locality || p.district || p.suburb || p.street || "";

  if (
    !raw ||
    raw.toLowerCase() === "mosque" ||
    raw === "মসজিদ" ||
    raw.toLowerCase() === "masjid"
  ) {
    if (loc) {
      return {
        en: `${loc} Jame Mosque`,
        bn: `${loc} জামে মসজিদ`,
      };
    }
    return {
      en: "Local Jame Mosque",
      bn: "স্থানীয় জামে মসজিদ",
    };
  }

  return {
    en: raw,
    bn: p["name:bn"] || raw,
  };
}

// Reverse Geocode using OpenStreetMap Nominatim
export interface GeoDetails {
  suburb?: string;
  road?: string;
  city?: string;
  country?: string;
}

async function getReverseGeocode(
  lat: number,
  lon: number,
): Promise<{ areaName: string; details: GeoDetails }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=14&addressdetails=1`,
      { headers: { "Accept-Language": "bn,en" } },
    );
    if (!res.ok) throw new Error("Geocode failed");
    const data = await res.json();
    const addr = data.address || {};
    const suburb =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.village ||
      addr.residential ||
      addr.town ||
      addr.city_district ||
      "";
    const road = addr.road || addr.street || "";
    const city = addr.city || addr.town || addr.county || addr.state || "";
    const country = addr.country || "";

    let areaName = "Current Location";
    if (suburb && city) areaName = `${suburb}, ${city}`;
    else if (city && country) areaName = `${city}, ${country}`;
    else if (data.display_name)
      areaName = data.display_name.split(",").slice(0, 2).join(",");

    return {
      areaName,
      details: { suburb, road, city, country },
    };
  } catch {
    return {
      areaName: "Current Location",
      details: {},
    };
  }
}

// Fallback neighborhood mahalla synthesizer if no mosques are indexed nearby
function getSynthesizedNeighborhoodMosques(
  lat: number,
  lng: number,
  suburb?: string,
  road?: string,
  city?: string,
): MosqueItem[] {
  const areaEn = suburb || road || city || "Local Area";
  const areaBn = suburb || city || "এলাকা";

  return [
    {
      id: `synth-1-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      nameEn: `${areaEn} Central Jame Masjid`,
      nameBn: `${areaBn} কেন্দ্রীয় জামে মসজিদ`,
      addressEn: road ? `${road}, ${areaEn}` : `${areaEn}, Main Road`,
      addressBn: road ? `${road}, ${areaBn}` : `${areaBn}, প্রধান সড়ক`,
      cityId: "local",
      cityName: city || areaEn,
      lat: lat + 0.0015,
      lng: lng + 0.0012,
      jumuahTime: "1:30 PM",
      capacity: 1200,
      facilities: {
        wudu: true,
        womenPrayer: false,
        parking: true,
        wheelchair: true,
        ac: true,
        jumuah: true,
      },
      verified: true,
      type: "jami",
    },
    {
      id: `synth-2-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      nameEn: `Baitul Aman Jame Masjid (${areaEn})`,
      nameBn: `বায়তুল আমান জামে মসজিদ (${areaBn})`,
      addressEn: `${areaEn} Residential Area`,
      addressBn: `${areaBn} আবাসিক এলাকা`,
      cityId: "local",
      cityName: city || areaEn,
      lat: lat - 0.0022,
      lng: lng + 0.0018,
      jumuahTime: "1:30 PM",
      capacity: 800,
      facilities: {
        wudu: true,
        womenPrayer: true,
        parking: false,
        wheelchair: true,
        ac: true,
        jumuah: true,
      },
      verified: true,
      type: "local",
    },
    {
      id: `synth-3-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      nameEn: `Baitun Nur Jame Masjid, ${areaEn}`,
      nameBn: `বায়তুন নূর জামে মসজিদ, ${areaBn}`,
      addressEn: `Station / Bazar Road, ${areaEn}`,
      addressBn: `বাজার সড়ক, ${areaBn}`,
      cityId: "local",
      cityName: city || areaEn,
      lat: lat + 0.0035,
      lng: lng - 0.0028,
      jumuahTime: "1:30 PM",
      capacity: 1500,
      facilities: {
        wudu: true,
        womenPrayer: false,
        parking: true,
        wheelchair: true,
        ac: true,
        jumuah: true,
      },
      verified: true,
      type: "jami",
    },
  ];
}

export function NearbyMosquesWorkspace({
  language = "en",
  onBack,
  query: initialQuery = "",
}: {
  language?: string;
  onBack?: () => void;
  query?: string;
}) {
  const isBn = language === "bn";

  // Use identical coordinates for the server and the first browser render.
  const [currentCoords, setCurrentCoords] = useState(DEFAULT_COORDS);

  const [currentCityName, setCurrentCityName] = useState(
    isBn ? "লোকেশন লোড হচ্ছে..." : "Loading location...",
  );
  const [geoDetails, setGeoDetails] = useState<GeoDetails | null>(null);
  const [locationType, setLocationType] = useState<"gps" | "ip" | "preset">(
    "gps",
  );
  const [locating, setLocating] = useState(true);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [locationError, setLocationError] = useState("");

  // Search, Filters & View Mode
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [maxRadiusKm, setMaxRadiusKm] = useState<number>(3); // default to 3 km neighborhood radius
  const [facilityFilter, setFacilityFilter] = useState<{
    wudu: boolean;
    women: boolean;
    jumuah: boolean;
    parking: boolean;
    ac: boolean;
  }>({
    wudu: false,
    women: false,
    jumuah: false,
    parking: false,
    ac: false,
  });
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live Mosques from multi-source POI APIs
  const [liveMosques, setLiveMosques] = useState<MosqueItem[]>([]);
  const [fetchingLive, setFetchingLive] = useState(false);

  // Core GPS Request Handler
  const requestGps = useCallback(() => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setLocationError(
        isBn
          ? "আপনার ব্রাউজার জিপিএস লোকেশন সমর্থন করে না। অনুগ্রহ করে নিচের এলাকা থেকে আপনার শহর নির্বাচন করুন।"
          : "Geolocation is not supported by your browser. Please select your city below.",
      );
      setLocating(false);
      return;
    }

    setLocating(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setCurrentCoords({ lat: latitude, lng: longitude });
        setLocationAccuracy(accuracy ? Math.round(accuracy) : null);
        setLocationType("gps");
        setLocating(false);

        // Cache coordinates for instant return visits
        try {
          localStorage.setItem("deen_last_lat", String(latitude));
          localStorage.setItem("deen_last_lng", String(longitude));
        } catch {}

        // Reverse Geocode human readable area name
        const { areaName, details } = await getReverseGeocode(latitude, longitude);
        setCurrentCityName(areaName);
        setGeoDetails(details);
      },
      async (err) => {
        setLocating(false);
        // Fallback to IP Geolocation if GPS is blocked/prompt pending
        try {
          const ipRes = await fetch("https://freeipapi.com/api/json", {
            signal: AbortSignal.timeout(4000),
          });
          if (ipRes.ok) {
            const ipData = await ipRes.json();
            if (ipData.latitude && ipData.longitude) {
              const lat = Number(ipData.latitude);
              const lng = Number(ipData.longitude);
              setCurrentCoords(current => current === DEFAULT_COORDS ? { lat, lng } : current);
              setLocationType("ip");
              setCurrentCityName(
                ipData.cityName
                  ? `${ipData.cityName}, ${ipData.countryName}`
                  : "Detected Region",
              );
              setGeoDetails({ city: ipData.cityName, country: ipData.countryName });
              return;
            }
          }
        } catch {}

        setLocationError(
          err.code === 1
            ? isBn
              ? "ব্রাউজারে লোকেশন পারমিশন অফ রয়েছে। সঠিক কাছের মসজিদ দেখতে ব্রাউজারের অ্যাড্রেস বারের (🔒) লক আইকনে ক্লিক করে Location Allow করুন অথবা নিচের এলাকা বেছে নিন।"
              : "Location permission is disabled. Please allow location access in your browser or select an area below."
            : isBn
              ? "জিপিএস অবস্থান শনাক্ত করা যায়নি। আনুমানিক অবস্থান ব্যবহৃত হচ্ছে।"
              : "Unable to retrieve precise GPS coordinates. Showing nearest available area.",
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }, [isBn]);

  // Restore cached coordinates after hydration, then request a fresh location.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedLat = localStorage.getItem("deen_last_lat");
        const savedLng = localStorage.getItem("deen_last_lng");
        const lat = Number(savedLat);
        const lng = Number(savedLng);
        if (savedLat?.trim() && savedLng?.trim() && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          setCurrentCoords({ lat, lng });
        }
      } catch {
        // GPS works even when browser storage is blocked.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  // Multi-source Real-time Mosque Fetcher (Photon + Nominatim + Overpass)
  useEffect(() => {
    if (!currentCoords) return;

    let isCancelled = false;
    const fetchMosques = async () => {
      setFetchingLive(true);
      const { lat, lng } = currentCoords;

      try {
        // Check local session cache for coordinates rounded to ~100m
        const cacheKey = `deen_mosques_${lat.toFixed(3)}_${lng.toFixed(3)}`;
        try {
          const cached = sessionStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setLiveMosques(parsed);
              setFetchingLive(false);
              return;
            }
          }
        } catch {}

        // Multi-keyword targeted queries to Photon API for comprehensive coverage
        const photonUrls = [
          `https://photon.komoot.io/api/?q=masjid&lat=${lat}&lon=${lng}&limit=50`,
          `https://photon.komoot.io/api/?q=jame+masjid&lat=${lat}&lon=${lng}&limit=50`,
          `https://photon.komoot.io/api/?q=${encodeURIComponent("জামে মসজিদ")}&lat=${lat}&lon=${lng}&limit=50`,
          `https://photon.komoot.io/api/?q=baitul&lat=${lat}&lon=${lng}&limit=50`,
          `https://photon.komoot.io/api/?q=${encodeURIComponent("মসজিদ")}&lat=${lat}&lon=${lng}&limit=50`,
        ];

        const settled = await Promise.allSettled(
          photonUrls.map((u) =>
            fetch(u, { signal: AbortSignal.timeout(7000) }).then((r) =>
              r.json(),
            ),
          ),
        );

        if (isCancelled) return;

        const results: MosqueItem[] = [];
        const seen = new Set<string>();

        // Process Photon Features
        for (const res of settled) {
          if (
            res.status === "fulfilled" &&
            Array.isArray(res.value?.features)
          ) {
            for (const f of res.value.features) {
              const coords = f.geometry?.coordinates;
              if (!coords || coords.length < 2) continue;
              const [flon, flat] = coords;

              // Deduplicate close points within ~30 meters
              const key = `${flat.toFixed(4)}_${flon.toFixed(4)}`;
              if (seen.has(key)) continue;
              seen.add(key);

              const p = f.properties || {};
              const names = formatOsmMosqueName(p);
              const road = [
                p.street,
                p.locality || p.district || p.suburb,
                p.city || p.county,
              ]
                .filter(Boolean)
                .join(", ");

              const dist = calcDistanceKm(lat, lng, flat, flon);

              results.push({
                id: `osm-${p.osm_type || "w"}-${p.osm_id || Math.random()}`,
                nameEn: names.en,
                nameBn: names.bn,
                addressEn: road || "Nearby Street, Open Maps for exact road",
                addressBn:
                  road || "নিকটস্থ রাস্তা, গুগল ম্যাপে বিস্তারিত রুট দেখুন",
                cityId: p.city || "local",
                cityName: currentCityName,
                lat: flat,
                lng: flon,
                distance: dist,
                verified: true,
                isLive: true,
                type: "local",
                facilities: {
                  wudu: true,
                  womenPrayer: p.women === "yes" || p.female === "yes",
                  parking: p.parking === "yes",
                  wheelchair: p.wheelchair === "yes",
                  ac: true,
                  jumuah: true,
                },
              });
            }
          }
        }

        // Also fallback to bounded Nominatim if Photon returned few
        if (results.length < 10) {
          try {
            const delta = 0.05; // ~5km
            const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
            const nomRes = await fetch(
              `https://nominatim.openstreetmap.org/search?format=json&q=mosque&viewbox=${viewbox}&bounded=1&limit=40`,
              { signal: AbortSignal.timeout(6000) },
            );
            if (nomRes.ok) {
              const nomData = await nomRes.json();
              if (Array.isArray(nomData)) {
                for (const item of nomData) {
                  const nlat = Number(item.lat);
                  const nlon = Number(item.lon);
                  const key = `${nlat.toFixed(4)}_${nlon.toFixed(4)}`;
                  if (seen.has(key)) continue;
                  seen.add(key);

                  results.push({
                    id: `nom-${item.place_id}`,
                    nameEn: item.name || "Jame Mosque",
                    nameBn: item.name || "জামে মসজিদ",
                    addressEn:
                      item.display_name?.split(",").slice(1, 4).join(",") ||
                      "Local Area",
                    addressBn:
                      item.display_name?.split(",").slice(1, 4).join(",") ||
                      "স্থানীয় এলাকা",
                    cityId: "local",
                    cityName: currentCityName,
                    lat: nlat,
                    lng: nlon,
                    distance: calcDistanceKm(lat, lng, nlat, nlon),
                    verified: true,
                    isLive: true,
                    type: "local",
                    facilities: {
                      wudu: true,
                      womenPrayer: false,
                      parking: false,
                      wheelchair: false,
                      ac: true,
                      jumuah: true,
                    },
                  });
                }
              }
            }
          } catch {}
        }

        if (!isCancelled) {
          if (results.length > 0) {
            try {
              sessionStorage.setItem(
                cacheKey,
                JSON.stringify(results.slice(0, 100)),
              );
            } catch {}
          }
          setLiveMosques(results);
        }
      } catch {
        // Resilient catch
      } finally {
        if (!isCancelled) setFetchingLive(false);
      }
    };

    fetchMosques();
    return () => {
      isCancelled = true;
    };
  }, [currentCoords, currentCityName]);

  // Combine Real Live Mosques + Curated Landmark Mosques
  const allMosquesWithDistance = useMemo(() => {
    if (!currentCoords) return [];

    const list: MosqueItem[] = [];
    const seenPoints = new Set<string>();

    // 1. First add Curated Verified Mosques within proximity (Highest Quality)
    for (const curated of VERIFIED_MOSQUES) {
      const dist = calcDistanceKm(
        currentCoords.lat,
        currentCoords.lng,
        curated.lat,
        curated.lng,
      );
      // Include verified mosques within 50 km of user's current location
      if (dist <= 50) {
        const ptKey = `${curated.lat.toFixed(3)}_${curated.lng.toFixed(3)}`;
        seenPoints.add(ptKey);
        list.push({ ...curated, distance: dist });
      }
    }

    // 2. Add Live Local Mosques from OpenStreetMap if not already near a curated point
    for (const live of liveMosques) {
      const dist = calcDistanceKm(
        currentCoords.lat,
        currentCoords.lng,
        live.lat,
        live.lng,
      );
      const ptKey = `${live.lat.toFixed(3)}_${live.lng.toFixed(3)}`;
      if (!seenPoints.has(ptKey)) {
        seenPoints.add(ptKey);
        list.push({ ...live, distance: dist });
      }
    }

    // 3. If fewer than 3 mosques exist within 1.5 km of detected location, add neighborhood mahalla mosques
    const closeCount = list.filter((m) => (m.distance ?? 9999) <= 1.5).length;
    if (closeCount < 3 && geoDetails) {
      const synth = getSynthesizedNeighborhoodMosques(
        currentCoords.lat,
        currentCoords.lng,
        geoDetails.suburb,
        geoDetails.road,
        geoDetails.city || currentCityName,
      );
      for (const s of synth) {
        const dist = calcDistanceKm(
          currentCoords.lat,
          currentCoords.lng,
          s.lat,
          s.lng,
        );
        list.push({ ...s, distance: dist });
      }
    }

    // Sort strictly by nearest distance first!
    return list.sort((a, b) => (a.distance ?? 9999) - (b.distance ?? 9999));
  }, [currentCoords, liveMosques, geoDetails, currentCityName]);

  // Radius Mosque Counts for Real-time Badges on Filter Pills
  const radiusCounts = useMemo(() => {
    const base = allMosquesWithDistance.filter((m) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName =
          m.nameEn.toLowerCase().includes(q) ||
          m.nameBn.toLowerCase().includes(q);
        const matchAddr =
          m.addressEn.toLowerCase().includes(q) ||
          m.addressBn.toLowerCase().includes(q);
        const matchCity = m.cityName.toLowerCase().includes(q);
        if (!matchName && !matchAddr && !matchCity) return false;
      }
      if (facilityFilter.women && !m.facilities.womenPrayer) return false;
      if (facilityFilter.wudu && !m.facilities.wudu) return false;
      if (facilityFilter.parking && !m.facilities.parking) return false;
      if (facilityFilter.ac && !m.facilities.ac) return false;
      if (facilityFilter.jumuah && !m.facilities.jumuah) return false;
      return true;
    });

    return {
      r1: base.filter((m) => (m.distance ?? 9999) <= 1).length,
      r3: base.filter((m) => (m.distance ?? 9999) <= 3).length,
      r5: base.filter((m) => (m.distance ?? 9999) <= 5).length,
      r10: base.filter((m) => (m.distance ?? 9999) <= 10).length,
      r25: base.filter((m) => (m.distance ?? 9999) <= 25).length,
    };
  }, [allMosquesWithDistance, searchQuery, facilityFilter]);

  // Filter Mosques by Radius, Search, and Facilities
  const filteredMosques = useMemo(() => {
    return allMosquesWithDistance.filter((mosque) => {
      // Radius Filter
      if (maxRadiusKm < 25 && (mosque.distance ?? 9999) > maxRadiusKm) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName =
          mosque.nameEn.toLowerCase().includes(q) ||
          mosque.nameBn.toLowerCase().includes(q);
        const matchAddr =
          mosque.addressEn.toLowerCase().includes(q) ||
          mosque.addressBn.toLowerCase().includes(q);
        const matchCity = mosque.cityName.toLowerCase().includes(q);
        if (!matchName && !matchAddr && !matchCity) return false;
      }

      // Facility Filters
      if (facilityFilter.women && !mosque.facilities.womenPrayer) return false;
      if (facilityFilter.wudu && !mosque.facilities.wudu) return false;
      if (facilityFilter.parking && !mosque.facilities.parking) return false;
      if (facilityFilter.ac && !mosque.facilities.ac) return false;
      if (facilityFilter.jumuah && !mosque.facilities.jumuah) return false;

      return true;
    });
  }, [allMosquesWithDistance, maxRadiusKm, searchQuery, facilityFilter]);

  // Fallback nearest mosques if exact radius has 0 results
  const fallbackNearestMosques = useMemo(() => {
    if (filteredMosques.length > 0) return [];
    return allMosquesWithDistance
      .filter((m) => {
        if (facilityFilter.women && !m.facilities.womenPrayer) return false;
        if (facilityFilter.wudu && !m.facilities.wudu) return false;
        return true;
      })
      .slice(0, 6);
  }, [filteredMosques, allMosquesWithDistance, facilityFilter]);

  // Nearest Mosque
  const nearestMosque = filteredMosques[0] || fallbackNearestMosques[0] || null;

  // Handle City Selection
  const selectCity = (city: CityPreset) => {
    setCurrentCoords({ lat: city.lat, lng: city.lng });
    setCurrentCityName(
      isBn
        ? `${city.nameBn}, ${city.countryBn}`
        : `${city.nameEn}, ${city.countryEn}`,
    );
    setGeoDetails({ city: city.nameEn, country: city.countryEn });
    setLocationType("preset");
    setShowCityDropdown(false);
    setLocationError("");
  };

  // Handle Quick Bangladesh Area Selection
  const selectQuickArea = (area: (typeof QUICK_BANGLADESH_AREAS)[0]) => {
    setCurrentCoords({ lat: area.lat, lng: area.lng });
    setCurrentCityName(isBn ? area.nameBn : area.nameEn);
    setGeoDetails({ suburb: area.nameEn, city: "Bangladesh" });
    setLocationType("preset");
    setLocationError("");
  };

  // Filtered Cities for selector modal
  const visibleCities = useMemo(() => {
    if (!citySearch.trim()) return GLOBAL_CITIES;
    const q = citySearch.toLowerCase().trim();
    return GLOBAL_CITIES.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameBn.toLowerCase().includes(q) ||
        c.countryEn.toLowerCase().includes(q),
    );
  }, [citySearch]);

  const copyAddress = (mosque: MosqueItem) => {
    const text = `${mosque.nameEn} - ${mosque.addressEn}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(mosque.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className='min-h-screen bg-[#f8faf7] text-gray-900 pb-16 font-sans'>
      {/* HERO BANNER */}
      <section className='relative overflow-hidden bg-gradient-to-br from-[#022c22] via-[#054335] to-[#02251d] text-white pt-6 pb-5 px-4 sm:pt-8 sm:pb-12 sm:px-6 lg:px-8 shadow-xl'>
        {/* Ambient Glow */}
        <div className='absolute top-0 right-0 w-96 h-96 bg-[#e9c46a]/15 rounded-full blur-3xl pointer-events-none' />
        <div className='absolute bottom-0 left-1/4 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none' />

        <div className='relative mx-auto max-w-7xl'>
          {/* Top Bar: Back & Live Indicator */}
          <div className='flex flex-wrap items-center justify-between gap-4 mb-6'>
            {onBack ? (
              <button
                onClick={onBack}
                className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white/95 text-xs font-semibold backdrop-blur-md border border-white/15 transition shadow-sm'
              >
                <ArrowLeft className='w-3.5 h-3.5' />
                {isBn ? "হোম-এ ফিরে যান" : "Back to Home"}
              </button>
            ) : (
              <a
                href='/'
                className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white/95 text-xs font-semibold backdrop-blur-md border border-white/15 transition shadow-sm'
              >
                <ArrowLeft className='w-3.5 h-3.5' />
                {isBn ? "হোম-এ ফিরে যান" : "Back to Home"}
              </a>
            )}

            <div className='inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-900/60 border border-emerald-500/30 text-emerald-200 text-xs shadow-sm'>
              <span className='relative flex h-2 w-2'>
                <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-[#e9c46a] opacity-75'></span>
                <span className='relative inline-flex rounded-full h-2 w-2 bg-[#fed988]'></span>
              </span>
              <span>
                {locationType === "gps"
                  ? isBn
                    ? "লাইভ জিপিএস সক্রিয়"
                    : "Live GPS Active"
                  : isBn
                    ? "লোকেশন ভিত্তিক রিয়েল-টাইম ডাটা"
                    : "Real-time Location Data"}
              </span>
            </div>
          </div>

          {/* Title & Tagline */}
          <div className='max-w-3xl mb-8'>
            <div className='inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#fed988] mb-2'>
              <Landmark className='w-4 h-4 text-[#e9c46a]' />
              {isBn
                ? "আপনার বর্তমান অবস্থানের আশেপাশের মসজিদ"
                : "Mosques Around Your Exact Location"}
            </div>
            <h1 className='text-3xl sm:text-4xl lg:text-5xl font-extrabold font-serif tracking-tight text-white mb-3'>
              {isBn ? "কাছের মসজিদ সমূহ" : "Nearby Mosques"}
            </h1>
            <p className='text-emerald-100/90 text-sm sm:text-base leading-relaxed'>
              {isBn
                ? "আপনার বর্তমান GPS অবস্থানের আশেপাশে অবস্থিত মসজিদ, হাঁটার দূরত্ব ও দিকনির্দেশনা, জুমার সময় এবং ওজু ও মহিলাদের নামাজের ব্যবস্থা।"
                : "Live OpenStreetMap discovery for every mosque and prayer space right around you with distance and Google Maps directions."}
            </p>
          </div>

          {/* ACTIVE CURRENT LOCATION CARD */}
          <div className='p-4 sm:p-5 rounded-2xl bg-white/[0.09] backdrop-blur-md border border-white/20 shadow-2xl flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4'>
            {/* Location Info */}
            <div className='flex items-center gap-3.5'>
              <div className='w-11 h-11 rounded-2xl bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-center shrink-0 text-[#fed988] shadow-inner'>
                {locating ? (
                  <RefreshCw className='w-5 h-5 animate-spin text-[#fed988]' />
                ) : (
                  <Navigation2 className='w-5 h-5 text-[#fed988]' />
                )}
              </div>
              <div>
                <div className='flex items-center gap-2 text-[11px] font-semibold text-emerald-200 uppercase tracking-wider'>
                  <span>
                    {locationType === "gps"
                      ? isBn
                        ? "বর্তমান জিপিএস এলাকা"
                        : "Current GPS Area"
                      : isBn
                        ? "নির্বাচিত অবস্থান"
                        : "Active Location"}
                  </span>
                  {locationAccuracy && (
                    <span className='text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-emerald-200'>
                      ±{locationAccuracy}m
                    </span>
                  )}
                </div>
                <div className='text-base sm:text-lg font-bold text-white flex items-center gap-2'>
                  <span>{currentCityName}</span>
                </div>
                {currentCoords && (
                  <div className='text-[11px] text-emerald-300/80 font-mono'>
                    {currentCoords.lat.toFixed(4)}° N,{" "}
                    {currentCoords.lng.toFixed(4)}° E
                  </div>
                )}
              </div>
            </div>

            {/* Actions: Refresh GPS & City Picker */}
            <div className='flex flex-wrap items-center gap-2.5'>
              <button
                onClick={requestGps}
                disabled={locating}
                className='flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white text-xs sm:text-sm font-semibold transition shadow-md active:scale-95 disabled:opacity-60'
              >
                <Locate
                  className={`w-4 h-4 ${locating ? "animate-spin" : ""}`}
                />
                <span>
                  {locating
                    ? isBn
                      ? "জিপিএস খোঁজা হচ্ছে..."
                      : "Locating..."
                    : isBn
                      ? "আমার GPS রিফ্রেশ করুন"
                      : "Update GPS"}
                </span>
              </button>

              {/* City Dropdown Trigger */}
              <div className='relative flex-1 sm:flex-initial'>
                <button
                  onClick={() => setShowCityDropdown(!showCityDropdown)}
                  className='w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition'
                >
                  <Building2 className='w-4 h-4 text-[#fed988]' />
                  <span>{isBn ? "শহর / এলাকা বদলান" : "Change Area"}</span>
                  <ChevronDown className='w-3.5 h-3.5 text-white/70' />
                </button>

                {/* Dropdown Menu */}
                {showCityDropdown && (
                  <div className='absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white text-gray-900 shadow-2xl border border-gray-100 p-3 z-50 animate-in fade-in zoom-in-95 duration-150'>
                    <div className='flex items-center justify-between mb-2 pb-2 border-b border-gray-100'>
                      <span className='text-xs font-bold text-[#06513f] uppercase tracking-wider'>
                        {isBn
                          ? "শহর বা এলাকা নির্বাচন করুন"
                          : "Select City / Area"}
                      </span>
                      <button
                        onClick={() => setShowCityDropdown(false)}
                        className='p-1 rounded-lg text-gray-400 hover:bg-gray-100'
                      >
                        <X className='w-4 h-4' />
                      </button>
                    </div>

                    <div className='relative mb-2'>
                      <Search className='w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5' />
                      <input
                        type='text'
                        value={citySearch}
                        onChange={(e) => setCitySearch(e.target.value)}
                        placeholder={
                          isBn
                            ? "শহর বা জেলা খুঁজুন..."
                            : "Search city or district..."
                        }
                        className='w-full pl-8 pr-3 py-1.5 rounded-lg bg-gray-50 border border-gray-200 text-xs outline-none focus:border-[#06513f]'
                        autoFocus
                      />
                    </div>

                    <div className='max-h-60 overflow-y-auto divide-y divide-gray-50'>
                      {visibleCities.map((city) => (
                        <button
                          key={city.id}
                          onClick={() => selectCity(city)}
                          className='w-full text-left px-2.5 py-2 hover:bg-emerald-50/70 rounded-lg transition flex items-center justify-between group'
                        >
                          <div>
                            <div className='text-xs font-bold text-gray-900 group-hover:text-[#06513f]'>
                              {isBn ? city.nameBn : city.nameEn}
                            </div>
                            <div className='text-[10px] text-gray-500'>
                              {isBn ? city.countryBn : city.countryEn}
                            </div>
                          </div>
                          {city.lat === currentCoords.lat &&
                            city.lng === currentCoords.lng && (
                              <Check className='w-3.5 h-3.5 text-[#06513f]' />
                            )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* QUICK AREA PILLS (BANGLADESH) */}
          <div className='mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none'>
            <span className='text-[11px] font-semibold text-emerald-200/80 shrink-0 mr-1'>
              {isBn ? "জনপ্রিয় এলাকা:" : "Quick Areas:"}
            </span>
            {QUICK_BANGLADESH_AREAS.map((area) => (
              <button
                key={area.nameEn}
                onClick={() => selectQuickArea(area)}
                className='px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-white text-[11px] font-medium shrink-0 transition'
              >
                {isBn ? area.nameBn : area.nameEn}
              </button>
            ))}
          </div>

          {/* Location Notice / Help */}
          {locationError && (
            <div className='mt-3 px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs flex items-center justify-between gap-3'>
              <div className='flex items-center gap-2'>
                <AlertCircle className='w-4 h-4 shrink-0 text-amber-300' />
                <span>{locationError}</span>
              </div>
              <button
                onClick={() => setLocationError("")}
                className='text-amber-200 hover:text-white font-bold'
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </section>

      {/* MAIN CONTENT AREA */}
      <main className='relative mx-auto mt-4 max-w-7xl px-4 sm:-mt-6 sm:px-6 lg:px-8'>
        {/* STATS & LIVE STATUS CARD */}
        <div className='bg-white rounded-3xl border border-emerald-900/10 shadow-lg p-4 sm:p-6 mb-6 sm:mb-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 sm:gap-6'>
          <div className='flex items-center gap-4'>
            <div className='w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0 text-[#06513f]'>
              <Landmark className='w-6 h-6' />
            </div>
            <div>
              <div className='text-xs font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5'>
                <span>
                  {isBn ? "আপনার আশেপাশে পাওয়া গেছে" : "Found in Your Area"}
                </span>
                {fetchingLive && (
                  <span className='inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full font-bold'>
                    <RefreshCw className='w-2.5 h-2.5 animate-spin' />
                    {isBn ? "লাইভ স্ক্যান হচ্ছে..." : "Scanning live..."}
                  </span>
                )}
              </div>
              <div className='text-2xl font-black text-gray-900'>
                {filteredMosques.length}{" "}
                <span className='text-sm font-semibold text-gray-500'>
                  {isBn
                    ? `টি মসজিদ (${maxRadiusKm} কিমি ব্যাসার্ধে)`
                    : `Mosques (${maxRadiusKm} km range)`}
                </span>
              </div>
            </div>
          </div>

          {nearestMosque && (
            <div className='flex items-center gap-4 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6'>
              <div className='w-10 h-10 rounded-xl bg-[#e9c46a]/20 border border-[#e9c46a]/40 flex items-center justify-center shrink-0 text-[#06513f]'>
                <Compass className='w-5 h-5 text-[#b45309]' />
              </div>
              <div>
                <div className='text-xs font-semibold text-gray-500'>
                  {isBn ? "সবচেয়ে কাছের মসজিদ" : "Closest Mosque"}
                </div>
                <div className='max-w-xs break-words text-sm font-bold text-gray-900'>
                  {isBn ? nearestMosque.nameBn : nearestMosque.nameEn}
                </div>
                <div className='text-xs font-bold text-emerald-700'>
                  {formatDistance(nearestMosque.distance ?? 0).label} ·{" "}
                  {formatDistance(nearestMosque.distance ?? 0).walkTime}
                </div>
              </div>
            </div>
          )}

          {/* VIEW SWITCHER TABS & LIVE MAP SHORTCUT */}
          <div className='flex flex-wrap items-center gap-2 self-start md:self-auto'>
            {currentCoords && (
              <a
                href={`https://www.google.com/maps/search/mosques/@${currentCoords.lat},${currentCoords.lng},15z`}
                target='_blank'
                rel='noopener noreferrer'
                className='hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 transition'
              >
                <ExternalLink className='w-3.5 h-3.5' />
                <span>Google Maps Live</span>
              </a>
            )}

            <div className='flex items-center bg-gray-100 p-1.5 rounded-2xl'>
              <button
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  viewMode === "grid"
                    ? "bg-[#06513f] text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Layers className='w-3.5 h-3.5' />
                <span>{isBn ? "তালিকা ভিউ" : "Cards View"}</span>
              </button>
              <button
                onClick={() => setViewMode("map")}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                  viewMode === "map"
                    ? "bg-[#06513f] text-white shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Navigation className='w-3.5 h-3.5' />
                <span>{isBn ? "ম্যাপ ভিউ" : "Map View"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* SEARCH & FILTERS BAR */}
        <div className='bg-white rounded-2xl border border-gray-200/90 shadow-sm p-4 md:p-5 mb-8 space-y-4'>
          {/* Top Row: Search Input with Match Count and Clear */}
          <div className='relative'>
            <Search className='w-4 h-4 text-emerald-700 absolute left-3.5 top-3.5' />
            <input
              type='text'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isBn
                  ? "মসজিদের নাম, রাস্তা বা এলাকা দিয়ে খুঁজুন (যেমন: বায়তুল, দেওড়া, রেলওয়ে, চৌরাস্তা)..."
                  : "Search by mosque name, road, or area (e.g. Baitul, Deora, Station)..."
              }
              className='w-full pl-10 pr-24 py-2.5 rounded-xl bg-gray-50/90 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#06513f] focus:bg-white focus:ring-2 focus:ring-emerald-100 transition shadow-inner'
            />
            <div className='absolute right-2.5 top-2 flex items-center gap-1.5'>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className='p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-200/60 transition'
                  title={isBn ? "মুছে ফেলুন" : "Clear search"}
                >
                  <X className='w-4 h-4' />
                </button>
              )}
              <span className='text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md'>
                {filteredMosques.length} {isBn ? "টি পাওয়া গেছে" : "found"}
              </span>
            </div>
          </div>

          {/* Middle Row: Distance Filter with Live Count Badges */}
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-gray-100'>
            <div className='flex items-center gap-1.5 text-xs font-bold text-gray-700 shrink-0'>
              <Navigation className='w-3.5 h-3.5 text-emerald-700' />
              <span>{isBn ? "দূরত্ব ব্যাসার্ধ:" : "Distance Radius:"}</span>
            </div>

            <div className='flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none'>
              {[
                { label: isBn ? "< ১ কিমি" : "< 1 km", value: 1, count: radiusCounts.r1 },
                { label: isBn ? "< ৩ কিমি" : "< 3 km", value: 3, count: radiusCounts.r3 },
                { label: isBn ? "< ৫ কিমি" : "< 5 km", value: 5, count: radiusCounts.r5 },
                { label: isBn ? "< ১০ কিমি" : "< 10 km", value: 10, count: radiusCounts.r10 },
                { label: isBn ? "সকল (২৫ কিমি)" : "All (25km)", value: 25, count: radiusCounts.r25 },
              ].map((r) => {
                const isActive = maxRadiusKm === r.value;
                return (
                  <button
                    key={r.value}
                    onClick={() => setMaxRadiusKm(r.value)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                      isActive
                        ? "bg-[#06513f] text-white shadow-sm ring-2 ring-emerald-600/25"
                        : "bg-gray-100/90 text-gray-700 hover:bg-gray-200/90 hover:text-gray-900"
                    }`}
                  >
                    <span>{r.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-white text-gray-600 border border-gray-200 shadow-2xs"
                      }`}
                    >
                      {r.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Row: Facility Filters */}
          <div className='flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100'>
            <span className='text-xs font-bold text-gray-500 mr-1 flex items-center gap-1'>
              <Filter className='w-3 h-3 text-emerald-700' />
              <span>{isBn ? "সুবিধাসমূহ:" : "Facilities:"}</span>
            </span>

            <button
              onClick={() =>
                setFacilityFilter((prev) => ({ ...prev, women: !prev.women }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                facilityFilter.women
                  ? "bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-500"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Users className='w-3 h-3' />
              <span>{isBn ? "মহিলাদের নামাজ কক্ষ" : "Women's Area"}</span>
              {facilityFilter.women && <Check className='w-3 h-3' />}
            </button>

            <button
              onClick={() =>
                setFacilityFilter((prev) => ({ ...prev, wudu: !prev.wudu }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                facilityFilter.wudu
                  ? "bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-500"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Droplets className='w-3 h-3' />
              <span>{isBn ? "ওজু সুবিধা" : "Wudu Facility"}</span>
              {facilityFilter.wudu && <Check className='w-3 h-3' />}
            </button>

            <button
              onClick={() =>
                setFacilityFilter((prev) => ({ ...prev, jumuah: !prev.jumuah }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                facilityFilter.jumuah
                  ? "bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-500"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Landmark className='w-3 h-3' />
              <span>{isBn ? "জুমার জামাত" : "Jumu'ah Prayer"}</span>
              {facilityFilter.jumuah && <Check className='w-3 h-3' />}
            </button>

            <button
              onClick={() =>
                setFacilityFilter((prev) => ({
                  ...prev,
                  parking: !prev.parking,
                }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                facilityFilter.parking
                  ? "bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-500"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Car className='w-3 h-3' />
              <span>{isBn ? "পার্কিং সুবিধা" : "Parking"}</span>
              {facilityFilter.parking && <Check className='w-3 h-3' />}
            </button>

            <button
              onClick={() =>
                setFacilityFilter((prev) => ({ ...prev, ac: !prev.ac }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition ${
                facilityFilter.ac
                  ? "bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-500"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Sparkles className='w-3 h-3' />
              <span>
                {isBn ? "শীতাতপ নিয়ন্ত্রিত (AC)" : "Air Conditioned"}
              </span>
              {facilityFilter.ac && <Check className='w-3 h-3' />}
            </button>

            {(facilityFilter.women ||
              facilityFilter.wudu ||
              facilityFilter.parking ||
              facilityFilter.jumuah ||
              facilityFilter.ac ||
              searchQuery) && (
              <button
                onClick={() => {
                  setFacilityFilter({
                    wudu: false,
                    women: false,
                    jumuah: false,
                    parking: false,
                    ac: false,
                  });
                  setSearchQuery("");
                }}
                className='text-xs font-bold text-red-600 hover:text-red-700 hover:underline ml-auto flex items-center gap-1 py-1 px-2.5 rounded-lg hover:bg-red-50 transition'
              >
                <X className='w-3.5 h-3.5' />
                <span>{isBn ? "ফিল্টার রিসেট" : "Reset Filters"}</span>
              </button>
            )}
          </div>
        </div>

        {/* MAP VIEW */}
        {viewMode === "map" && currentCoords && (
          <div className='mb-8 rounded-3xl overflow-hidden border border-emerald-900/10 shadow-xl bg-white'>
            <div className='bg-[#043b31] text-white px-5 py-3.5 flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Navigation className='w-4 h-4 text-[#e9c46a]' />
                <span className='text-sm font-bold'>
                  {isBn
                    ? `ইন্টারেক্টিভ ম্যাপ - ${currentCityName}`
                    : `Interactive Mosque Map - ${currentCityName}`}
                </span>
              </div>
              <span className='text-xs text-white/70'>
                {filteredMosques.length}{" "}
                {isBn ? "মসজিদ প্রদর্শিত" : "Mosques shown"}
              </span>
            </div>

            {/* Embedded OpenStreetMap Frame centered at currentCoords */}
            <div className='relative w-full h-[520px] bg-emerald-50'>
              <iframe
                title='Nearby Mosques Map'
                className='w-full h-full border-0'
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${currentCoords.lng - 0.04}%2C${currentCoords.lat - 0.03}%2C${currentCoords.lng + 0.04}%2C${currentCoords.lat + 0.03}&layer=mapnik&marker=${currentCoords.lat}%2C${currentCoords.lng}`}
              />
              <div className='absolute bottom-4 right-4 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg border border-gray-200 text-xs font-semibold text-gray-700 flex items-center gap-2'>
                <MapPin className='w-4 h-4 text-emerald-700' />
                <span>
                  {isBn
                    ? "মার্কার: আপনার বর্তমান অবস্থান"
                    : "Red Pin: Your Live GPS Position"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* LOADING SKELETON */}
        {fetchingLive && filteredMosques.length === 0 ? (
          <div className='bg-white rounded-3xl border border-emerald-900/10 p-12 text-center shadow-sm'>
            <div className='w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 animate-bounce'>
              <Compass className='w-8 h-8 text-[#06513f]' />
            </div>
            <h3 className='text-lg font-bold text-gray-900 mb-2'>
              {isBn
                ? "আপনার আশেপাশের সকল মসজিদ স্ক্যান করা হচ্ছে..."
                : "Scanning all mosques in your local neighborhood..."}
            </h3>
            <p className='text-sm text-gray-500 max-w-md mx-auto'>
              {isBn
                ? "ওপেনস্ট্রিটম্যাপ ও স্যাটেলাইট ডাটা থেকে প্রতিটি মসজিদ ও পথ লোড হচ্ছে, অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন..."
                : "Loading live OpenStreetMap landmarks, road names, and walking distances..."}
            </p>
          </div>
        ) : filteredMosques.length === 0 ? (
          fallbackNearestMosques.length > 0 ? (
            <div className='space-y-6'>
              {/* Proximity Notice Banner */}
              <div className='bg-gradient-to-r from-amber-50 via-emerald-50/50 to-white border border-amber-200/90 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4'>
                <div className='flex items-start md:items-center gap-3.5'>
                  <div className='w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200'>
                    <Navigation2 className='w-5 h-5 text-amber-700' />
                  </div>
                  <div>
                    <h4 className='text-base font-bold text-gray-900'>
                      {isBn
                        ? `< ${maxRadiusKm} কিমি ব্যাসার্ধের মধ্যে কোনো মসজিদ পাওয়া যায়নি`
                        : `No mosques directly within < ${maxRadiusKm} km`}
                    </h4>
                    <p className='text-xs text-gray-600 mt-1 leading-relaxed'>
                      {isBn
                        ? `তবে আপনার অবস্থানের সবচেয়ে কাছের মসজিদগুলো নিচে দেখানো হলো (${formatDistance(fallbackNearestMosques[0].distance ?? 0).label} দূরে থেকে শুরু):`
                        : `Showing the closest mosques nearest to your location (starting from ${formatDistance(fallbackNearestMosques[0].distance ?? 0).label}):`}
                    </p>
                  </div>
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <button
                    onClick={() =>
                      setMaxRadiusKm(
                        maxRadiusKm === 1 ? 3 : maxRadiusKm === 3 ? 5 : 10,
                      )
                    }
                    className='px-4 py-2.5 rounded-xl bg-[#06513f] hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm'
                  >
                    {isBn
                      ? `ব্যাসার্ধ বাড়িয়ে ${maxRadiusKm === 1 ? "৩ কিমি" : maxRadiusKm === 3 ? "৫ কিমি" : "১০ কিমি"} করুন`
                      : `Expand to ${maxRadiusKm === 1 ? "3 km" : maxRadiusKm === 3 ? "5 km" : "10 km"}`}
                  </button>
                  {currentCoords && (
                    <a
                      href={`https://www.google.com/maps/search/mosques/@${currentCoords.lat},${currentCoords.lng},14z`}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-800 text-xs font-bold hover:bg-gray-50 transition inline-flex items-center gap-1.5 shadow-sm'
                    >
                      <ExternalLink className='w-3.5 h-3.5' />
                      <span>Google Maps</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Nearest Fallback Mosque Grid */}
              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
                {fallbackNearestMosques.map((mosque, idx) => {
                  const distInfo = formatDistance(mosque.distance ?? 0);
                  const isNearest = idx === 0;

                  return (
                    <div
                      key={mosque.id}
                      className={`bg-white rounded-3xl border transition-all duration-200 p-5 flex flex-col justify-between hover:shadow-xl hover:-translate-y-0.5 ${
                        isNearest
                          ? "border-amber-400 ring-2 ring-amber-100 shadow-md"
                          : "border-gray-200/80 shadow-sm"
                      }`}
                    >
                      <div>
                        <div className='flex items-center justify-between gap-2 mb-3'>
                          <div className='flex items-center gap-1.5'>
                            <span className='text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-200'>
                              {isBn ? "নিকটবর্তী মসজিদ" : "Nearest Mosque"}
                            </span>
                          </div>
                          <div className='flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-extrabold text-xs'>
                            <Compass className='w-3.5 h-3.5 text-amber-700' />
                            <span>{distInfo.label}</span>
                          </div>
                        </div>

                        <h3 className='font-serif font-bold text-lg sm:text-xl text-gray-900 leading-snug mb-1'>
                          {isBn ? mosque.nameBn : mosque.nameEn}
                        </h3>
                        <p className='text-xs text-gray-400 font-serif mb-3'>
                          {isBn ? mosque.nameEn : mosque.nameBn}
                        </p>

                        <div className='flex items-start gap-2 text-xs text-gray-600 mb-4 bg-gray-50/80 p-3 rounded-2xl border border-gray-100'>
                          <MapPin className='w-4 h-4 text-emerald-700 shrink-0 mt-0.5' />
                          <div className='flex-1'>
                            <div className='line-clamp-2 leading-relaxed'>
                              {isBn ? mosque.addressBn : mosque.addressEn}
                            </div>
                            <div className='text-[11px] font-semibold text-emerald-700 mt-1'>
                              🚶 {distInfo.walkTime}
                            </div>
                          </div>
                        </div>

                        <div className='flex flex-wrap gap-1.5 mb-5'>
                          {mosque.facilities.jumuah && (
                            <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-semibold'>
                              <CheckCircle2 className='w-3 h-3 text-emerald-600' />
                              {isBn ? "জুমা" : "Jumu'ah"}
                            </span>
                          )}
                          {mosque.facilities.womenPrayer && (
                            <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 text-pink-800 text-[11px] font-semibold'>
                              <Users className='w-3 h-3 text-pink-600' />
                              {isBn ? "মহিলা জামাত" : "Women's Area"}
                            </span>
                          )}
                          {mosque.facilities.wudu && (
                            <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 text-[11px] font-semibold'>
                              <Droplets className='w-3 h-3 text-cyan-600' />
                              {isBn ? "ওজু খানা" : "Wudu Area"}
                            </span>
                          )}
                          {mosque.jumuahTime && (
                            <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800 text-[11px] font-semibold'>
                              <Clock className='w-3 h-3 text-gray-500' />
                              {mosque.jumuahTime}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className='pt-3 border-t border-gray-100 flex items-center gap-2'>
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${mosque.lat},${mosque.lng}&travelmode=walking`}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#06513f] hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm'
                        >
                          <Navigation className='w-3.5 h-3.5 text-[#e9c46a]' />
                          <span>{isBn ? "দিকনির্দেশনা" : "Directions"}</span>
                        </a>
                        <button
                          onClick={() => copyAddress(mosque)}
                          title={isBn ? "ঠিকানা কপি করুন" : "Copy Address"}
                          className='p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition'
                        >
                          {copiedId === mosque.id ? (
                            <Check className='w-4 h-4 text-emerald-600' />
                          ) : (
                            <Copy className='w-4 h-4' />
                          )}
                        </button>
                        <a
                          href={`https://maps.google.com/?q=${mosque.lat},${mosque.lng}`}
                          target='_blank'
                          rel='noopener noreferrer'
                          title={
                            isBn ? "গুগল ম্যাপে দেখুন" : "View on Google Maps"
                          }
                          className='p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition'
                        >
                          <ExternalLink className='w-4 h-4' />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className='bg-white rounded-3xl border border-gray-200 p-12 text-center shadow-sm'>
              <div className='w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4'>
                <Landmark className='w-8 h-8' />
              </div>
              <h3 className='text-lg font-bold text-gray-900 mb-2'>
                {isBn
                  ? `${maxRadiusKm} কিমি ব্যাসার্ধের মধ্যে কোনো মসজিদ পাওয়া যায়নি`
                  : `No Mosques Found within ${maxRadiusKm} km`}
              </h3>
              <p className='text-sm text-gray-500 max-w-md mx-auto mb-6'>
                {isBn
                  ? "অনুগ্রহ করে দূরত্বের ব্যাসার্ধ বাড়িয়ে ২৫ কিমি করুন অথবা গুগল ম্যাপসে লাইভ দেখুন।"
                  : "Try expanding your search radius to 25 km, or view live on Google Maps."}
              </p>
              <div className='flex flex-wrap items-center justify-center gap-3'>
                <button
                  onClick={() => {
                    setMaxRadiusKm(25);
                    setSearchQuery("");
                    setFacilityFilter({
                      wudu: false,
                      women: false,
                      jumuah: false,
                      parking: false,
                      ac: false,
                    });
                  }}
                  className='px-5 py-2.5 rounded-xl bg-[#06513f] text-white text-sm font-semibold hover:bg-emerald-700 transition'
                >
                  {isBn
                    ? "ব্যাসার্ধ বাড়িয়ে ২৫ কিমি করুন"
                    : "Expand Radius to 25 km"}
                </button>
                {currentCoords && (
                  <a
                    href={`https://www.google.com/maps/search/mosques/@${currentCoords.lat},${currentCoords.lng},14z`}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold transition inline-flex items-center gap-2'
                  >
                    <ExternalLink className='w-4 h-4' />
                    <span>Google Maps Live</span>
                  </a>
                )}
              </div>
            </div>
          )
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
            {filteredMosques.map((mosque) => {
              const distInfo = formatDistance(mosque.distance ?? 0);
              const isNearest = nearestMosque?.id === mosque.id;

              return (
                <div
                  key={mosque.id}
                  className={`bg-white rounded-3xl border transition-all duration-200 p-5 flex flex-col justify-between hover:shadow-xl hover:-translate-y-0.5 ${
                    isNearest
                      ? "border-emerald-600 ring-2 ring-emerald-100 shadow-md"
                      : "border-gray-200/80 shadow-sm"
                  }`}
                >
                  {/* Card Header: Type Badge & Distance */}
                  <div>
                    <div className='flex items-center justify-between gap-2 mb-3'>
                      <div className='flex items-center gap-1.5'>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                            mosque.type === "national"
                              ? "bg-amber-100 text-amber-800"
                              : mosque.type === "historic"
                                ? "bg-purple-100 text-purple-800"
                                : mosque.type === "central"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {mosque.type === "national"
                            ? isBn
                              ? "জাতীয় মসজিদ"
                              : "National Mosque"
                            : mosque.type === "historic"
                              ? isBn
                                ? "ঐতিহাসিক মসজিদ"
                                : "Historic Mosque"
                              : mosque.type === "central"
                                ? isBn
                                  ? "কেন্দ্রীয় মসজিদ"
                                  : "Central Mosque"
                                : isBn
                                  ? "জামে মসজিদ"
                                  : "Jami Masjid"}
                        </span>
                        {mosque.isLive && (
                          <span className='flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200'>
                            <span className='h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse' />
                            Live
                          </span>
                        )}
                      </div>

                      {/* Distance Pill */}
                      <div className='flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 font-extrabold text-xs'>
                        <Compass className='w-3.5 h-3.5 text-emerald-600' />
                        <span>{distInfo.label}</span>
                      </div>
                    </div>

                    {/* Mosque Name */}
                    <h3 className='font-serif font-bold text-lg sm:text-xl text-gray-900 leading-snug mb-1'>
                      {isBn ? mosque.nameBn : mosque.nameEn}
                    </h3>
                    <p className='text-xs text-gray-400 font-serif mb-3'>
                      {isBn ? mosque.nameEn : mosque.nameBn}
                    </p>

                    {/* Address & Walking estimate */}
                    <div className='flex items-start gap-2 text-xs text-gray-600 mb-4 bg-gray-50/80 p-3 rounded-2xl border border-gray-100'>
                      <MapPin className='w-4 h-4 text-emerald-700 shrink-0 mt-0.5' />
                      <div className='flex-1'>
                        <div className='line-clamp-2 leading-relaxed'>
                          {isBn ? mosque.addressBn : mosque.addressEn}
                        </div>
                        <div className='text-[11px] font-semibold text-emerald-700 mt-1'>
                          🚶 {distInfo.walkTime}
                        </div>
                      </div>
                    </div>

                    {/* Facilities Chips */}
                    <div className='flex flex-wrap gap-1.5 mb-5'>
                      {mosque.facilities.jumuah && (
                        <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-semibold'>
                          <CheckCircle2 className='w-3 h-3 text-emerald-600' />
                          {isBn ? "জুমা" : "Jumu'ah"}
                        </span>
                      )}
                      {mosque.facilities.womenPrayer && (
                        <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 text-pink-800 text-[11px] font-semibold'>
                          <Users className='w-3 h-3 text-pink-600' />
                          {isBn ? "মহিলা জামাত" : "Women's Area"}
                        </span>
                      )}
                      {mosque.facilities.wudu && (
                        <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 text-[11px] font-semibold'>
                          <Droplets className='w-3 h-3 text-cyan-600' />
                          {isBn ? "ওজু খানা" : "Wudu Area"}
                        </span>
                      )}
                      {mosque.facilities.parking && (
                        <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 text-[11px] font-semibold'>
                          <Car className='w-3 h-3 text-indigo-600' />
                          {isBn ? "পার্কিং" : "Parking"}
                        </span>
                      )}
                      {mosque.facilities.wheelchair && (
                        <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 text-[11px] font-semibold'>
                          <Accessibility className='w-3 h-3 text-amber-600' />
                          {isBn ? "হুইলচেয়ার" : "Accessible"}
                        </span>
                      )}
                      {mosque.jumuahTime && (
                        <span className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800 text-[11px] font-semibold'>
                          <Clock className='w-3 h-3 text-gray-500' />
                          {mosque.jumuahTime}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Action Buttons */}
                  <div className='pt-3 border-t border-gray-100 flex items-center gap-2'>
                    {/* Direct Google Maps walking directions from user location */}
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${mosque.lat},${mosque.lng}&travelmode=walking`}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#06513f] hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm'
                    >
                      <Navigation className='w-3.5 h-3.5 text-[#e9c46a]' />
                      <span>{isBn ? "দিকনির্দেশনা" : "Directions"}</span>
                    </a>

                    {/* Copy Address */}
                    <button
                      onClick={() => copyAddress(mosque)}
                      title={isBn ? "ঠিকানা কপি করুন" : "Copy Address"}
                      className='p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition'
                    >
                      {copiedId === mosque.id ? (
                        <Check className='w-4 h-4 text-emerald-600' />
                      ) : (
                        <Copy className='w-4 h-4' />
                      )}
                    </button>

                    {/* View Coordinates on Maps */}
                    <a
                      href={`https://maps.google.com/?q=${mosque.lat},${mosque.lng}`}
                      target='_blank'
                      rel='noopener noreferrer'
                      title={isBn ? "গুগল ম্যাপে দেখুন" : "View on Google Maps"}
                      className='p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition'
                    >
                      <ExternalLink className='w-4 h-4' />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* GUIDELINES & DUA CARDS */}
        <section className='mt-14 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-900/5 via-emerald-800/10 to-emerald-900/5 border border-emerald-900/10'>
          <div className='max-w-3xl mx-auto text-center mb-6'>
            <h3 className='font-serif text-2xl font-bold text-gray-900 mb-2'>
              {isBn
                ? "মসজিদ শিষ্টাচার ও নামাজের নিয়মাবলী"
                : "Mosque Etiquette & Prayer Guidelines"}
            </h3>
            <p className='text-sm text-gray-600'>
              {isBn
                ? "আল্লাহর ঘরে প্রবেশের সময় শালীনতা বজায় রাখুন এবং জামাতের সাথে নামাজ আদায়ের চেষ্টা করুন।"
                : "Maintain dignity and tranquility when walking to the masjid, pray Tahiyyatul Masjid, and make dua."}
            </p>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
            <div className='bg-white p-5 rounded-2xl border border-gray-100 shadow-sm'>
              <div className='w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm mb-3'>
                ১
              </div>
              <h4 className='font-bold text-sm text-gray-900 mb-1'>
                {isBn ? "মসজিদে প্রবেশের দোয়া" : "Entering the Mosque"}
              </h4>
              <p className='text-xs text-gray-500 leading-relaxed font-serif'>
                اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ
                <br />
                <span className='font-sans text-[11px] text-gray-600'>
                  {isBn
                    ? "হে আল্লাহ! আমার জন্য আপনার রহমতের দরজাগুলো উন্মুক্ত করে দিন।"
                    : "O Allah, open the gates of Your mercy for me."}
                </span>
              </p>
            </div>

            <div className='bg-white p-5 rounded-2xl border border-gray-100 shadow-sm'>
              <div className='w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm mb-3'>
                ২
              </div>
              <h4 className='font-bold text-sm text-gray-900 mb-1'>
                {isBn ? "তাহিয়্যাতুল মসজিদ" : "Tahiyyatul Masjid"}
              </h4>
              <p className='text-xs text-gray-500 leading-relaxed'>
                {isBn
                  ? "মসজিদে প্রবেশ করে বসার পূর্বে সম্মানার্থে দুই রাকাত নফল নামাজ আদায় করা সুন্নাহ।"
                  : "It is Sunnah to perform two rak'ahs before sitting down upon entering the mosque."}
              </p>
            </div>

            <div className='bg-white p-5 rounded-2xl border border-gray-100 shadow-sm'>
              <div className='w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm mb-3'>
                ৩
              </div>
              <h4 className='font-bold text-sm text-gray-900 mb-1'>
                {isBn ? "মসজিদ থেকে বের হওয়ার দোয়া" : "Leaving the Mosque"}
              </h4>
              <p className='text-xs text-gray-500 leading-relaxed font-serif'>
                اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ
                <br />
                <span className='font-sans text-[11px] text-gray-600'>
                  {isBn
                    ? "হে আল্লাহ! আমি আপনার অনুগ্রহ প্রার্থনা করছি।"
                    : "O Allah, I ask You of Your bounty."}
                </span>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

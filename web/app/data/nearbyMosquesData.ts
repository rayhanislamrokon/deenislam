export interface MosqueItem {
  id: string;
  nameEn: string;
  nameBn: string;
  addressEn: string;
  addressBn: string;
  cityId: string;
  cityName: string;
  lat: number;
  lng: number;
  distance?: number; // in kilometers
  jumuahTime?: string;
  capacity?: number;
  facilities: {
    wudu: boolean;
    womenPrayer: boolean;
    parking: boolean;
    wheelchair: boolean;
    ac: boolean;
    jumuah: boolean;
  };
  phone?: string;
  verified: boolean;
  isLive?: boolean;
  type: "national" | "historic" | "central" | "jami" | "local";
}

// Haversine Distance Formula in Kilometers
export function calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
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

export function formatDistance(distKm: number): { label: string; walkTime: string } {
  if (distKm < 1) {
    const meters = Math.round(distKm * 1000);
    const mins = Math.max(1, Math.round(meters / 80)); // ~80m per min walking
    return {
      label: `${meters} m`,
      walkTime: `${mins} min walk`,
    };
  }
  const km = distKm.toFixed(1);
  const mins = Math.round((distKm * 1000) / 80);
  const driveMins = Math.max(2, Math.round((distKm / 25) * 60)); // ~25km/h city drive
  return {
    label: `${km} km`,
    walkTime: mins <= 60 ? `${mins} min walk` : `${driveMins} min drive`,
  };
}

// Popular Bangladesh Quick Areas for one-click discovery
export const POPULAR_AREAS: { nameEn: string; nameBn: string; lat: number; lng: number }[] = [
  { nameEn: "Mirpur 10", nameBn: "মিরপুর ১০", lat: 23.8071, lng: 90.3685 },
  { nameEn: "Dhanmondi", nameBn: "ধানমন্ডি", lat: 23.7461, lng: 90.3742 },
  { nameEn: "Uttara", nameBn: "উত্তরা", lat: 23.8759, lng: 90.3795 },
  { nameEn: "Gulshan", nameBn: "গুলশান", lat: 23.7925, lng: 90.4078 },
  { nameEn: "Mohammadpur", nameBn: "মোহাম্মদপুর", lat: 23.7593, lng: 90.3601 },
  { nameEn: "Motijheel & Paltan", nameBn: "মতিঝিল ও পল্টন", lat: 23.731, lng: 90.415 },
  { nameEn: "Banani", nameBn: "বনানী", lat: 23.793, lng: 90.404 },
  { nameEn: "Banasree & Rampura", nameBn: "বনশ্রী ও রামপুরা", lat: 23.763, lng: 90.428 },
  { nameEn: "Old Dhaka", nameBn: "পুরান ঢাকা", lat: 23.715, lng: 90.4 },
  { nameEn: "Farmgate & Tejgaon", nameBn: "ফার্মগেট ও তেজগাঁও", lat: 23.757, lng: 90.386 },
  { nameEn: "Bashundhara R/A", nameBn: "বসুন্ধরা আ/এ", lat: 23.816, lng: 90.432 },
  { nameEn: "Agrabad, Chattogram", nameBn: "আগ্রাবাদ, চট্টগ্রাম", lat: 22.327, lng: 91.812 },
  { nameEn: "GEC Circle, Chattogram", nameBn: "জিইসি মোড়, চট্টগ্রাম", lat: 22.3585, lng: 91.822 },
  { nameEn: "Zindabazar, Sylhet", nameBn: "জিন্দাবাজার, সিলেট", lat: 24.8949, lng: 91.8687 },
  { nameEn: "Shah Jalal Mazar, Sylhet", nameBn: "শাহজালাল মাজার, সিলেট", lat: 24.9015, lng: 91.8682 },
  { nameEn: "Rajshahi Zero Point", nameBn: "রাজশাহী জিরো পয়েন্ট", lat: 24.3636, lng: 88.6042 },
  { nameEn: "Khulna Dakbangla", nameBn: "খুলনা ডাকবাংলা", lat: 22.8125, lng: 89.5645 },
  { nameEn: "Barishal Sadar", nameBn: "বরিশাল সদর", lat: 22.701, lng: 90.37 },
  { nameEn: "Rangpur Dhap", nameBn: "রংপুর ধাপ", lat: 25.7538, lng: 89.2435 },
  { nameEn: "Mymensingh Boro Bazar", nameBn: "ময়মনসিংহ বড় বাজার", lat: 24.757, lng: 90.4075 },
  { nameEn: "Comilla Kandirpar", nameBn: "কুমিল্লা কান্দিরপাড়", lat: 23.4607, lng: 91.1809 },
  { nameEn: "Joydebpur, Gazipur", nameBn: "জয়দেবপুর, গাজীপুর", lat: 23.9915, lng: 90.4182 },
  { nameEn: "Shibbari, Gazipur", nameBn: "শিববাড়ি মোড়, গাজীপুর", lat: 23.9982, lng: 90.4085 },
  { nameEn: "Gazipur Chowrasta", nameBn: "গাজীপুর চৌরাস্তা", lat: 23.992, lng: 90.383 },
  { nameEn: "Tongi, Gazipur", nameBn: "টঙ্গী, গাজীপুর", lat: 23.896, lng: 90.404 },
  { nameEn: "Savar Bazar", nameBn: "সাভার বাজার", lat: 23.858, lng: 90.266 },
  { nameEn: "Chashara, Narayanganj", nameBn: "চাষাড়া, নারায়ণগঞ্জ", lat: 23.6238, lng: 90.499 },
];

// Helper to construct MosqueItem
function m(
  id: string,
  nameEn: string,
  nameBn: string,
  addressEn: string,
  addressBn: string,
  cityId: string,
  cityName: string,
  lat: number,
  lng: number,
  type: "national" | "historic" | "central" | "jami" | "local" = "jami",
  capacity = 2500,
  jumuahTime = "1:30 PM",
  women = false,
  parking = true
): MosqueItem {
  return {
    id,
    nameEn,
    nameBn,
    addressEn,
    addressBn,
    cityId,
    cityName,
    lat,
    lng,
    jumuahTime,
    capacity,
    facilities: {
      wudu: true,
      womenPrayer: women,
      parking,
      wheelchair: true,
      ac: true,
      jumuah: true,
    },
    verified: true,
    type,
  };
}

// 120+ Curated Verified Neighborhood Mosques Densely Spaced Across All Major Hubs
export const VERIFIED_MOSQUES: MosqueItem[] = [
  // ==========================================
  // DHAKA - CENTRAL, PALTAN, MOTIJHEEL, OLD DHAKA
  // ==========================================
  m("dhaka-baitul-mukarram", "Baitul Mukarram National Mosque", "বায়তুল মোকাররম জাতীয় মসজিদ", "Baitul Mukarram, Topkhana Road, Paltan, Dhaka 1000", "বায়তুল মোকাররম, তোপখানা রোড, পল্টন, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7297, 90.4128, "national", 40000, "1:30 PM", true, true),
  m("dhaka-kakrail-markaz", "Kakrail Markaz Jame Mosque", "কাকরাইল মারকাজ জামে মসজিদ", "Hare Road, Kakrail, Ramna, Dhaka 1000", "হেয়ার রোড, কাকরাইল, রমনা, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7389, 90.4072, "central", 15000, "1:30 PM", false, true),
  m("dhaka-star-mosque", "Tara Masjid (Star Mosque)", "তারা মসজিদ (মির্জা গোলাম পীর মসজিদ)", "Armanitola, Old Dhaka, Dhaka 1100", "আরমানিটোলা, পুরান ঢাকা, ঢাকা ১১০০", "dhaka", "Dhaka", 23.7142, 90.4024, "historic", 2500, "1:45 PM", false, false),
  m("dhaka-lalbagh-fort", "Lalbagh Fort Shahi Mosque", "লালবাগ কেল্লা শাহী মসজিদ", "Lalbagh Fort Complex, Lalbagh, Old Dhaka 1211", "লালবাগ কেল্লা কমপ্লেক্স, লালবাগ, পুরান ঢাকা ১২১১", "dhaka", "Dhaka", 23.7188, 90.3881, "historic", 3000, "1:30 PM", false, true),
  m("dhaka-chawkbazar-shahi", "Chawkbazar Shahi Jame Mosque", "চকবাজার শাহী জামে মসজিদ", "Chawkbazar, Old Dhaka 1211", "চকবাজার, পুরান ঢাকা ১২১১", "dhaka", "Dhaka", 23.7175, 90.3958, "historic", 3500, "1:30 PM", false, false),
  m("dhaka-du-central", "Dhaka University Central Mosque", "ঢাকা বিশ্ববিদ্যালয় কেন্দ্রীয় মসজিদ", "Dhaka University Campus, Nilkhet, Dhaka 1000", "ঢাকা বিশ্ববিদ্যালয় ক্যাম্পাস, নীলক্ষেত, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7338, 90.3952, "central", 5000, "1:30 PM", true, true),
  m("dhaka-highcourt-mazar", "High Court Mazar Jame Mosque", "হাইকোর্ট মাজার জামে মসজিদ", "Kazi Nazrul Islam Avenue, Ramna, Dhaka 1000", "কাজী নজরুল ইসলাম এভিনিউ, রমনা, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7312, 90.4035, "central", 8000, "1:30 PM", true, true),
  m("dhaka-dilkusha-central", "Dilkusha Central Jame Mosque", "দিলকুশা কেন্দ্রীয় জামে মসজিদ", "Dilkusha Commercial Area, Motijheel, Dhaka 1000", "দিলকুশা বাণিজ্যিক এলাকা, মতিঝিল, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7265, 90.4182, "jami", 4000, "1:30 PM", false, true),
  m("dhaka-bbank-colony", "Bangladesh Bank Colony Mosque", "বাংলাদেশ ব্যাংক কলোনি জামে মসজিদ", "Motijheel C/A, Dhaka 1000", "মতিঝিল বা/এ, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7282, 90.4195, "jami", 2500, "1:30 PM", false, true),
  m("dhaka-arambagh-jame", "Arambagh Central Jame Mosque", "আরামবাগ কেন্দ্রীয় জামে মসজিদ", "Arambagh, Motijheel, Dhaka 1000", "আরামবাগ, মতিঝিল, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7318, 90.4208, "jami", 2500, "1:45 PM", false, false),
  m("dhaka-segunbagicha-central", "Segunbagicha Central Jame Mosque", "সেগুনবাগিচা কেন্দ্রীয় জামে মসজিদ", "Segunbagicha Road, Ramna, Dhaka 1000", "সেগুনবাগিচা রোড, রমনা, ঢাকা ১০০০", "dhaka", "Dhaka", 23.7345, 90.4082, "jami", 2200, "1:30 PM", true, true),
  m("dhaka-wari-shahi", "Wari Shahi Jame Mosque", "ওয়ারী শাহী জামে মসজিদ", "Rankin Street, Wari, Dhaka 1203", "র‍্যাঙ্কিন স্ট্রিট, ওয়ারী, ঢাকা ১২০৩", "dhaka", "Dhaka", 23.7192, 90.419, "jami", 3000, "1:30 PM", false, true),

  // ==========================================
  // DHAKA - MIRPUR (1, 2, 6, 7, 10, 11, 12, 13, 14, SHEWRAPARA, KAZIPARA, PAIKPARA)
  // ==========================================
  m("dhaka-mirpur-10-central", "Mirpur 10 Central Jame Mosque", "মিরপুর ১০ কেন্দ্রীয় জামে মসজিদ", "Mirpur 10 Golchottor, Block-C, Mirpur, Dhaka 1216", "মিরপুর ১০ গোলচত্বর, ব্লক-সি, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.8072, 90.3686, "central", 6000, "1:30 PM", true, true),
  m("dhaka-mirpur-senpara-mamur", "Baitur Mamur Jame Masjid", "বায়তুর মামুর জামে মসজিদ", "Senpara Parbata, Mirpur 10, Dhaka 1216", "সেনপাড়া পর্বতা, মিরপুর ১০, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.8045, 90.369, "jami", 3000, "1:30 PM", true, true),
  m("dhaka-mirpur-fire-station", "Fire Station Jame Masjid", "ফায়ার সার্ভিস জামে মসজিদ", "Mirpur 10 Main Road, Mirpur, Dhaka 1216", "মিরপুর ১০ মেইন রোড, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.806, 90.367, "jami", 2000, "1:30 PM", false, true),
  m("dhaka-mirpur-2-cblock", "Mirpur 2 C-Block Jame Mosque", "মিরপুর ২ সি-ব্লক জামে মসজিদ", "Block C, Mirpur 2, Dhaka 1216", "ব্লক সি, মিরপুর ২, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.803, 90.361, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-mirpur-1-baitulfalah", "Baitul Falah Jame Mosque Mirpur 1", "বায়তুল ফালাহ জামে মসজিদ মিরপুর ১", "Mirpur 1 Roundabout, Mazar Road, Dhaka 1216", "মিরপুর ১ গোলচত্বর, মাজার রোড, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.795, 90.353, "central", 5000, "1:30 PM", true, true),
  m("dhaka-mirpur-1-shahali-mazar", "Hazrat Shah Ali Baghdadi (R) Dargah Mosque", "হযরত শাহ আলী বাগদাদী (রহ.) দরগাহ মসজিদ", "Mazar Road, Mirpur 1, Dhaka 1216", "মাজার রোড, মিরপুর ১, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.7985, 90.3495, "historic", 8000, "1:30 PM", true, true),
  m("dhaka-mirpur-6-bazar", "Mirpur 6 Bazar Central Jame Mosque", "মিরপুর ৬ বাজার কেন্দ্রীয় জামে মসজিদ", "Mirpur 6 Bazar, Section 6, Dhaka 1216", "মিরপুর ৬ বাজার, সেকশন ৬, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.811, 90.365, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-mirpur-7-jannat", "Baitul Jannat Jame Mosque", "বায়তুল জান্নাত জামে মসজিদ", "Road 3, Block C, Section 7, Mirpur, Dhaka 1216", "রোড ৩, ব্লক সি, সেকশন ৭, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.815, 90.358, "jami", 2500, "1:30 PM", false, true),
  m("dhaka-mirpur-11-eidgah", "Mirpur 11 Central Eidgah & Jame Mosque", "মিরপুর ১১ কেন্দ্রীয় ঈদগাহ ও জামে মসজিদ", "Block A, Section 11, Mirpur, Dhaka 1216", "ব্লক এ, সেকশন ১১, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.817, 90.364, "central", 5000, "1:30 PM", true, true),
  m("dhaka-mirpur-12-dblock", "Mirpur 12 D-Block Jame Mosque", "মিরপুর ১২ ডি-ব্লক জামে মসজিদ", "Block D, Section 12, Mirpur, Dhaka 1216", "ব্লক ডি, সেকশন ১২, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.824, 90.363, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-mirpur-13-dblock", "Mirpur 13 Block-D Jame Mosque", "মিরপুর ১৩ ব্লক-ডি জামে মসজিদ", "Block D, Section 13, Mirpur, Dhaka 1216", "ব্লক ডি, সেকশন ১৩, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.804, 90.377, "jami", 2500, "1:30 PM", false, true),
  m("dhaka-mirpur-14-police", "Mirpur 14 Police Lines Central Mosque", "মিরপুর ১৪ পুলিশ লাইনস কেন্দ্রীয় জামে মসজিদ", "Police Lines, Section 14, Mirpur, Dhaka 1206", "পুলিশ লাইনস, সেকশন ১৪, মিরপুর, ঢাকা ১২০৬", "dhaka", "Dhaka", 23.802, 90.385, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-shewrapara-central", "West Shewrapara Central Jame Mosque", "পশ্চিম শেওড়াপাড়া কেন্দ্রীয় জামে মসজিদ", "West Shewrapara, Mirpur, Dhaka 1216", "পশ্চিম শেওড়াপাড়া, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.791, 90.373, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-kazipara-central", "East Kazipara Central Jame Mosque", "পূর্ব কাজীপাড়া কেন্দ্রীয় জামে মসজিদ", "Begum Rokeya Sarani, Kazipara, Mirpur, Dhaka 1216", "বেগম রোকেয়া সরণি, কাজীপাড়া, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.797, 90.372, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-paikpara-colony", "Paikpara Govt Colony Central Jame Mosque", "পাইকপাড়া সরকারি কলোনি কেন্দ্রীয় জামে মসজিদ", "Govt Staff Quarter, Paikpara, Mirpur, Dhaka 1216", "সরকারি স্টাফ কোয়ার্টার, পাইকপাড়া, মিরপুর, ঢাকা ১২১৬", "dhaka", "Dhaka", 23.785, 90.362, "jami", 2800, "1:30 PM", true, true),
  m("dhaka-kalyanpur-central", "Kalyanpur Central Jame Mosque", "কল্যাণপুর কেন্দ্রীয় জামে মসজিদ", "Mirpur Road, Kalyanpur, Dhaka 1207", "মিরপুর রোড, কল্যাণপুর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.778, 90.362, "jami", 3500, "1:30 PM", true, true),

  // ==========================================
  // DHAKA - DHANMONDI, KALABAGAN, SOBHANBAGH, GREEN ROAD
  // ==========================================
  m("dhaka-dhanmondi-eidgah", "Dhanmondi Eidgah Jame Mosque", "ধানমন্ডি ঈদগাহ জামে মসজিদ", "Road 6/A, Dhanmondi R/A, Dhaka 1209", "রোড ৬/এ, ধানমন্ডি আ/এ, ঢাকা ১২০৯", "dhaka", "Dhaka", 23.7461, 90.3742, "central", 6000, "1:30 PM", true, true),
  m("dhaka-dhanmondi-taqwa", "Taqwa Jame Mosque Dhanmondi", "তাকওয়া জামে মসজিদ ধানমন্ডি", "Road 11/A, Dhanmondi Lake Park, Dhaka 1209", "রোড ১১/এ, ধানমন্ডি লেক পার্ক, ঢাকা ১২০৯", "dhaka", "Dhaka", 23.7485, 90.3712, "jami", 4500, "1:30 PM", true, true),
  m("dhaka-dhanmondi-27-aman", "Baitul Aman Jame Mosque Dhanmondi 27", "বায়তুল আমান জামে মসজিদ ধানমন্ডি ২৭", "Road 27 (Old), Dhanmondi, Dhaka 1209", "রোড ২৭ (পুরাতন), ধানমন্ডি, ঢাকা ১২০৯", "dhaka", "Dhaka", 23.753, 90.375, "jami", 3000, "1:30 PM", true, true),
  m("dhaka-dhanmondi-32-jame", "Dhanmondi Road 32 Jame Mosque", "ধানমন্ডি ৩২ নম্বর জামে মসজিদ", "Road 32, Dhanmondi, Dhaka 1209", "রোড ৩২, ধানমন্ডি, ঢাকা ১২০৯", "dhaka", "Dhaka", 23.751, 90.378, "jami", 2500, "1:30 PM", false, true),
  m("dhaka-sobhanbagh-jame", "Sobhanbagh Jame Mosque", "শোভনবাগ জামে মসজিদ", "Mirpur Road, Sobhanbagh, Dhaka 1207", "মিরপুর রোড, শোভনবাগ, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.754, 90.377, "jami", 3200, "1:30 PM", true, true),
  m("dhaka-kalabagan-1st-lane", "Kalabagan 1st Lane Jame Mosque", "কলাবাগান ১ম লেন জামে মসজিদ", "Kalabagan 1st Lane, Dhaka 1205", "কলাবাগান ১ম লেন, ঢাকা ১২০৫", "dhaka", "Dhaka", 23.749, 90.383, "jami", 2000, "1:30 PM", false, true),
  m("dhaka-green-road-central", "Green Road Central Jame Mosque", "গ্রিন রোড কেন্দ্রীয় জামে মসজিদ", "Green Road, Panthapath, Dhaka 1205", "গ্রিন রোড, পান্থপথ, ঢাকা ১২০৫", "dhaka", "Dhaka", 23.752, 90.3855, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-dhanmondi-2a-central", "Dhanmondi Road 2/A Central Mosque", "ধানমন্ডি রোড ২/এ কেন্দ্রীয় জামে মসজিদ", "Road 2/A, Dhanmondi, Dhaka 1209", "রোড ২/এ, ধানমন্ডি, ঢাকা ১২০৯", "dhaka", "Dhaka", 23.741, 90.381, "jami", 3000, "1:30 PM", true, true),

  // ==========================================
  // DHAKA - MOHAMMADPUR, ADABOR, SHYAMOLI
  // ==========================================
  m("dhaka-mohammadpur-townhall", "Mohammadpur Town Hall Baitul Falah Jame Mosque", "মোহাম্মদপুর টাউন হল বায়তুল ফালাহ জামে মসজিদ", "Town Hall, Mohammadpur, Dhaka 1207", "টাউন হল, মোহাম্মদপুর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.7593, 90.3601, "central", 5000, "1:30 PM", true, true),
  m("dhaka-mohammadpur-satgambuj", "Sat Gambuj Mosque (Historical)", "সাত গম্বুজ মসজিদ", "Katasur, Mohammadpur, Dhaka 1207", "কাটাসুর, মোহাম্মদপুর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.7562, 90.3541, "historic", 2500, "1:30 PM", false, true),
  m("dhaka-mohammadpur-tajmahal", "Taj Mahal Road Central Jame Mosque", "তাজমহল রোড কেন্দ্রীয় জামে মসজিদ", "Taj Mahal Road, Block C, Mohammadpur, Dhaka 1207", "তাজমহল রোড, ব্লক সি, মোহাম্মদপুর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.762, 90.362, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-mohammadpur-noorani", "Noorani Jame Mosque Ring Road", "নূরানী জামে মসজিদ রিং রোড", "Ring Road, Mohammadpur, Dhaka 1207", "রিং রোড, মোহাম্মদপুর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.765, 90.36, "jami", 3000, "1:30 PM", true, true),
  m("dhaka-mohammadpur-japangarden", "Japan Garden City Central Jame Mosque", "জাপান গার্ডেন সিটি কেন্দ্রীয় জামে মসজিদ", "Japan Garden City Complex, Mohammadpur, Dhaka 1207", "জাপান গার্ডেন সিটি কমপ্লেক্স, মোহাম্মদপুর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.768, 90.358, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-adabor-baitulaman", "Baitul Aman Jame Mosque Adabor 10", "বায়তুল আমান জামে মসজিদ আদাবর ১০", "Road 10, Adabor, Dhaka 1207", "রোড ১০, আদাবর, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.771, 90.356, "jami", 2500, "1:30 PM", false, true),
  m("dhaka-shyamoli-shahi", "Shyamoli Shahi Jame Mosque", "শ্যামলী শাহী জামে মসজিদ", "Mirpur Road, Shyamoli, Dhaka 1207", "মিরপুর রোড, শ্যামলী, ঢাকা ১২০৭", "dhaka", "Dhaka", 23.773, 90.367, "jami", 4000, "1:30 PM", true, true),

  // ==========================================
  // DHAKA - UTTARA (SECTORS 1 TO 14)
  // ==========================================
  m("dhaka-uttara-sec7-central", "Uttara Sector 7 Central Mosque & Markaz", "উত্তরা সেক্টর ৭ কেন্দ্রীয় জামে মসজিদ ও মারকাজ", "Sector 7, Uttara Model Town, Dhaka 1230", "সেক্টর ৭, উত্তরা মডেল টাউন, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.868, 90.398, "central", 7000, "1:30 PM", true, true),
  m("dhaka-uttara-sec3-eidgah", "Uttara Sector 3 Central Mosque & Friends Club", "উত্তরা সেক্টর ৩ কেন্দ্রীয় জামে মসজিদ", "Rabindra Sarani, Sector 3, Uttara, Dhaka 1230", "রবীন্দ্র সরণি, সেক্টর ৩, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.864, 90.395, "jami", 4500, "1:30 PM", true, true),
  m("dhaka-uttara-sec1-jashim", "Uttara Sector 1 Central Jame Mosque", "উত্তরা সেক্টর ১ কেন্দ্রীয় জামে মসজিদ", "Jashimuddin Avenue, Sector 1, Uttara, Dhaka 1230", "জসীমউদ্দীন এভিনিউ, সেক্টর ১, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.858, 90.401, "jami", 3000, "1:30 PM", true, true),
  m("dhaka-uttara-sec4-central", "Uttara Sector 4 Central Jame Mosque", "উত্তরা সেক্টর ৪ কেন্দ্রীয় জামে মসজিদ", "Road 7, Sector 4, Uttara, Dhaka 1230", "রোড ৭, সেক্টর ৪, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.862, 90.404, "jami", 3200, "1:30 PM", true, true),
  m("dhaka-uttara-sec6-central", "Uttara Sector 6 Central Jame Mosque", "উত্তরা সেক্টর ৬ কেন্দ্রীয় জামে মসজিদ", "Sector 6, Uttara, Dhaka 1230", "সেক্টর ৬, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.869, 90.407, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-uttara-sec11-gareeb", "Uttara Sector 11 Gareeb-e-Newaz Central Mosque", "উত্তরা সেক্টর ১১ গরীব-এ-নেওয়াজ কেন্দ্রীয় জামে মসজিদ", "Gareeb-e-Newaz Avenue, Sector 11, Uttara, Dhaka 1230", "গরীব-এ-নেওয়াজ এভিনিউ, সেক্টর ১১, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.878, 90.385, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-uttara-sec12-sonargaon", "Uttara Sector 12 Sonargaon Janapath Mosque", "উত্তরা সেক্টর ১২ সোনারগাঁও জনপথ জামে মসজিদ", "Sonargaon Janapath, Sector 12, Uttara, Dhaka 1230", "সোনারগাঁও জনপথ, সেক্টর ১২, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.881, 90.38, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-uttara-sec13-central", "Uttara Sector 13 Central Jame Mosque", "উত্তরা সেক্টর ১৩ কেন্দ্রীয় জামে মসজিদ", "Gareeb-e-Newaz Avenue, Sector 13, Uttara, Dhaka 1230", "গরীব-এ-নেওয়াজ এভিনিউ, সেক্টর ১৩, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.875, 90.388, "jami", 3800, "1:30 PM", true, true),
  m("dhaka-uttara-sec14-lake", "Uttara Sector 14 Central Lake Jame Mosque", "উত্তরা সেক্টর ১৪ লেক কেন্দ্রীয় জামে মসজিদ", "Sector 14, Uttara, Dhaka 1230", "সেক্টর ১৪, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.884, 90.384, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-uttara-sec10-central", "Uttara Sector 10 Central Jame Mosque", "উত্তরা সেক্টর ১০ কেন্দ্রীয় জামে মসজিদ", "Road 13, Sector 10, Uttara, Dhaka 1230", "রোড ১৩, সেক্টর ১০, উত্তরা, ঢাকা ১২৩০", "dhaka", "Dhaka", 23.882, 90.392, "jami", 3200, "1:30 PM", true, true),

  // ==========================================
  // DHAKA - GULSHAN, BANANI, BARIDHARA, BASHUNDHARA
  // ==========================================
  m("dhaka-gulshan-society", "Gulshan Society Jame Mosque", "গুলশান সোসাইটি জামে মসজিদ", "Road 63, Gulshan 2, Dhaka 1212", "রোড ৬৩, গুলশান ২, ঢাকা ১২১২", "dhaka", "Dhaka", 23.7925, 90.415, "central", 5000, "1:30 PM", true, true),
  m("dhaka-gulshan-1-central", "Gulshan 1 D-Block Central Mosque", "গুলশান ১ ডি-ব্লক কেন্দ্রীয় জামে মসজিদ", "Gulshan Avenue, Gulshan 1, Dhaka 1212", "গুলশান এভিনিউ, গুলশান ১, ঢাকা ১২১২", "dhaka", "Dhaka", 23.779, 90.418, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-banani-central", "Banani Central Jame Mosque", "বনানী কেন্দ্রীয় জামে মসজিদ", "Road 11, Block D, Banani, Dhaka 1213", "রোড ১১, ব্লক ডি, বনানী, ঢাকা ১২১৩", "dhaka", "Dhaka", 23.793, 90.404, "central", 4500, "1:30 PM", true, true),
  m("dhaka-banani-dohs", "Banani DOHS Central Jame Mosque", "বনানী ডিওএইচএস কেন্দ্রীয় জামে মসজিদ", "Road 4, Banani DOHS, Dhaka 1206", "রোড ৪, বনানী ডিওএইচএস, ঢাকা ১২০৬", "dhaka", "Dhaka", 23.797, 90.399, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-baridhara-baitunnoor", "Baridhara Baitun Noor Jame Mosque", "বারিধারা বায়তুন নূর জামে মসজিদ", "Park Road, Baridhara Diplomatic Zone, Dhaka 1212", "পার্ক রোড, বারিধারা ডিপ্লোম্যাটিক জোন, ঢাকা ১২১২", "dhaka", "Dhaka", 23.8012, 90.4224, "jami", 3000, "1:30 PM", true, true),
  m("dhaka-baridhara-dohs", "Baridhara DOHS Central Jame Mosque", "বারিধারা ডিওএইচএস কেন্দ্রীয় জামে মসজিদ", "Eastern Avenue, Baridhara DOHS, Dhaka 1206", "ইস্টার্ন এভিনিউ, বারিধারা ডিওএইচএস, ঢাকা ১২০৬", "dhaka", "Dhaka", 23.811, 90.415, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-bashundhara-cblock", "Bashundhara Central Mosque (Faqihul Millat)", "বসুন্ধরা কেন্দ্রীয় জামে মসজিদ (ফকীহুল মিল্লাত)", "Block C, Bashundhara R/A, Dhaka 1229", "ব্লক সি, বসুন্ধরা আ/এ, ঢাকা ১২২৯", "dhaka", "Dhaka", 23.816, 90.432, "central", 6000, "1:30 PM", true, true),
  m("dhaka-bashundhara-dblock", "Bashundhara Block D Jame Mosque", "বসুন্ধরা ডি ব্লক জামে মসজিদ", "Road 6, Block D, Bashundhara R/A, Dhaka 1229", "রোড ৬, ব্লক ডি, বসুন্ধরা আ/এ, ঢাকা ১২২৯", "dhaka", "Dhaka", 23.819, 90.437, "jami", 3000, "1:30 PM", true, true),
  m("dhaka-bashundhara-fblock", "Baitul Atiq Central Mosque Bashundhara F-Block", "বায়তুল আতিক কেন্দ্রীয় জামে মসজিদ বসুন্ধরা এফ ব্লক", "Block F, Bashundhara R/A, Dhaka 1229", "ব্লক এফ, বসুন্ধরা আ/এ, ঢাকা ১২২৯", "dhaka", "Dhaka", 23.824, 90.442, "jami", 3500, "1:30 PM", true, true),

  // ==========================================
  // DHAKA - TEJGAON, FARMGATE, MOHAKHALI, NAKHALPARA
  // ==========================================
  m("dhaka-farmgate-khamarbari", "Farmgate Khamarbari Jame Mosque", "ফার্মগেট খামারবাড়ি জামে মসজিদ", "Khamarbari, Farmgate, Dhaka 1215", "খামারবাড়ি, ফার্মগেট, ঢাকা ১২১৫", "dhaka", "Dhaka", 23.757, 90.386, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-tejgaon-industrial", "Tejgaon Industrial Area Central Mosque", "তেজগাঁও শিল্প এলাকা কেন্দ্রীয় জামে মসজিদ", "Shaheed Tajuddin Ahmed Avenue, Tejgaon, Dhaka 1208", "শহীদ তাজউদ্দীন আহমদ এভিনিউ, তেজগাঁও, ঢাকা ১২০৮", "dhaka", "Dhaka", 23.766, 90.398, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-nakhalpara-shahi", "Nakhalpara Shahi Jame Mosque", "নাখালপাড়া শাহী জামে মসজিদ", "West Nakhalpara, Tejgaon, Dhaka 1215", "পশ্চিম নাখালপাড়া, তেজগাঁও, ঢাকা ১২১৫", "dhaka", "Dhaka", 23.769, 90.392, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-mohakhali-wireless", "Mohakhali Wireless Gate Jame Mosque", "মহাখালী ওয়্যারলেস গেট জামে মসজিদ", "Bir Uttam AK Khandakar Road, Mohakhali, Dhaka 1212", "বীর উত্তম এ কে খন্দকার সড়ক, মহাখালী, ঢাকা ১২১২", "dhaka", "Dhaka", 23.777, 90.403, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-mohakhali-dohs", "Mohakhali DOHS Central Mosque", "মহাখালী ডিওএইচএস কেন্দ্রীয় জামে মসজিদ", "Road 20, Mohakhali DOHS, Dhaka 1206", "রোড ২০, মহাখালী ডিওএইচএস, ঢাকা ১২০৬", "dhaka", "Dhaka", 23.782, 90.395, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-icddrb-mohakhali", "ICDDR,B Central Jame Mosque", "আইসিডিডিআর,বি কেন্দ্রীয় জামে মসজিদ", "Shaheed Tajuddin Ahmed Sarani, Mohakhali, Dhaka 1212", "শহীদ তাজউদ্দীন আহমদ সরণি, মহাখালী, ঢাকা ১২১২", "dhaka", "Dhaka", 23.779, 90.407, "jami", 2500, "1:30 PM", false, true),
  m("dhaka-karwanbazar-ambershah", "Amber Shah Shahi Jame Mosque", "অম্বর শাহ শাহী জামে মসজিদ", "Karwan Bazar, Dhaka 1215", "কাওরান বাজার, ঢাকা ১২১৫", "dhaka", "Dhaka", 23.751, 90.392, "historic", 4000, "1:30 PM", true, true),

  // ==========================================
  // DHAKA - BADDA, RAMPURA, BANASREE, KHILGAON, MALIBAGH
  // ==========================================
  m("dhaka-badda-linkroad-mamur", "Baitul Ma'mur Jame Mosque Badda Link Road", "বায়তুল মামুর জামে মসজিদ বাড্ডা লিংক রোড", "Badda Link Road, Middle Badda, Dhaka 1212", "বাড্ডা লিংক রোড, মধ্য বাড্ডা, ঢাকা ১২১২", "dhaka", "Dhaka", 23.782, 90.425, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-merul-badda-central", "Merul Badda Central Jame Mosque", "মেরুল বাড্ডা কেন্দ্রীয় জামে মসজিদ", "DIT Road, Merul Badda, Dhaka 1212", "ডিআইটি রোড, মেরুল বাড্ডা, ঢাকা ১২১২", "dhaka", "Dhaka", 23.769, 90.423, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-rampura-dit-central", "Rampura DIT Road Central Jame Mosque", "রামপুরা ডিআইটি রোড কেন্দ্রীয় জামে মসজিদ", "DIT Road, East Rampura, Dhaka 1219", "ডিআইটি রোড, পূর্ব রামপুরা, ঢাকা ১২১৯", "dhaka", "Dhaka", 23.761, 90.422, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-banasree-cblock", "Banasree Block C Central Jame Mosque", "বনশ্রী সি ব্লক কেন্দ্রীয় জামে মসজিদ", "Main Road, Block C, Banasree, Rampura, Dhaka 1219", "মেইন রোড, ব্লক সি, বনশ্রী, রামপুরা, ঢাকা ১২১৯", "dhaka", "Dhaka", 23.763, 90.428, "central", 5000, "1:30 PM", true, true),
  m("dhaka-banasree-eblock-alfarooq", "Al-Farooq Jame Mosque Banasree Block E", "আল-ফারুক জামে মসজিদ বনশ্রী ব্লক ই", "Block E, Banasree, Rampura, Dhaka 1219", "ব্লক ই, বনশ্রী, রামপুরা, ঢাকা ১২১৯", "dhaka", "Dhaka", 23.76, 90.435, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-khilgaon-taltola-shahi", "Khilgaon Taltola Shahi Jame Mosque", "খিলগাঁও তালতলা শাহী জামে মসজিদ", "Taltola Market, Khilgaon, Dhaka 1219", "তালতলা মার্কেট, খিলগাঁও, ঢাকা ১২১৯", "dhaka", "Dhaka", 23.752, 90.422, "jami", 4000, "1:30 PM", true, true),
  m("dhaka-khilgaon-cblock", "Khilgaon Block C Central Mosque", "খিলগাঁও ব্লক সি কেন্দ্রীয় জামে মসজিদ", "Block C, Khilgaon, Dhaka 1219", "ব্লক সি, খিলগাঁও, ঢাকা ১২১৯", "dhaka", "Dhaka", 23.748, 90.425, "jami", 2800, "1:30 PM", false, true),
  m("dhaka-malibagh-shahi", "Malibagh Shahi Jame Mosque", "মালিবাগ শাহী জামে মসজিদ", "Malibagh Chowrasta, Dhaka 1217", "মালিবাগ চৌরাস্তা, ঢাকা ১২১৭", "dhaka", "Dhaka", 23.747, 90.413, "jami", 3500, "1:30 PM", true, true),
  m("dhaka-shantinagar-central", "Shantinagar Bazar Jame Mosque", "শান্তিনগর বাজার জামে মসজিদ", "Shantinagar Main Road, Dhaka 1217", "শান্তিনগর মেইন রোড, ঢাকা ১২১৭", "dhaka", "Dhaka", 23.741, 90.414, "jami", 3000, "1:30 PM", false, true),
  m("dhaka-moghbazar-wireless", "Moghbazar Wireless Gate Jame Mosque", "মগবাজার ওয়্যারলেস গেট জামে মসজিদ", "Wireless Railgate, Moghbazar, Dhaka 1217", "ওয়্যারলেস রেলগেট, মগবাজার, ঢাকা ১২১৭", "dhaka", "Dhaka", 23.748, 90.407, "jami", 3000, "1:30 PM", true, true),

  // ==========================================
  // CHATTOGRAM (CENTRAL, GEC, AGARBAD, ANDERKILLA, NASIRABAD, HALISHAHAR)
  // ==========================================
  m("ctg-anderkilla-shahi", "Anderkilla Shahi Jame Mosque", "আন্দরকিল্লা শাহী জামে মসজিদ", "Anderkilla, Kotwali, Chattogram 4000", "আন্দরকিল্লা, কোতোয়ালী, চট্টগ্রাম ৪০০০", "chittagong", "Chattogram", 22.3364, 91.8385, "historic", 12000, "1:45 PM", true, true),
  m("ctg-jamiatul-falah", "Jamiatul Falah National Mosque", "জমিয়াতুল ফালাহ জাতীয় মসজিদ", "Dampara, WASA Circle, Chattogram 4000", "দামপাড়া, ওয়াসা মোড়, চট্টগ্রাম ৪০০০", "chittagong", "Chattogram", 22.3551, 91.8219, "national", 10000, "1:30 PM", true, true),
  m("ctg-gec-circle-jame", "GEC Circle Central Jame Mosque", "জিইসি মোড় কেন্দ্রীয় জামে মসজিদ", "CDA Avenue, GEC Circle, Chattogram 4000", "সিডিএ এভিনিউ, জিইসি মোড়, চট্টগ্রাম ৪০০০", "chittagong", "Chattogram", 22.3585, 91.822, "central", 5000, "1:30 PM", true, true),
  m("ctg-agrabad-commercial", "Agrabad Commercial Area Central Mosque", "আগ্রাবাদ বাণিজ্যিক এলাকা কেন্দ্রীয় মসজিদ", "Agrabad C/A, Chattogram 4100", "আগ্রাবাদ বা/এ, চট্টগ্রাম ৪১০০", "chittagong", "Chattogram", 22.327, 91.812, "central", 6000, "1:30 PM", true, true),
  m("ctg-chandanpura-taj", "Chandanpura Mosque (Taj Masjid)", "চন্দনপুরা মসজিদ (তাজ মসজিদ)", "Sirajuddaula Road, Chandanpura, Chattogram 4000", "সিরাজউদ্দৌলা রোড, চন্দনপুরা, চট্টগ্রাম ৪০০০", "chittagong", "Chattogram", 22.3489, 91.8398, "historic", 3000, "1:45 PM", false, false),
  m("ctg-chawkbazar-shahi", "Chawkbazar Shahi Jame Mosque", "চকবাজার শাহী জামে মসজিদ", "Chawkbazar Circle, Chattogram 4203", "চকবাজার মোড়, চট্টগ্রাম ৪২০৩", "chittagong", "Chattogram", 22.358, 91.841, "jami", 4000, "1:30 PM", true, true),
  m("ctg-nasirabad-housing", "Nasirabad Housing Society Jame Mosque", "নাসিরাবাদ হাউজিং সোসাইটি জামে মসজিদ", "Road 2, Nasirabad, Chattogram 4000", "রোড ২, নাসিরাবাদ, চট্টগ্রাম ৪০০০", "chittagong", "Chattogram", 22.368, 91.825, "jami", 3500, "1:30 PM", true, true),
  m("ctg-halishahar-kblock", "Halishahar K-Block Central Jame Mosque", "হালিশহর কে-ব্লক কেন্দ্রীয় জামে মসজিদ", "K-Block, Halishahar H/E, Chattogram 4216", "কে-ব্লক, হালিশহর হাউজিং এস্টেট, চট্টগ্রাম ৪২১৬", "chittagong", "Chattogram", 22.339, 91.785, "jami", 3500, "1:30 PM", true, true),

  // ==========================================
  // SYLHET (SHAH JALAL, SHAHI EIDGAH, ZINDABAZAR, AMBERKHANA)
  // ==========================================
  m("sylhet-shah-jalal", "Hazrat Shah Jalal (R) Dargah Mosque", "হযরত শাহজালাল (রহ.) দরগাহ মসজিদ", "Dargah Mahalla, Amberkhana, Sylhet 3100", "দরগাহ মহল্লা, আম্বরখানা, সিলেট ৩১০০", "sylhet", "Sylhet", 24.9015, 91.8682, "historic", 8000, "1:30 PM", true, true),
  m("sylhet-shahi-eidgah", "Sylhet Shahi Eidgah Jame Mosque", "সিলেট শাহী ঈদগাহ জামে মসজিদ", "Shahi Eidgah Road, Sylhet 3100", "শাহী ঈদগাহ রোড, সিলেট ৩১০০", "sylhet", "Sylhet", 24.9067, 91.8805, "historic", 6000, "1:30 PM", true, true),
  m("sylhet-zindabazar-kudrat", "Kudrat Ullah Jame Mosque Zindabazar", "কুদরত উল্লাহ জামে মসজিদ জিন্দাবাজার", "Central Zindabazar, Sylhet 3100", "সেন্ট্রাল জিন্দাবাজার, সিলেট ৩১০০", "sylhet", "Sylhet", 24.8949, 91.8687, "central", 5000, "1:30 PM", true, true),
  m("sylhet-amberkhana-central", "Amberkhana Central Jame Mosque", "আম্বরখানা কেন্দ্রীয় জামে মসজিদ", "Airport Road, Amberkhana, Sylhet 3100", "এয়ারপোর্ট রোড, আম্বরখানা, সিলেট ৩১০০", "sylhet", "Sylhet", 24.904, 91.87, "jami", 4000, "1:30 PM", true, true),
  m("sylhet-shah-paran", "Hazrat Shah Paran (R) Mazar Mosque", "হযরত শাহ পরাণ (রহ.) মাজার মসজিদ", "Khadimnagar, Sylhet-Tamabil Highway, Sylhet 3103", "খাদিমনগর, সিলেট-তামাবিল হাইওয়ে, সিলেট ৩১০৩", "sylhet", "Sylhet", 24.9095, 91.9328, "historic", 7000, "1:30 PM", true, true),
  m("sylhet-bandarbazar-court", "Sylhet Court Jame Mosque Bandarbazar", "সিলেট কোর্ট জামে মসজিদ বন্দরবাজার", "Court Point, Bandarbazar, Sylhet 3100", "কোর্ট পয়েন্ট, বন্দরবাজার, সিলেট ৩১০০", "sylhet", "Sylhet", 24.889, 91.871, "jami", 4500, "1:30 PM", true, true),
  m("sylhet-upashahar-central", "Shahjalal Upashahar Central Jame Mosque", "শাহজালাল উপশহর কেন্দ্রীয় জামে মসজিদ", "Block D, Upashahar, Sylhet 3100", "ব্লক ডি, উপশহর, সিলেট ৩১০০", "sylhet", "Sylhet", 24.887, 91.884, "jami", 3500, "1:30 PM", true, true),

  // ==========================================
  // RAJSHAHI, KHULNA, BARISHAL, RANGPUR, MYMENSINGH, COMILLA, NARAYANGANJ, GAZIPUR
  // ==========================================
  m("rajshahi-saheb-bazar", "Saheb Bazar Boro Jame Mosque", "সাহেব বাজার বড় জামে মসজিদ", "Saheb Bazar Zero Point, Rajshahi 6000", "সাহেব বাজার জিরো পয়েন্ট, রাজশাহী ৬০০০", "rajshahi", "Rajshahi", 24.3636, 88.6042, "central", 6000, "1:30 PM", true, true),
  m("rajshahi-university-central", "Rajshahi University Central Mosque", "রাজশাহী বিশ্ববিদ্যালয় কেন্দ্রীয় জামে মসজিদ", "RU Campus, Motihar, Rajshahi 6205", "রাবি ক্যাম্পাস, মতিহার, রাজশাহী ৬২০৫", "rajshahi", "Rajshahi", 24.3705, 88.6368, "central", 5000, "1:30 PM", true, true),
  m("khulna-town-jami", "Khulna Town Jami Mosque", "খুলনা টাউন জামে মসজিদ", "KDA Avenue, Dakbangla, Khulna 9100", "কেডিএ এভিনিউ, ডাকবাংলা, খুলনা ৯১০০", "khulna", "Khulna", 22.8125, 89.5645, "central", 6000, "1:30 PM", true, true),
  m("khulna-khalishpur-central", "Khalishpur Central Jame Mosque", "খালিশপুর কেন্দ্রীয় জামে মসজিদ", "Khalishpur Housing Estate, Khulna 9000", "খালিশপুর হাউজিং এস্টেট, খুলনা ৯০০০", "khulna", "Khulna", 22.848, 89.539, "jami", 4000, "1:30 PM", true, true),
  m("barishal-guthiya", "Baitul Aman Jame Mosque (Guthiya Mosque)", "বায়তুল আমান জামে মসজিদ (গুঠিয়া মসজিদ)", "Guthiya, Wazirpur, Barishal 8213", "গুঠিয়া, উজিরপুর, বরিশাল ৮২১৩", "barishal", "Barishal", 22.7938, 90.2789, "historic", 20000, "1:30 PM", true, true),
  m("barishal-sadar-road", "Barishal Town Boro Jame Mosque", "বরিশাল টাউন বড় জামে মসজিদ", "Sadar Road, Barishal 8200", "সদর রোড, বরিশাল ৮২০০", "barishal", "Barishal", 22.701, 90.37, "central", 5000, "1:30 PM", true, true),
  m("rangpur-dhap-central", "Keramatia Jame Mosque Rangpur", "কেরামতিয়া জামে মসজিদ রংপুর", "Dhap, Central Jail Road, Rangpur 5400", "ধাপ, সেন্ট্রাল জেল রোড, রংপুর ৫৪০০", "rangpur", "Rangpur", 25.7538, 89.2435, "historic", 5000, "1:30 PM", true, true),
  m("mymensingh-boro-masjid", "Mymensingh Boro Jame Mosque", "ময়মনসিংহ বড় জামে মসজিদ", "Choto Bazar, Mymensingh 2200", "ছোট বাজার, ময়মনসিংহ ২২০০", "mymensingh", "Mymensingh", 24.757, 90.4075, "central", 6000, "1:30 PM", true, true),
  m("comilla-kandirpar-central", "Comilla Town Central Jame Mosque", "কুমিল্লা টাউন কেন্দ্রীয় জামে মসজিদ", "Kandirpar Roundabout, Comilla 3500", "কান্দিরপাড় গোলচত্বর, কুমিল্লা ৩৫০০", "comilla", "Comilla", 23.4607, 91.1809, "central", 5000, "1:30 PM", true, true),
  m("narayanganj-chashara-nur", "Chashara Nur Jame Mosque", "চাষাড়া নূর জামে মসজিদ", "Chashara Golchottor, Narayanganj 1400", "চাষাড়া গোলচত্বর, নারায়ণগঞ্জ ১৪০০", "narayanganj", "Narayanganj", 23.6238, 90.499, "central", 5000, "1:30 PM", true, true),
  // --- GAZIPUR (JOYDEBPUR, DEORA, SHIBBARI, CHANDANA, TONGI, BOARD BAZAR) ---
  m("gazipur-deora-baitussalam", "Baitus Salam Jame Masjid, Deora", "বায়তুস সালাম জামে মসজিদ, দেওড়া", "Deora-Joydebpur Road, Joydebpur, Gazipur 1701", "দেওড়া-জয়দেবপুর রোড, জয়দেবপুর, গাজীপুর ১৭০১", "gazipur", "Gazipur", 23.9912, 90.4188, "jami", 2500, "1:30 PM", false, true),
  m("gazipur-chhoto-deora", "Chhoto Deora Central Jame Masjid", "ছোট দেওড়া কেন্দ্রীয় জামে মসজিদ", "Chhoto Deora Road, Joydebpur, Gazipur 1701", "ছোট দেওড়া রোড, জয়দেবপুর, গাজীপুর ১৭০১", "gazipur", "Gazipur", 23.9925, 90.4195, "jami", 3000, "1:30 PM", true, true),
  m("gazipur-boro-deora", "Boro Deora Baitul Aman Jame Masjid", "বড় দেওড়া বায়তুল আমান জামে মসজিদ", "Boro Deora, Joydebpur, Gazipur 1701", "বড় দেওড়া, জয়দেবপুর, গাজীপুর ১৭০১", "gazipur", "Gazipur", 23.9895, 90.4215, "jami", 2800, "1:30 PM", false, true),
  m("gazipur-joydebpur-station", "Joydebpur Railway Station Jame Masjid", "জয়দেবপুর রেলওয়ে স্টেশন জামে মসজিদ", "Station Road, Joydebpur, Gazipur 1700", "স্টেশন রোড, জয়দেবপুর, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.9935, 90.4125, "jami", 3500, "1:30 PM", true, true),
  m("gazipur-joydebpur-bazar", "Joydebpur Bazar Central Jame Masjid", "জয়দেবপুর বাজার কেন্দ্রীয় জামে মসজিদ", "Main Bazar Road, Joydebpur, Gazipur 1700", "মেইন বাজার রোড, জয়দেবপুর, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.9955, 90.4225, "central", 6000, "1:30 PM", true, true),
  m("gazipur-joydebpur-rajbari", "Joydebpur Rajbari Shahi Jame Masjid", "জয়দেবপুর রাজবাড়ি শাহী জামে মসজিদ", "Rajbari Complex, Joydebpur, Gazipur 1700", "রাজবাড়ি কমপ্লেক্স, জয়দেবপুর, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.9975, 90.4238, "historic", 4000, "1:30 PM", true, true),
  m("gazipur-dc-office", "Gazipur DC Office & Collectorate Mosque", "গাজীপুর জেলা প্রশাসক কার্যালয় জামে মসজিদ", "Collectorate Road, Gazipur Sadar 1700", "কালেক্টরেট রোড, গাজীপুর সদর ১৭০০", "gazipur", "Gazipur", 23.9985, 90.4245, "central", 4500, "1:30 PM", true, true),
  m("gazipur-police-lines", "Gazipur Police Lines Central Mosque", "গাজীপুর পুলিশ লাইনস কেন্দ্রীয় জামে মসজিদ", "Police Lines, Joydebpur, Gazipur 1700", "পুলিশ লাইনস, জয়দেবপুর, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.986, 90.409, "jami", 4000, "1:30 PM", true, true),
  m("gazipur-shibbari-mor", "Shibbari Mor Central Jame Masjid", "শিববাড়ি মোড় কেন্দ্রীয় জামে মসজিদ", "Shibbari Mor, Joydebpur Road, Gazipur 1700", "শিববাড়ি মোড়, জয়দেবপুর রোড, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.9982, 90.4085, "central", 5000, "1:30 PM", true, true),
  m("gazipur-shimultoly", "Shimultoly Central Jame Masjid", "শিমুলতলী কেন্দ্রীয় জামে মসজিদ", "Shahid Zaman Road - Shimultoly Road, Gazipur 1700", "শহীদ জামান রোড - শিমুলতলী রোড, গাজীপুর ১৭০০", "gazipur", "Gazipur", 24.004, 90.422, "jami", 3500, "1:30 PM", true, true),
  m("gazipur-badre-alam-college", "Bhawal Badre Alam Govt College Mosque", "ভাওয়াল বদরে আলম সরকারি কলেজ জামে মসজিদ", "College Road, Chandana, Gazipur 1700", "কলেজ রোড, চান্দনা, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.995, 90.392, "jami", 3500, "1:30 PM", true, true),
  m("gazipur-chowrasta-central", "Chandana Chowrasta Central Jame Mosque", "চান্দনা চৌরাস্তা কেন্দ্রীয় জামে মসজিদ", "Joydebpur Chowrasta, Gazipur 1700", "জয়দেবপুর চৌরাস্তা, গাজীপুর ১৭০০", "gazipur", "Gazipur", 23.992, 90.383, "central", 6000, "1:30 PM", true, true),
  m("gazipur-board-bazar", "Board Bazar Central Jame Mosque", "বোর্ড বাজার কেন্দ্রীয় জামে মসজিদ", "Dhaka-Mymensingh Highway, Board Bazar, Gazipur 1704", "ঢাকা-ময়মনসিংহ হাইওয়ে, বোর্ড বাজার, গাজীপুর ১৭০৪", "gazipur", "Gazipur", 23.955, 90.392, "central", 5000, "1:30 PM", true, true),
  m("gazipur-tongi-station", "Tongi Station Road Central Mosque", "টঙ্গী স্টেশন রোড কেন্দ্রীয় জামে মসজিদ", "Station Road, Tongi, Gazipur 1710", "স্টেশন রোড, টঙ্গী, গাজীপুর ১৭১০", "gazipur", "Gazipur", 23.896, 90.404, "jami", 4500, "1:30 PM", true, true),
  m("gazipur-cherag-ali", "Cherag Ali Market Jame Mosque", "চেরাগ আলী মার্কেট জামে মসজিদ", "Cherag Ali, Tongi, Gazipur 1711", "চেরাগ আলী, টঙ্গী, গাজীপুর ১৭১১", "gazipur", "Gazipur", 23.912, 90.402, "jami", 4000, "1:30 PM", true, true),
  m("savar-bazar-central", "Savar Bazar Central Jame Mosque", "সাভার বাজার কেন্দ্রীয় জামে মসজিদ", "Savar Bazar Road, Savar, Dhaka 1340", "সাভার বাজার রোড, সাভার, ঢাকা ১৩৪০", "dhaka", "Savar", 23.858, 90.266, "central", 5000, "1:30 PM", true, true),
  m("savar-hemayetpur-central", "Hemayetpur Central Jame Mosque", "হেমায়েতপুর কেন্দ্রীয় জামে মসজিদ", "Hemayetpur Bus Stand, Savar 1340", "হেমায়েতপুর বাস স্ট্যান্ড, সাভার ১৩৪০", "dhaka", "Savar", 23.799, 90.268, "jami", 3500, "1:30 PM", true, true),

  // ==========================================
  // ISLAMIC WORLD HISTORIC LANDMARKS
  // ==========================================
  m("makkah-al-haram", "Masjid al-Haram (The Sacred Mosque)", "মসজিদুল হারাম (কাবা শরিফ)", "King Abdul Aziz Road, Makkah 24231, Saudi Arabia", "বাদশাহ আবদুল আজিজ রোড, মক্কা ২৪২৩১, সৌদি আরব", "makkah", "Makkah", 21.4225, 39.8262, "national", 2500000, "12:45 PM", true, true),
  m("madinah-al-nabawi", "Al-Masjid an-Nabawi (The Prophet's Mosque)", "মসজিদে নববী (সা.)", "Al Haram, Madinah 42311, Saudi Arabia", "আল হারাম, মদিনা ৪২৩১১, সৌদি আরব", "madinah", "Madinah", 24.4672, 39.6108, "national", 1000000, "12:40 PM", true, true),
  m("jerusalem-al-aqsa", "Al-Aqsa Mosque Complex", "বায়তুল মুকাদ্দাস (মসজিদুল আকসা)", "Old City, Jerusalem 9114001, Palestine", "পুরান শহর, জেরুজালেম ৯১১৪০০১, ফিলিস্তিন", "jerusalem", "Jerusalem", 31.7761, 35.2358, "historic", 50000, "1:00 PM", true, true),
  m("istanbul-blue-mosque", "Sultan Ahmed Mosque (Blue Mosque)", "সুলতান আহমেদ মসজিদ (ব্লু মস্ক)", "Sultan Ahmet, Fatih, Istanbul 34122, Turkey", "সুলতান আহমেদ, ফাতিহ, ইস্তাম্বুল ৩৪১২২, তুরস্ক", "istanbul", "Istanbul", 41.0054, 28.9768, "historic", 10000, "1:15 PM", true, true),
  m("cairo-al-azhar", "Al-Azhar Mosque", "আল-আজহার মসজিদ", "El-Darb El-Ahmar, El Gamaliya, Cairo 4293014, Egypt", "এল-দার্ব এল-আহমার, কায়রো ৪২৯৩০১৪, মিশর", "cairo", "Cairo", 30.0458, 31.2625, "historic", 20000, "12:30 PM", true, true),
  m("kualalumpur-national", "National Mosque of Malaysia (Masjid Negara)", "মসজিদ নেগারা (মালয়েশিয়া জাতীয় মসজিদ)", "Jalan Perdana, Tasik Perdana, Kuala Lumpur 50480, Malaysia", "জালান পেরদানা, কুয়ালালামপুর ৫০৪৮০, মালয়েশিয়া", "kualalumpur", "Kuala Lumpur", 3.1418, 101.6917, "national", 15000, "1:15 PM", true, true),
];

// Published map pin for Choto Dewra Central Jame Mosque in Gazipur.
const mappedDestinations: Readonly<Record<string, string>> = {
  "gazipur-chhoto-deora": "XCJ9+X49, Gazipur, Bangladesh",
};

export function mosqueHasMapPin(mosque: MosqueItem): boolean {
  return Boolean(mosque.isLive || mappedDestinations[mosque.id]);
}

export function mosqueMapUrl(mosque: MosqueItem, directions = false): string {
  const pin = mappedDestinations[mosque.id] || (mosque.isLive ? `${mosque.lat},${mosque.lng}` : "");
  const destination = pin || [mosque.nameEn || mosque.nameBn, mosque.addressEn || mosque.cityName]
    .filter(Boolean).join(", ");
  const query = encodeURIComponent(destination);
  return directions
    ? `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=walking`
    : `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function normalizedMosqueName(name: string): string {
  return name.normalize("NFC").toLowerCase()
    .replace(/\b(?:mosque|mosjid|masjid|jame|jami)\b|\u09ae\u09b8\u099c\u09bf\u09a6|\u099c\u09be\u09ae\u09c7/gu, " ")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

export function mergeMosqueMapPins(curated: MosqueItem[], live: MosqueItem[]): MosqueItem[] {
  const used = new Set<string>();
  const mapped = curated.map((mosque) => {
    if (mosqueHasMapPin(mosque)) return mosque;
    const names = [mosque.nameBn, mosque.nameEn].map(normalizedMosqueName)
      .filter((name) => name.split(" ").length >= 2);
    const matches = live.filter((candidate) =>
      candidate.isLive &&
      calcDistanceKm(mosque.lat, mosque.lng, candidate.lat, candidate.lng) <= 1 &&
      [candidate.nameBn, candidate.nameEn].some((name) => names.includes(normalizedMosqueName(name))),
    );
    if (matches.length !== 1 || used.has(matches[0].id)) return mosque;
    const [match] = matches;
    used.add(match.id);
    return { ...mosque, lat: match.lat, lng: match.lng, isLive: true };
  });
  return [...mapped, ...live.filter((mosque) => !used.has(mosque.id))];
}

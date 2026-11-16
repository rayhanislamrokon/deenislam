"use client";

import { useState, useEffect, useMemo } from "react";
import {
  MoonStar,
  Sun,
  Sunrise,
  Sunset,
  Clock,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Printer,
  BookOpen,
  Heart,
  Sparkles,
  ChevronDown,
  AlertCircle,
  MapPin,
  Navigation,
  ArrowLeft,
  Share2,
  BookmarkCheck,
  Volume2,
  Layers,
  ShieldCheck,
  Info,
  CalendarDays,
} from "lucide-react";

// District Offset Data for Bangladesh (Islamic Foundation standard base: Dhaka)
export interface DistrictInfo {
  id: string;
  nameEn: string;
  nameBn: string;
  divisionEn: string;
  divisionBn: string;
  sehriOffset: number; // in minutes (+ or -)
  iftarOffset: number; // in minutes (+ or -)
}

export const BANGLADESH_DISTRICTS: DistrictInfo[] = [
  // Dhaka Division
  {
    id: "dhaka",
    nameEn: "Dhaka",
    nameBn: "ঢাকা",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 0,
    iftarOffset: 0,
  },
  {
    id: "gazipur",
    nameEn: "Gazipur",
    nameBn: "গাজীপুর",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 0,
    iftarOffset: 0,
  },
  {
    id: "narayanganj",
    nameEn: "Narayanganj",
    nameBn: "নারায়ণগঞ্জ",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: -1,
    iftarOffset: -1,
  },
  {
    id: "narsingdi",
    nameEn: "Narsingdi",
    nameBn: "নরসিংদী",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: -1,
    iftarOffset: -1,
  },
  {
    id: "munshiganj",
    nameEn: "Munshiganj",
    nameBn: "মুন্সীগঞ্জ",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 0,
    iftarOffset: 0,
  },
  {
    id: "manikganj",
    nameEn: "Manikganj",
    nameBn: "মানিকগঞ্জ",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 1,
    iftarOffset: 1,
  },
  {
    id: "tangail",
    nameEn: "Tangail",
    nameBn: "টাঙ্গাইল",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 2,
    iftarOffset: 1,
  },
  {
    id: "kishoreganj",
    nameEn: "Kishoreganj",
    nameBn: "কিশোরগঞ্জ",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: -1,
    iftarOffset: -2,
  },
  {
    id: "faridpur",
    nameEn: "Faridpur",
    nameBn: "ফরিদপুর",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 2,
    iftarOffset: 2,
  },
  {
    id: "gopalganj",
    nameEn: "Gopalganj",
    nameBn: "গোপালগঞ্জ",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 3,
    iftarOffset: 3,
  },
  {
    id: "madaripur",
    nameEn: "Madaripur",
    nameBn: "মাদারীপুর",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 1,
    iftarOffset: 1,
  },
  {
    id: "rajbari",
    nameEn: "Rajbari",
    nameBn: "রাজবাড়ী",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 3,
    iftarOffset: 3,
  },
  {
    id: "shariatpur",
    nameEn: "Shariatpur",
    nameBn: "শরীয়তপুর",
    divisionEn: "Dhaka",
    divisionBn: "ঢাকা",
    sehriOffset: 0,
    iftarOffset: 0,
  },

  // Chattogram Division
  {
    id: "chattogram",
    nameEn: "Chattogram",
    nameBn: "চট্টগ্রাম",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -5,
    iftarOffset: -5,
  },
  {
    id: "coxsbazar",
    nameEn: "Cox's Bazar",
    nameBn: "কক্সবাজার",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -7,
    iftarOffset: -7,
  },
  {
    id: "cumilla",
    nameEn: "Cumilla",
    nameBn: "কুমিল্লা",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -3,
    iftarOffset: -3,
  },
  {
    id: "feni",
    nameEn: "Feni",
    nameBn: "ফেনী",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -3,
    iftarOffset: -4,
  },
  {
    id: "brahmanbaria",
    nameEn: "Brahmanbaria",
    nameBn: "ব্রাহ্মণবাড়িয়া",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -3,
    iftarOffset: -4,
  },
  {
    id: "noakhali",
    nameEn: "Noakhali",
    nameBn: "নোয়াখালী",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -2,
    iftarOffset: -3,
  },
  {
    id: "lakshmipur",
    nameEn: "Lakshmipur",
    nameBn: "লক্ষ্মীপুর",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -1,
    iftarOffset: -2,
  },
  {
    id: "chandpur",
    nameEn: "Chandpur",
    nameBn: "চাঁদপুর",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -1,
    iftarOffset: -2,
  },
  {
    id: "rangamati",
    nameEn: "Rangamati",
    nameBn: "রাঙ্গামাটি",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -7,
    iftarOffset: -7,
  },
  {
    id: "khagrachhari",
    nameEn: "Khagrachhari",
    nameBn: "খাগড়াছড়ি",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -6,
    iftarOffset: -6,
  },
  {
    id: "bandarban",
    nameEn: "Bandarban",
    nameBn: "বান্দরবান",
    divisionEn: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    sehriOffset: -6,
    iftarOffset: -6,
  },

  // Sylhet Division
  {
    id: "sylhet",
    nameEn: "Sylhet",
    nameBn: "সিলেট",
    divisionEn: "Sylhet",
    divisionBn: "সিলেট",
    sehriOffset: -6,
    iftarOffset: -8,
  },
  {
    id: "moulvibazar",
    nameEn: "Moulvibazar",
    nameBn: "মৌলভীবাজার",
    divisionEn: "Sylhet",
    divisionBn: "সিলেট",
    sehriOffset: -5,
    iftarOffset: -7,
  },
  {
    id: "habiganj",
    nameEn: "Habiganj",
    nameBn: "হবিগঞ্জ",
    divisionEn: "Sylhet",
    divisionBn: "সিলেট",
    sehriOffset: -4,
    iftarOffset: -5,
  },
  {
    id: "sunamganj",
    nameEn: "Sunamganj",
    nameBn: "সুনামগঞ্জ",
    divisionEn: "Sylhet",
    divisionBn: "সিলেট",
    sehriOffset: -5,
    iftarOffset: -7,
  },

  // Rajshahi Division
  {
    id: "rajshahi",
    nameEn: "Rajshahi",
    nameBn: "রাজশাহী",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 7,
    iftarOffset: 6,
  },
  {
    id: "bogura",
    nameEn: "Bogura",
    nameBn: "বগুড়া",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 4,
    iftarOffset: 3,
  },
  {
    id: "pabna",
    nameEn: "Pabna",
    nameBn: "পাবনা",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 5,
    iftarOffset: 5,
  },
  {
    id: "sirajganj",
    nameEn: "Sirajganj",
    nameBn: "সিরাজগঞ্জ",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 3,
    iftarOffset: 3,
  },
  {
    id: "naogaon",
    nameEn: "Naogaon",
    nameBn: "নওগাঁ",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 7,
    iftarOffset: 5,
  },
  {
    id: "natore",
    nameEn: "Natore",
    nameBn: "নাটোর",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 6,
    iftarOffset: 5,
  },
  {
    id: "chapainawabganj",
    nameEn: "Chapainawabganj",
    nameBn: "চাঁপাইনবাবগঞ্জ",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 9,
    iftarOffset: 7,
  },
  {
    id: "joypurhat",
    nameEn: "Joypurhat",
    nameBn: "জয়পুরহাট",
    divisionEn: "Rajshahi",
    divisionBn: "রাজশাহী",
    sehriOffset: 5,
    iftarOffset: 4,
  },

  // Khulna Division
  {
    id: "khulna",
    nameEn: "Khulna",
    nameBn: "খুলনা",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 5,
    iftarOffset: 4,
  },
  {
    id: "jashore",
    nameEn: "Jashore",
    nameBn: "যশোর",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 6,
    iftarOffset: 5,
  },
  {
    id: "kushtia",
    nameEn: "Kushtia",
    nameBn: "কুষ্টিয়া",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 6,
    iftarOffset: 5,
  },
  {
    id: "jhenaidah",
    nameEn: "Jhenaidah",
    nameBn: "ঝিনাইদহ",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 5,
    iftarOffset: 5,
  },
  {
    id: "magura",
    nameEn: "Magura",
    nameBn: "মাগুরা",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 4,
    iftarOffset: 4,
  },
  {
    id: "chuadanga",
    nameEn: "Chuadanga",
    nameBn: "চুয়াডাঙ্গা",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 7,
    iftarOffset: 6,
  },
  {
    id: "meherpur",
    nameEn: "Meherpur",
    nameBn: "মেহেরপুর",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 8,
    iftarOffset: 6,
  },
  {
    id: "narail",
    nameEn: "Narail",
    nameBn: "নড়াইল",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 4,
    iftarOffset: 3,
  },
  {
    id: "bagerhat",
    nameEn: "Bagerhat",
    nameBn: "বাগেরহাট",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 4,
    iftarOffset: 3,
  },
  {
    id: "satkhira",
    nameEn: "Satkhira",
    nameBn: "সাতক্ষীরা",
    divisionEn: "Khulna",
    divisionBn: "খুলনা",
    sehriOffset: 6,
    iftarOffset: 6,
  },

  // Barishal Division
  {
    id: "barishal",
    nameEn: "Barishal",
    nameBn: "বরিশাল",
    divisionEn: "Barishal",
    divisionBn: "বরিশাল",
    sehriOffset: 2,
    iftarOffset: 1,
  },
  {
    id: "bhola",
    nameEn: "Bhola",
    nameBn: "ভোলা",
    divisionEn: "Barishal",
    divisionBn: "বরিশাল",
    sehriOffset: 1,
    iftarOffset: 0,
  },
  {
    id: "patuakhali",
    nameEn: "Patuakhali",
    nameBn: "পটুয়াখালী",
    divisionEn: "Barishal",
    divisionBn: "বরিশাল",
    sehriOffset: 2,
    iftarOffset: 1,
  },
  {
    id: "pirojpur",
    nameEn: "Pirojpur",
    nameBn: "পিরোজপুর",
    divisionEn: "Barishal",
    divisionBn: "বরিশাল",
    sehriOffset: 3,
    iftarOffset: 2,
  },
  {
    id: "jhalokati",
    nameEn: "Jhalokati",
    nameBn: "ঝালকাঠি",
    divisionEn: "Barishal",
    divisionBn: "বরিশাল",
    sehriOffset: 3,
    iftarOffset: 2,
  },
  {
    id: "barguna",
    nameEn: "Barguna",
    nameBn: "বরগুনা",
    divisionEn: "Barishal",
    divisionBn: "বরিশাল",
    sehriOffset: 2,
    iftarOffset: 2,
  },

  // Rangpur Division
  {
    id: "rangpur",
    nameEn: "Rangpur",
    nameBn: "রংপুর",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 5,
    iftarOffset: 3,
  },
  {
    id: "dinajpur",
    nameEn: "Dinajpur",
    nameBn: "দিনাজপুর",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 8,
    iftarOffset: 5,
  },
  {
    id: "kurigram",
    nameEn: "Kurigram",
    nameBn: "কুড়িগ্রাম",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 3,
    iftarOffset: 1,
  },
  {
    id: "gaibandha",
    nameEn: "Gaibandha",
    nameBn: "গাইবান্ধা",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 4,
    iftarOffset: 2,
  },
  {
    id: "nilphamari",
    nameEn: "Nilphamari",
    nameBn: "নীলফামারী",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 6,
    iftarOffset: 3,
  },
  {
    id: "panchagarh",
    nameEn: "Panchagarh",
    nameBn: "পঞ্চগড়",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 9,
    iftarOffset: 5,
  },
  {
    id: "thakurgaon",
    nameEn: "Thakurgaon",
    nameBn: "ঠাকুরগাঁও",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 9,
    iftarOffset: 5,
  },
  {
    id: "lalmonirhat",
    nameEn: "Lalmonirhat",
    nameBn: "লালমনিরহাট",
    divisionEn: "Rangpur",
    divisionBn: "রংপুর",
    sehriOffset: 4,
    iftarOffset: 2,
  },

  // Mymensingh Division
  {
    id: "mymensingh",
    nameEn: "Mymensingh",
    nameBn: "ময়মনসিংহ",
    divisionEn: "Mymensingh",
    divisionBn: "ময়মনসিংহ",
    sehriOffset: 1,
    iftarOffset: -1,
  },
  {
    id: "jamalpur",
    nameEn: "Jamalpur",
    nameBn: "জামালপুর",
    divisionEn: "Mymensingh",
    divisionBn: "ময়মনসিংহ",
    sehriOffset: 3,
    iftarOffset: 1,
  },
  {
    id: "netrokona",
    nameEn: "Netrokona",
    nameBn: "নেত্রকোণা",
    divisionEn: "Mymensingh",
    divisionBn: "ময়মনসিংহ",
    sehriOffset: 0,
    iftarOffset: -2,
  },
  {
    id: "sherpur",
    nameEn: "Sherpur",
    nameBn: "শেরপুর",
    divisionEn: "Mymensingh",
    divisionBn: "ময়মনসিংহ",
    sehriOffset: 3,
    iftarOffset: 1,
  },
];

// Base 30-day Ramadan Timetable (Dhaka Reference, Ramadan 1448 AH)
interface RamadanDayBase {
  day: number;
  dateStr: string;
  weekdayBn: string;
  weekdayEn: string;
  baseSehri: string; // "05:15"
  baseFajr: string; // "05:19"
  baseIftar: string; // "17:51"
  ashra: "rahmat" | "magfirat" | "najaat";
}

const BASE_RAMADAN_SCHEDULE: RamadanDayBase[] = [
  // 1st Ashra - Rahmat (Mercy)
  {
    day: 1,
    dateStr: "08 Feb",
    weekdayBn: "সোমবার",
    weekdayEn: "Monday",
    baseSehri: "05:15",
    baseFajr: "05:19",
    baseIftar: "17:51",
    ashra: "rahmat",
  },
  {
    day: 2,
    dateStr: "09 Feb",
    weekdayBn: "মঙ্গলবার",
    weekdayEn: "Tuesday",
    baseSehri: "05:15",
    baseFajr: "05:19",
    baseIftar: "17:51",
    ashra: "rahmat",
  },
  {
    day: 3,
    dateStr: "10 Feb",
    weekdayBn: "বুধবার",
    weekdayEn: "Wednesday",
    baseSehri: "05:14",
    baseFajr: "05:18",
    baseIftar: "17:52",
    ashra: "rahmat",
  },
  {
    day: 4,
    dateStr: "11 Feb",
    weekdayBn: "বৃহস্পতিবার",
    weekdayEn: "Thursday",
    baseSehri: "05:14",
    baseFajr: "05:18",
    baseIftar: "17:53",
    ashra: "rahmat",
  },
  {
    day: 5,
    dateStr: "12 Feb",
    weekdayBn: "শুক্রবার",
    weekdayEn: "Friday",
    baseSehri: "05:13",
    baseFajr: "05:17",
    baseIftar: "17:53",
    ashra: "rahmat",
  },
  {
    day: 6,
    dateStr: "13 Feb",
    weekdayBn: "শনিবার",
    weekdayEn: "Saturday",
    baseSehri: "05:12",
    baseFajr: "05:16",
    baseIftar: "17:54",
    ashra: "rahmat",
  },
  {
    day: 7,
    dateStr: "14 Feb",
    weekdayBn: "রবিবার",
    weekdayEn: "Sunday",
    baseSehri: "05:12",
    baseFajr: "05:16",
    baseIftar: "17:54",
    ashra: "rahmat",
  },
  {
    day: 8,
    dateStr: "15 Feb",
    weekdayBn: "সোমবার",
    weekdayEn: "Monday",
    baseSehri: "05:11",
    baseFajr: "05:15",
    baseIftar: "17:55",
    ashra: "rahmat",
  },
  {
    day: 9,
    dateStr: "16 Feb",
    weekdayBn: "মঙ্গলবার",
    weekdayEn: "Tuesday",
    baseSehri: "05:10",
    baseFajr: "05:14",
    baseIftar: "17:55",
    ashra: "rahmat",
  },
  {
    day: 10,
    dateStr: "17 Feb",
    weekdayBn: "বুধবার",
    weekdayEn: "Wednesday",
    baseSehri: "05:09",
    baseFajr: "05:13",
    baseIftar: "17:56",
    ashra: "rahmat",
  },

  // 2nd Ashra - Magfirat (Forgiveness)
  {
    day: 11,
    dateStr: "18 Feb",
    weekdayBn: "বৃহস্পতিবার",
    weekdayEn: "Thursday",
    baseSehri: "05:08",
    baseFajr: "05:12",
    baseIftar: "17:56",
    ashra: "magfirat",
  },
  {
    day: 12,
    dateStr: "19 Feb",
    weekdayBn: "শুক্রবার",
    weekdayEn: "Friday",
    baseSehri: "05:08",
    baseFajr: "05:12",
    baseIftar: "17:57",
    ashra: "magfirat",
  },
  {
    day: 13,
    dateStr: "20 Feb",
    weekdayBn: "শনিবার",
    weekdayEn: "Saturday",
    baseSehri: "05:07",
    baseFajr: "05:11",
    baseIftar: "17:57",
    ashra: "magfirat",
  },
  {
    day: 14,
    dateStr: "21 Feb",
    weekdayBn: "রবিবার",
    weekdayEn: "Sunday",
    baseSehri: "05:06",
    baseFajr: "05:10",
    baseIftar: "17:58",
    ashra: "magfirat",
  },
  {
    day: 15,
    dateStr: "22 Feb",
    weekdayBn: "সোমবার",
    weekdayEn: "Monday",
    baseSehri: "05:05",
    baseFajr: "05:09",
    baseIftar: "17:58",
    ashra: "magfirat",
  },
  {
    day: 16,
    dateStr: "23 Feb",
    weekdayBn: "মঙ্গলবার",
    weekdayEn: "Tuesday",
    baseSehri: "05:04",
    baseFajr: "05:08",
    baseIftar: "17:59",
    ashra: "magfirat",
  },
  {
    day: 17,
    dateStr: "24 Feb",
    weekdayBn: "বুধবার",
    weekdayEn: "Wednesday",
    baseSehri: "05:03",
    baseFajr: "05:07",
    baseIftar: "17:59",
    ashra: "magfirat",
  },
  {
    day: 18,
    dateStr: "25 Feb",
    weekdayBn: "বৃহস্পতিবার",
    weekdayEn: "Thursday",
    baseSehri: "05:02",
    baseFajr: "05:06",
    baseIftar: "18:00",
    ashra: "magfirat",
  },
  {
    day: 19,
    dateStr: "26 Feb",
    weekdayBn: "শুক্রবার",
    weekdayEn: "Friday",
    baseSehri: "05:01",
    baseFajr: "05:05",
    baseIftar: "18:00",
    ashra: "magfirat",
  },
  {
    day: 20,
    dateStr: "27 Feb",
    weekdayBn: "শনিবার",
    weekdayEn: "Saturday",
    baseSehri: "05:00",
    baseFajr: "05:04",
    baseIftar: "18:01",
    ashra: "magfirat",
  },

  // 3rd Ashra - Najaat (Refuge from Hellfire)
  {
    day: 21,
    dateStr: "28 Feb",
    weekdayBn: "রবিবার",
    weekdayEn: "Sunday",
    baseSehri: "04:59",
    baseFajr: "05:03",
    baseIftar: "18:01",
    ashra: "najaat",
  },
  {
    day: 22,
    dateStr: "01 Mar",
    weekdayBn: "সোমবার",
    weekdayEn: "Monday",
    baseSehri: "04:58",
    baseFajr: "05:02",
    baseIftar: "18:02",
    ashra: "najaat",
  },
  {
    day: 23,
    dateStr: "02 Mar",
    weekdayBn: "মঙ্গলবার",
    weekdayEn: "Tuesday",
    baseSehri: "04:57",
    baseFajr: "05:01",
    baseIftar: "18:02",
    ashra: "najaat",
  },
  {
    day: 24,
    dateStr: "03 Mar",
    weekdayBn: "বুধবার",
    weekdayEn: "Wednesday",
    baseSehri: "04:56",
    baseFajr: "05:00",
    baseIftar: "18:03",
    ashra: "najaat",
  },
  {
    day: 25,
    dateStr: "04 Mar",
    weekdayBn: "বৃহস্পতিবার",
    weekdayEn: "Thursday",
    baseSehri: "04:55",
    baseFajr: "04:59",
    baseIftar: "18:03",
    ashra: "najaat",
  },
  {
    day: 26,
    dateStr: "05 Mar",
    weekdayBn: "শুক্রবার",
    weekdayEn: "Friday",
    baseSehri: "04:54",
    baseFajr: "04:58",
    baseIftar: "18:04",
    ashra: "najaat",
  },
  {
    day: 27,
    dateStr: "06 Mar",
    weekdayBn: "শনিবার",
    weekdayEn: "Saturday",
    baseSehri: "04:53",
    baseFajr: "04:57",
    baseIftar: "18:04",
    ashra: "najaat",
  }, // Laylatul Qadr night
  {
    day: 28,
    dateStr: "07 Mar",
    weekdayBn: "রবিবার",
    weekdayEn: "Sunday",
    baseSehri: "04:52",
    baseFajr: "04:56",
    baseIftar: "18:05",
    ashra: "najaat",
  },
  {
    day: 29,
    dateStr: "08 Mar",
    weekdayBn: "সোমবার",
    weekdayEn: "Monday",
    baseSehri: "04:51",
    baseFajr: "04:55",
    baseIftar: "18:05",
    ashra: "najaat",
  },
  {
    day: 30,
    dateStr: "09 Mar",
    weekdayBn: "মঙ্গলবার",
    weekdayEn: "Tuesday",
    baseSehri: "04:50",
    baseFajr: "04:54",
    baseIftar: "18:06",
    ashra: "najaat",
  },
];

// Helper: Adjust "HH:MM" by offset minutes
function adjustTime(time24: string, offsetMins: number): string {
  const [h, m] = time24.split(":").map(Number);
  const totalMins = h * 60 + m + offsetMins;
  const newH = Math.floor((totalMins + 1440) / 60) % 24;
  const newM = ((totalMins % 60) + 60) % 60;
  return `${String(newH).padStart(2, "0")}:${String(newM).padStart(2, "0")}`;
}

// Helper: Convert "HH:MM" 24h to 12h display with AM/PM
function format12h(time24: string, isBn: boolean): string {
  const [h, m] = time24.split(":").map(Number);
  const periodEn = h >= 12 ? "PM" : "AM";
  const periodBn = h >= 12 ? "পিএম" : "এএম";
  const h12 = h % 12 || 12;
  const mStr = String(m).padStart(2, "0");
  if (isBn) {
    const bnNums: Record<string, string> = {
      "0": "০",
      "1": "১",
      "2": "২",
      "3": "৩",
      "4": "৪",
      "5": "৫",
      "6": "৬",
      "7": "৭",
      "8": "৮",
      "9": "৯",
    };
    const numStr = `${h12}:${mStr}`.replace(/[0-9]/g, (d) => bnNums[d] || d);
    return `${numStr} ${periodBn}`;
  }
  return `${h12}:${mStr} ${periodEn}`;
}

export function RamadanWorkspace({
  language = "en",
  onBack,
}: {
  language?: string;
  onBack?: () => void;
}) {
  const isBn = language === "bn";

  // Selected District state (Default to Gazipur / Dhaka)
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictInfo>(() => {
    return (
      BANGLADESH_DISTRICTS.find((d) => d.id === "gazipur") ||
      BANGLADESH_DISTRICTS[0]
    );
  });
  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const [districtSearch, setDistrictSearch] = useState("");

  // Active Tab: "calendar" | "duas" | "masala" | "tracker"
  const [activeTab, setActiveTab] = useState<
    "calendar" | "duas" | "masala" | "tracker"
  >("calendar");

  // Ashra Filter in Calendar
  const [ashraFilter, setAshraFilter] = useState<
    "all" | "rahmat" | "magfirat" | "najaat"
  >("all");

  // Fasting tracker persistence in localStorage
  const [fastedDays, setFastedDays] = useState<Record<number, boolean>>({});

  // Daily Amol Tracker checklist
  const [dailyAmol, setDailyAmol] = useState<Record<string, boolean>>({
    salah5: false,
    tarabi: false,
    tahajjud: false,
    quran: false,
    dhikr: false,
    duaPreIftar: false,
    istighfar: false,
    sadaqah: false,
  });

  // Copied state for Duas
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Load saved state on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const savedFasts = localStorage.getItem("deen_ramadan_fasted");
        if (savedFasts) setFastedDays(JSON.parse(savedFasts));
        const savedAmol = localStorage.getItem("deen_ramadan_amol");
        if (savedAmol) setDailyAmol(JSON.parse(savedAmol));
        const savedDistrictId = localStorage.getItem("deen_ramadan_district");
        if (savedDistrictId) {
          const found = BANGLADESH_DISTRICTS.find(
            (d) => d.id === savedDistrictId,
          );
          if (found) setSelectedDistrict(found);
        }
      } catch {}
    }
  }, []);

  // Save fast tracker
  const toggleFasted = (day: number) => {
    setFastedDays((prev) => {
      const updated = { ...prev, [day]: !prev[day] };
      try {
        localStorage.setItem("deen_ramadan_fasted", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Save daily amol
  const toggleAmol = (key: string) => {
    setDailyAmol((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem("deen_ramadan_amol", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Change district
  const selectDistrict = (d: DistrictInfo) => {
    setSelectedDistrict(d);
    setShowDistrictModal(false);
    try {
      localStorage.setItem("deen_ramadan_district", d.id);
    } catch {}
  };

  // Real-time Clock for Live Countdown
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Calculate adjusted calendar for selected district
  const adjustedSchedule = useMemo(() => {
    return BASE_RAMADAN_SCHEDULE.map((item) => {
      const adjSehri = adjustTime(item.baseSehri, selectedDistrict.sehriOffset);
      const adjFajr = adjustTime(item.baseFajr, selectedDistrict.sehriOffset);
      const adjIftar = adjustTime(item.baseIftar, selectedDistrict.iftarOffset);
      return {
        ...item,
        sehri: adjSehri,
        fajr: adjFajr,
        iftar: adjIftar,
      };
    });
  }, [selectedDistrict]);

  // Today's Sehri & Iftar Times based on district
  const todaySchedule = adjustedSchedule[0]; // Reference for live display

  // Compute live countdown to either Sehri or Iftar
  const liveCountdown = useMemo(() => {
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const currentSecs = now.getSeconds();

    const [sehriH, sehriM] = todaySchedule.sehri.split(":").map(Number);
    const sehriMins = sehriH * 60 + sehriM;

    const [iftarH, iftarM] = todaySchedule.iftar.split(":").map(Number);
    const iftarMins = iftarH * 60 + iftarM;

    let targetMins = 0;
    let labelBn = "";
    let labelEn = "";
    let isFasting = false;

    if (currentMins >= sehriMins && currentMins < iftarMins) {
      // Currently Fasting -> Countdown to Iftar!
      targetMins = iftarMins;
      labelBn = "ইফতারের বাকি";
      labelEn = "Time until Iftar";
      isFasting = true;
    } else {
      // Night time -> Countdown to Sehri!
      targetMins = currentMins < sehriMins ? sehriMins : sehriMins + 1440;
      labelBn = "সেহরির শেষ সময় বাকি";
      labelEn = "Time until Sehri End";
      isFasting = false;
    }

    const diffSeconds = targetMins * 60 - (currentMins * 60 + currentSecs);
    const hrs = Math.max(0, Math.floor(diffSeconds / 3600));
    const mins = Math.max(0, Math.floor((diffSeconds % 3600) / 60));
    const secs = Math.max(0, diffSeconds % 60);

    // Progress percentage
    let progress = 0;
    if (isFasting) {
      const totalFastMins = iftarMins - sehriMins;
      const passedMins = currentMins - sehriMins;
      progress = Math.min(
        100,
        Math.max(0, Math.round((passedMins / totalFastMins) * 100)),
      );
    } else {
      progress = 100;
    }

    return {
      hours: hrs,
      minutes: mins,
      seconds: secs,
      labelBn,
      labelEn,
      isFasting,
      progress,
    };
  }, [now, todaySchedule]);

  // Copy helper
  const handleCopy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Filtered Districts in Modal
  const visibleDistricts = useMemo(() => {
    if (!districtSearch.trim()) return BANGLADESH_DISTRICTS;
    const q = districtSearch.toLowerCase().trim();
    return BANGLADESH_DISTRICTS.filter(
      (d) =>
        d.nameEn.toLowerCase().includes(q) ||
        d.nameBn.toLowerCase().includes(q) ||
        d.divisionEn.toLowerCase().includes(q) ||
        d.divisionBn.toLowerCase().includes(q),
    );
  }, [districtSearch]);

  // Filtered Calendar rows
  const filteredRows = useMemo(() => {
    if (ashraFilter === "all") return adjustedSchedule;
    return adjustedSchedule.filter((r) => r.ashra === ashraFilter);
  }, [adjustedSchedule, ashraFilter]);

  const totalFastedCount = Object.values(fastedDays).filter(Boolean).length;
  const totalAmolCompleted = Object.values(dailyAmol).filter(Boolean).length;

  return (
    <div className='min-h-screen bg-gradient-to-b from-emerald-50/40 via-white to-gray-50/50 pb-20'>
      <div className='max-w-6xl mx-auto px-4 sm:px-6 pt-4'>
        {/* HEADER BANNER */}
        <div className='relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#06513f] via-[#043e30] to-[#02281f] text-white p-6 md:p-8 shadow-xl mb-8 border border-emerald-800/40'>
          {/* Subtle Islamic Motif Background */}
          <div className='absolute -right-8 -bottom-8 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none' />
          <div className='absolute top-0 right-1/4 w-40 h-40 bg-emerald-400/10 rounded-full blur-xl pointer-events-none' />

          <div className='relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6'>
            <div>
              {onBack && (
                <button
                  onClick={onBack}
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold backdrop-blur-md mb-4 transition border border-white/10'
                >
                  <ArrowLeft className='w-4 h-4' />
                  <span>{isBn ? "হোমে ফিরুন" : "Back to Home"}</span>
                </button>
              )}

              <div className='flex items-center gap-2 text-xs font-bold text-emerald-300 tracking-wider uppercase mb-1.5'>
                <MoonStar className='w-4 h-4 text-[#e9c46a]' />
                <span>
                  {isBn ? "পবিত্র রমজান ১৪৪৮ হিজরি" : "Holy Ramadan 1448 AH"}
                </span>
              </div>

              <h1 className='text-3xl sm:text-4xl font-black tracking-tight text-white'>
                {isBn ? "রমজান ক্যালেন্ডার ও আমল" : "Ramadan Schedule & Guide"}
              </h1>
              <p className='text-emerald-100/90 text-sm mt-1 max-w-xl leading-relaxed'>
                {isBn
                  ? "সেহরি ও ইফতারের সঠিক সময়সূচি, রোজা রাখার নিয়ত, ইফতারের দোয়া ও রমজানের জরুরি মাসআলা।"
                  : "Daily Sehri & Iftar timetable, fasting intention, authentic duas, and essential rules."}
              </p>
            </div>

            {/* District Selector Pill */}
            <div className='flex flex-col sm:flex-row items-start sm:items-center gap-3'>
              <button
                onClick={() => setShowDistrictModal(true)}
                className='inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 backdrop-blur-md text-xs font-bold text-white transition shadow-sm'
              >
                <MapPin className='w-4 h-4 text-[#e9c46a]' />
                <div className='text-left'>
                  <div className='text-[10px] text-emerald-200 font-medium'>
                    {isBn ? "নির্বাচিত জেলা" : "Selected District"}
                  </div>
                  <div className='text-sm font-bold text-white flex items-center gap-1.5'>
                    <span>
                      {isBn ? selectedDistrict.nameBn : selectedDistrict.nameEn}
                    </span>
                    <ChevronDown className='w-3.5 h-3.5 text-emerald-200' />
                  </div>
                </div>
              </button>

              <button
                onClick={() => window.print()}
                className='inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-[#06513f] hover:bg-emerald-50 text-xs font-bold transition shadow-sm'
                title={isBn ? "ক্যালেন্ডার প্রিন্ট করুন" : "Print Timetable"}
              >
                <Printer className='w-4 h-4 text-emerald-700' />
                <span>{isBn ? "প্রিন্ট শিডিউল" : "Print PDF"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* LIVE FASTING & COUNTDOWN HERO CARD */}
        <div className='bg-white rounded-3xl border border-emerald-100 shadow-md p-6 md:p-8 mb-8'>
          <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-center'>
            {/* Left: Countdown Block */}
            <div className='lg:col-span-5 bg-gradient-to-br from-[#06513f] to-[#0a382c] text-white rounded-2xl p-6 shadow-inner relative overflow-hidden'>
              <div className='flex items-center justify-between mb-4'>
                <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold tracking-wide backdrop-blur-md'>
                  <span className='w-2 h-2 rounded-full bg-emerald-400 animate-pulse' />
                  <span>
                    {isBn ? liveCountdown.labelBn : liveCountdown.labelEn}
                  </span>
                </div>
                <div className='text-xs text-emerald-200 font-semibold'>
                  {isBn ? selectedDistrict.nameBn : selectedDistrict.nameEn}
                </div>
              </div>

              {/* Big Countdown Digits */}
              <div className='flex items-center justify-center gap-3 my-3'>
                <div className='bg-black/25 rounded-2xl p-3 min-w-[72px] text-center border border-white/10'>
                  <div className='text-3xl sm:text-4xl font-black text-white'>
                    {String(liveCountdown.hours).padStart(2, "0")}
                  </div>
                  <div className='text-[10px] text-emerald-200 uppercase font-bold mt-0.5'>
                    {isBn ? "ঘণ্টা" : "Hours"}
                  </div>
                </div>
                <span className='text-2xl font-black text-emerald-300'>:</span>
                <div className='bg-black/25 rounded-2xl p-3 min-w-[72px] text-center border border-white/10'>
                  <div className='text-3xl sm:text-4xl font-black text-white'>
                    {String(liveCountdown.minutes).padStart(2, "0")}
                  </div>
                  <div className='text-[10px] text-emerald-200 uppercase font-bold mt-0.5'>
                    {isBn ? "মিনিট" : "Mins"}
                  </div>
                </div>
                <span className='text-2xl font-black text-emerald-300'>:</span>
                <div className='bg-black/25 rounded-2xl p-3 min-w-[72px] text-center border border-white/10'>
                  <div className='text-3xl sm:text-4xl font-black text-[#e9c46a]'>
                    {String(liveCountdown.seconds).padStart(2, "0")}
                  </div>
                  <div className='text-[10px] text-emerald-200 uppercase font-bold mt-0.5'>
                    {isBn ? "সেকেন্ড" : "Secs"}
                  </div>
                </div>
              </div>

              {/* Fasting Progress Bar */}
              {liveCountdown.isFasting && (
                <div className='mt-4 pt-3 border-t border-white/10'>
                  <div className='flex justify-between text-xs text-emerald-200 font-medium mb-1.5'>
                    <span>
                      {isBn ? "আজকের রোজার অগ্রগতি" : "Fasting Progress"}
                    </span>
                    <span className='font-bold text-white'>
                      {liveCountdown.progress}%
                    </span>
                  </div>
                  <div className='w-full h-2 rounded-full bg-white/20 overflow-hidden'>
                    <div
                      className='h-full bg-gradient-to-r from-emerald-400 to-[#e9c46a] rounded-full transition-all duration-500'
                      style={{ width: `${liveCountdown.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right: Today's Sehri & Iftar Times Grid */}
            <div className='lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4'>
              {/* Sehri Card */}
              <div className='bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition'>
                <div className='w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm'>
                  <Sunrise className='w-7 h-7 text-emerald-100' />
                </div>
                <div>
                  <div className='text-xs font-bold text-emerald-800 uppercase tracking-wider'>
                    {isBn ? "আজকের সেহরির শেষ সময়" : "Sehri Ends Today"}
                  </div>
                  <div className='text-2xl sm:text-3xl font-black text-gray-900 mt-0.5'>
                    {format12h(todaySchedule.sehri, isBn)}
                  </div>
                  <div className='text-xs text-gray-500 font-medium mt-0.5'>
                    {isBn
                      ? `ফজর আজান: ${format12h(todaySchedule.fajr, isBn)}`
                      : `Fajr: ${format12h(todaySchedule.fajr, isBn)}`}
                  </div>
                </div>
              </div>

              {/* Iftar Card */}
              <div className='bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 flex items-center gap-4 hover:shadow-sm transition'>
                <div className='w-14 h-14 rounded-2xl bg-[#b45309] text-white flex items-center justify-center shrink-0 shadow-sm'>
                  <Sunset className='w-7 h-7 text-amber-100' />
                </div>
                <div>
                  <div className='text-xs font-bold text-amber-900 uppercase tracking-wider'>
                    {isBn ? "আজকের ইফতারের সময়" : "Iftar Time Today"}
                  </div>
                  <div className='text-2xl sm:text-3xl font-black text-gray-900 mt-0.5'>
                    {format12h(todaySchedule.iftar, isBn)}
                  </div>
                  <div className='text-xs text-amber-700 font-medium mt-0.5 flex items-center gap-1'>
                    <Sparkles className='w-3 h-3' />
                    <span>
                      {isBn ? "মাগরিবের আজানের সাথে" : "With Maghrib Azan"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Fasting Tracker Status Banner */}
              <div className='sm:col-span-2 bg-gray-50 border border-gray-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3'>
                <div className='flex items-center gap-3'>
                  <div className='w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 font-bold'>
                    {totalFastedCount}
                  </div>
                  <div>
                    <h4 className='text-xs font-bold text-gray-900'>
                      {isBn ? "আপনার রোজার ট্র্যাকার" : "Your Fasting Progress"}
                    </h4>
                    <p className='text-xs text-gray-500'>
                      {isBn
                        ? `৩০টির মধ্যে ${totalFastedCount}টি রোজা সম্পন্ন হয়েছে`
                        : `${totalFastedCount} of 30 fasts completed`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => toggleFasted(1)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm ${
                    fastedDays[1]
                      ? "bg-emerald-700 text-white"
                      : "bg-white border border-gray-300 text-gray-700 hover:bg-emerald-50 hover:text-emerald-800"
                  }`}
                >
                  <CheckCircle2 className='w-4 h-4' />
                  <span>
                    {fastedDays[1]
                      ? isBn
                        ? "আজকের রোজা সম্পন্ন ✓"
                        : "Fasted Today ✓"
                      : isBn
                        ? "আজকের রোজা চিহ্নিত করুন"
                        : "Mark Fasted Today"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* WORKSPACE NAVIGATION TABS */}
        <div className='flex items-center gap-2 border-b border-gray-200 mb-8 overflow-x-auto scrollbar-none pb-1'>
          {[
            {
              id: "calendar",
              labelBn: "রমজান ক্যালেন্ডার (৩০ দিন)",
              labelEn: "30-Day Timetable",
              icon: CalendarDays,
            },
            {
              id: "duas",
              labelBn: "জরুরি দোয়া ও নিয়ত",
              labelEn: "Duas & Niyyah",
              icon: Heart,
            },
            {
              id: "masala",
              labelBn: "রমজানের মাসআলা ও বিধান",
              labelEn: "Rules & Fiqh",
              icon: BookOpen,
            },
            {
              id: "tracker",
              labelBn: "দৈনিক আমল চেকলিস্ট",
              labelEn: "Daily Amol Checklist",
              icon: Sparkles,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-bold transition-all shrink-0 ${
                  isActive
                    ? "bg-[#06513f] text-white shadow-sm ring-2 ring-emerald-600/20"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <Icon className='w-4 h-4' />
                <span>{isBn ? tab.labelBn : tab.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: COMPLETE 30-DAY RAMADAN TIMETABLE */}
        {activeTab === "calendar" && (
          <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 mb-12'>
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100'>
              <div>
                <h3 className='text-lg font-black text-gray-900'>
                  {isBn
                    ? `${selectedDistrict.nameBn} জেলার রমজান ক্যালেন্ডার`
                    : `Ramadan Timetable for ${selectedDistrict.nameEn}`}
                </h3>
                <p className='text-xs text-gray-500 mt-0.5'>
                  {isBn
                    ? "ইসলামিক ফাউন্ডেশন বাংলাদেশ সময়সূচি ও অফসেট সমন্বয় অনুযায়ী।"
                    : "Based on Islamic Foundation Bangladesh baseline timing with district adjustments."}
                </p>
              </div>

              {/* Ashra Filter Pills */}
              <div className='flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0'>
                {[
                  { id: "all", labelBn: "সকল ৩০ দিন", labelEn: "All 30 Days" },
                  {
                    id: "rahmat",
                    labelBn: "১ম দশক (রহমত)",
                    labelEn: "1st Ashra (Rahmat)",
                  },
                  {
                    id: "magfirat",
                    labelBn: "২য় দশক (মাগফিরাত)",
                    labelEn: "2nd Ashra (Magfirat)",
                  },
                  {
                    id: "najaat",
                    labelBn: "৩য় দশক (নাজাত)",
                    labelEn: "3rd Ashra (Najaat)",
                  },
                ].map((af) => (
                  <button
                    key={af.id}
                    onClick={() => setAshraFilter(af.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                      ashraFilter === af.id
                        ? "bg-[#06513f] text-white shadow-sm"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {isBn ? af.labelBn : af.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Timetable Table */}
            <div className='overflow-x-auto rounded-2xl border border-gray-200'>
              <table className='w-full text-left text-xs'>
                <thead className='bg-gray-50 text-gray-700 font-bold border-b border-gray-200 uppercase tracking-wider text-[11px]'>
                  <tr>
                    <th className='py-3.5 px-4 text-center'>
                      {isBn ? "রোজা" : "Day"}
                    </th>
                    <th className='py-3.5 px-4'>
                      {isBn ? "তারিখ ও বার" : "Date & Day"}
                    </th>
                    <th className='py-3.5 px-4 text-emerald-800 bg-emerald-50/50'>
                      {isBn ? "সেহরির শেষ সময়" : "Sehri Ends"}
                    </th>
                    <th className='py-3.5 px-4 text-gray-600'>
                      {isBn ? "ফজরের আজান" : "Fajr Azan"}
                    </th>
                    <th className='py-3.5 px-4 text-amber-800 bg-amber-50/50'>
                      {isBn ? "ইফতারের সময়" : "Iftar Time"}
                    </th>
                    <th className='py-3.5 px-4'>{isBn ? "দশক" : "Ashra"}</th>
                    <th className='py-3.5 px-4 text-center'>
                      {isBn ? "ট্র্যাকার" : "Status"}
                    </th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100 font-medium'>
                  {filteredRows.map((row) => {
                    const isFasted = !!fastedDays[row.day];
                    const isToday = row.day === 1; // Example active indicator
                    return (
                      <tr
                        key={row.day}
                        className={`transition hover:bg-emerald-50/30 ${
                          isToday ? "bg-emerald-50/60 font-bold" : ""
                        }`}
                      >
                        <td className='py-3.5 px-4 text-center font-bold text-gray-900'>
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-full ${isToday ? "bg-[#06513f] text-white" : "bg-gray-100 text-gray-800"}`}
                          >
                            {isBn
                              ? String(row.day).replace(
                                  /[0-9]/g,
                                  (d) => "০১২৩৪৫৬৭৮৯"[+d],
                                )
                              : row.day}
                          </span>
                        </td>
                        <td className='py-3.5 px-4'>
                          <div className='font-bold text-gray-900'>
                            {row.dateStr}
                          </div>
                          <div className='text-[11px] text-gray-500'>
                            {isBn ? row.weekdayBn : row.weekdayEn}
                          </div>
                        </td>
                        <td className='py-3.5 px-4 font-bold text-emerald-900 bg-emerald-50/30'>
                          {format12h(row.sehri, isBn)}
                        </td>
                        <td className='py-3.5 px-4 text-gray-600 font-semibold'>
                          {format12h(row.fajr, isBn)}
                        </td>
                        <td className='py-3.5 px-4 font-bold text-amber-900 bg-amber-50/30'>
                          {format12h(row.iftar, isBn)}
                        </td>
                        <td className='py-3.5 px-4'>
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              row.ashra === "rahmat"
                                ? "bg-emerald-100 text-emerald-800"
                                : row.ashra === "magfirat"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-purple-100 text-purple-800"
                            }`}
                          >
                            {row.ashra === "rahmat"
                              ? isBn
                                ? "রহমত"
                                : "Rahmat"
                              : row.ashra === "magfirat"
                                ? isBn
                                  ? "মাগফিরাত"
                                  : "Magfirat"
                                : isBn
                                  ? "নাজাত"
                                  : "Najaat"}
                          </span>
                        </td>
                        <td className='py-3.5 px-4 text-center'>
                          <button
                            onClick={() => toggleFasted(row.day)}
                            className={`p-1.5 rounded-lg transition ${
                              isFasted
                                ? "text-emerald-700 bg-emerald-100 hover:bg-emerald-200"
                                : "text-gray-300 hover:text-gray-500 hover:bg-gray-100"
                            }`}
                            title={isBn ? "রোজা চিহ্নিত করুন" : "Toggle Fasted"}
                          >
                            <CheckCircle2 className='w-4 h-4' />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ESSENTIAL RAMADAN DUAS & NIYYAH */}
        {activeTab === "duas" && (
          <div className='space-y-6 mb-12'>
            {/* 1. Fasting Intention / Niyyah */}
            <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8'>
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center gap-2.5'>
                  <div className='w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold'>
                    ১
                  </div>
                  <h3 className='text-lg font-black text-gray-900'>
                    {isBn
                      ? "রোজার নিয়ত (সেহরির দোয়া)"
                      : "Intention for Fasting (Niyyah)"}
                  </h3>
                </div>
                <button
                  onClick={() =>
                    handleCopy(
                      "نَوَيْتُ أَنْ أَصُومَ غَدًا مِنْ شَهْرِ رَمَضَانَ الْمُبَارَكِ فَرْضًا لَكَ يَا اللهُ فَتَقَبَّلْ مِنِّي إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ",
                      "niyyah",
                    )
                  }
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition'
                >
                  {copiedKey === "niyyah" ? (
                    <>
                      <Check className='w-3.5 h-3.5 text-emerald-600' />
                      <span className='text-emerald-600'>
                        {isBn ? "কপি হয়েছে" : "Copied"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className='w-3.5 h-3.5' />
                      <span>{isBn ? "কপি করুন" : "Copy"}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Arabic Text */}
              <div className='bg-emerald-50/50 rounded-2xl p-6 text-right font-serif text-2xl sm:text-3xl text-emerald-950 leading-relaxed tracking-wide my-4 border border-emerald-100'>
                نَوَيْتُ أَنْ أَصُومَ غَدًا مِنْ شَهْرِ رَمَضَانَ الْمُبَارَكِ
                فَرْضًا لَكَ يَا اللهُ فَتَقَبَّلْ مِنِّي إِنَّكَ أَنْتَ
                السَّمِيعُ الْعَلِيمُ
              </div>

              {/* Transliteration */}
              <div className='mb-3'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "উচ্চারণ:" : "Pronunciation:"}
                </div>
                <p className='text-sm font-semibold text-gray-800 italic mt-0.5 leading-relaxed'>
                  {isBn
                    ? "নাওয়াইতু আন আছুমা গাদাম মিন শাহরি রামাদানাল মুবারাকি ফারদাল্লাকা ইয়া আল্লাহু ফাতাকাব্বাল মিন্নি ইন্নাকা আনতাস সামিউল আলিম।"
                    : "Nawaitu an asuma ghadan min shahri ramadanal mubaraki fardal laka ya Allahu fataqabbal minni innaka antas sami'ul 'aleem."}
                </p>
              </div>

              {/* Translation */}
              <div className='pt-3 border-t border-gray-100'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "অর্থ:" : "Meaning:"}
                </div>
                <p className='text-sm text-gray-700 mt-0.5 leading-relaxed'>
                  {isBn
                    ? "হে আল্লাহ! আমি আগামীকাল পবিত্র রমজান মাসের তোমার নির্ধারিত ফরজ রোজা রাখার নিয়ত করলাম। অতএব তুমি আমার রোজা কবুল করো, নিশ্চয়ই তুমি সর্বশ্রোতা ও সর্বজ্ঞ।"
                    : "O Allah! I intend to fast tomorrow for the blessed month of Ramadan as an obligation to You, so accept it from me; indeed You are the All-Hearing, All-Knowing."}
                </p>
              </div>
            </div>

            {/* 2. Iftar Dua */}
            <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8'>
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center gap-2.5'>
                  <div className='w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold'>
                    ২
                  </div>
                  <h3 className='text-lg font-black text-gray-900'>
                    {isBn ? "ইফতারের দোয়া" : "Dua for Breaking Fast (Iftar)"}
                  </h3>
                </div>
                <button
                  onClick={() =>
                    handleCopy(
                      "اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ",
                      "iftar",
                    )
                  }
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition'
                >
                  {copiedKey === "iftar" ? (
                    <>
                      <Check className='w-3.5 h-3.5 text-emerald-600' />
                      <span className='text-emerald-600'>
                        {isBn ? "কপি হয়েছে" : "Copied"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className='w-3.5 h-3.5' />
                      <span>{isBn ? "কপি করুন" : "Copy"}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Arabic Text */}
              <div className='bg-amber-50/50 rounded-2xl p-6 text-right font-serif text-2xl sm:text-3xl text-amber-950 leading-relaxed tracking-wide my-4 border border-amber-100'>
                اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ
              </div>

              {/* Transliteration */}
              <div className='mb-3'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "উচ্চারণ:" : "Pronunciation:"}
                </div>
                <p className='text-sm font-semibold text-gray-800 italic mt-0.5 leading-relaxed'>
                  {isBn
                    ? "আল্লাহুম্মা লাকা ছুমতু ওয়া আলা রিযক্বিকা আফতারতু।"
                    : "Allahumma laka sumtu wa 'ala rizqika aftartu."}
                </p>
              </div>

              {/* Translation */}
              <div className='pt-3 border-t border-gray-100'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "অর্থ:" : "Meaning:"}
                </div>
                <p className='text-sm text-gray-700 mt-0.5 leading-relaxed'>
                  {isBn
                    ? "হে আল্লাহ! আমি তোমার সন্তুষ্টির জন্যই রোজা রেখেছিলাম এবং তোমার দেয়া রিজিক দ্বারাই ইফতার করছি।"
                    : "O Allah, for You I have fasted, and with Your provision I break my fast. (Abu Dawood 2358)"}
                </p>
              </div>
            </div>

            {/* 3. Dua after Iftar */}
            <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8'>
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center gap-2.5'>
                  <div className='w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold'>
                    ৩
                  </div>
                  <h3 className='text-lg font-black text-gray-900'>
                    {isBn
                      ? "ইফতার করার পর তৃষ্ণা দূর হওয়ার দোয়া"
                      : "Dua After Breaking the Fast"}
                  </h3>
                </div>
                <button
                  onClick={() =>
                    handleCopy(
                      "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ شَاءَ اللَّهُ",
                      "afterIftar",
                    )
                  }
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition'
                >
                  {copiedKey === "afterIftar" ? (
                    <>
                      <Check className='w-3.5 h-3.5 text-emerald-600' />
                      <span className='text-emerald-600'>
                        {isBn ? "কপি হয়েছে" : "Copied"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className='w-3.5 h-3.5' />
                      <span>{isBn ? "কপি করুন" : "Copy"}</span>
                    </>
                  )}
                </button>
              </div>

              <div className='bg-blue-50/50 rounded-2xl p-6 text-right font-serif text-2xl sm:text-3xl text-blue-950 leading-relaxed tracking-wide my-4 border border-blue-100'>
                ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الأَجْرُ إِنْ
                شَاءَ اللَّهُ
              </div>

              <div className='mb-3'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "উচ্চারণ:" : "Pronunciation:"}
                </div>
                <p className='text-sm font-semibold text-gray-800 italic mt-0.5 leading-relaxed'>
                  {isBn
                    ? "জাহাবাজ জামাউ ওয়াবতাল্লাতিল উরুকু ওয়া সাবাতাল আজরু ইনশাআল্লাহ।"
                    : "Zahabadh-dhama'u wabtallatil 'urooqu wa thabatal ajru in sha Allah."}
                </p>
              </div>

              <div className='pt-3 border-t border-gray-100'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "অর্থ:" : "Meaning:"}
                </div>
                <p className='text-sm text-gray-700 mt-0.5 leading-relaxed'>
                  {isBn
                    ? "পিপাসা দূর হলো, শিরা-উপশিরা সিক্ত হলো এবং ইনশাআল্লাহ নেক কাজের পুরস্কার নির্ধারিত হলো। (সুনানে আবু দাউদ ২৩৫৭)"
                    : "The thirst has gone, the veins are moistened, and the reward is confirmed, if Allah wills. (Sunan Abi Dawud 2357)"}
                </p>
              </div>
            </div>

            {/* 4. Dua for Laylatul Qadr */}
            <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8'>
              <div className='flex items-center justify-between mb-4'>
                <div className='flex items-center gap-2.5'>
                  <div className='w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold'>
                    ৪
                  </div>
                  <h3 className='text-lg font-black text-gray-900'>
                    {isBn
                      ? "শবে কদর ও শেষ দশকের দোয়া"
                      : "Dua for Laylatul Qadr (Night of Decree)"}
                  </h3>
                </div>
                <button
                  onClick={() =>
                    handleCopy(
                      "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
                      "qadr",
                    )
                  }
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 transition'
                >
                  {copiedKey === "qadr" ? (
                    <>
                      <Check className='w-3.5 h-3.5 text-emerald-600' />
                      <span className='text-emerald-600'>
                        {isBn ? "কপি হয়েছে" : "Copied"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className='w-3.5 h-3.5' />
                      <span>{isBn ? "কপি করুন" : "Copy"}</span>
                    </>
                  )}
                </button>
              </div>

              <div className='bg-purple-50/50 rounded-2xl p-6 text-right font-serif text-2xl sm:text-3xl text-purple-950 leading-relaxed tracking-wide my-4 border border-purple-100'>
                اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي
              </div>

              <div className='mb-3'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "উচ্চারণ:" : "Pronunciation:"}
                </div>
                <p className='text-sm font-semibold text-gray-800 italic mt-0.5 leading-relaxed'>
                  {isBn
                    ? "আল্লাহুম্মা ইন্নাকা আফুউন তুহিব্বুল আফওয়া ফা'ফু আন্নী।"
                    : "Allahumma innaka 'afuwwun tuhibbul 'afwa fa'fu 'anni."}
                </p>
              </div>

              <div className='pt-3 border-t border-gray-100'>
                <div className='text-xs font-bold text-gray-500 uppercase'>
                  {isBn ? "অর্থ:" : "Meaning:"}
                </div>
                <p className='text-sm text-gray-700 mt-0.5 leading-relaxed'>
                  {isBn
                    ? "হে আল্লাহ! নিশ্চয়ই আপনি ক্ষমাশীল, আপনি ক্ষমা করতে ভালোবাসেন। অতএব আপনি আমাকে ক্ষমা করে দিন। (জামে তিরমিজি ৩৫১৩)"
                    : "O Allah, You are Forgiving and love forgiveness, so forgive me. (Jami` at-Tirmidhi 3513)"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ESSENTIAL RAMADAN MASALA & RULES */}
        {activeTab === "masala" && (
          <div className='space-y-6 mb-12'>
            {/* Category 1: What does NOT break fast */}
            <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8'>
              <div className='flex items-center gap-3 mb-4'>
                <div className='w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center'>
                  <ShieldCheck className='w-5 h-5 text-emerald-700' />
                </div>
                <div>
                  <h3 className='text-base font-black text-gray-900'>
                    {isBn
                      ? "যেসব কারণে রোজা ভাঙে না (বিশুদ্ধ মত)"
                      : "Matters that DO NOT Break the Fast"}
                  </h3>
                  <p className='text-xs text-gray-500'>
                    {isBn
                      ? "দৈনন্দিন সাধারণ চিকিৎসাগত ও শারীরিক অবস্থা"
                      : "Common medical, dental and bodily circumstances"}
                  </p>
                </div>
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2'>
                {[
                  {
                    titleBn: "ইনজেকশন ও ইনসুলিন নেওয়া",
                    descBn:
                      "শরীরে শক্তি বৃদ্ধির জন্য নয় এমন সাধারণ অ্যান্টিবায়োটিক, ব্যথানাশক ইনজেকশন বা ডায়াবেটিসের ইনসুলিন চামড়ার নিচে বা মাংসে নিলে রোজা ভাঙবে না।",
                    titleEn: "Injections & Insulin",
                    descEn:
                      "Medical injections (intramuscular or subcutaneous) and insulin for diabetes do not break the fast as they do not provide food or nourishment.",
                  },
                  {
                    titleBn: "চোখ ও কানের ড্রপ ব্যবহার",
                    descBn:
                      "চোখে বা কানে ড্রপ ব্যবহারের ফলে গলায় বা জিহ্বায় সামান্য স্বাদ অনুভূত হলেও রোজা ভাঙবে না।",
                    titleEn: "Eye & Ear Drops",
                    descEn:
                      "Using medicinal eye or ear drops does not invalidate the fast even if a faint taste reaches the back of the throat.",
                  },
                  {
                    titleBn: "রক্ত পরীক্ষা বা রক্ত দেওয়া",
                    descBn:
                      "চিকিৎসার প্রয়োজনে রক্ত পরীক্ষা করতে রক্ত দিলে অথবা কাউকে রক্ত দান করলে রোজা ভাঙবে না (যদি অতিরিক্ত দুর্বল হয়ে পড়ার আশঙ্কা না থাকে)।",
                    titleEn: "Blood Tests & Donation",
                    descEn:
                      "Giving blood for tests or donating blood does not invalidate fasting, provided it does not cause severe physical exhaustion.",
                  },
                  {
                    titleBn: "অনিচ্ছাকৃত বমি হওয়া",
                    descBn:
                      "অনিচ্ছাকৃতভাবে বা মুখে বমি চলে আসলে রোজা ভাঙবে না। তবে নিজে ইচ্ছা করে মুখ ভরে বমি করলে কাজা ওয়াজিব হবে।",
                    titleEn: "Involuntary Vomiting",
                    descEn:
                      "Involuntary vomiting does not break the fast. Deliberately inducing vomiting fills the mouth breaks the fast and requires a makeup (Qada).",
                  },
                  {
                    titleBn: "মিসওয়াক বা পেস্ট দিয়ে ব্রাশ করা",
                    descBn:
                      "রোজা অবস্থায় মিসওয়াক করা সুন্নত। পেস্ট দিয়ে ব্রাশ করলে যদি পেস্ট গিলে না ফেলা হয় তবে রোজা ভাঙবে না (মাকরূহ এড়িয়ে সতর্ক থাকা উত্তম)।",
                    titleEn: "Miswak & Toothbrushing",
                    descEn:
                      "Using a Miswak is sunnah at all times during fasting. Brushing with paste does not break the fast as long as none is swallowed.",
                  },
                  {
                    titleBn: "ভুলবশত কিছু খেয়ে বা পান করে ফেলা",
                    descBn:
                      "রোজার কথা সম্পূর্ণ ভুলে গিয়ে খাবার খেলে বা পানি পান করলে রোজা ভাঙবে না। মনে পড়ার সাথে সাথেই খাওয়া বন্ধ করতে হবে।",
                    titleEn: "Eating or Drinking Forgetfully",
                    descEn:
                      "If someone eats or drinks out of genuine forgetfulness, their fast is valid. They must stop immediately upon remembering.",
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className='bg-gray-50/80 rounded-2xl p-4 border border-gray-100'
                  >
                    <div className='flex items-start gap-2.5'>
                      <Check className='w-4 h-4 text-emerald-600 mt-0.5 shrink-0' />
                      <div>
                        <h4 className='text-xs font-bold text-gray-900'>
                          {isBn ? item.titleBn : item.titleEn}
                        </h4>
                        <p className='text-xs text-gray-600 mt-1 leading-relaxed'>
                          {isBn ? item.descBn : item.descEn}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category 2: What Requires Qada Only vs Kaffarah */}
            <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8'>
              <div className='flex items-center gap-3 mb-4'>
                <div className='w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center'>
                  <AlertCircle className='w-5 h-5 text-amber-700' />
                </div>
                <div>
                  <h3 className='text-base font-black text-gray-900'>
                    {isBn
                      ? "কাজা ও কাফফারার বিধান"
                      : "Rules of Qada (Makeup) and Kaffarah"}
                  </h3>
                  <p className='text-xs text-gray-500'>
                    {isBn
                      ? "কোন ক্ষেত্রে শুধুমাত্র ১টি রোজা কাজা করতে হয় এবং কোন ক্ষেত্রে কাফফারা লাগে"
                      : "When single makeup is due versus strict 60-day expiation"}
                  </p>
                </div>
              </div>

              <div className='space-y-4 pt-2'>
                <div className='bg-amber-50/60 rounded-2xl p-4 border border-amber-200/80'>
                  <h4 className='text-xs font-bold text-amber-950 flex items-center gap-2'>
                    <span className='w-2 h-2 rounded-full bg-amber-600' />
                    <span>
                      {isBn
                        ? "শুধুমাত্র ১টি রোজা কাজা ওয়াজিব হওয়ার কারণ:"
                        : "When Only Qada (Single Makeup) is Required:"}
                    </span>
                  </h4>
                  <ul className='text-xs text-gray-700 mt-2 space-y-1.5 list-disc list-inside leading-relaxed'>
                    <li>
                      {isBn
                        ? "রোগ বা শারীরিক অসুস্থতার কারণে রোজা ভেঙে ফেলা।"
                        : "Breaking fast due to acute sickness or medical necessity."}
                    </li>
                    <li>
                      {isBn
                        ? "সফরের (ভ্রমণ) কারণে রোজা রাখতে না পারা।"
                        : "Missing fasts due to legitimate travel (Safar)."}
                    </li>
                    <li>
                      {isBn
                        ? "গর্ভবতী বা স্তন্যদানকারী মা যদি সন্তানের বা নিজের ক্ষতির আশঙ্কা করেন।"
                        : "Pregnant or breastfeeding mothers fearing harm for themselves or their infant."}
                    </li>
                    <li>
                      {isBn
                        ? "ইচ্ছা করে কুলি করার সময় পেটে পানি চলে যাওয়া।"
                        : "Accidental swallowing of water during mouth rinsing."}
                    </li>
                    <li>
                      {isBn
                        ? "সেহরি বা ইফতারের সময় ভুল ধারণা করে আগে খেয়ে ফেলা বা দেরিতে বন্ধ করা।"
                        : "Eating due to mistake in Sehri or Iftar clock."}
                    </li>
                  </ul>
                </div>

                <div className='bg-red-50/50 rounded-2xl p-4 border border-red-200/80'>
                  <h4 className='text-xs font-bold text-red-950 flex items-center gap-2'>
                    <span className='w-2 h-2 rounded-full bg-red-600' />
                    <span>
                      {isBn
                        ? "কাজা ও কাফফারা (টানা ৬০ দিন রোজা রাখা) ওয়াজিব হওয়ার কারণ:"
                        : "When Both Qada and Kaffarah (60 consecutive days) are Required:"}
                    </span>
                  </h4>
                  <p className='text-xs text-gray-700 mt-2 leading-relaxed'>
                    {isBn
                      ? "পবিত্র রমজান মাসে কোনো গ্রহণযোগ্য অজুহাত (যেমন রোগ বা সফর) ছাড়া জেনেশুনে ইচ্ছাকৃতভাবে খাদ্য বা পানীয় গ্রহণ করলে অথবা বৈবাহিক সম্পর্কে লিপ্ত হলে ১টি রোজা কাজা করার পাশাপাশি কাফফারা হিসেবে টানা ৬০ দিন রোজা রাখতে হবে (বা ৬০ জন মিসকিনকে খাবার খাওয়াতে হবে)।"
                      : "Deliberately and intentionally eating, drinking, or engaging in intimacy during daylight of Ramadan without any valid excuse incurs a heavy expiation: 1 makeup fast PLUS fasting 60 consecutive days or feeding 60 needy persons."}
                  </p>
                </div>
              </div>
            </div>

            {/* Category 3: Tarabi Prayer & Fitrah */}
            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
              <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6'>
                <div className='flex items-center gap-2.5 mb-3'>
                  <Sparkles className='w-5 h-5 text-emerald-700' />
                  <h4 className='text-sm font-black text-gray-900'>
                    {isBn
                      ? "তারাবীহ নামাজের বিধান"
                      : "Tarabi Prayer Guidelines"}
                  </h4>
                </div>
                <p className='text-xs text-gray-600 leading-relaxed'>
                  {isBn
                    ? "রমজান মাসের প্রতি রাতে এশার ফরজ ও সুন্নতের পর এবং বিতর নামাজের পূর্বে ২০ রাকাত তারাবীহ নামাজ সুন্নতে মুয়াক্কাদা। প্রতি ২ রাকাত পর সালাম ফিরিয়ে ৪ রাকাত পর পর কিছুটা সময় বিশ্রাম নেওয়া ও দোয়া পড়া উত্তম।"
                    : "Tarabi prayer is an emphasized Sunnah prayed each night of Ramadan following the Isha prayer and before Witr. It is prayed in units of 2 rakats, with brief rest and remembrance every 4 rakats."}
                </p>
              </div>

              <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6'>
                <div className='flex items-center gap-2.5 mb-3'>
                  <Heart className='w-5 h-5 text-amber-700' />
                  <h4 className='text-sm font-black text-gray-900'>
                    {isBn
                      ? "সাদাকাতুল ফিতর (ফিতরা)"
                      : "Sadaqat al-Fitr Guidelines"}
                  </h4>
                </div>
                <p className='text-xs text-gray-600 leading-relaxed'>
                  {isBn
                    ? "ঈদুল ফিতরের দিন সুবহে সাদেকের সময় যার নিকট প্রয়োজনের অতিরিক্ত নিসাব পরিমাণ সম্পদ থাকবে, তার নিজের ও পোষ্যদের পক্ষ থেকে ফিতরা আদায় করা ওয়াজিব। ঈদের নামাজের পূর্বেই গরিব-মিসকিনদের মাঝে ফিতরা আদায় করা উত্তম।"
                    : "Sadaqat al-Fitr is an obligatory charity due before the Eid al-Fitr prayer on behalf of every Muslim possessing wealth beyond basic necessities, purifying the fast and helping the needy."}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DAILY RAMADAN AMOL CHECKLIST */}
        {activeTab === "tracker" && (
          <div className='bg-white rounded-3xl border border-gray-200/90 shadow-sm p-6 md:p-8 mb-12'>
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100'>
              <div>
                <h3 className='text-lg font-black text-gray-900'>
                  {isBn
                    ? "আজকের রমজান আমল চেকলিস্ট"
                    : "Daily Ramadan Deeds Checklist"}
                </h3>
                <p className='text-xs text-gray-500 mt-0.5'>
                  {isBn
                    ? "প্রতিদিনের ফরজ ও নফল ইবাদতগুলো ট্র্যাক করে রমজানের পূর্ণ বরকত লাভ করুন।"
                    : "Track your daily mandatory and voluntary deeds to maximize your blessings."}
                </p>
              </div>

              <div className='flex items-center gap-3'>
                <div className='text-right'>
                  <div className='text-xs text-gray-400 font-bold uppercase'>
                    {isBn ? "অগ্রগতি" : "Score"}
                  </div>
                  <div className='text-sm font-black text-emerald-800'>
                    {totalAmolCompleted} / 8 {isBn ? "সম্পন্ন" : "Done"}
                  </div>
                </div>
                <div className='w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm border border-emerald-200'>
                  {Math.round((totalAmolCompleted / 8) * 100)}%
                </div>
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              {[
                {
                  key: "salah5",
                  titleBn: "৫ ওয়াক্ত নামাজ জামাতে আদায়",
                  titleEn: "5 Daily Prayers (Salah)",
                  descBn: "ফজর, জোহর, আসর, মাগরিব ও এশা যথাসময়ে আদায়।",
                  descEn: "Offered Fajr, Dhuhr, Asr, Maghrib and Isha on time.",
                },
                {
                  key: "tarabi",
                  titleBn: "তারাবীহ নামাজ আদায়",
                  titleEn: "Tarabi Prayers",
                  descBn: "এশার পর আগ্রহের সাথে তারাবীহর নামাজ সম্পন্ন করা।",
                  descEn: "Completed Tarabi prayers with devotion.",
                },
                {
                  key: "tahajjud",
                  titleBn: "তাহাজ্জুদ নামাজ ও দোয়া",
                  titleEn: "Tahajjud & Early Dua",
                  descBn:
                    "সেহরির পূর্বে শেষ রাতের নিভৃতে আল্লাহর দরবারে রোনাজারি।",
                  descEn: "Night prayer and repentance before Sehri.",
                },
                {
                  key: "quran",
                  titleBn: "কুরআন তিলাওয়াত ও তাদাব্বুর",
                  titleEn: "Quran Recitation",
                  descBn:
                    "অর্থ ও উপলব্ধি সহকারে অন্তত ১ পারা বা নির্দিষ্ট অংশ পাঠ।",
                  descEn:
                    "Read Quran recitation with translation/understanding.",
                },
                {
                  key: "dhikr",
                  titleBn: "সকাল-সন্ধ্যার মাসনুন জিকির",
                  titleEn: "Morning & Evening Adhkar",
                  descBn:
                    "সুবহানাল্লাহ, আলহামদুলিল্লাহ, আল্লাহু আকবার ও তাসবিহ।",
                  descEn: "Maintained regular remembrances and tasbih.",
                },
                {
                  key: "duaPreIftar",
                  titleBn: "ইফতারের পূর্বমুহূর্তের দোয়া",
                  titleEn: "Pre-Iftar Supplication",
                  descBn:
                    "ইফতারের ঠিক পূর্বে দোয়া কবুলের বিশেষ সময়ে মোনাজাত।",
                  descEn:
                    "Supplicated during the golden moment just before breaking fast.",
                },
                {
                  key: "istighfar",
                  titleBn: "১০০ বার ইস্তেগফার ও দরূদ পাঠ",
                  titleEn: "100x Istighfar & Durood",
                  descBn:
                    "আস্তাগফিরুল্লাহ ও রাসুলুল্লাহ (সা.)-এর উপর দরূদ শরিফ।",
                  descEn:
                    "Recited Astaghfirullah and Durood Sharif upon the Prophet (PBUH).",
                },
                {
                  key: "sadaqah",
                  titleBn: "দৈনিক সদকা ও কল্যাণমূলক কাজ",
                  titleEn: "Daily Charity (Sadaqah)",
                  descBn:
                    "কাউকে ইফতার করানো, দান করা বা কোনো বান্দার উপকার সাধন।",
                  descEn:
                    "Provided iftar, gave charity or helped someone in need.",
                },
              ].map((item) => {
                const isChecked = !!dailyAmol[item.key];
                return (
                  <button
                    key={item.key}
                    onClick={() => toggleAmol(item.key)}
                    className={`flex items-start gap-3.5 p-4 rounded-2xl border text-left transition-all ${
                      isChecked
                        ? "bg-emerald-50/80 border-emerald-300 shadow-xs"
                        : "bg-gray-50/70 border-gray-200/80 hover:bg-white hover:border-emerald-200"
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition ${
                        isChecked
                          ? "bg-emerald-700 text-white"
                          : "border-2 border-gray-300 bg-white"
                      }`}
                    >
                      {isChecked && <Check className='w-4 h-4' />}
                    </div>
                    <div>
                      <div
                        className={`text-xs font-bold ${isChecked ? "text-emerald-950 line-through" : "text-gray-900"}`}
                      >
                        {isBn ? item.titleBn : item.titleEn}
                      </div>
                      <p className='text-[11px] text-gray-500 mt-0.5 leading-relaxed'>
                        {isBn ? item.descBn : item.descEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* DISTRICT SELECTOR MODAL */}
        {showDistrictModal && (
          <div className='fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4'>
            <div className='bg-white rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-200 overflow-hidden'>
              <div className='p-5 border-b border-gray-100 flex items-center justify-between'>
                <div>
                  <h3 className='text-base font-black text-gray-900'>
                    {isBn ? "জেলা নির্বাচন করুন" : "Select District"}
                  </h3>
                  <p className='text-xs text-gray-500 mt-0.5'>
                    {isBn
                      ? "বাংলাদেশের যেকোনো জেলার সঠিক সেহরি ও ইফতারের সময়সূচি পেতে জেলা বাছুন।"
                      : "Choose your district to update Sehri & Iftar timings accurately."}
                  </p>
                </div>
                <button
                  onClick={() => setShowDistrictModal(false)}
                  className='w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition'
                >
                  ✕
                </button>
              </div>

              {/* District Search */}
              <div className='p-4 border-b border-gray-100'>
                <input
                  type='text'
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder={
                    isBn
                      ? "জেলার নাম দিয়ে খুঁজুন (যেমন: ঢাকা, গাজীপুর, চট্টগ্রাম)..."
                      : "Search by district name (e.g. Dhaka, Gazipur)..."
                  }
                  className='w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 outline-none focus:border-[#06513f] focus:bg-white transition'
                />
              </div>

              {/* Districts List */}
              <div className='overflow-y-auto p-3 divide-y divide-gray-100 flex-1'>
                {visibleDistricts.map((d) => {
                  const isSelected = selectedDistrict.id === d.id;
                  const sehriSign =
                    d.sehriOffset > 0
                      ? `+${d.sehriOffset}`
                      : `${d.sehriOffset}`;
                  const iftarSign =
                    d.iftarOffset > 0
                      ? `+${d.iftarOffset}`
                      : `${d.iftarOffset}`;
                  return (
                    <button
                      key={d.id}
                      onClick={() => selectDistrict(d)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition ${
                        isSelected
                          ? "bg-emerald-50 text-emerald-950 font-bold"
                          : "hover:bg-gray-50 text-gray-800"
                      }`}
                    >
                      <div>
                        <div className='text-xs font-bold'>
                          {isBn ? d.nameBn : d.nameEn}
                        </div>
                        <div className='text-[10px] text-gray-400'>
                          {isBn
                            ? `${d.divisionBn} বিভাগ`
                            : `${d.divisionEn} Division`}
                        </div>
                      </div>

                      <div className='flex items-center gap-2 text-[11px] font-semibold text-gray-500'>
                        <span className='bg-gray-100 px-2 py-0.5 rounded-md'>
                          {isBn
                            ? `সেহরি: ${sehriSign} মি.`
                            : `Sehri: ${sehriSign}m`}
                        </span>
                        <span className='bg-gray-100 px-2 py-0.5 rounded-md'>
                          {isBn
                            ? `ইফতার: ${iftarSign} মি.`
                            : `Iftar: ${iftarSign}m`}
                        </span>
                        {isSelected && (
                          <Check className='w-4 h-4 text-emerald-700 ml-1' />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

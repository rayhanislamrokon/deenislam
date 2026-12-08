"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {compassHeading, coordinateLabel, validCoordinates} from "../lib/qibla-device";
import {
  Compass,
  Navigation,
  MapPin,
  Locate,
  RotateCw,
  Info,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  Globe,
  Smartphone,
  Sun,
  Shield,
  HelpCircle,
  Copy,
  Check,
  Search,
  ExternalLink,
  Sliders,
  CheckCheck,
} from "lucide-react";

// Kaaba Coordinates (Makkah, Saudi Arabia)
const KAABA_COORDS = {
  lat: 21.422487,
  lng: 39.826206,
  nameEn: "Holy Kaaba, Al-Masjid al-Haram, Makkah",
  nameBn: "পবিত্র কাবা শরীফ, মসজিদুল হারাম, মক্কা মুকাররমা",
};

export interface CityPreset {
  id: string;
  nameEn: string;
  nameBn: string;
  countryEn: string;
  countryBn: string;
  region: "bangladesh" | "middle_east" | "south_asia" | "europe" | "americas" | "east_asia" | "africa" | "oceania";
  lat: number;
  lng: number;
}

// Comprehensive Global Database: All Bangladesh Divisions + All Major Countries & Capitals Worldwide
export const GLOBAL_CITIES: CityPreset[] = [
  // --- BANGLADESH (All 8 Divisions & Key Districts) ---
  { id: "dhaka", nameEn: "Dhaka", nameBn: "ঢাকা", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.8103, lng: 90.4125 },
  { id: "chittagong", nameEn: "Chattogram (Chittagong)", nameBn: "চট্টগ্রাম", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 22.3569, lng: 91.7832 },
  { id: "sylhet", nameEn: "Sylhet", nameBn: "সিলেট", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 24.8949, lng: 91.8687 },
  { id: "rajshahi", nameEn: "Rajshahi", nameBn: "রাজশাহী", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 24.3636, lng: 88.6241 },
  { id: "khulna", nameEn: "Khulna", nameBn: "খুলনা", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 22.8456, lng: 89.5403 },
  { id: "barishal", nameEn: "Barishal", nameBn: "বরিশাল", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 22.701, lng: 90.3535 },
  { id: "rangpur", nameEn: "Rangpur", nameBn: "রংপুর", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 25.7439, lng: 89.2752 },
  { id: "mymensingh", nameEn: "Mymensingh", nameBn: "ময়মনসিংহ", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 24.7471, lng: 90.4203 },
  { id: "cumilla", nameEn: "Cumilla", nameBn: "কুমিল্লা", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.4607, lng: 91.1809 },
  { id: "bogura", nameEn: "Bogura", nameBn: "বগুড়া", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 24.8465, lng: 89.3777 },
  { id: "coxsbazar", nameEn: "Cox's Bazar", nameBn: "কক্সবাজার", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 21.4272, lng: 92.0058 },
  { id: "gazipur", nameEn: "Gazipur", nameBn: "গাজীপুর", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.9999, lng: 90.4203 },
  { id: "narayanganj", nameEn: "Narayanganj", nameBn: "নারায়ণগঞ্জ", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.6238, lng: 90.5 },
  { id: "jashore", nameEn: "Jashore (Jessore)", nameBn: "যশোর", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.1664, lng: 89.2137 },
  { id: "dinajpur", nameEn: "Dinajpur", nameBn: "দিনাজপুর", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 25.6217, lng: 88.6355 },
  { id: "tangail", nameEn: "Tangail", nameBn: "টাঙ্গাইল", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 24.2513, lng: 89.9167 },
  { id: "brahmanbaria", nameEn: "Brahmanbaria", nameBn: "ব্রাহ্মণবাড়িয়া", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.9571, lng: 91.1119 },
  { id: "pabna", nameEn: "Pabna", nameBn: "পাবনা", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 24.0064, lng: 89.2372 },
  { id: "kushtia", nameEn: "Kushtia", nameBn: "কুষ্টিয়া", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.9013, lng: 89.1205 },
  { id: "noakhali", nameEn: "Noakhali", nameBn: "নোয়াখালী", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 22.8696, lng: 91.0991 },
  { id: "feni", nameEn: "Feni", nameBn: "ফেনী", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.0159, lng: 91.3976 },
  { id: "faridpur", nameEn: "Faridpur", nameBn: "ফরিদপুর", countryEn: "Bangladesh", countryBn: "বাংলাদেশ", region: "bangladesh", lat: 23.6071, lng: 89.8429 },

  // --- MIDDLE EAST (The Holy Lands & Gulf Nations) ---
  { id: "makkah", nameEn: "Makkah (Mecca)", nameBn: "মক্কা মুকাররমা", countryEn: "Saudi Arabia", countryBn: "সৌদি আরব", region: "middle_east", lat: 21.4225, lng: 39.8262 },
  { id: "madinah", nameEn: "Madinah (Medina)", nameBn: "মদিনা মুনাওয়ারা", countryEn: "Saudi Arabia", countryBn: "সৌদি আরব", region: "middle_east", lat: 24.4672, lng: 39.6111 },
  { id: "riyadh", nameEn: "Riyadh", nameBn: "রিয়াদ", countryEn: "Saudi Arabia", countryBn: "সৌদি আরব", region: "middle_east", lat: 24.7136, lng: 46.6753 },
  { id: "jeddah", nameEn: "Jeddah", nameBn: "জেদ্দা", countryEn: "Saudi Arabia", countryBn: "সৌদি আরব", region: "middle_east", lat: 21.5433, lng: 39.1728 },
  { id: "dammam", nameEn: "Dammam", nameBn: "দাম্মাম", countryEn: "Saudi Arabia", countryBn: "সৌদি আরব", region: "middle_east", lat: 26.4207, lng: 50.0888 },
  { id: "dubai", nameEn: "Dubai", nameBn: "দুবাই", countryEn: "United Arab Emirates", countryBn: "সংযুক্ত আরব আমিরাত", region: "middle_east", lat: 25.2048, lng: 55.2708 },
  { id: "abudhabi", nameEn: "Abu Dhabi", nameBn: "আবুধাবি", countryEn: "United Arab Emirates", countryBn: "সংযুক্ত আরব আমিরাত", region: "middle_east", lat: 24.4539, lng: 54.3773 },
  { id: "sharjah", nameEn: "Sharjah", nameBn: "শারজাহ", countryEn: "United Arab Emirates", countryBn: "সংযুক্ত আরব আমিরাত", region: "middle_east", lat: 25.3463, lng: 55.4209 },
  { id: "doha", nameEn: "Doha", nameBn: "দোহা", countryEn: "Qatar", countryBn: "কাতার", region: "middle_east", lat: 25.2854, lng: 51.531 },
  { id: "kuwaitcity", nameEn: "Kuwait City", nameBn: "কুয়েত সিটি", countryEn: "Kuwait", countryBn: "কুয়েত", region: "middle_east", lat: 29.3759, lng: 47.9774 },
  { id: "manama", nameEn: "Manama", nameBn: "মানামা", countryEn: "Bahrain", countryBn: "বাহরাইন", region: "middle_east", lat: 26.2285, lng: 50.586 },
  { id: "muscat", nameEn: "Muscat", nameBn: "মাস্কাট", countryEn: "Oman", countryBn: "ওমান", region: "middle_east", lat: 23.588, lng: 58.3829 },
  { id: "jerusalem", nameEn: "Jerusalem (Al-Quds)", nameBn: "আল-কুদস (জেরুজালেম)", countryEn: "Palestine", countryBn: "ফিলিস্তিন", region: "middle_east", lat: 31.7683, lng: 35.2137 },
  { id: "amman", nameEn: "Amman", nameBn: "আম্মান", countryEn: "Jordan", countryBn: "জর্ডান", region: "middle_east", lat: 31.9454, lng: 35.9284 },
  { id: "beirut", nameEn: "Beirut", nameBn: "বৈরুত", countryEn: "Lebanon", countryBn: "লেবানন", region: "middle_east", lat: 33.8938, lng: 35.5018 },
  { id: "baghdad", nameEn: "Baghdad", nameBn: "বাগদাদ", countryEn: "Iraq", countryBn: "ইরাক", region: "middle_east", lat: 33.3152, lng: 44.3661 },
  { id: "tehran", nameEn: "Tehran", nameBn: "তেহরান", countryEn: "Iran", countryBn: "ইরান", region: "middle_east", lat: 35.6892, lng: 51.389 },
  { id: "istanbul", nameEn: "Istanbul", nameBn: "ইস্তাম্বুল", countryEn: "Turkey", countryBn: "তুরস্ক", region: "middle_east", lat: 41.0082, lng: 28.9784 },
  { id: "ankara", nameEn: "Ankara", nameBn: "আঙ্কারা", countryEn: "Turkey", countryBn: "তুরস্ক", region: "middle_east", lat: 39.9334, lng: 32.8597 },
  { id: "konya", nameEn: "Konya", nameBn: "কোনিয়া", countryEn: "Turkey", countryBn: "তুরস্ক", region: "middle_east", lat: 37.8746, lng: 32.4932 },

  // --- SOUTH ASIA ---
  { id: "karachi", nameEn: "Karachi", nameBn: "করাচি", countryEn: "Pakistan", countryBn: "পাকিস্তান", region: "south_asia", lat: 24.8607, lng: 67.0011 },
  { id: "lahore", nameEn: "Lahore", nameBn: "লাহোর", countryEn: "Pakistan", countryBn: "পাকিস্তান", region: "south_asia", lat: 31.5204, lng: 74.3587 },
  { id: "islamabad", nameEn: "Islamabad", nameBn: "ইসলামাবাদ", countryEn: "Pakistan", countryBn: "পাকিস্তান", region: "south_asia", lat: 33.6844, lng: 73.0479 },
  { id: "peshawar", nameEn: "Peshawar", nameBn: "পেশোয়ার", countryEn: "Pakistan", countryBn: "পাকিস্তান", region: "south_asia", lat: 34.0151, lng: 71.5249 },
  { id: "delhi", nameEn: "Delhi (New Delhi)", nameBn: "দিল্লি", countryEn: "India", countryBn: "ভারত", region: "south_asia", lat: 28.6139, lng: 77.209 },
  { id: "mumbai", nameEn: "Mumbai", nameBn: "মুম্বাই", countryEn: "India", countryBn: "ভারত", region: "south_asia", lat: 19.076, lng: 72.8777 },
  { id: "kolkata", nameEn: "Kolkata", nameBn: "কলকাতা", countryEn: "India", countryBn: "ভারত", region: "south_asia", lat: 22.5726, lng: 88.3639 },
  { id: "hyderabad_in", nameEn: "Hyderabad", nameBn: "হায়দ্রাবাদ", countryEn: "India", countryBn: "ভারত", region: "south_asia", lat: 17.385, lng: 78.4867 },
  { id: "lucknow", nameEn: "Lucknow", nameBn: "লখনউ", countryEn: "India", countryBn: "ভারত", region: "south_asia", lat: 26.8467, lng: 80.9462 },
  { id: "srinagar", nameEn: "Srinagar (Kashmir)", nameBn: "শ্রীনগর (কাশ্মীর)", countryEn: "India", countryBn: "ভারত", region: "south_asia", lat: 34.0837, lng: 74.7973 },
  { id: "colombo", nameEn: "Colombo", nameBn: "কলম্বো", countryEn: "Sri Lanka", countryBn: "শ্রীলঙ্কা", region: "south_asia", lat: 6.9271, lng: 79.8612 },
  { id: "male", nameEn: "Male", nameBn: "মালে", countryEn: "Maldives", countryBn: "মালদ্বীপ", region: "south_asia", lat: 4.1755, lng: 73.5093 },
  { id: "kabul", nameEn: "Kabul", nameBn: "কাবুল", countryEn: "Afghanistan", countryBn: "আফগানিস্তান", region: "south_asia", lat: 34.5553, lng: 69.2075 },

  // --- SOUTHEAST & EAST ASIA ---
  { id: "kualalumpur", nameEn: "Kuala Lumpur", nameBn: "কুয়ালালামপুর", countryEn: "Malaysia", countryBn: "মালয়েশিয়া", region: "east_asia", lat: 3.139, lng: 101.6869 },
  { id: "penang", nameEn: "Penang", nameBn: "পেনাং", countryEn: "Malaysia", countryBn: "মালয়েশিয়া", region: "east_asia", lat: 5.4141, lng: 100.3288 },
  { id: "jakarta", nameEn: "Jakarta", nameBn: "জাকার্তা", countryEn: "Indonesia", countryBn: "ইন্দোনেশিয়া", region: "east_asia", lat: -6.2088, lng: 106.8456 },
  { id: "surabaya", nameEn: "Surabaya", nameBn: "সুরাবায়া", countryEn: "Indonesia", countryBn: "ইন্দোনেশিয়া", region: "east_asia", lat: -7.2575, lng: 112.7521 },
  { id: "bandung", nameEn: "Bandung", nameBn: "বান্দুং", countryEn: "Indonesia", countryBn: "ইন্দোনেশিয়া", region: "east_asia", lat: -6.9175, lng: 107.6191 },
  { id: "singapore", nameEn: "Singapore", nameBn: "সিঙ্গাপুর", countryEn: "Singapore", countryBn: "সিঙ্গাপুর", region: "east_asia", lat: 1.3521, lng: 103.8198 },
  { id: "bangkok", nameEn: "Bangkok", nameBn: "ব্যাংকক", countryEn: "Thailand", countryBn: "থাইল্যান্ড", region: "east_asia", lat: 13.7563, lng: 100.5018 },
  { id: "bandar", nameEn: "Bandar Seri Begawan", nameBn: "বন্দর সেরি বেগাওয়ান", countryEn: "Brunei", countryBn: "ব্রুনাই", region: "east_asia", lat: 4.9031, lng: 114.9398 },
  { id: "tashkent", nameEn: "Tashkent", nameBn: "তাসখন্দ", countryEn: "Uzbekistan", countryBn: "উজবেকিস্তান", region: "east_asia", lat: 41.2995, lng: 69.2401 },
  { id: "samarkand", nameEn: "Samarkand", nameBn: "সমরকন্দ", countryEn: "Uzbekistan", countryBn: "উজবেকিস্তান", region: "east_asia", lat: 39.627, lng: 66.9749 },
  { id: "baku", nameEn: "Baku", nameBn: "বাকু", countryEn: "Azerbaijan", countryBn: "আজারবাইজান", region: "east_asia", lat: 40.4093, lng: 49.8671 },
  { id: "tokyo", nameEn: "Tokyo", nameBn: "টোকিও", countryEn: "Japan", countryBn: "জাপান", region: "east_asia", lat: 35.6762, lng: 139.6503 },
  { id: "seoul", nameEn: "Seoul", nameBn: "সিউল", countryEn: "South Korea", countryBn: "দক্ষিণ কোরিয়া", region: "east_asia", lat: 37.5665, lng: 126.978 },
  { id: "beijing", nameEn: "Beijing", nameBn: "বেইজিং", countryEn: "China", countryBn: "চীন", region: "east_asia", lat: 39.9042, lng: 116.4074 },

  // --- EUROPE ---
  { id: "london", nameEn: "London", nameBn: "লন্ডন", countryEn: "United Kingdom", countryBn: "যুক্তরাজ্য", region: "europe", lat: 51.5074, lng: -0.1278 },
  { id: "birmingham", nameEn: "Birmingham", nameBn: "বার্মিংহাম", countryEn: "United Kingdom", countryBn: "যুক্তরাজ্য", region: "europe", lat: 52.4862, lng: -1.8904 },
  { id: "manchester", nameEn: "Manchester", nameBn: "ম্যানচেস্টার", countryEn: "United Kingdom", countryBn: "যুক্তরাজ্য", region: "europe", lat: 53.4808, lng: -2.2426 },
  { id: "paris", nameEn: "Paris", nameBn: "প্যারিস", countryEn: "France", countryBn: "ফ্রান্স", region: "europe", lat: 48.8566, lng: 2.3522 },
  { id: "berlin", nameEn: "Berlin", nameBn: "বার্লিন", countryEn: "Germany", countryBn: "জার্মানি", region: "europe", lat: 52.52, lng: 13.405 },
  { id: "frankfurt", nameEn: "Frankfurt", nameBn: "ফ্রাঙ্কফুর্ট", countryEn: "Germany", countryBn: "জার্মানি", region: "europe", lat: 50.1109, lng: 8.6821 },
  { id: "munich", nameEn: "Munich", nameBn: "মিউনিখ", countryEn: "Germany", countryBn: "জার্মানি", region: "europe", lat: 48.1351, lng: 11.582 },
  { id: "rome", nameEn: "Rome", nameBn: "রোম", countryEn: "Italy", countryBn: "ইতালি", region: "europe", lat: 41.9028, lng: 12.4964 },
  { id: "milan", nameEn: "Milan", nameBn: "মিলান", countryEn: "Italy", countryBn: "ইতালি", region: "europe", lat: 45.4642, lng: 9.19 },
  { id: "madrid", nameEn: "Madrid", nameBn: "মাদ্রিদ", countryEn: "Spain", countryBn: "স্পেন", region: "europe", lat: 40.4168, lng: -3.7038 },
  { id: "barcelona", nameEn: "Barcelona", nameBn: "বার্সেলোনা", countryEn: "Spain", countryBn: "স্পেন", region: "europe", lat: 41.3879, lng: 2.1699 },
  { id: "amsterdam", nameEn: "Amsterdam", nameBn: "আমস্টারডাম", countryEn: "Netherlands", countryBn: "নেদারল্যান্ডস", region: "europe", lat: 52.3676, lng: 4.9041 },
  { id: "brussels", nameEn: "Brussels", nameBn: "ব্রাসেলস", countryEn: "Belgium", countryBn: "বেলজিয়াম", region: "europe", lat: 50.8503, lng: 4.3517 },
  { id: "vienna", nameEn: "Vienna", nameBn: "ভিয়েনা", countryEn: "Austria", countryBn: "অস্ট্রিয়া", region: "europe", lat: 48.2082, lng: 16.3738 },
  { id: "zurich", nameEn: "Zurich", nameBn: "জুরিখ", countryEn: "Switzerland", countryBn: "সুইজারল্যান্ড", region: "europe", lat: 47.3769, lng: 8.5417 },
  { id: "stockholm", nameEn: "Stockholm", nameBn: "স্টকহোম", countryEn: "Sweden", countryBn: "সুইডেন", region: "europe", lat: 59.3293, lng: 18.0686 },
  { id: "oslo", nameEn: "Oslo", nameBn: "অসলো", countryEn: "Norway", countryBn: "নরওয়ে", region: "europe", lat: 59.9139, lng: 10.7522 },
  { id: "copenhagen", nameEn: "Copenhagen", nameBn: "কোপেনহেগেন", countryEn: "Denmark", countryBn: "ডেনমার্ক", region: "europe", lat: 55.6761, lng: 12.5683 },
  { id: "dublin", nameEn: "Dublin", nameBn: "ডাবলিন", countryEn: "Ireland", countryBn: "আয়ারল্যান্ড", region: "europe", lat: 53.3498, lng: -6.2603 },
  { id: "moscow", nameEn: "Moscow", nameBn: "মস্কো", countryEn: "Russia", countryBn: "রাশিয়া", region: "europe", lat: 55.7558, lng: 37.6173 },
  { id: "kazan", nameEn: "Kazan", nameBn: "কাজান", countryEn: "Russia", countryBn: "রাশিয়া", region: "europe", lat: 55.8304, lng: 49.0661 },
  { id: "sarajevo", nameEn: "Sarajevo", nameBn: "সারায়েভো", countryEn: "Bosnia & Herzegovina", countryBn: "বসনিয়া ও হার্জেগোভিনা", region: "europe", lat: 43.8563, lng: 18.4131 },

  // --- NORTH & SOUTH AMERICA ---
  { id: "newyork", nameEn: "New York", nameBn: "নিউ ইয়র্ক", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 40.7128, lng: -74.006 },
  { id: "losangeles", nameEn: "Los Angeles", nameBn: "লস অ্যাঞ্জেলেস", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 34.0522, lng: -118.2437 },
  { id: "chicago", nameEn: "Chicago", nameBn: "শিকাগো", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 41.8781, lng: -87.6298 },
  { id: "houston", nameEn: "Houston", nameBn: "হিউস্টন", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 29.7604, lng: -95.3698 },
  { id: "dallas", nameEn: "Dallas", nameBn: "ডালাস", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 32.7767, lng: -96.797 },
  { id: "washington", nameEn: "Washington D.C.", nameBn: "ওয়াশিংটন ডিসি", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 38.9072, lng: -77.0369 },
  { id: "atlanta", nameEn: "Atlanta", nameBn: "আটলান্টা", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 33.749, lng: -84.388 },
  { id: "detroit", nameEn: "Detroit (Dearborn)", nameBn: "ডেট্রয়েট", countryEn: "United States", countryBn: "যুক্তরাষ্ট্র", region: "americas", lat: 42.3314, lng: -83.0458 },
  { id: "toronto", nameEn: "Toronto", nameBn: "টরন্টো", countryEn: "Canada", countryBn: "কানাডা", region: "americas", lat: 43.6532, lng: -79.3832 },
  { id: "montreal", nameEn: "Montreal", nameBn: "মন্ট্রিল", countryEn: "Canada", countryBn: "কানাডা", region: "americas", lat: 45.5017, lng: -73.5673 },
  { id: "vancouver", nameEn: "Vancouver", nameBn: "ভ্যাঙ্কুভার", countryEn: "Canada", countryBn: "কানাডা", region: "americas", lat: 49.2827, lng: -123.1207 },
  { id: "calgary", nameEn: "Calgary", nameBn: "ক্যালগারি", countryEn: "Canada", countryBn: "কানাডা", region: "americas", lat: 51.0447, lng: -114.0719 },
  { id: "ottawa", nameEn: "Ottawa", nameBn: "অটোয়া", countryEn: "Canada", countryBn: "কানাডা", region: "americas", lat: 45.4215, lng: -75.6972 },
  { id: "mexicocity", nameEn: "Mexico City", nameBn: "মেক্সিকো সিটি", countryEn: "Mexico", countryBn: "মেক্সিকো", region: "americas", lat: 19.4326, lng: -99.1332 },
  { id: "saopaulo", nameEn: "São Paulo", nameBn: "সাঁও পাওলো", countryEn: "Brazil", countryBn: "ব্রাজিল", region: "americas", lat: -23.5505, lng: -46.6333 },
  { id: "buenosaires", nameEn: "Buenos Aires", nameBn: "বুয়েনস আইরেস", countryEn: "Argentina", countryBn: "আর্জেন্টিনা", region: "americas", lat: -34.6037, lng: -58.3816 },

  // --- AFRICA ---
  { id: "cairo", nameEn: "Cairo", nameBn: "কায়রো", countryEn: "Egypt", countryBn: "মিশর", region: "africa", lat: 30.0444, lng: 31.2357 },
  { id: "alexandria", nameEn: "Alexandria", nameBn: "আলেকজান্দ্রিয়া", countryEn: "Egypt", countryBn: "মিশর", region: "africa", lat: 31.2001, lng: 29.9187 },
  { id: "casablanca", nameEn: "Casablanca", nameBn: "কাসাব্লাঙ্কা", countryEn: "Morocco", countryBn: "মরক্কো", region: "africa", lat: 33.5731, lng: -7.5898 },
  { id: "rabat", nameEn: "Rabat", nameBn: "রাবাত", countryEn: "Morocco", countryBn: "মরক্কো", region: "africa", lat: 34.0209, lng: -6.8416 },
  { id: "algiers", nameEn: "Algiers", nameBn: "আলজিয়ার্স", countryEn: "Algeria", countryBn: "আলজেরিয়া", region: "africa", lat: 36.7538, lng: 3.0588 },
  { id: "tunis", nameEn: "Tunis", nameBn: "তিউনিস", countryEn: "Tunisia", countryBn: "তিউনিসিয়া", region: "africa", lat: 36.8065, lng: 10.1815 },
  { id: "tripoli", nameEn: "Tripoli", nameBn: "ত্রিপোলি", countryEn: "Libya", countryBn: "লিবিয়া", region: "africa", lat: 32.8872, lng: 13.1913 },
  { id: "khartoum", nameEn: "Khartoum", nameBn: "খার্তুম", countryEn: "Sudan", countryBn: "সুদান", region: "africa", lat: 15.5007, lng: 32.5599 },
  { id: "johannesburg", nameEn: "Johannesburg", nameBn: "জোহানেসবার্গ", countryEn: "South Africa", countryBn: "দক্ষিণ আফ্রিকা", region: "africa", lat: -26.2041, lng: 28.0473 },
  { id: "capetown", nameEn: "Cape Town", nameBn: "কেপটাউন", countryEn: "South Africa", countryBn: "দক্ষিণ আফ্রিকা", region: "africa", lat: -33.9249, lng: 18.4241 },
  { id: "durban", nameEn: "Durban", nameBn: "ডারবান", countryEn: "South Africa", countryBn: "দক্ষিণ আফ্রিকা", region: "africa", lat: -29.8587, lng: 31.0218 },
  { id: "lagos", nameEn: "Lagos", nameBn: "লাগোস", countryEn: "Nigeria", countryBn: "নাইজেরিয়া", region: "africa", lat: 6.5244, lng: 3.3792 },
  { id: "nairobi", nameEn: "Nairobi", nameBn: "নাইরোবি", countryEn: "Kenya", countryBn: "কেনিয়া", region: "africa", lat: -1.2921, lng: 36.8219 },

  // --- OCEANIA ---
  { id: "sydney", nameEn: "Sydney", nameBn: "সিডনি", countryEn: "Australia", countryBn: "অস্ট্রেলিয়া", region: "oceania", lat: -33.8688, lng: 151.2093 },
  { id: "melbourne", nameEn: "Melbourne", nameBn: "মেলবোর্ন", countryEn: "Australia", countryBn: "অস্ট্রেলিয়া", region: "oceania", lat: -37.8136, lng: 144.9631 },
  { id: "brisbane", nameEn: "Brisbane", nameBn: "ব্রিসবেন", countryEn: "Australia", countryBn: "অস্ট্রেলিয়া", region: "oceania", lat: -27.4698, lng: 153.0251 },
  { id: "perth", nameEn: "Perth", nameBn: "পার্থ", countryEn: "Australia", countryBn: "অস্ট্রেলিয়া", region: "oceania", lat: -31.9505, lng: 115.8605 },
  { id: "auckland", nameEn: "Auckland", nameBn: "অকল্যান্ড", countryEn: "New Zealand", countryBn: "নিউজিল্যান্ড", region: "oceania", lat: -36.8485, lng: 174.7633 },
];

const rad = (val: number) => (val * Math.PI) / 180;
const deg = (val: number) => (val * 180) / Math.PI;
const normalize = (val: number) => ((val % 360) + 360) % 360;

// Spherical Forward Azimuth calculation for mathematically exact Qibla bearing
export function calculateQiblaBearing(lat: number, lng: number): number {
  // If already at or very close to Kaaba
  const dist = Math.hypot(lat - KAABA_COORDS.lat, lng - KAABA_COORDS.lng);
  if (dist < 0.001) return 0;

  const phi1 = rad(lat);
  const phi2 = rad(KAABA_COORDS.lat);
  const deltaLambda = rad(KAABA_COORDS.lng - lng);
  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
  return normalize(deg(Math.atan2(y, x)));
}

// Great-circle Haversine distance in kilometers
export function calculateDistanceKm(lat: number, lng: number): number {
  const R = 6371; // Earth radius in km
  const dLat = rad(KAABA_COORDS.lat - lat);
  const dLng = rad(KAABA_COORDS.lng - lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rad(lat)) * Math.cos(rad(KAABA_COORDS.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Human readable direction descriptor
export function getDirectionDescriptor(bearing: number, isBn: boolean): { code: string; name: string } {
  const points = [
    { code: "N", en: "North", bn: "উত্তর" },
    { code: "NNE", en: "North-Northeast", bn: "উত্তর-উত্তর-পূর্ব" },
    { code: "NE", en: "Northeast", bn: "উত্তর-পূর্ব" },
    { code: "ENE", en: "East-Northeast", bn: "পূর্ব-উত্তর-পূর্ব" },
    { code: "E", en: "East", bn: "পূর্ব" },
    { code: "ESE", en: "East-Southeast", bn: "পূর্ব-দক্ষিণ-পূর্ব" },
    { code: "SE", en: "Southeast", bn: "দক্ষিণ-পূর্ব" },
    { code: "SSE", en: "South-Southeast", bn: "দক্ষিণ-দক্ষিণ-পূর্ব" },
    { code: "S", en: "South", bn: "দক্ষিণ" },
    { code: "SSW", en: "South-Southwest", bn: "দক্ষিণ-দক্ষিণ-পশ্চিম" },
    { code: "SW", en: "Southwest", bn: "দক্ষিণ-পশ্চিম" },
    { code: "WSW", en: "West-Southwest", bn: "পশ্চিম-দক্ষিণ-পশ্চিম" },
    { code: "W", en: "West", bn: "পশ্চিম" },
    { code: "WNW", en: "West-Northwest", bn: "পশ্চিম-উত্তর-পশ্চিম" },
    { code: "NW", en: "Northwest", bn: "উত্তর-পশ্চিম" },
    { code: "NNW", en: "North-Northwest", bn: "উত্তর-উত্তর-পশ্চিম" },
  ];
  const idx = Math.round(bearing / 22.5) % 16;
  const p = points[idx] || points[0];
  return { code: p.code, name: isBn ? p.bn : p.en };
}

// Global TimeZone to City map for instant 0ms Country & City Auto-selection
const TIMEZONE_TO_CITY: Record<string, string> = {
  // Bangladesh
  "Asia/Dhaka": "dhaka",
  // Saudi Arabia & Gulf
  "Asia/Riyadh": "riyadh",
  "Asia/Dubai": "dubai",
  "Asia/Qatar": "doha",
  "Asia/Kuwait": "kuwaitcity",
  "Asia/Bahrain": "manama",
  "Asia/Muscat": "muscat",
  "Asia/Amman": "amman",
  "Asia/Beirut": "beirut",
  "Asia/Baghdad": "baghdad",
  "Asia/Tehran": "tehran",
  "Asia/Jerusalem": "jerusalem",
  "Asia/Gaza": "jerusalem",
  "Asia/Hebron": "jerusalem",
  // South Asia
  "Asia/Karachi": "karachi",
  "Asia/Kolkata": "delhi",
  "Asia/Calcutta": "delhi",
  "Asia/Colombo": "colombo",
  "Asia/Kabul": "kabul",
  "Indian/Maldives": "male",
  // Southeast & East Asia
  "Asia/Kuala_Lumpur": "kualalumpur",
  "Asia/Jakarta": "jakarta",
  "Asia/Pontianak": "jakarta",
  "Asia/Makassar": "jakarta",
  "Asia/Jayapura": "jakarta",
  "Asia/Singapore": "singapore",
  "Asia/Bangkok": "bangkok",
  "Asia/Brunei": "bandar",
  "Asia/Tashkent": "tashkent",
  "Asia/Samarkand": "samarkand",
  "Asia/Baku": "baku",
  "Asia/Tokyo": "tokyo",
  "Asia/Seoul": "seoul",
  "Asia/Shanghai": "beijing",
  "Asia/Hong_Kong": "beijing",
  // Europe
  "Europe/London": "london",
  "Europe/Belfast": "london",
  "Europe/Paris": "paris",
  "Europe/Berlin": "berlin",
  "Europe/Rome": "rome",
  "Europe/Madrid": "madrid",
  "Europe/Amsterdam": "amsterdam",
  "Europe/Brussels": "brussels",
  "Europe/Vienna": "vienna",
  "Europe/Zurich": "zurich",
  "Europe/Stockholm": "stockholm",
  "Europe/Oslo": "oslo",
  "Europe/Copenhagen": "copenhagen",
  "Europe/Dublin": "dublin",
  "Europe/Moscow": "moscow",
  "Europe/Istanbul": "istanbul",
  "Europe/Sarajevo": "sarajevo",
  // Americas
  "America/New_York": "newyork",
  "America/Detroit": "detroit",
  "America/Chicago": "chicago",
  "America/Los_Angeles": "losangeles",
  "America/Toronto": "toronto",
  "America/Montreal": "montreal",
  "America/Vancouver": "vancouver",
  "America/Mexico_City": "mexicocity",
  "America/Sao_Paulo": "saopaulo",
  "America/Buenos_Aires": "buenosaires",
  // Africa
  "Africa/Cairo": "cairo",
  "Africa/Casablanca": "casablanca",
  "Africa/Algiers": "algiers",
  "Africa/Tunis": "tunis",
  "Africa/Tripoli": "tripoli",
  "Africa/Khartoum": "khartoum",
  "Africa/Johannesburg": "johannesburg",
  "Africa/Lagos": "lagos",
  "Africa/Nairobi": "nairobi",
  // Oceania
  "Australia/Sydney": "sydney",
  "Australia/Melbourne": "melbourne",
  "Australia/Brisbane": "brisbane",
  "Australia/Perth": "perth",
  "Pacific/Auckland": "auckland",
};

interface OnlineSearchResult {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
}

export function QiblaWorkspace({
  language = "en",
  onBack,
}: {
  language?: string;
  onBack?: () => void;
}) {
  const isBn = language === "bn";

  // Coordinates & Location State
  const [selectedCityId, setSelectedCityId] = useState<string>("dhaka");
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 23.8103,
    lng: 90.4125,
  });
  const [locationName, setLocationName] = useState<string>("Dhaka, Bangladesh");
  const [locationType, setLocationType] = useState<"preset" | "auto" | "gps" | "custom" | "search">("auto");
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string>("");

  const locationChosen = useRef(false);
  const locationRequest = useRef(0);

  // Compass Heading & Sensors
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [hasCompassSensor, setHasCompassSensor] = useState<boolean>(false);
  const [sensorPermission, setSensorPermission] = useState<"unknown" | "prompt" | "granted" | "denied">("unknown");
  const [copied, setCopied] = useState<boolean>(false);

  // Search & City Picker State
  const [showCityPicker, setShowCityPicker] = useState<boolean>(false);
  const [cityFilter, setCityFilter] = useState<string>("");
  const [activeRegion, setActiveRegion] = useState<string>("all");
  const [onlineResults, setOnlineResults] = useState<OnlineSearchResult[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState<boolean>(false);

  // Custom Coordinate Inputs
  const [showCustomCoords, setShowCustomCoords] = useState<boolean>(false);
  const [customLat, setCustomLat] = useState<string>("23.8103");
  const [customLng, setCustomLng] = useState<string>("90.4125");

  // Manual simulation heading for desktop users
  const [simulatedHeading, setSimulatedHeading] = useState<number>(0);
  const [isManualSim, setIsManualSim] = useState<boolean>(false);

  // 1. AUTOMATIC COUNTRY & CITY AUTO-SELECTION ON LOAD
  useEffect(() => {
    let isMounted = true;
    if (locationChosen.current) return;

    const autoDetectCountryAndCity = async () => {
      // Step 1: 0ms Instant Detection from Browser's TimeZone (covers entire globe)
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (tz && TIMEZONE_TO_CITY[tz]) {
          const cityKey = TIMEZONE_TO_CITY[tz];
          const preset = GLOBAL_CITIES.find((c) => c.id === cityKey);
          if (preset && isMounted) {
            setSelectedCityId(preset.id);
            setCoords({ lat: preset.lat, lng: preset.lng });
            setLocationName(
              `${isBn ? preset.nameBn : preset.nameEn}, ${isBn ? preset.countryBn : preset.countryEn}`
            );
            setLocationType("auto");
          }
        }
      } catch {
        // Continue to IP detection
      }

      // Step 2: High-accuracy IP Geolocation (Detects user's actual Country & City without prompting)
      try {
        const res = await fetch("https://ipwho.is/", {signal: AbortSignal.timeout(8000)}).catch(() => null);
        if (res && res.ok) {
          const data = await res.json();
          if (!isMounted || locationChosen.current) return;
          if (data && data.success && data.latitude && data.longitude && isMounted) {
            const cityName = data.city || data.region || "";
            const countryName = data.country || "";
            setCoords({ lat: data.latitude, lng: data.longitude });
            setLocationName(
              cityName && countryName
                ? `${cityName}, ${countryName}`
                : countryName || `${data.latitude.toFixed(4)}° N, ${data.longitude.toFixed(4)}° E`
            );
            setLocationType("auto");

            const matched = GLOBAL_CITIES.find(
              (c) =>
                c.nameEn.toLowerCase() === cityName.toLowerCase() ||
                c.countryEn.toLowerCase() === countryName.toLowerCase()
            );
            if (matched && isMounted) {
              setSelectedCityId(matched.id);
            }
            return;
          }
        }

        // Secondary fallback IP Service
        const res2 = await fetch("https://freeipapi.com/api/json", {signal: AbortSignal.timeout(8000)}).catch(() => null);
        if (res2 && res2.ok) {
          const data2 = await res2.json();
          if (!isMounted || locationChosen.current) return;
          if (data2 && data2.latitude && data2.longitude && isMounted) {
            const cityName = data2.cityName || "";
            const countryName = data2.countryName || "";
            setCoords({ lat: data2.latitude, lng: data2.longitude });
            setLocationName(
              cityName && countryName
                ? `${cityName}, ${countryName}`
                : countryName || `${data2.latitude.toFixed(4)}° N, ${data2.longitude.toFixed(4)}° E`
            );
            setLocationType("auto");
          }
        }
      } catch {
        // If offline, default fallback to Dhaka or Timezone
        if (isMounted && !locationChosen.current && locationName === "Detecting Location...") {
          setLocationName(isBn ? "ঢাকা, বাংলাদেশ" : "Dhaka, Bangladesh");
          setCoords({ lat: 23.8103, lng: 90.4125 });
          setLocationType("preset");
        }
      }
    };

    void autoDetectCountryAndCity();

    // Check if browser permission was already granted previously
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions.query({ name: "geolocation" as PermissionName }).then((p) => {
        if (p.state === "granted" && isMounted && !locationChosen.current) {
          navigator.geolocation.getCurrentPosition((pos) => {
            if (isMounted && !locationChosen.current) {
              setLocationName(coordinateLabel(pos.coords.latitude, pos.coords.longitude));
              setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
              setLocationType("gps");
            }
          });
        }
      }).catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [isBn]);

  // Computed Qibla Math
  const qiblaBearing = useMemo(() => calculateQiblaBearing(coords.lat, coords.lng), [coords]);
  const distanceKm = useMemo(() => calculateDistanceKm(coords.lat, coords.lng), [coords]);
  const directionDesc = useMemo(() => getDirectionDescriptor(qiblaBearing, isBn), [qiblaBearing, isBn]);

  // Active heading being used (either hardware sensor or manual sim)
  const currentHeading = hasCompassSensor ? deviceHeading : isManualSim ? simulatedHeading : 0;

  // Relative angle: how much the compass needle rotates
  const relativeAngle = normalize(qiblaBearing - currentHeading);
  const signedDiff = ((relativeAngle + 540) % 360) - 180;
  const isAligned = hasCompassSensor && Math.abs(signedDiff) <= 5;

  // Debounced Online Geocoding for ANY city or country in the world
  useEffect(() => {
    if (!cityFilter.trim() || cityFilter.trim().length < 2) {
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingOnline(true);
      try {
        // Try Open-Meteo Geocoding API first (fastest, CORS enabled, global coverage)
        const meteoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            cityFilter.trim()
          )}&count=8&language=${isBn ? "bn" : "en"}&format=json`
        );
        if (meteoRes.ok) {
          const data = await meteoRes.json();
          if (data && Array.isArray(data.results) && data.results.length > 0) {
            const parsed: OnlineSearchResult[] = data.results.map((r: { id: number; name: string; country?: string; admin1?: string; latitude: number; longitude: number }) => ({
              id: `geo-${r.id}`,
              name: [r.name, r.admin1].filter(Boolean).join(", "),
              country: r.country || "World",
              lat: r.latitude,
              lng: r.longitude,
            }));
            setOnlineResults(parsed);
            setIsSearchingOnline(false);
            return;
          }
        }

        // Fallback to OpenStreetMap Nominatim
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            cityFilter.trim()
          )}&limit=6&addressdetails=1`
        );
        if (nomRes.ok) {
          const nomData = await nomRes.json();
          if (Array.isArray(nomData)) {
            const parsed: OnlineSearchResult[] = nomData.map((item: { place_id: number; display_name: string; lat: string; lon: string; address?: { country?: string } }) => {
              const parts = item.display_name.split(",");
              return {
                id: `nom-${item.place_id}`,
                name: parts.slice(0, 2).join(",").trim(),
                country: item.address?.country || parts.slice(-1)[0]?.trim() || "World",
                lat: parseFloat(item.lat),
                lng: parseFloat(item.lon),
              };
            });
            setOnlineResults(parsed);
          }
        }
      } catch {
        // Network offline or failed
      } finally {
        setIsSearchingOnline(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [cityFilter, isBn]);

  // Try GPS Geolocation on user demand
  const handleDetectGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError(isBn ? "আপনার ব্রাউজারে লোকেশন সুবিধা সমর্থিত নয়।" : "Geolocation is not supported by your browser.");
      return;
    }
    locationChosen.current = true;
    const request = ++locationRequest.current;
    setGpsLoading(true);
    setGpsError("");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (request !== locationRequest.current) return;
        const { latitude, longitude } = pos.coords;
        setLocationName(coordinateLabel(latitude, longitude));
        setCoords({ lat: latitude, lng: longitude });
        setLocationType("gps");
        setSelectedCityId("");
        setGpsLoading(false);

        // Reverse geocoding attempt
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
            { headers: { "Accept-Language": isBn ? "bn,en" : "en" } }
          );
          if (res.ok) {
            const data = await res.json();
            if (request !== locationRequest.current) return;
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.district ||
              data.address?.state ||
              "";
            const country = data.address?.country || "";
            if (city && country) {
              setLocationName(`${city}, ${country}`);
            } else if (data.display_name) {
              setLocationName(data.display_name.split(",").slice(0, 2).join(","));
            } else {
              setLocationName(`${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E`);
            }
          } else {
            setLocationName(`${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E`);
          }
        } catch {
          setLocationName(`${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E`);
        }
      },
      (err) => {
        if (request !== locationRequest.current) return;
        setGpsLoading(false);
        if (err.code === 1) {
          setGpsError(isBn ? "লোকেশন অনুমতি প্রত্যাখ্যান করা হয়েছে। তালিকার শহর থেকে নির্বাচন করুন।" : "Location access was denied. Please select your city from the list.");
        } else {
          setGpsError(isBn ? "লোকেশন পাওয়া যায়নি। অনুগ্রহ করে শহর বেছে নিন।" : "Unable to retrieve GPS coordinates. Please pick a city.");
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }, [isBn]);

  // Request Mobile Orientation Permissions (Safari / Chrome mobile)
  const requestOrientationPermission = useCallback(async () => {
    const doe = typeof window !== "undefined" ? (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent : undefined;
    if (doe && typeof doe.requestPermission === "function") {
      try {
        const response = await doe.requestPermission();
        if (response === "granted") {
          setSensorPermission("granted");
        } else {
          setSensorPermission("denied");
        }
      } catch {
        setSensorPermission("denied");
      }
    } else {
      setSensorPermission("granted");
    }
  }, []);

  // Listen to Device Orientation events
  useEffect(() => {
    if (typeof window === "undefined") return;

    let sensorFound = false;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const heading = compassHeading(e);
      if (heading !== null) {
        sensorFound = true;
        setHasCompassSensor(true);
        setDeviceHeading(heading);
      }
    };

    window.addEventListener("deviceorientationabsolute" as "deviceorientation", handleOrientation, true);
    window.addEventListener("deviceorientation", handleOrientation, true);

    const timer = setTimeout(() => {
      if (!sensorFound) {
        setHasCompassSensor(false);
      }
    }, 1500);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("deviceorientationabsolute" as "deviceorientation", handleOrientation, true);
      window.removeEventListener("deviceorientation", handleOrientation, true);
    };
  }, []);

  // Handle Preset City Selection
  const selectPresetCity = (city: CityPreset) => {
    locationChosen.current = true;
    locationRequest.current++;
    setGpsLoading(false);
    setSelectedCityId(city.id);
    setCoords({ lat: city.lat, lng: city.lng });
    setLocationName(`${isBn ? city.nameBn : city.nameEn}, ${isBn ? city.countryBn : city.countryEn}`);
    setLocationType("preset");
    setShowCityPicker(false);
    setGpsError("");
  };

  // Handle Online Search Result Selection
  const selectOnlineResult = (res: OnlineSearchResult) => {
    locationChosen.current = true;
    locationRequest.current++;
    setGpsLoading(false);
    setSelectedCityId(res.id);
    setCoords({ lat: res.lat, lng: res.lng });
    setLocationName(`${res.name}, ${res.country}`);
    setLocationType("search");
    setShowCityPicker(false);
    setGpsError("");
  };

  // Handle Custom Coordinate Apply
  const applyCustomCoords = () => {
    const latNum = Number(customLat);
    const lngNum = Number(customLng);
    if (!validCoordinates(customLat, customLng)) {
      alert(isBn ? "অনুগ্রহ করে সঠিক অক্ষাংশ (-৯০ থেকে ৯০) এবং দ্রাঘিমাংশ (-১৮০ থেকে ১৮০) দিন।" : "Please enter valid coordinates: Lat (-90 to 90), Lng (-180 to 180).");
      return;
    }
    locationChosen.current = true;
    locationRequest.current++;
    setGpsLoading(false);
    setGpsError("");
    setCoords({ lat: latNum, lng: lngNum });
    setLocationName(`${latNum.toFixed(4)}° N, ${lngNum.toFixed(4)}° E`);
    setLocationType("custom");
    setSelectedCityId("");
    setShowCityPicker(false);
    setShowCustomCoords(false);
  };

  // Filtered Cities list for preset search
  const filteredPresets = useMemo(() => {
    let list = GLOBAL_CITIES;

    if (activeRegion !== "all") {
      list = list.filter((c) => c.region === activeRegion);
    }

    if (!cityFilter.trim()) return list;

    const q = cityFilter.toLowerCase().trim();
    return list.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.nameBn.includes(q) ||
        c.countryEn.toLowerCase().includes(q) ||
        c.countryBn.includes(q)
    );
  }, [cityFilter, activeRegion]);

  // Turn Instructions
  const turnInstruction = useMemo(() => {
    if (isAligned) {
      return isBn
        ? "মাশাআল্লাহ! আপনি সঠিক কিবলার মুখোমুখি আছেন।"
        : "You are accurately facing the Holy Kaaba!";
    }
    const degRound = Math.round(Math.abs(signedDiff));
    if (hasCompassSensor) {
      return signedDiff > 0
        ? isBn ? `ডান দিকে প্রায় ${degRound}° ঘুরুন` : `Turn ${degRound}° to your Right`
        : isBn ? `বাম দিকে প্রায় ${degRound}° ঘুরুন` : `Turn ${degRound}° to your Left`;
    }
    // Desktop map explanation
    return isBn
      ? `কিবলার দিক: ${qiblaBearing.toFixed(1)}° (${directionDesc.name})`
      : `Qibla Bearing: ${qiblaBearing.toFixed(1)}° (${directionDesc.name})`;
  }, [isAligned, signedDiff, hasCompassSensor, isBn, qiblaBearing, directionDesc.name]);

  const copyBearing = () => {
    navigator.clipboard?.writeText(`${qiblaBearing.toFixed(1)}°`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="qibla-workspace-root mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10 text-gray-900 dark:text-gray-100 font-sans">
      
      {/* 1. HERO QURANIC BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#032e26] via-[#06513f] to-[#043b31] p-6 text-white shadow-xl md:p-10 mb-8 border border-emerald-500/20">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-[#d4af37]/10 blur-3xl" />

        <div className="relative z-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-md mb-4 border border-white/10">
            <Compass className="h-4 w-4 text-[#e9c46a] animate-spin-slow" />
            <span>{isBn ? "আন্তর্জাতিক কিবলা কম্পাস ও দিকদর্শন" : "Global Qibla Direction & Accurate Compass"}</span>
          </div>

          <p
            lang={isBn ? "ar" : "en"}
            dir={isBn ? "rtl" : "ltr"}
            className="mb-4 font-serif text-2xl md:text-3xl lg:text-4xl leading-relaxed text-[#f3d994] drop-shadow-sm font-semibold tracking-wide"
          >
            {isBn
              ? "فَوَلِّ وَجْهَكَ شَطْرَ الْمَسْجِدِ الْحَرَامِ ۚ وَحَيْثُ مَا كُنتُمْ فَوَلُّوا وُجُوهَكُمْ شَطْرَهُ"
              : "“So turn your face toward al-Masjid al-Haram. And wherever you may be, turn your faces toward it in prayer.”"}
          </p>

          <p className="mx-auto max-w-3xl text-sm md:text-base text-emerald-100/90 italic font-serif leading-relaxed">
            {isBn
              ? "“অতএব আপনি মসজিদুল হারামের (কাবার) দিকে আপনার মুখ ফিরিয়ে নিন; এবং তোমরা যেখানেই থাকো না কেন, সালাতের সময় সেদিকেই তোমাদের মুখ ফেরাও।” — সূরা আল-বাক্বারাহ (২:১৪৪)"
              : "— Surah Al-Baqarah (2:144)"}
          </p>
        </div>
      </div>

      {/* 2. LOCATION BAR & CONTROL STRIP */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-4 shadow-sm mb-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Current Location Display */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#076b43] dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400">
                {isBn ? "নির্বাচিত দেশ ও শহর" : "Active Location & Country"}
              </span>
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                locationType === "auto"
                  ? "bg-emerald-100 text-[#06513f] dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                  : locationType === "gps"
                  ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                  : locationType === "search"
                  ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                  : locationType === "custom"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
              }`}>
                {locationType === "auto" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                {locationType === "auto"
                  ? (isBn ? "অটো সনাক্তকৃত (দেশ/শহর)" : "Auto Detected")
                  : locationType === "gps"
                  ? (isBn ? "লাইভ জিপিএস" : "Live GPS")
                  : locationType === "search"
                  ? (isBn ? "বিশ্বব্যাপী অনুসন্ধান" : "Global Search")
                  : locationType === "custom"
                  ? (isBn ? "কাস্টম স্থানাঙ্ক" : "Custom Coords")
                  : (isBn ? "শহর নির্বাচিত" : "Preset City")}
              </span>
            </div>
            <h3 className="text-base md:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              {locationName}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {coords.lat.toFixed(4)}° N, {coords.lng.toFixed(4)}° E
            </p>
          </div>
        </div>

        {/* Action Buttons: GPS, City Picker, Custom Input */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDetectGPS}
            disabled={gpsLoading}
            className="flex items-center gap-2 rounded-xl bg-[#06513f] hover:bg-[#086b54] text-white px-4 py-2.5 text-xs md:text-sm font-semibold transition shadow-sm hover:shadow active:scale-95 disabled:opacity-50"
            title={isBn ? "জিপিএসের মাধ্যমে আমার আসল অবস্থান সনাক্ত করুন" : "Detect exact location via GPS"}
          >
            <Locate className={`h-4 w-4 ${gpsLoading ? "animate-spin" : ""}`} />
            <span>{gpsLoading ? (isBn ? "সনাক্ত হচ্ছে..." : "Locating...") : (isBn ? "আমার অবস্থান খুঁজুন" : "Use My GPS")}</span>
          </button>

          <button
            onClick={() => setShowCityPicker(!showCityPicker)}
            className="flex items-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 hover:border-emerald-500 bg-gray-50 dark:bg-gray-800/80 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 px-4 py-2.5 text-xs md:text-sm font-semibold text-gray-800 dark:text-gray-200 transition"
          >
            <Globe className="h-4 w-4 text-[#076b43] dark:text-emerald-400" />
            <span>{isBn ? "দেশ বা শহর পরিবর্তন" : "Change Country / City"}</span>
            <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform ${showCityPicker ? "rotate-180" : ""}`} />
          </button>

          <button
            onClick={() => setShowCustomCoords(!showCustomCoords)}
            className="flex items-center gap-1.5 rounded-xl border border-gray-300 dark:border-gray-700 hover:border-emerald-500 bg-gray-50 dark:bg-gray-800/80 px-3 py-2.5 text-xs md:text-sm font-medium text-gray-700 dark:text-gray-300 transition"
            title={isBn ? "সরাসরি অক্ষাংশ ও দ্রাঘিমাংশ টাইপ করুন" : "Enter custom latitude & longitude"}
          >
            <Sliders className="h-3.5 w-3.5 text-gray-500" />
            <span>{isBn ? "কাস্টম স্থানাঙ্ক" : "Coords"}</span>
          </button>
        </div>
      </div>

      {/* GPS Error alert if any */}
      {gpsError && (
        <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 p-3.5 text-xs md:text-sm text-amber-800 dark:text-amber-200 flex items-center gap-3">
          <Info className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{gpsError}</span>
        </div>
      )}

      {/* CUSTOM COORDINATES DRAWER */}
      {showCustomCoords && (
        <div className="mb-8 rounded-2xl border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/50 dark:bg-[#0c241e] p-5 shadow-lg animate-in fade-in">
          <h4 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2 mb-3">
            <Sliders className="h-4 w-4 text-[#076b43] dark:text-emerald-400" />
            {isBn ? "কাস্টম অক্ষাংশ ও দ্রাঘিমাংশ দিয়ে কিবলা নির্ণয়" : "Calculate Qibla from Exact GPS Coordinates"}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                {isBn ? "অক্ষাংশ (Latitude -90° to 90°):" : "Latitude (-90° to 90°):"}
              </label>
              <input
                type="number"
                step="any"
                value={customLat}
                onChange={(e) => setCustomLat(e.target.value)}
                placeholder="e.g. 23.8103"
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                {isBn ? "দ্রাঘিমাংশ (Longitude -180° to 180°):" : "Longitude (-180° to 180°):"}
              </label>
              <input
                type="number"
                step="any"
                value={customLng}
                onChange={(e) => setCustomLng(e.target.value)}
                placeholder="e.g. 90.4125"
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={applyCustomCoords}
                className="flex-1 rounded-xl bg-[#06513f] hover:bg-[#086b54] text-white py-2 px-4 text-xs font-semibold transition"
              >
                {isBn ? "কিবলা হিসাব করুন" : "Calculate Qibla"}
              </button>
              <button
                onClick={() => setShowCustomCoords(false)}
                className="rounded-xl border border-gray-300 dark:border-gray-700 py-2 px-3 text-xs"
              >
                {isBn ? "বাতিল" : "Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ALL-COUNTRY SEARCH & PICKER MODAL */}
      {showCityPicker && (
        <div className="mb-8 rounded-2xl border border-emerald-300 dark:border-emerald-800/80 bg-white dark:bg-[#0c241e] p-5 shadow-2xl animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h4 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#076b43] dark:text-emerald-400" />
                {isBn ? "বিশ্বের যেকোনো দেশ বা শহর খুঁজুন" : "Search Any Country or City Worldwide"}
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {isBn ? "যেকোনো দেশ, রাজধানী বা শহরের নাম লিখলেই সঠিক কিবলা পাওয়া যাবে" : "Find exact Qibla for any nation, capital, or city on Earth"}
              </p>
            </div>
            <button
              onClick={() => setShowCityPicker(false)}
              className="rounded-lg p-1.5 text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 font-semibold"
            >
              ✕ {isBn ? "বন্ধ করুন" : "Close"}
            </button>
          </div>

          {/* Search Box with Live Global Autocomplete */}
          <div className="relative mb-4">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-gray-400" />
            <input
              type="text"
              autoFocus
              placeholder={isBn ? "দেশ বা শহরের নাম লিখুন (উদাঃ Saudi Arabia, London, কুষ্টিয়া, France, Tokyo)..." : "Type country, city, or district (e.g. Saudi Arabia, London, Germany, Paris)..."}
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 pl-10 pr-10 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-gray-900 dark:text-white"
            />
            {isSearchingOnline && (
              <RotateCw className="absolute right-3.5 top-3 h-4 w-4 text-emerald-600 animate-spin" />
            )}
          </div>

          {/* Region Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mb-4 overflow-x-auto pb-1 text-xs">
            {[
              { id: "all", en: "All Regions", bn: "সব দেশ" },
              { id: "bangladesh", en: "🇧🇩 Bangladesh", bn: "🇧🇩 বাংলাদেশ" },
              { id: "middle_east", en: "🕋 Middle East", bn: "🕋 মধ্যপ্রাচ্য" },
              { id: "south_asia", en: "🌏 South Asia", bn: "🌏 দক্ষিণ এশিয়া" },
              { id: "europe", en: "🇪🇺 Europe", bn: "🇪🇺 ইউরোপ" },
              { id: "americas", en: "🌎 Americas", bn: "🌎 আমেরিকা" },
              { id: "east_asia", en: "🏯 East Asia", bn: "🏯 পূর্ব এশিয়া" },
              { id: "africa", en: "🌍 Africa", bn: "🌍 আফ্রিকা" },
              { id: "oceania", en: "🦘 Oceania", bn: "🦘 ওশেনিয়া" },
            ].map((reg) => (
              <button
                key={reg.id}
                onClick={() => setActiveRegion(reg.id)}
                className={`px-3 py-1.5 rounded-xl font-medium transition ${
                  activeRegion === reg.id
                    ? "bg-[#06513f] text-white shadow-sm"
                    : "bg-gray-100 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
                }`}
              >
                {isBn ? reg.bn : reg.en}
              </button>
            ))}
          </div>

          {/* Live Online Results (if searching any place in the world) */}
          {onlineResults.length > 0 && (
            <div className="mb-5 rounded-xl border border-purple-200 dark:border-purple-800/60 bg-purple-50/40 dark:bg-purple-950/20 p-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-purple-800 dark:text-purple-300 mb-2 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                {isBn ? "বিশ্বব্যাপী লাইভ সার্চ ফলাফল" : "Worldwide Live Search Matches"}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {onlineResults.map((item) => {
                  const b = calculateQiblaBearing(item.lat, item.lng);
                  const d = calculateDistanceKm(item.lat, item.lng);
                  return (
                    <button
                      key={item.id}
                      onClick={() => selectOnlineResult(item)}
                      className="rounded-xl border border-purple-200 dark:border-purple-800/80 bg-white dark:bg-[#121f1c] hover:border-purple-400 p-2.5 text-left transition hover:shadow-sm"
                    >
                      <div className="font-bold text-xs text-gray-900 dark:text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                        {item.country}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                        <span>কিবলা: {b.toFixed(1)}°</span>
                        <span>{d.toLocaleString()} km</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Curated Global Cities Grid */}
          <div className="max-h-72 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {filteredPresets.map((city) => {
                const b = calculateQiblaBearing(city.lat, city.lng);
                const d = calculateDistanceKm(city.lat, city.lng);
                const isSelected = selectedCityId === city.id;

                return (
                  <button
                    key={city.id}
                    onClick={() => selectPresetCity(city)}
                    className={`rounded-xl px-3 py-2 text-left text-xs transition border ${
                      isSelected
                        ? "border-[#06513f] bg-emerald-50 dark:bg-emerald-950/80 text-[#06513f] dark:text-emerald-300 font-bold shadow-sm"
                        : "border-gray-200 dark:border-gray-800 hover:border-emerald-300 hover:bg-gray-50 dark:hover:bg-gray-800/80 text-gray-800 dark:text-gray-200"
                    }`}
                  >
                    <div className="font-semibold truncate">
                      {isBn ? city.nameBn : city.nameEn}
                    </div>
                    <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                      {isBn ? city.countryBn : city.countryEn}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-[#06513f] dark:text-emerald-400 font-mono">
                      <span>{b.toFixed(1)}°</span>
                      <span className="text-gray-400">{d.toLocaleString()} km</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredPresets.length === 0 && onlineResults.length === 0 && (
              <div className="py-8 text-center text-xs text-gray-500">
                {isSearchingOnline
                  ? (isBn ? "বিশ্বের মানচিত্রে স্থানটি খোঁজা হচ্ছে..." : "Searching global map...")
                  : (isBn ? "কোনো মিল পাওয়া যায়নি। কাস্টম স্থানাঙ্ক ব্যবহার করুন।" : "No matches found. Try entering custom GPS coordinates.")}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. MAIN COMPASS & LIVE STATUS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
        
        {/* LEFT / CENTER: THE HIGH-DEFINITION ISLAMIC COMPASS DIAL */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center p-4">
            
            {/* Outer Soft Decorative Ambient Glow */}
            <div className={`absolute h-72 w-72 md:h-96 md:w-96 rounded-full transition-all duration-700 blur-2xl pointer-events-none ${
              isAligned ? "bg-emerald-500/25 dark:bg-emerald-400/20" : "bg-[#d4af37]/15 dark:bg-emerald-900/30"
            }`} />

            {/* SVG COMPASS DIAL */}
            <div className="relative w-[300px] h-[300px] sm:w-[350px] sm:h-[350px] md:w-[380px] md:h-[380px] select-none">
              <svg
                viewBox="0 0 400 400"
                className="w-full h-full drop-shadow-2xl"
                aria-label="Qibla Compass"
              >
                <defs>
                  {/* Gold Ring Gradient */}
                  <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f7e199" />
                    <stop offset="25%" stopColor="#d4af37" />
                    <stop offset="50%" stopColor="#aa820a" />
                    <stop offset="75%" stopColor="#e9c46a" />
                    <stop offset="100%" stopColor="#b8860b" />
                  </linearGradient>

                  {/* Kaaba Needle Gradient */}
                  <linearGradient id="needleEmerald" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#06513f" />
                    <stop offset="50%" stopColor="#0a8769" />
                    <stop offset="100%" stopColor="#03382c" />
                  </linearGradient>

                  {/* South Needle Gradient */}
                  <linearGradient id="needleSilver" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="50%" stopColor="#cbd5e1" />
                    <stop offset="100%" stopColor="#64748b" />
                  </linearGradient>
                </defs>

                {/* 1. Outer Metallic Bezel */}
                <circle cx="200" cy="200" r="195" fill="none" stroke="url(#goldRing)" strokeWidth="6" />
                <circle cx="200" cy="200" r="188" fill="none" stroke="#043b31" strokeWidth="2" opacity="0.6" />

                {/* 2. Inner Dial Base */}
                <circle cx="200" cy="200" r="186" className="fill-[#fbfdfb] dark:fill-[#081e18]" />

                {/* 3. Subtle Inner Geometric Rosette (Islamic Octagram) */}
                <g opacity="0.12" stroke="#06513f" strokeWidth="1.5" fill="none">
                  <rect x="135" y="135" width="130" height="130" rx="4" />
                  <rect x="135" y="135" width="130" height="130" rx="4" transform="rotate(45 200 200)" />
                  <circle cx="200" cy="200" r="65" />
                  <circle cx="200" cy="200" r="115" strokeDasharray="3 4" />
                </g>

                {/* 4. Degree Ticks around perimeter (every 5° and 10°) */}
                <g>
                  {Array.from({ length: 72 }).map((_, i) => {
                    const angle = i * 5;
                    const isMajor = angle % 30 === 0;
                    const isMedium = angle % 10 === 0;
                    const len = isMajor ? 14 : isMedium ? 9 : 5;
                    const strokeW = isMajor ? 2.5 : isMedium ? 1.5 : 1;
                    const strokeColor = isMajor ? "#06513f" : isMedium ? "#64748b" : "#cbd5e1";

                    return (
                      <line
                        key={i}
                        x1="200"
                        y1="22"
                        x2="200"
                        y2={22 + len}
                        stroke={strokeColor}
                        strokeWidth={strokeW}
                        transform={`rotate(${angle} 200 200)`}
                      />
                    );
                  })}
                </g>

                {/* 5. Major Degree Numbers (every 30°) */}
                <g fontSize="10" fontWeight="600" textAnchor="middle" fill="#64748b" fontFamily="sans-serif">
                  {[30, 60, 120, 150, 210, 240, 300, 330].map((degNum) => {
                    const radAngle = ((degNum - 90) * Math.PI) / 180;
                    const r = 155;
                    const x = 200 + r * Math.cos(radAngle);
                    const y = 200 + r * Math.sin(radAngle) + 3.5;
                    return (
                      <text key={degNum} x={x} y={y}>
                        {degNum}°
                      </text>
                    );
                  })}
                </g>

                {/* 6. Cardinal Directions (N, E, S, W) */}
                <g fontFamily="serif" fontWeight="bold">
                  {/* NORTH */}
                  <text x="200" y="55" fontSize="24" fill="#dc2626" textAnchor="middle">
                    N
                  </text>
                  {/* EAST */}
                  <text x="355" y="208" fontSize="20" className="fill-[#06513f] dark:fill-emerald-300" textAnchor="middle">
                    E
                  </text>
                  {/* SOUTH */}
                  <text x="200" y="360" fontSize="20" className="fill-[#06513f] dark:fill-emerald-300" textAnchor="middle">
                    S
                  </text>
                  {/* WEST */}
                  <text x="45" y="208" fontSize="20" className="fill-[#06513f] dark:fill-emerald-300" textAnchor="middle">
                    W
                  </text>

                  {/* Subcardinals */}
                  <text x="305" y="105" fontSize="11" fill="#94a3b8" textAnchor="middle">NE</text>
                  <text x="305" y="310" fontSize="11" fill="#94a3b8" textAnchor="middle">SE</text>
                  <text x="95" y="310" fontSize="11" fill="#94a3b8" textAnchor="middle">SW</text>
                  <text x="95" y="105" fontSize="11" fill="#94a3b8" textAnchor="middle">NW</text>
                </g>

                {/* 7. ROTATING NEEDLE GROUP (Points to Kaaba Bearing) */}
                <g
                  style={{
                    transform: `rotate(${relativeAngle}deg)`,
                    transformOrigin: "200px 200px",
                    transition: hasCompassSensor ? "transform 0.2s cubic-bezier(0.1, 0.9, 0.2, 1)" : "transform 0.8s cubic-bezier(0.34, 1.56, 0.64, 1)",
                  }}
                >
                  {/* Kaaba Direction Needle (Pointing Forward to Kaaba) */}
                  <path
                    d="M 200 45 L 214 185 L 200 200 L 186 185 Z"
                    fill="url(#needleEmerald)"
                    filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.3))"
                  />
                  {/* Needle Gold Highlight Stripe */}
                  <path d="M 200 45 L 200 200 L 214 185 Z" fill="#d4af37" opacity="0.35" />

                  {/* Opposite Tail (Pointing South) */}
                  <path
                    d="M 200 355 L 211 215 L 200 200 L 189 215 Z"
                    fill="url(#needleSilver)"
                    opacity="0.85"
                  />

                  {/* KAABA EMBLEM AT NEEDLE TIP: Counter-rotated so the Holy Kaaba ALWAYS remains upright! */}
                  <g
                    transform="translate(200, 48) scale(1.15)"
                    style={{
                      transform: `translate(200px, 48px) scale(1.15) rotate(${-relativeAngle}deg)`,
                      transformOrigin: "0px 0px",
                    }}
                  >
                    {/* Golden halo ring behind Kaaba */}
                    <circle cx="0" cy="0" r="22" fill="#d4af37" opacity="0.25" />
                    <circle cx="0" cy="0" r="18" fill="#043b31" stroke="url(#goldRing)" strokeWidth="2" />
                    
                    {/* Stylized Holy Kaaba Cube */}
                    <g transform="translate(-10, -10)">
                      <rect x="2" y="2" width="16" height="16" rx="2" fill="#111827" stroke="#000000" strokeWidth="1" />
                      {/* Kiswah Gold Band */}
                      <rect x="2" y="5" width="16" height="3" fill="#e9c46a" />
                      {/* Bab Al-Kaaba */}
                      <rect x="11" y="9" width="4.5" height="7" rx="0.5" fill="#f7e199" stroke="#aa820a" strokeWidth="0.5" />
                    </g>
                  </g>
                </g>

                {/* 8. Center Jewel Pivot Hub */}
                <circle cx="200" cy="200" r="14" fill="url(#goldRing)" stroke="#043b31" strokeWidth="2" />
                <circle cx="200" cy="200" r="7" fill="#06513f" />
                <circle cx="198" cy="198" r="2.5" fill="#ffffff" opacity="0.8" />
              </svg>
            </div>
          </div>

          {/* Alignment Status Pill */}
          <div className="mt-4 text-center">
            <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 shadow-sm ${
              isAligned
                ? "bg-emerald-600 text-white ring-4 ring-emerald-100 dark:ring-emerald-950/60"
                : "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700"
            }`}>
              {isAligned ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-white animate-bounce" />
                  <span>{turnInstruction}</span>
                </>
              ) : (
                <>
                  <Compass className="h-4 w-4 text-[#076b43] dark:text-emerald-400" />
                  <span>{turnInstruction}</span>
                </>
              )}
            </div>

            {/* Hardware Sensor vs Desktop simulator notice */}
            <div className="mt-3 flex items-center justify-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              {hasCompassSensor ? (
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                  <Smartphone className="h-3.5 w-3.5" />
                  {isBn ? "লাইভ মোবাইল কম্পাস সেন্সর সক্রিয়" : "Live Mobile Compass Active"}
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <span>{isBn ? "প্রকৃত উত্তর সাপেক্ষে কাবার দিক প্রদর্শিত হচ্ছে" : "Showing Qibla bearing from True North"}</span>
                  <button
                    onClick={() => setIsManualSim(!isManualSim)}
                    className="underline text-[#06513f] dark:text-emerald-400 font-semibold hover:text-emerald-700"
                  >
                    {isManualSim
                      ? (isBn ? "সিমুলেশন বন্ধ করুন" : "Reset Simulation")
                      : (isBn ? "হেডিং টেস্ট করুন" : "Test Heading")}
                  </button>
                </div>
              )}
            </div>

            {/* Manual Heading Slider for Desktop Simulation */}
            {isManualSim && (
              <div className="mt-4 mx-auto max-w-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 p-3">
                <div className="flex justify-between text-xs mb-1 font-semibold">
                  <span>{isBn ? "ডিভাইস ঘোরান:" : "Rotate simulated device:"}</span>
                  <span className="font-mono text-[#06513f] dark:text-emerald-400">{simulatedHeading}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="359"
                  value={simulatedHeading}
                  onChange={(e) => setSimulatedHeading(Number(e.target.value))}
                  className="w-full accent-[#06513f]"
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: ESSENTIAL METRICS & QIBLA DATA */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          
          {/* Main Bearing Card - Clean Dark & Light Theme Contrast */}
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-[#0c241e] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400">
                {isBn ? "কিবলার কোণ ও দিক" : "Qibla Bearing (Azimuth)"}
              </span>
              <button
                onClick={copyBearing}
                className="text-xs text-gray-500 hover:text-[#06513f] dark:hover:text-emerald-400 flex items-center gap-1 transition"
                title="Copy bearing"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? (isBn ? "কপি হয়েছে" : "Copied") : (isBn ? "কপি" : "Copy")}</span>
              </button>
            </div>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-serif text-4xl md:text-5xl font-extrabold text-[#06513f] dark:text-emerald-400 font-mono">
                {qiblaBearing.toFixed(1)}°
              </span>
              <span className="text-sm md:text-base font-semibold text-gray-800 dark:text-gray-200">
                {directionDesc.name} ({directionDesc.code})
              </span>
            </div>

            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {isBn
                ? `প্রকৃত উত্তর (True North) দিক থেকে ঘড়ির কাঁটার দিকে ${qiblaBearing.toFixed(1)}° কোণে পবিত্র কাবা শরীফ অবস্থিত।`
                : `The Holy Kaaba lies exactly ${qiblaBearing.toFixed(1)}° clockwise from True North.`}
            </p>
          </div>

          {/* 2 Metric Mini Cards */}
          <div className="grid grid-cols-2 gap-3">
            {/* Distance to Kaaba */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-4 shadow-sm">
              <span className="text-[11px] uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400">
                {isBn ? "কাবার দূরত্ব" : "Distance to Kaaba"}
              </span>
              <div className="mt-1.5 text-xl font-bold text-gray-900 dark:text-white font-mono">
                {distanceKm.toLocaleString()} <span className="text-xs font-normal text-gray-500">km</span>
              </div>
              <p className="text-[10px] text-gray-500 mt-1">
                ≈ {Math.round(distanceKm * 0.621371).toLocaleString()} miles
              </p>
            </div>

            {/* Current Heading */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-4 shadow-sm">
              <span className="text-[11px] uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400">
                {isBn ? "বর্তমান হেডিং" : "Current Heading"}
              </span>
              <div className="mt-1.5 text-xl font-bold text-gray-900 dark:text-white font-mono">
                {Math.round(currentHeading)}° <span className="text-xs font-normal text-gray-500">from North</span>
              </div>
              <p className="text-[10px] text-gray-500 mt-1">
                {isAligned ? (isBn ? "✅ কাবার মুখোমুখি" : "✅ Aligned") : (isBn ? "ঘোরানো প্রয়োজন" : "Turn required")}
              </p>
            </div>
          </div>

          {/* Kaaba Coordinates Reference Card */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-4 shadow-sm text-xs">
            <div className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
              <span className="text-base">🕋</span>
              <span>{isBn ? KAABA_COORDS.nameBn : KAABA_COORDS.nameEn}</span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 font-mono text-[11px]">
              {KAABA_COORDS.lat}° N, {KAABA_COORDS.lng}° E · Makkah Al-Mukarramah, KSA
            </p>
          </div>

          {/* Mobile Sensor Activation Button (if on iOS / supported device needing gesture) */}
          {sensorPermission === "unknown" && (
            <button
              onClick={requestOrientationPermission}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border border-emerald-300 dark:border-emerald-800 p-3 text-xs font-semibold text-[#06513f] dark:text-emerald-300 transition"
            >
              <Smartphone className="h-4 w-4" />
              <span>{isBn ? "মোবাইলের লাইভ কম্পাস সেন্সর সক্রিয় করুন" : "Calibrate / Enable Mobile Compass Sensor"}</span>
            </button>
          )}
        </div>
      </div>

      {/* 4. PRACTICAL GUIDELINES & ACCURACY ADVICE CARDS */}
      <div className="mt-10">
        <div className="flex items-center gap-2 mb-4">
          <HelpCircle className="h-5 w-5 text-[#076b43] dark:text-emerald-400" />
          <h3 className="font-serif text-lg md:text-xl font-bold text-gray-900 dark:text-white">
            {isBn ? "সঠিক কিবলা নির্ণয়ের ব্যবহারিক নির্দেশিকা" : "Practical Guidelines for Precise Qibla Alignment"}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tip 1: Keep Phone Flat */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-5 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-[#06513f] dark:text-emerald-400 font-bold mb-3 border border-emerald-100 dark:border-emerald-800">
              1
            </div>
            <h4 className="font-bold text-sm text-gray-900 dark:text-white mb-1.5">
              {isBn ? "ডিভাইস সমতল রাখুন" : "Hold Device Flat"}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {isBn
                ? "মোবাইল বা ল্যাপটপটি হাতের তালু বা টেবিলের উপর মাটির সমান্তরালে রাখুন যাতে সেন্সর সঠিক দিক পায়।"
                : "Place your phone or laptop on a flat, level surface parallel to the ground for optimal magnetometer accuracy."}
            </p>
          </div>

          {/* Tip 2: Avoid Magnetic Interference */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-5 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-[#06513f] dark:text-emerald-400 font-bold mb-3 border border-emerald-100 dark:border-emerald-800">
              2
            </div>
            <h4 className="font-bold text-sm text-gray-900 dark:text-white mb-1.5">
              {isBn ? "চুম্বকীয় বস্তু দূর রাখুন" : "Avoid Metal Interference"}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {isBn
                ? "চৌম্বকীয় কভার, স্পিকার, লোহা বা ভারী ধাতব জিনিস থেকে দূরে দাঁড়িয়ে কিবলা দেখুন।"
                : "Keep clear of magnetic phone cases, speakers, large metal frames, or heavy laptops that skew compass needles."}
            </p>
          </div>

          {/* Tip 3: Figure-8 Motion Calibration */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-5 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-[#06513f] dark:text-emerald-400 font-bold mb-3 border border-emerald-100 dark:border-emerald-800">
              3
            </div>
            <h4 className="font-bold text-sm text-gray-900 dark:text-white mb-1.5">
              {isBn ? "সেন্সর ক্যালিব্রেশন (∞)" : "Calibrate Figure-8 (∞)"}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {isBn
                ? "কম্পাস অচল লাগলে মোবাইলটি বাতাসে ইংরেজি ‘8’ বা ইনফিনিটি (∞) ভঙ্গিতে ৫-১০ সেকেন্ড ঘোরান।"
                : "If compass heading seems erratic, smoothly wave your phone in a figure-eight motion for a few seconds."}
            </p>
          </div>

          {/* Tip 4: Sun & Shadow Method */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c241e] p-5 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-[#06513f] dark:text-emerald-400 font-bold mb-3 border border-emerald-100 dark:border-emerald-800">
              4
            </div>
            <h4 className="font-bold text-sm text-gray-900 dark:text-white mb-1.5">
              {isBn ? "সূর্য ও ছায়া পদ্ধতি" : "Sun & Shadow Reference"}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {isBn
                ? "বাংলাদেশে কিবলা প্রায় পশ্চিম-উত্তর-পশ্চিম (২৭৭.৬°), যা সূর্যাস্তের সামান্য ডান দিকে অবস্থিত।"
                : "In South Asia, Qibla (277.6°) is West-Northwest, positioned slightly to the right of typical sunset."}
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}

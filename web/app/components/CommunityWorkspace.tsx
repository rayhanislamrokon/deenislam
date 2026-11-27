"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  MessageSquare,
  Heart,
  Share2,
  Bookmark,
  Search,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Send,
  Plus,
  X,
  Check,
} from "lucide-react";

export interface CommunityComment {
  id: string;
  author: string;
  avatarBg: string;
  text: string;
  timestamp: string;
}

export interface CommunityPost {
  id: string;
  author: string;
  role?: string;
  avatarBg: string;
  location: string;
  category: "dua" | "discussion" | "reflection" | "charity";
  categoryBn: string;
  categoryEn: string;
  categoryIcon: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  arabicScript?: string;
  referenceBn?: string;
  referenceEn?: string;
  duaCount: number;
  hasPrayed?: boolean;
  comments: CommunityComment[];
  timestamp: string;
  isVerified?: boolean;
}

const DEFAULT_POSTS: CommunityPost[] = [
  {
    id: "post-1",
    author: "মোহাম্মদ রাশেদুল ইসলাম",
    role: "সদস্য",
    avatarBg: "bg-emerald-700",
    location: "মিরপুর, ঢাকা",
    category: "dua",
    categoryBn: "দোয়ার আবেদন",
    categoryEn: "Dua Request",
    categoryIcon: "🤲",
    titleBn: "অসুস্থ মায়ের জন্য খাস দোয়ার আন্তরিক আবেদন",
    titleEn: "Urgent Dua Request for Ailing Mother",
    bodyBn: "আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ। আমার আম্মাজান গত তিন দিন ধরে হাসপাতালে আইসিইউতে চিকিৎসাধীন আছেন। ডাক্তাররা চেষ্টা করছেন, কিন্তু সুস্থতা তো একমাত্র মহান আল্লাহর হাতে। সকল দ্বীনি ভাই ও বোনের কাছে আমার মায়ের রোগমুক্তির জন্য খাস দোয়ার দরখাস্ত করছি। আল্লাহ যেন তাঁকে শেফায়ে কামেলা ও দীর্ঘ নেক হায়াত দান করেন।",
    bodyEn: "Assalamu Alaikum wa Rahmatullah. My beloved mother has been admitted to the hospital ICU for the past 3 days. True healing is solely in the hands of Allah. I earnestly request all brothers and sisters to make sincere Dua for her speedy and complete recovery.",
    arabicScript: "اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَاسَ، اشْفِهِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ",
    referenceBn: "দোয়া: সহিহ বুখারি ৫৬৭৫ (রোগমুক্তির সুন্নতি দোয়া)",
    referenceEn: "Prophetic Dua for Healing: Sahih al-Bukhari 5675",
    duaCount: 142,
    hasPrayed: false,
    timestamp: "১ ঘন্টা আগে",
    isVerified: false,
    comments: [
      {
        id: "c-1-1",
        author: "আব্দুল কাইয়ুম",
        avatarBg: "bg-teal-700",
        text: "আল্লাহ রাব্বুল আলামিন আপনার মাকে দ্রুত পূর্ণ শেফা দান করুন, আমীন ইয়া রব্বাল আলামীন।",
        timestamp: "৪৫ মিনিট আগে",
      },
      {
        id: "c-1-2",
        author: "ফাতিমা আক্তার",
        avatarBg: "bg-emerald-800",
        text: "তাহাজ্জুদে খাস দোয়া করেছি ভাইয়া। আল্লাহ তাআলা মায়ের কষ্ট সহজ করে সুস্থতা দান করুন।",
        timestamp: "২০ মিনিট আগে",
      },
    ],
  },
  {
    id: "post-2",
    author: "শায়খ আব্দুর রহমান আল-কাদেরী",
    role: "মুহাদ্দিস ও আলেম",
    avatarBg: "bg-[#043328]",
    location: "চট্টগ্রাম",
    category: "reflection",
    categoryBn: "নসিহত ও তাদাব্বুর",
    categoryEn: "Spiritual Reminder",
    categoryIcon: "💡",
    titleBn: "তাহাজ্জুদের নীরবতায় এক অদ্ভুত প্রশান্তি ও আল্লাহর সান্নিধ্য",
    titleEn: "Serenity and Proximity to Allah in Tahajjud",
    bodyBn: "রাতের শেষ তৃতীয়াংশ যখন সমস্ত পৃথিবী ঘুমে বিভোর থাকে, তখন জায়নামাজে একাকী দাঁড়িয়ে রবের সামনে সিজদায় চোখের পানি ফেলার মতো মিষ্টি সুখ দুনিয়ার আর কোনো সম্পদে নেই। মহান আল্লাহ ডাকেন: 'কে আছো যে কিছু চাইবে, আমি তাকে দান করব?' প্রিয় ভাই-বোনেরা, জীবনে যত জটিলতাই আসুক, শেষ রাতে তাহাজ্জুদে আল্লাহর কাছে সঁপে দিন।",
    bodyEn: "In the quiet stillness of the last third of the night when the world sleeps, nothing compares to the serenity of crying before Allah in Sujud. Turn your worries into Tahajjud prayers.",
    arabicScript: "وَمِنَ اللَّيْلِ فَتَهَجَّدْ بِهِ نَافِلَةً لَّكَ عَسَىٰ أَن يَبْعَثَكَ رَبُّكَ مَقَامًا مَّحْمُودًا",
    referenceBn: "পবিত্র কুরআন: সূরা বনী ইসরাইল (১৭:৭৯)",
    referenceEn: "Holy Quran: Surah Al-Isra 17:79",
    duaCount: 238,
    hasPrayed: false,
    timestamp: "৩ ঘন্টা আগে",
    isVerified: true,
    comments: [
      {
        id: "c-2-1",
        author: "তানভীর আহমেদ",
        avatarBg: "bg-blue-700",
        text: "জাযাকাল্লাহু খাইরান শায়খ! এই সুন্দর নসিহতটি অন্তরে গভীর নাড়া দিয়েছে।",
        timestamp: "২ ঘন্টা আগে",
      },
    ],
  },
  {
    id: "post-3",
    author: "তানভীর হাসান",
    role: "সদস্য",
    avatarBg: "bg-blue-600",
    location: "সিলেট",
    category: "discussion",
    categoryBn: "দ্বীনি জিজ্ঞাসা",
    categoryEn: "Islamic Q&A",
    categoryIcon: "💬",
    titleBn: "ব্যবসায় ও উপার্জনে বরকত পাওয়ার সুন্নতি আমল কি কি?",
    titleEn: "Sunnah Deeds for Barakah in Business & Sustenance",
    bodyBn: "আলহামদুলিল্লাহ আমি একটি ছোট পাইকারি ব্যবসা শুরু করেছি। আমি চাই আমার ব্যবসা যেন সম্পূর্ণ হালাল ও রাসুলুল্লাহ (সা.)-এর সুন্নতি নিয়মে পরিচালিত হয়। ব্যবসায়িক লেনদেনে বরকত বৃদ্ধি এবং গ্রাহকদের সাথে ইসলামিক আচরণ বজায় রাখার বিষয়ে অভিজ্ঞ আলেম ভাইদের সুপরামর্শ কামনা করছি।",
    bodyEn: "Alhamdulillah I have recently started a small wholesale venture. I wish to maintain strictly Halal transactions and prophetic ethics. Seeking beneficial advice from knowledgeable brothers.",
    referenceBn: "রাসুল (সা.) বলেছেন: 'সত্যবাদী আমানতদার ব্যবসায়ী পরকালে নবী ও সিদ্দিকদের সাথে থাকবে।' (তিরমিজি: ১২০৯)",
    referenceEn: "The truthful, trustworthy merchant is with the Prophets and the righteous. (Tirmidhi 1209)",
    duaCount: 89,
    hasPrayed: false,
    timestamp: "৫ ঘন্টা আগে",
    isVerified: false,
    comments: [
      {
        id: "c-3-1",
        author: "মাওলানা জুবায়ের হোসেন",
        avatarBg: "bg-[#06513f]",
        text: "১. সবসময় সত্য বলা ও পণ্যের ত্রুটি গোপন না করা। ২. ওজনে বা মাপে কম না দেওয়া। ৩. প্রতিদিন ব্যবসার লাভের কিছু অংশ নিয়মিত সাদকা করা। আল্লাহ আপনার ব্যবসায় প্রভূত বরকত দান করুন।",
        timestamp: "৪ ঘন্টা আগে",
      },
    ],
  },
  {
    id: "post-4",
    author: "উম্মাহ চ্যারিটি ফাউন্ডেশন",
    role: "ভেরিফাইড সংস্থা",
    avatarBg: "bg-amber-700",
    location: "কুড়িগ্রাম ও উত্তরাঞ্চল",
    category: "charity",
    categoryBn: "সদকায়ে জারিয়া",
    categoryEn: "Charity & Sadaqah",
    categoryIcon: "💰",
    titleBn: "চর অঞ্চলের শিক্ষার্থীদের মাঝে পবিত্র কুরআন ও কায়দা বিতরণ প্রকল্প",
    titleEn: "Quran & Qaida Distribution for Underprivileged Students",
    bodyBn: "উত্তরবঙ্গের প্রত্যন্ত চরাঞ্চলের ৩টি এতিমখানা ও মাদ্রাসার প্রায় ২০০ জন সুবিধাভোগী শিক্ষার্থীর জন্য নতুন কুরআন মাজিদ ও তাজবিদ কায়দা বিতরণের উদ্যোগ নেওয়া হয়েছে। এই মহৎ সদকায়ে জারিয়া উদ্যোগে যে কেউ শরিক হতে পারেন। রাসুলুল্লাহ (সা.) বলেছেন: 'যখন মানুষ মারা যায়, তখন তার তিনটি আমল ব্যতীত সমস্ত আমল বন্ধ হয়ে যায়, যার অন্যতম সদকায়ে জারিয়া।' (সহিহ মুসলিম)",
    bodyEn: "An initiative to provide verified copies of the Holy Quran and Tajweed study guides to 200 underprivileged orphan students. Join this blessed project of perpetual charity (Sadaqah Jariyah).",
    referenceBn: "সহিহ মুসলিম ১৬৩১ (সদকায়ে জারিয়ার ফজিলত)",
    referenceEn: "Sahih Muslim 1631 (Virtues of Sadaqah Jariyah)",
    duaCount: 315,
    hasPrayed: false,
    timestamp: "গতকাল",
    isVerified: true,
    comments: [
      {
        id: "c-4-1",
        author: "মাহমুদুল হাসান",
        avatarBg: "bg-teal-800",
        text: "মাশাআল্লাহ, অত্যন্ত বরকতময় উদ্যোগ। আমি ১০ কপি কুরআনের দায়িত্ব নিতে চাই। ইনবক্সে বিস্তারিত দিন।",
        timestamp: "১৮ ঘন্টা আগে",
      },
    ],
  },
  {
    id: "post-5",
    author: "ফাতিমা তাসনীম",
    role: "সদস্য",
    avatarBg: "bg-rose-700",
    location: "রাজশাহী",
    category: "dua",
    categoryBn: "দোয়ার আবেদন",
    categoryEn: "Dua Request",
    categoryIcon: "🤲",
    titleBn: "অনার্স ফাইনাল পরীক্ষার জন্য সকল ভাই-বোনের দোয়া চাই",
    titleEn: "Dua Request for University Final Examinations",
    bodyBn: "আসসালামু আলাইকুম। আগামী পরশু থেকে আমার ডিগ্রি ফাইনাল পরীক্ষা শুরু হচ্ছে। অনেক পরিশ্রম করেছি, কিন্তু আল্লাহ তাআলার বিশেষ তৌফিক ও রহমত ছাড়া কোনো কিছুতেই সফলতা সম্ভব নয়। সবার কাছে দোয়া চাই যেন আল্লাহ ব্রেইন শান্ত রাখেন এবং পরীক্ষায় সুন্দর ও সফল ফলাফল অর্জন করতে পারি।",
    bodyEn: "Assalamu Alaikum. My final university exams commence this week. I seek your sincere Duas for mental clarity, ease in answering, and blessed success by Allah's grace.",
    arabicScript: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي يَفْقَهُوا قَوْلِي",
    referenceBn: "সূরা ত্বা-হা (২০:২৫-২৮)",
    referenceEn: "Surah Ta-Ha 20:25-28",
    duaCount: 167,
    hasPrayed: false,
    timestamp: "১ দিন আগে",
    isVerified: false,
    comments: [
      {
        id: "c-5-1",
        author: "নুসরাত জাহান",
        avatarBg: "bg-purple-700",
        text: "আল্লাহ তাআলা আপনার সব পরীক্ষা সহজ করে দিন এবং অসাধারণ ফলাফল দান করুন, আমীন!",
        timestamp: "২২ ঘন্টা আগে",
      },
    ],
  },
];

export function CommunityWorkspace({
  language = "en",
  onBack,
  query = "",
}: {
  language?: string;
  onBack?: () => void;
  query?: string;
}) {
  const isBn = language === "bn";

  // Post category filter
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>(query);

  // Community posts state with localStorage sync
  const [posts, setPosts] = useState<CommunityPost[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("deen_community_posts_v2");
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return DEFAULT_POSTS;
  });

  // New post composer state
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newAuthor, setNewAuthor] = useState("");
  const [newCategory, setNewCategory] = useState<"dua" | "discussion" | "reflection" | "charity">("dua");
  const [postSuccessNotice, setPostSuccessNotice] = useState(false);

  // Active open comment drawer ID
  const [activeCommentPostId, setActiveCommentPostId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Bookmarked posts
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      try {
        return JSON.parse(localStorage.getItem("deen_community_bookmarks_v1") || "[]");
      } catch {}
    }
    return [];
  });

  // Filter posts
  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = p.titleBn.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q);
        const matchBody = p.bodyBn.toLowerCase().includes(q) || p.bodyEn.toLowerCase().includes(q);
        const matchAuthor = p.author.toLowerCase().includes(q);
        return matchTitle || matchBody || matchAuthor;
      }
      return true;
    });
  }, [posts, selectedCategory, searchQuery]);

  // Handle "আমীন / দোয়া করলাম" (Dua/Like increment)
  const handleTogglePray = (postId: string) => {
    setPosts((prev) => {
      const next = prev.map((item) => {
        if (item.id === postId) {
          const alreadyPrayed = item.hasPrayed;
          return {
            ...item,
            hasPrayed: !alreadyPrayed,
            duaCount: alreadyPrayed ? item.duaCount - 1 : item.duaCount + 1,
          };
        }
        return item;
      });
      try {
        localStorage.setItem("deen_community_posts_v2", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const [postingError, setPostingError] = useState<"signin" | "unavailable" | null>(null);
  const checkingPostAccess = useRef(false);
  const postingDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = postingDialog.current;
    if (postingError && dialog && !dialog.open) dialog.showModal();
  }, [postingError]);

  async function checkPostAccess() {
    if (checkingPostAccess.current) return false;
    checkingPostAccess.current = true;
    setPostingError(null);
    try {
      const token = localStorage.getItem("deen_islam_auth_token_v2");
      if (!token) {
        setPostingError("signin");
        return false;
      }
      const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
      const response = await fetch(api + "/api/account/profile", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${token}` },
      });
      if ([401, 403, 404].includes(response.status)) {
        setPostingError("signin");
        return false;
      }
      if (!response.ok) throw new Error("Account check failed");
      const { data } = await response.json();
      const allowed = Boolean(data?.id && data.accountStatus === "active" &&
        localStorage.getItem("deen_islam_auth_token_v2") === token);
      if (!allowed) setPostingError("signin");
      return allowed;
    } catch {
      setPostingError("unavailable");
      return false;
    } finally {
      checkingPostAccess.current = false;
    }
  }

  async function openComposer() {
    if (await checkPostAccess()) setIsComposerOpen(true);
  }

  // Handle Publish Post
  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim() || !(await checkPostAccess())) return;

    const catInfo = {
      dua: { bn: "দোয়ার আবেদন", en: "Dua Request", icon: "🤲" },
      discussion: { bn: "দ্বীনি জিজ্ঞাসা", en: "Islamic Q&A", icon: "💬" },
      reflection: { bn: "নসিহত ও তাদাব্বুর", en: "Reflection", icon: "💡" },
      charity: { bn: "সদকায়ে জারিয়া", en: "Charity", icon: "💰" },
    }[newCategory];

    const authorName = newAuthor.trim() || (isBn ? "দ্বীন ইসলাম ভাই/বোন" : "Anonymous Member");

    const newPost: CommunityPost = {
      id: `post-user-${Date.now()}`,
      author: authorName,
      role: isBn ? "সদস্য" : "Member",
      avatarBg: "bg-emerald-800",
      location: isBn ? "বাংলাদেশ" : "Global",
      category: newCategory,
      categoryBn: catInfo.bn,
      categoryEn: catInfo.en,
      categoryIcon: catInfo.icon,
      titleBn: newTitle.trim(),
      titleEn: newTitle.trim(),
      bodyBn: newBody.trim(),
      bodyEn: newBody.trim(),
      duaCount: 1,
      hasPrayed: true,
      timestamp: isBn ? "এইমাত্র" : "Just now",
      comments: [],
    };

    const updated = [newPost, ...posts];
    setPosts(updated);
    try {
      localStorage.setItem("deen_community_posts_v2", JSON.stringify(updated));
    } catch {}

    setNewTitle("");
    setNewBody("");
    setNewAuthor("");
    setIsComposerOpen(false);
    setPostSuccessNotice(true);
    setTimeout(() => setPostSuccessNotice(false), 4000);
  };

  // Handle Add Comment
  const handleAddComment = (postId: string) => {
    const text = (commentInput[postId] || "").trim();
    if (!text) return;

    const newComment: CommunityComment = {
      id: `c-${Date.now()}`,
      author: isBn ? "আপনি" : "You",
      avatarBg: "bg-emerald-700",
      text,
      timestamp: isBn ? "এইমাত্র" : "Just now",
    };

    setPosts((prev) => {
      const next = prev.map((item) => {
        if (item.id === postId) {
          return {
            ...item,
            comments: [...item.comments, newComment],
          };
        }
        return item;
      });
      try {
        localStorage.setItem("deen_community_posts_v2", JSON.stringify(next));
      } catch {}
      return next;
    });

    setCommentInput((prev) => ({ ...prev, [postId]: "" }));
  };

  // Toggle bookmark
  const toggleBookmark = (id: string) => {
    const next = bookmarkedIds.includes(id)
      ? bookmarkedIds.filter((item) => item !== id)
      : [...bookmarkedIds, id];
    setBookmarkedIds(next);
    try {
      localStorage.setItem("deen_community_bookmarks_v1", JSON.stringify(next));
    } catch {}
  };

  // Copy helper
  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/50 via-white to-gray-50/70 pb-24 font-sans">
      {/* 1. STICKY TOP CONTROL & STATUS BAR */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200/80 px-4 sm:px-6 py-3 shadow-2xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          {onBack ? (
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-emerald-50 border border-gray-200 text-xs font-bold text-gray-700 hover:text-emerald-950 transition shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-emerald-700" />
              <span>{isBn ? "হোমে ফিরুন" : "Back to Home"}</span>
            </button>
          ) : (
            <div />
          )}

          {/* Live Community Indicator */}
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs sm:text-sm font-black text-gray-900 tracking-tight">
              {isBn ? "দ্বীন ইসলাম মুসলিম উম্মাহ কমিউনিটি" : "Deen Islam Muslim Ummah"}
            </span>
            <span className="hidden sm:inline-block text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
              ১৫,২০০+ সদস্য সক্রিয়
            </span>
          </div>

          {/* Post Trigger Button */}
          <button
            onClick={() => isComposerOpen ? setIsComposerOpen(false) : void openComposer()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? "পোস্ট লিখুন" : "Create Post"}</span>
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5">
        {/* 2. GRAND ARCHITECTURAL HERO BANNER */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#043328] via-[#06513f] to-[#0a4838] text-white p-6 sm:p-8 shadow-xl mb-6 border border-emerald-700/50">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute top-0 right-1/3 w-48 h-48 bg-[#e9c46a]/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl">
            {/* Arabic Bismillah */}
            <div className="text-[#e9c46a] font-serif text-lg sm:text-xl tracking-widest mb-2 font-medium opacity-90">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 uppercase tracking-wider mb-2">
              <Users className="w-4 h-4 text-[#e9c46a]" />
              <span>{isBn ? "দ্বীনি ভ্রাতৃত্ব ও বিশ্বস্ত সহায়তা" : "Global Muslim Brotherhood & Unity"}</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white mb-2 leading-tight flex items-center gap-2">
              <span>{isBn ? "মুসলিম উম্মাহ কমিউনিটি প্ল্যাটফর্ম" : "Muslim Ummah Community"}</span>
              <span className="text-[#e9c46a] text-xl animate-pulse">✦</span>
            </h1>

            <p className="text-emerald-100/95 text-xs sm:text-sm leading-relaxed mb-5">
              {isBn
                ? "বিশ্বব্যাপী মুসলিম ভাই-বোনদের পারস্পরিক দোয়ার আবেদন, নির্ভরযোগ্য ইসলামিক আলোচনা, সদকায়ে জারিয়া ও সুন্দর নসিহত বিনিময়ের একটি পবিত্র ডিজিটাল পরিসর।"
                : "A dignified space to connect with the global Muslim community, share heartfelt Dua requests, exchange verified Islamic reflections, and support one another."}
            </p>

            {/* Quranic Brotherhood Ayah */}
            <div className="p-3 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-xs sm:text-[13px] text-emerald-100 font-medium leading-relaxed">
              <span className="text-[#e9c46a] font-bold mr-1.5">
                {isBn ? "পবিত্র কুরআন:" : "Holy Quran:"}
              </span>
              <span>
                {isBn
                  ? '"মুমিনগণ তো পরস্পর ভাই ভাই; অতএব তোমরা তোমাদের ভাইদের মধ্যে মীমাংসা ও পারস্পরিক কল্যাণ বজায় রাখো।" (সূরা আল-হুজুরাত: ১০)'
                  : '"The believers are but brothers, so make settlement between your brothers and fear Allah that you may receive mercy." (Surah Al-Hujurat 49:10)'}
              </span>
            </div>
          </div>
        </div>

        {postingError && (
          <dialog
            ref={postingDialog}
            className="community-post-dialog"
            aria-labelledby="community-post-dialog-title"
            aria-describedby="community-post-dialog-description"
            onClose={() => setPostingError(null)}
          >
            <div className="community-post-dialog-icon" aria-hidden="true"><ShieldCheck size={32} /></div>
            <h2 id="community-post-dialog-title">
              {postingError === "signin"
                ? (isBn ? "পোস্ট করতে সাইন ইন করুন" : "Sign in to post")
                : (isBn ? "অ্যাকাউন্ট যাচাই করা যায়নি" : "Account check unavailable")}
            </h2>
            <p id="community-post-dialog-description">
              {postingError === "signin"
                ? (isBn ? "কমিউনিটিতে আপনার পোস্ট প্রকাশ করতে Deen Islam অ্যাকাউন্টে সাইন ইন করুন।" : "Sign in to your Deen Islam account to share a post with the community.")
                : (isBn ? "আবার পোস্ট করার চেষ্টা করুন।" : "Please try again before publishing your post.")}
            </p>
            <div className="community-post-dialog-actions">
              <button type="button" onClick={() => postingDialog.current?.close()}>{isBn ? "বন্ধ করুন" : "Close"}</button>
              {postingError === "signin" && (
                <Link href="/profile" onClick={() => postingDialog.current?.close()}>{isBn ? "সাইন ইন" : "Sign in"}</Link>
              )}
            </div>
          </dialog>
        )}

        {/* Success Notice Toast */}
        {postSuccessNotice && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold flex items-center gap-2 mb-5 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>
              {isBn
                ? "আলহামদুলিল্লাহ! আপনার পোস্টটি কমিউনিটি ফিডে সফলভাবে প্রকাশিত হয়েছে।"
                : "Alhamdulillah! Your post has been published to the community feed."}
            </span>
          </div>
        )}

        {/* 3. INTERACTIVE POST COMPOSER MODAL / ACCORDION */}
        {isComposerOpen && (
          <div className="bg-white rounded-3xl border border-gray-200/90 shadow-lg p-5 sm:p-6 mb-6 animate-in fade-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  {isBn ? "কমিউনিটিতে নতুন পোস্ট বা দোয়ার আবেদন লিখুন" : "Create a Community Post or Dua Request"}
                </h3>
              </div>
              <button
                onClick={() => setIsComposerOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishPost} className="space-y-4">
              {/* Category Radio Pills */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {isBn ? "পোস্টের ধরন নির্বাচন করুন:" : "Select Post Category:"}
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "dua", labelBn: "🤲 দোয়ার আবেদন", labelEn: "🤲 Dua Request" },
                    { id: "discussion", labelBn: "💬 দ্বীনি জিজ্ঞাসা", labelEn: "💬 Islamic Q&A" },
                    { id: "reflection", labelBn: "💡 নসিহত ও শিক্ষা", labelEn: "💡 Reflection" },
                    { id: "charity", labelBn: "💰 সদকা ও সহায়তা", labelEn: "💰 Charity Project" },
                  ].map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setNewCategory(cat.id as typeof newCategory)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        newCategory === cat.id
                          ? "bg-[#06513f] text-white shadow-2xs"
                          : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                      }`}
                    >
                      {isBn ? cat.labelBn : cat.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title & Author Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {isBn ? "পোস্টের শিরোনাম *" : "Post Title *"}
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={isBn ? "যেমন: অসুস্থ রোগীর জন্য দোয়া..." : "e.g. Dua for my father's health..."}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs sm:text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#06513f] focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {isBn ? "আপনার নাম (ঐচ্ছিক)" : "Your Name (Optional)"}
                  </label>
                  <input
                    type="text"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder={isBn ? "আপনার নাম লিখুন..." : "Your name or leave blank for anonymous"}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs sm:text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#06513f] focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Body Textarea */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {isBn ? "বিস্তারিত বিবরণ *" : "Detailed Description *"}
                </label>
                <textarea
                  rows={4}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder={
                    isBn
                      ? "আপনার দোয়ার আবেদন, ইসলামিক জিজ্ঞাসা কিংবা সুন্দর নসিহত এখানে গুছিয়ে লিখুন..."
                      : "Describe your prayer request or Islamic reflection in detail..."
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs sm:text-sm text-gray-900 placeholder-gray-400 outline-none focus:border-[#06513f] focus:bg-white transition leading-relaxed"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-100 transition"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>

                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#06513f] hover:bg-emerald-800 text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isBn ? "পোস্ট প্রকাশ করুন" : "Publish Post"}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 4. FILTER TABS & SEARCH BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-3 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: "all", labelBn: "সকল পোস্ট", labelEn: "All Posts", icon: "✨" },
              { id: "dua", labelBn: "দোয়ার আবেদন", labelEn: "Dua Requests", icon: "🤲" },
              { id: "reflection", labelBn: "নসিহত ও শিক্ষা", labelEn: "Reflections", icon: "💡" },
              { id: "discussion", labelBn: "দ্বীনি জিজ্ঞাসা", labelEn: "Q&A", icon: "💬" },
              { id: "charity", labelBn: "সদকায়ে জারিয়া", labelEn: "Charity", icon: "💰" },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition shadow-2xs ${
                  selectedCategory === cat.id
                    ? "bg-[#06513f] text-white shadow-sm ring-2 ring-emerald-600/20"
                    : "bg-white hover:bg-gray-100 text-gray-700 border border-gray-200"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{isBn ? cat.labelBn : cat.labelEn}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? "পোস্ট বা দোয়া অনুসন্ধান..." : "Search posts or duas..."}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 outline-none focus:border-[#06513f] focus:ring-1 focus:ring-emerald-200 transition shadow-2xs"
            />
          </div>
        </div>

        {/* 5. COMMUNITY POSTS FEED */}
        <div className="space-y-5">
          {filteredPosts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200/90 p-12 text-center shadow-xs">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-800 mb-1">
                {isBn ? "কোনো পোস্ট পাওয়া যায়নি" : "No posts found"}
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                {isBn
                  ? "অন্য কোনো বিষয় অনুসন্ধান করুন কিংবা আপনি নিজেই একটি দোয়ার আবেদন পোস্ট করুন।"
                  : "Try a different search or create a new post to inspire the community."}
              </p>
              <button
                onClick={() => void openComposer()}
                className="px-4 py-2 rounded-xl bg-[#06513f] text-white text-xs font-bold shadow-2xs hover:bg-emerald-800 transition"
              >
                {isBn ? "প্রথম পোস্ট লিখুন" : "Create Post"}
              </button>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const isBookmarked = bookmarkedIds.includes(post.id);
              const isCommentsOpen = activeCommentPostId === post.id;

              return (
                <article
                  key={post.id}
                  className="bg-white rounded-3xl border border-gray-200/90 p-5 sm:p-6 shadow-2xs hover:shadow-sm transition"
                >
                  {/* Post Author Header */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-2xl ${post.avatarBg} text-white flex items-center justify-center font-bold text-sm shadow-2xs shrink-0`}
                      >
                        {post.author.slice(0, 1)}
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-gray-950">{post.author}</span>
                          {post.isVerified && (
                            <span
                              className="text-[10px] bg-emerald-100 text-emerald-900 px-1.5 py-0.2 rounded-md font-bold flex items-center gap-0.5"
                              title="Verified Scholar/Organizer"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                              <span>{post.role}</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-gray-400">
                          <span>{post.location}</span>
                          <span>•</span>
                          <span>{post.timestamp}</span>
                        </div>
                      </div>
                    </div>

                    {/* Category Pill */}
                    <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-xl border border-gray-200/80 text-xs font-bold text-gray-700">
                      <span>{post.categoryIcon}</span>
                      <span>{isBn ? post.categoryBn : post.categoryEn}</span>
                    </div>
                  </div>

                  {/* Post Title */}
                  <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 leading-snug">
                    {isBn ? post.titleBn : post.titleEn}
                  </h3>

                  {/* Post Body */}
                  <p className="text-xs sm:text-sm text-gray-700 leading-relaxed mb-4 whitespace-pre-line">
                    {isBn ? post.bodyBn : post.bodyEn}
                  </p>

                  {/* Arabic Scripture / Dua Box if present */}
                  {post.arabicScript && (
                    <div className="my-3 p-4 rounded-2xl bg-gradient-to-r from-emerald-50/70 via-amber-50/30 to-emerald-50/70 border border-emerald-100 text-center">
                      <p
                        dir="rtl"
                        className="font-serif text-base sm:text-xl text-[#043328] font-bold leading-loose tracking-wide py-1"
                      >
                        {post.arabicScript}
                      </p>
                    </div>
                  )}

                  {/* Reference Pill if present */}
                  {post.referenceBn && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200/70 mb-4">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{isBn ? post.referenceBn : post.referenceEn}</span>
                    </div>
                  )}

                  {/* Post Footer Action Buttons */}
                  <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {/* "আমীন / দোয়া করলাম" Button */}
                      <button
                        onClick={() => handleTogglePray(post.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition shadow-2xs ${
                          post.hasPrayed
                            ? "bg-emerald-700 text-white shadow-xs"
                            : "bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/80"
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${post.hasPrayed ? "fill-white" : ""}`} />
                        <span>
                          {post.hasPrayed ? (isBn ? "দোয়া করেছি" : "Prayed") : isBn ? "আমীন / দোয়া করলাম" : "Say Ameen"}
                        </span>
                        <span className="ml-1 text-[11px] opacity-90 font-black">
                          ({post.duaCount})
                        </span>
                      </button>

                      {/* Comments Drawer Button */}
                      <button
                        onClick={() =>
                          setActiveCommentPostId(isCommentsOpen ? null : post.id)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 font-semibold transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-gray-500" />
                        <span>{isBn ? "মন্তব্য" : "Comments"}</span>
                        <span className="text-[11px] font-bold text-gray-500">
                          ({post.comments.length})
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 text-gray-500">
                      {/* Copy Link / Content */}
                      <button
                        onClick={() =>
                          handleCopy(
                            post.id,
                            `${isBn ? post.titleBn : post.titleEn}\n\n${isBn ? post.bodyBn : post.bodyEn}`
                          )
                        }
                        className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 hover:text-gray-800 transition"
                        title={isBn ? "কপি করুন" : "Copy post"}
                      >
                        {copiedId === post.id ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Share2 className="w-4 h-4" />
                        )}
                      </button>

                      {/* Bookmark Post */}
                      <button
                        onClick={() => toggleBookmark(post.id)}
                        className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 hover:text-amber-600 transition"
                        title={isBn ? "সংরক্ষণ" : "Bookmark"}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${
                            isBookmarked ? "text-amber-600 fill-amber-600" : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* 6. EXPANDABLE COMMENTS SECTION */}
                  {isCommentsOpen && (
                    <div className="mt-4 pt-4 border-t border-gray-100 space-y-3 animate-in fade-in">
                      <div className="space-y-2">
                        {post.comments.length === 0 ? (
                          <p className="text-xs text-gray-400 py-2">
                            {isBn ? "এখনো কোনো মন্তব্য নেই। প্রথম শুভেচ্ছা বা দোয়া মন্তব্য করুন।" : "No comments yet. Leave a kind prayer or reply."}
                          </p>
                        ) : (
                          post.comments.map((comment) => (
                            <div
                              key={comment.id}
                              className="p-3 rounded-2xl bg-gray-50 border border-gray-100 text-xs flex items-start gap-2.5"
                            >
                              <div
                                className={`w-7 h-7 rounded-full ${comment.avatarBg} text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5`}
                              >
                                {comment.author.slice(0, 1)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between gap-1 mb-1">
                                  <span className="font-bold text-gray-900">{comment.author}</span>
                                  <span className="text-[10px] text-gray-400">{comment.timestamp}</span>
                                </div>
                                <p className="text-gray-700 leading-relaxed">{comment.text}</p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Write comment input */}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={commentInput[post.id] || ""}
                          onChange={(e) =>
                            setCommentInput((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddComment(post.id);
                            }
                          }}
                          placeholder={
                            isBn
                              ? "আপনার দোয়া বা মন্তব্য লিখুন (যেমন: আল্লাহ শেফা দান করুন, আমীন)..."
                              : "Write a supportive prayer or response..."
                          }
                          className="flex-1 px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder-gray-400 outline-none focus:border-[#06513f] focus:bg-white transition"
                        />
                        <button
                          onClick={() => handleAddComment(post.id)}
                          disabled={!commentInput[post.id]?.trim()}
                          className="px-3.5 py-2 rounded-xl bg-[#06513f] hover:bg-emerald-800 disabled:bg-gray-200 text-white disabled:text-gray-400 text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                        >
                          <span>{isBn ? "মন্তব্য" : "Reply"}</span>
                          <Send className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

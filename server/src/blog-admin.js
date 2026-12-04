const { publicationFields, visibleOnPlatform } = require("./publication-targets");
const express = require("express");
const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");
const { cleanupReplacedImages } = require("./s3-books");

const clean = (value, max = 50000) =>
  String(value ?? "")
    .trim()
    .slice(0, max);

const slugify = (value) =>
  clean(value, 160)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-");

const INITIAL_BLOGS = [
  {
    slug: "fajr-and-morning-adhkar",
    image: "/images/blogs/fajr-adhkar.png",
    category: "worship",
    categoryNameEn: "Daily Worship",
    categoryNameBn: "দৈনন্দিন ইবাদত",
    titleEn: "The Golden Morning: Transforming Your Life Through Fajr & Morning Adhkar",
    titleBn: "সকালের বরকত: ফজরের নামাজ ও মাসনুন সকালের আমল",
    excerptEn:
      "How the Prophet ﷺ started the most productive hours of the day, and why the two Sunnah rakats of Fajr are greater than the entire world and everything within it.",
    excerptBn:
      "রাসূলুল্লাহ ﷺ কীভাবে দিনের সূচনা করতেন এবং কেন ফজরের দুই রাকাত সুন্নত সমগ্র পৃথিবী ও তার মধ্যকার সবকিছুর চেয়েও উত্তম।",
    authorEn: "Deen Islam Editorial",
    authorBn: "দ্বীন ইসলাম সম্পাদনা পরিষদ",
    date: "Nov 2, 2026",
    readTimeEn: "5 min read",
    readTimeBn: "৫ মিনিট পাঠ",
    featured: true,
    published: true,
    order: 1,
    views: 142,
    arabicVerse: "رَكْعَتَا الْفَجْرِ خَيْرٌ مِنَ الدُّنْيَا وَمَا فِيهَا",
    verseTranslationEn:
      "The two rak'ahs before the Fajr prayer are better than this world and everything in it.",
    verseTranslationBn:
      "ফজরের (ফরজের পূর্ববর্তী) দুই রাকাত সুন্নত সমগ্র পৃথিবী এবং পৃথিবীর মধ্যে যা কিছু আছে তার চেয়েও উত্তম।",
    verseSource: "Sahih Muslim (725)",
    contentEn: {
      intro:
        "The early morning hours carry an unmatched spiritual stillness. Before the bustle of everyday responsibilities begins, a believer is gifted an intimate audience with Allah. How we spend the dawn sets the spiritual and emotional tone for the remaining hours of our day.",
      sections: [
        {
          heading: "1. The Covenant of Fajr",
          body: "Fajr prayer is the spiritual bedrock of a Muslim's day. The Prophet ﷺ taught that whoever prays the Fajr prayer in congregation is under the direct protection (dhimmah) of Allah throughout the entire day. Waking up while sleep is sweet demonstrates genuine submission over personal comfort.",
        },
        {
          heading: "2. The Prophet's ﷺ Sunrise Discipline",
          body: "The Messenger of Allah ﷺ prayed for his Ummah: 'O Allah, bless my nation in their early mornings' (Sunan Abi Dawud). Remaining in one's place of prayer until sunrise engaging in remembrance, Quran recitation, or sincere contemplation brings tremendous barakah (divine increase) to one's time, work, and sustenance.",
        },
        {
          heading: "3. The Fortress of Morning Adhkar",
          body: "The prescribed morning remembrances act as a spiritual shield against anxiety, the evil eye, shaytanic whispers, and sudden afflictions. Reciting Ayat al-Kursi, the last three Surahs of the Quran (Al-Ikhlas, Al-Falaq, An-Nas) three times, and Sayyid al-Istighfar establishes an invisible armor around the believer's heart.",
        },
      ],
      keyTakeaway:
        "Win the morning by honoring Fajr on time and reciting your morning adhkar before checking social media or emails. It reorients your heart to Allah before the noise of the world intrudes.",
      checklist: [
        "Perform two rak'ahs of Sunnah before Fajr with mindful calm",
        "Offer Fajr prayer in congregation or at its prime earliest time",
        "Recite Ayat al-Kursi and the 3 Quls (Ikhlas, Falaq, Nas) 3 times",
        "Make Sayyid al-Istighfar with heartfelt sincerity",
        "Dedicate at least 10 minutes to Quran recitation after sunrise",
      ],
      closingDua:
        "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلاً مُتَقَبَّلاً\n'O Allah, I ask You for beneficial knowledge, wholesome provision, and deeds that are accepted.' (Sunan Ibn Majah)",
    },
    contentBn: {
      intro:
        "ভোরের শান্ত স্নিগ্ধ প্রহরগুলো এক অনন্য আত্মিক প্রশান্তি বহন করে। পার্থিব কর্মব্যস্ততা শুরু হওয়ার আগে বান্দা তার রবের সান্নিধ্য লাভের মোক্ষম সুযোগ পায়। দিনের শুরুর এই সময়টুকু কীভাবে কাটানো হচ্ছে, তার ওপরই নির্ভর করে সারাদিনের আধ্যাত্মিক ও মানসিক শক্তি।",
      sections: [
        {
          heading: "১. ফজরের পবিত্র অঙ্গীকার",
          body: "ফজর হলো একজন মুমিনের দিনের মূল ভিত্তি। রাসূলুল্লাহ ﷺ ইরশাদ করেছেন, 'যে ব্যক্তি ফজরের নামাজ আদায় করল, সে আল্লাহর প্রত্যক্ষ নিরাপত্তায় প্রবেশ করল।' (সহিহ মুসলিম)। আরামের ঘুম ত্যাগ করে রবের সামনে সিজদায় অবনত হওয়া একজন মুমিনের ঈমানের উজ্জ্বল প্রমাণ।",
        },
        {
          heading: "২. ভোরের বরকতের জন্য নবীজির ﷺ দোয়া",
          body: "নবী করীম ﷺ তাঁর উম্মতের জন্য বিশেষ দোয়া করেছেন: 'হে আল্লাহ! আমার উম্মতের সকালের সময়ে বরকত দান করুন।' (আবু দাউদ)। ফজরের পর সূর্যোদয় পর্যন্ত তাসবিহ, কুরআন তিলাওয়াত ও জিকিরে নিমগ্ন থাকার মাঝে সময়, জীবিকা ও মানসিক স্বাস্থ্যের অপার্থিব বরকত নিহিত।",
        },
        {
          heading: "৩. সকালের মাসনুন আজকারের দুর্গ",
          body: "সকালের মাসনুন জিকিরগুলো শয়তানের অনিষ্ট, কুদৃষ্টি, অযাচিত দুশ্চিন্তা ও বিপদাপদ থেকে রক্ষার শক্তিশালী বর্ম। বিশেষ করে আয়াতুল কুরসি, শেষ তিনটি সূরা ৩ বার এবং সাইয়েদুল ইস্তিগফার পাঠ একজন মুমিনকে সারাদিনের জন্য আল্লাহর হেফাজতে রাখে।",
        },
      ],
      keyTakeaway:
        "মোবাইল বা সোশ্যাল মিডিয়ায় চোখ দেওয়ার আগে ফজরের নামাজ ও সকালের মাসনুন আজকার সম্পন্ন করুন। এটি সারাদিনের জন্য মন ও মস্তিষ্কে এক গভীর প্রশান্তি এনে দেবে।",
      checklist: [
        "ফজরের ফরজের পূর্বে দুই রাকাত সুন্নত নামাজ অত্যন্ত গুরুত্বের সাথে আদায় করা",
        "ওয়াক্ত হওয়ার সাথে সাথে ধীরস্থিরভাবে ফজরের ফরজ নামাজ সম্পন্ন করা",
        "আয়াতুল কুরসি ও শেষ তিন কুল (ইখলাস, ফালাক, নাস) ৩ বার করে তিলাওয়াত করা",
        "হৃদয়ের গভীর থেকে 'সাইয়েদুল ইস্তিগফার' পাঠ করা",
        "সূর্য ওঠার পর অন্তত ১০ মিনিট কুরআন তিলাওয়াতে সময় দেওয়া",
      ],
      closingDua:
        "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلاً مُتَقَبَّلاً\n'হে আল্লাহ! আমি আপনার নিকট উপকারী জ্ঞান, পবিত্র জীবিকা এবং কবুলযোগ্য আমল প্রার্থনা করছি।' (ইবনে মাজাহ)",
    },
  },
  {
    slug: "finding-khushu-in-salah",
    image: "/images/blogs/khushu-salah.png",
    category: "faith",
    categoryNameEn: "Faith & Heart",
    categoryNameBn: "ঈমান ও আত্মশুদ্ধি",
    titleEn: "Finding Khushu: 7 Practical Steps to Truly Connect in Your Salah",
    titleBn: "নামাজে একাগ্রতা: খুশু ও বিনম্রতা অর্জনের ৭টি কার্যকরী উপায়",
    excerptEn:
      "Struggling with wandering thoughts during prayer? Discover time-tested scholarly methods to anchor your heart and mind before the Lord of the worlds.",
    excerptBn:
      "নামাজে দাঁড়ালেই কি মন অন্য কোথাও চলে যায়? অন্তরে নামাজের গভীর মাধুর্য ও মনোযোগ ফিরিয়ে আনার প্রজ্ঞাময় পন্থা।",
    authorEn: "Scholars & Research Board",
    authorBn: "গবেষণা ও ইসলামিক স্টাডিজ বোর্ড",
    date: "Oct 28, 2026",
    readTimeEn: "6 min read",
    readTimeBn: "৬ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 2,
    views: 98,
    arabicVerse: "قَدْ أَفْلَحَ الْمُؤْمِنُونَ الَّذِينَ هُمْ فِي صَلَاتِهِمْ خَاشِعُونَ",
    verseTranslationEn:
      "Certainly will the believers have succeeded: They who are during their prayer humbly submissive.",
    verseTranslationBn:
      "নিশ্চয়ই মুমিনরা সফলকাম হয়েছে—যারা তাদের নামাজে বিনম্র ও একাগ্র।",
    verseSource: "Surah Al-Mu'minun (23:1-2)",
    contentEn: {
      intro:
        "Khushu is not merely the absence of external fidgeting; it is the presence of an awestruck heart. Many believers perform the physical motions of prayer while their minds remain hostage to deadlines, social interactions, and unresolved problems. True prayer is meant to be a relief from the world, not another item on our to-do checklist.",
      sections: [
        {
          heading: "1. The Pre-Prayer Transition (Al-Isti'dad)",
          body: "You cannot jump from a chaotic phone call or stressful task straight into profound conversation with Allah. Take two minutes before Takbir: perform wudu mindfully, wash away minor sins with each drop of water, and sit quietly reflecting on who you are about to address.",
        },
        {
          heading: "2. Visualizing Your Standing Before Allah",
          body: "When you pronounce 'Allahu Akbar', remind yourself that Allah is greater than whatever problem or distraction occupies your head. Imagine you are standing on the Day of Judgment, with Jannah on your right, Jahannam on your left, and the Angel of Death behind you.",
        },
        {
          heading: "3. Learning the Meanings of What You Recite",
          body: "A wandering mind often stems from repeating words without understanding. When reciting Surah Al-Fatiha, remember that Allah answers you after every single verse: 'My servant has praised Me... My servant has glorified Me.' Pause between each ayah to let the meaning settle.",
        },
        {
          heading: "4. Slowing Down the Physical Postures",
          body: "Do not rush your Ruku or Sujood. The Prophet ﷺ forbade the 'pecking of a rooster' in prayer. Spend sufficient time in Sujood—this is the physical posture wherein the human being is closest to their Creator.",
        },
      ],
      keyTakeaway:
        "Prayer becomes sweet when you treat each Salah as if it could be your final prayer on this earth before meeting your Lord.",
      checklist: [
        "Make wudu with calm presence, recognizing it as spiritual purification",
        "Arrive at the prayer mat 2 minutes early to disconnect from screens",
        "Recite slowly, pausing at the end of each Quranic verse",
        "Make personal heartfelt supplication in Sujood in your own language (in voluntary prayers)",
        "Never rush out after tasleem; spend 3 minutes in Istighfar and Ayat al-Kursi",
      ],
      closingDua:
        "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ\n'O Allah, help me to remember You, give thanks to You, and worship You in the best manner.' (Abu Dawud)",
    },
    contentBn: {
      intro:
        "খুশু শুধুমাত্র অঙ্গপ্রত্যঙ্গের স্থিরতা নয়, এটি হলো মহান রবের সম্মুখে অন্তরের গভীর আনুগত্য ও বিনম্রতা। বহু মানুষ নামাজের দৈহিক রুকন আদায় করলেও তাদের মন পার্থিব কাজ, পারিবারিক চিন্তা আর হিসেব-নিকেশে নিমগ্ন থাকে। অথচ নামাজ হওয়ার কথা ছিল সকল পার্থিব ক্লান্তি থেকে পরম আশ্রয়।",
      sections: [
        {
          heading: "১. নামাজের প্রস্তুতি ও মানসিক রূপান্তর",
          body: "মোবাইল স্ক্রল করা বা ব্যস্ত কোনো কাজ থেকে উঠেই সরাসরি নামাজে দাঁড়ালে মনোযোগ পাওয়া কঠিন। তাকবীরে তাহরিমার অন্তত দুই মিনিট আগে জায়নামাজে বসুন। ধীরেসুস্থে সুন্দর করে অজু করুন এবং ভাবুন আপনি কার সামনে দাঁড়াতে যাচ্ছেন।",
        },
        {
          heading: "২. 'আল্লাহু আকবার'-এর প্রকৃত অনুভূতি",
          body: "যখন মুখে বলেন 'আল্লাহু আকবার' (আল্লাহ সর্বশ্রেষ্ঠ), তখন অন্তরে বিশ্বাস রাখুন—আপনার মাথার সকল চিন্তা, চাকরি বা সংসার আল্লাহর চেয়ে বড় নয়। মনে করুন এটিই আপনার জীবনের শেষ নামাজ হতে পারে।",
        },
        {
          heading: "৩. পঠিত সূরার অর্থ অনুধাবন",
          body: "অর্থ না জানার কারণে মন সহজেই এদিক-সেদিক ঘুরে বেড়ায়। সূরা ফাতিহা পাঠ করার সময় প্রতি আয়াতে থামুন। হাদিসে কুদসিতে এসেছে, সূরা ফাতিহার প্রতিটি আয়াতের জবাবে স্বয়ং আল্লাহ উত্তর দেন—'আমার বান্দা আমার প্রশংসা করল...।' এই কথোপকথনের অনুভূতি জাগ্রত করুন।",
        },
        {
          heading: "৪. রুকু ও সিজদায় তাড়াহুড়ো পরিহার",
          body: "নবীজি ﷺ রুকু ও সিজদায় তাড়াহুড়ো করাকে নিষেধ করেছেন। সিজদা হলো বান্দা এবং আল্লাহর মধ্যে সবচেয়ে নিকটতম নৈকট্যের মুহূর্ত। সিজদায় তাসবিহ শেষে অন্তরের গভীর থেকে মিনতি করুন।",
        },
      ],
      keyTakeaway:
        "প্রতিটি নামাজকে জীবনের বিদায়ী নামাজ মনে করে দাঁড়ান। তবেই নামাজের ভেতরে অপার্থিব নূর ও গভীর তৃপ্তি অনুভব করবেন।",
      checklist: [
        "ধীরেসুস্থে প্রতিটি অঙ্গ ধৌত করে অজু সম্পন্ন করা",
        "তাকবীরের পূর্বে মোবাইল সাইলেন্ট করে মনকে জাগতিক কাজ থেকে মুক্ত করা",
        "সূরা ফাতিহা ও কিরাত ধীরলয়ে পাঠ করা এবং অর্থ নিয়ে ভাবা",
        "রুকু ও সিজদায় তাড়াহুড়ো না করে তাসবিহের গভীরতা অনুভব করা",
        "সালাম ফেরানোর পর অন্তত ৩ মিনিট ধীরেসুস্থে ইস্তিগফার ও দোয়া পাঠ করা",
      ],
      closingDua:
        "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ\n'হে আল্লাহ! আমাকে সাহায্য করুন আপনার জিকির করতে, আপনার কৃতজ্ঞতা প্রকাশ করতে এবং সুন্দরতম উপায়ে আপনার ইবাদত করতে।' (আবু দাউদ)",
    },
  },
  {
    slug: "power-of-constant-istighfar",
    image: "/images/blogs/power-istighfar.png",
    category: "faith",
    categoryNameEn: "Faith & Heart",
    categoryNameBn: "ঈমান ও আত্মশুদ্ধি",
    titleEn: "The Untapped Power of Constant Istighfar: Relieving Hardship and Provision",
    titleBn: "ইস্তিগফারের অলৌকিক বরকত: দুশ্চিন্তা মুক্তি ও রিজিক বৃদ্ধির পথ",
    excerptEn:
      "Al-Hasan al-Basri's timeless prescription for drought, poverty, childlessness, and grief: persistent forgiveness from Allah opens every closed door.",
    excerptBn:
      "হযরত হাসান বসরী (রহ.)-এর সেই বিখ্যাত নসীহত: ক্ষমা প্রার্থনার মাধ্যমে কীভাবে অসম্ভব সম্ভব হয় এবং বন্ধ দরজাগুলো উন্মুক্ত হয়ে যায়।",
    authorEn: "Deen Islam Editorial",
    authorBn: "দ্বীন ইসলাম সম্পাদনা পরিষদ",
    date: "Oct 22, 2026",
    readTimeEn: "4 min read",
    readTimeBn: "৪ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 3,
    views: 84,
    arabicVerse: "فَقُلْتُ اسْتَغْفِرُوا رَبَّكُمْ إِنَّهُ كَانَ غَفَّارًا يُرْسِلِ السَّمَاءَ عَلَيْكُم مِّدْرَارًا",
    verseTranslationEn:
      "Ask forgiveness of your Lord. Indeed, He is ever a Perpetual Forgiver. He will send [rain from] the sky upon you in continuing showers...",
    verseTranslationBn:
      "অতঃপর আমি বলেছি, 'তোমরা তোমাদের রবের কাছে ক্ষমা প্রার্থনা কর; নিশ্চয় তিনি অতিশয় ক্ষমাশীল। তিনি তোমাদের জন্য আকাশ থেকে প্রচুর বৃষ্টিপাত পাঠাবেন...'",
    verseSource: "Surah Nuh (71:10-11)",
    contentEn: {
      intro:
        "Many Muslims view Istighfar (seeking forgiveness) solely as a reactive apology after committing an obvious sin. While it certainly serves that purpose, the Quran and Sunnah present Istighfar as an active, daily catalyst for abundance, inner peace, and divine intervention in times of distress.",
      sections: [
        {
          heading: "1. The Story of Imam Ahmad and the Baker",
          body: "When Imam Ahmad ibn Hanbal was traveling and denied a place to sleep at the local mosque, a humble baker invited him into his shop. Throughout the night, the baker kneaded dough while continuously whispering 'Astaghfirullah'. When Imam Ahmad inquired, the baker replied: 'I have never made a single dua to Allah except that He answered it, except for one dua—to meet Imam Ahmad before I die.' Imam Ahmad wept and said: 'By Allah, your Istighfar has dragged Ahmad to your doorstep!'",
        },
        {
          heading: "2. The Cure for Constriction and Anxiety",
          body: "The Prophet ﷺ declared: 'Whoever holds firmly to seeking forgiveness, Allah will appoint for him a way out of every distress, relief from every anxiety, and will provide for him from where he does not expect' (Abu Dawud). When sins accumulate, they cast a subtle shadow over the soul; Istighfar polishes the mirror of the heart.",
        },
        {
          heading: "3. Integrating Istighfar Into Routine",
          body: "The Messenger of Allah ﷺ sought forgiveness more than 70 to 100 times daily, despite being completely forgiven for all past and future matters. If the best of creation maintained such humility, how much more do we need this divine lifeline?",
        },
      ],
      keyTakeaway:
        "Make 'Astaghfirullah' your default habit while driving, walking, waiting in lines, or performing household chores. It transforms idle seconds into mountains of divine favor.",
      checklist: [
        "Aim for at least 100 conscious repetitions of Astaghfirullah daily",
        "Learn and recite Sayyid al-Istighfar morning and evening",
        "Pair Istighfar with sincere intention to abandon harmful habits",
        "Turn to Istighfar immediately when hit with financial or emotional stress",
      ],
      closingDua:
        "اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ\n'O Allah, You are my Lord, there is no deity except You. You created me and I am Your servant...' (Sayyid al-Istighfar - Bukhari)",
    },
    contentBn: {
      intro:
        "অনেকেই মনে করেন ইস্তিগফার শুধুমাত্র কোনো বড় গুনাহ করার পর ক্ষমা চাওয়ার বিষয়। কিন্তু কুরআন ও সুন্নাহর ভাষ্য অনুযায়ী ইস্তিগফার হলো সংকট থেকে মুক্তির মহৌষধ, অন্তরের প্রশান্তির উৎস এবং অভাব দূর করে রিজিক বৃদ্ধির চাবিকাঠি।",
      sections: [
        {
          heading: "১. ইমাম আহমদ ও রুটি প্রস্তুতকারকের বিস্ময়কর ঘটনা",
          body: "ইমাম আহমদ ইবনে হাম্বল (রহ.) একবার সফরের সময় একটি শহরে মসজিদে রাত কাটানোর অনুমতি না পেয়ে এক রুটি প্রস্তুতকারকের দোকানে আশ্রয় নেন। সারারাত রুটি বানাতে বানাতে লোকটি অবিরাম মুখে বলছিল—'আস্তাগফিরুল্লাহ'। ইমাম আহমদ জিজ্ঞেস করলেন, এই আমলের ফল কী পেয়েছ? লোকটি বলল, 'আমি জীবনে যে দোয়াই করেছি আল্লাহ কবুল করেছেন, শুধু একটি দোয়া এখনো অপূর্ণ—আমার মৃত্যু হওয়ার আগে ইমাম আহমদের সাক্ষাত পাওয়া।' ইমাম আহমদ কেঁদে বললেন, 'আল্লাহর শপথ! তোমার ইস্তিগফারই আহমদকে টেনে তোমার দরবারে এনে দাঁড় করিয়েছে!'",
        },
        {
          heading: "২. সকল দুশ্চিন্তা ও সংকীর্ণতার প্রতিষেধক",
          body: "রাসূলুল্লাহ ﷺ বলেছেন, 'যে ব্যক্তি নিয়মিত ইস্তিগফার করবে, আল্লাহ তার প্রতিটি সংকট থেকে মুক্তির পথ বের করে দেবেন, সকল পেরেশানি দূর করে দেবেন এবং তাকে এমন উৎস থেকে রিজিক দান করবেন যা সে কল্পনাও করতে পারেনি।' (আবু দাউদ)।",
        },
        {
          heading: "৩. প্রাত্যহিক রুটিনে ইস্তিগফার",
          body: "নিস্পাপ হওয়া সত্ত্বেও আমাদের প্রিয়নবী ﷺ দৈনিক ৭০ থেকে ১০০ বারেরও বেশি আল্লাহর দরবারে ইস্তিগফার ও তওবা করতেন। তবে আমাদের মতো দুর্বল বান্দাদের কত বেশি প্রয়োজন এই আমল আঁকড়ে ধরা!",
        },
      ],
      keyTakeaway:
        "রাস্তায় চলার সময়, গাড়িতে থাকার সময় বা অবসরে আপনার জিহ্বাকে ইস্তিগফারে সিক্ত রাখুন। এটি আপনার অজান্তেই অদৃশ্য বিপদগুলো দূর করে দেবে।",
      checklist: [
        "প্রতিদিন কমপক্ষে ১০০ বার গভীর অনুভূতির সাথে 'আস্তাগফিরুল্লাহ' পাঠ করা",
        "সকাল-সন্ধ্যায় অত্যন্ত গুরুত্ব দিয়ে 'সাইয়্যিদুল ইস্তিগফার' পাঠ করা",
        "যেকোনো মানসিক অস্থিরতা বা আর্থিক অনটনে তৎক্ষণাৎ ইস্তিগফারের আশ্রয় নেওয়া",
        "গুনাহ বর্জনের খাঁটি সংকল্পের সাথে ক্ষমা প্রার্থনা করা",
      ],
      closingDua:
        "اللَّهُمَّ أَنْتَ رَبِّي لاَ إِلَهَ إِلاَّ أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ\n'হে আল্লাহ! আপনিই আমার প্রতিপালক, আপনি ছাড়া কোনো সত্য ইলাহ নেই। আপনিই আমাকে সৃষ্টি করেছেন এবং আমি আপনারই বান্দা...' (সহিহ বুখারি)",
    },
  },
  {
    slug: "why-surah-al-kahf-on-friday",
    image: "/images/blogs/surah-kahf.png",
    category: "quran",
    categoryNameEn: "Quran Insights",
    categoryNameBn: "কুরআনের শিক্ষা",
    titleEn: "Why Surah Al-Kahf Every Friday? Unlocking the 4 Crucial Tests of Humanity",
    titleBn: "প্রতি জুমাবারে সূরা কাহাফ: মানবজীবনের চার মহাপরীক্ষার রক্ষাকবচ",
    excerptEn:
      "The tests of Faith, Wealth, Knowledge, and Power—and why this specific Surah is our indispensable spiritual shield against the deception of Dajjal.",
    excerptBn:
      "ঈমানের পরীক্ষা, সম্পদের পরীক্ষা, জ্ঞানের পরীক্ষা এবং ক্ষমতার পরীক্ষা—কীভাবে সূরা কাহাফ আধুনিক যুগের ফিতনা থেকে আমাদের রক্ষা করে।",
    authorEn: "Quran Studies Department",
    authorBn: "কুরআনিক স্টাডিজ বিভাগ",
    date: "Oct 16, 2026",
    readTimeEn: "7 min read",
    readTimeBn: "৭ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 4,
    views: 110,
    arabicVerse: "مَنْ قَرَأَ سُورَةَ الْكَهْفِ فِي يَوْمِ الْجُمُعَةِ أَضَاءَ لَهُ مِنَ النُّورِ مَا بَيْنَ الْجُمُعَتَيْنِ",
    verseTranslationEn:
      "Whoever reads Surah Al-Kahf on the day of Jumu'ah, will have a light that will shine from him from one Friday to the next.",
    verseTranslationBn:
      "যে ব্যক্তি জুমার দিনে সূরা কাহাফ তিলাওয়াত করবে, তার জন্য এক জুমা থেকে পরবর্তী জুমা পর্যন্ত বিশেষ নূর বা আলো চমকাবে।",
    verseSource: "Sunan Al-Kubra by An-Nasa'i & Al-Bayhaqi",
    contentEn: {
      intro:
        "Reciting Surah Al-Kahf on Friday is a beloved Sunnah practiced across the Muslim world. But beyond its rhythmic verses lies a masterwork of spiritual psychology: four distinct narratives specifically calibrated to shield believers from the greatest deceptions humankind will ever face.",
      sections: [
        {
          heading: "1. The Trial of Faith: The Companions of the Cave",
          body: "A group of young men abandoned the comforts of an idolatrous society to protect their pure monotheism. Allah sheltered them in a cavern for centuries. Lesson: When you stand firmly for truth against peer pressure, Allah's unseen protection will preserve you.",
        },
        {
          heading: "2. The Trial of Wealth: The Two Gardens",
          body: "A wealthy man with lush orchards forgot the Giver and arrogantly assumed his prosperity would never fade, looking down upon his poorer brother. Lesson: Material abundance is a test of gratitude, not a badge of spiritual superiority.",
        },
        {
          heading: "3. The Trial of Knowledge: Musa & Al-Khidr (AS)",
          body: "Prophet Musa (AS) embarked on a journey with Al-Khidr, witnessing perplexing events (scuttling a boat, slaying a boy, rebuilding a wall). Behind every hardship lay divine mercy and hidden wisdom. Lesson: Human knowledge is microscopic; trust in Allah's overarching decree.",
        },
        {
          heading: "4. The Trial of Power: Dhul-Qarnayn",
          body: "A great king commanded vast military might and dominion across the East and West. Yet, instead of oppressing, he attributed all success to Allah and built walls to defend the defenseless. Lesson: True power is stewardship used for justice.",
        },
      ],
      keyTakeaway:
        "Dajjal will deceive humanity through these exact 4 avenues: claiming deity (faith), hoarding food and wealth (material), knowing occult matters (knowledge), and commanding military power. Surah Al-Kahf inoculates our hearts against all four.",
      checklist: [
        "Set a recurring reminder to recite Surah Al-Kahf between Thursday sunset and Friday sunset",
        "Reflect on which of the four trials you currently struggle with most in life",
        "Memorize the first and last ten verses for specialized protection against Dajjal",
      ],
      closingDua:
        "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، وَمِنْ عَذَابِ جَهَنَّمَ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ\n'O Allah, I seek refuge in You from the punishment of the grave, the punishment of Hellfire, the trials of life and death, and from the evil trial of the False Messiah (Dajjal).' (Bukhari)",
    },
    contentBn: {
      intro:
        "জুমার দিনে সূরা কাহাফ তিলাওয়াত করা সুন্নাহ। তবে এই তিলাওয়াত শুধু সুর করে পড়ার মধ্যে সীমাবদ্ধ নয়; বরং সূরা কাহাফ হলো মানব ইতিহাসের সবচেয়ে বড় বিভ্রান্তি ও ফেতনা মোকাবিলার এক অপ্রতিদ্বন্দ্বী জীবন দর্শন। এই সূরায় বর্ণিত ৪টি ঘটনার মাঝে লুকিয়ে আছে মানবজাতির ৪টি মৌলিক পরীক্ষা।",
      sections: [
        {
          heading: "১. ঈমানের পরীক্ষা: আসহাবে কাহাফের যুবকেরা",
          body: "একদল তরুণ ঈমান রক্ষার জন্য বিলাসী জীবন ত্যাগ করে গুহায় আশ্রয় নিয়েছিল। আল্লাহ শতাব্দীকাল ধরে অলৌকিকভাবে তাদের হেফাজত করেন। শিক্ষা: সামাজিক প্রতিকূলতা যতই আসুক, সত্য ও দ্বীনের ওপর অবিচল থাকলে আল্লাহ অসম্ভব উপায়ে বান্দাকে রক্ষা করেন।",
        },
        {
          heading: "২. সম্পদের পরীক্ষা: দুই বাগানওয়ালার কাহিনী",
          body: "এক ধনী ব্যক্তি তার বাগান ও প্রাচুর্যের মোহে পড়ে আল্লাহর শুকরিয়া ভুলে অহংকার করেছিল। পরিণামে মুহূর্তেই তার সব ধ্বংস হয়ে যায়। শিক্ষা: ধন-সম্পদ বা ক্যারিয়ার আল্লাহর দেওয়া পরীক্ষা; অহংকারের বস্তু নয়।",
        },
        {
          heading: "৩. জ্ঞানের পরীক্ষা: মূসা (আ.) ও খিজির (আ.)",
          body: "মূসা (আ.) খিজিরের এমন কিছু কর্ম প্রত্যক্ষ করেন যা আপাতদৃষ্টিতে ক্ষতিকর মনে হয়েছিল, কিন্তু তার পেছনে ছিল আল্লাহর অসীম কল্যাণ ও দূরদর্শী পরিকল্পনা। শিক্ষা: জীবনের প্রতিকূল ঘটনায় ভেঙে না পড়ে আল্লাহর হিকমত ও ফয়সালার ওপর ভরসা রাখা।",
        },
        {
          heading: "৪. ক্ষমতার পরীক্ষা: বাদশাহ জুলকারনাইন",
          body: "প্রচণ্ড ক্ষমতা ও সাম্রাজ্যের অধিকারী হওয়া সত্ত্বেও জুলকারনাইন ছিলেন বিনম্র ও ন্যায়পরায়ণ। তিনি দুর্বলদের রক্ষায় প্রাচীর নির্মাণ করে সব কৃতিত্ব আল্লাহকে দিয়েছিলেন। শিক্ষা: ক্ষমতা হলো মানুষের সেবায় ব্যবহৃত হওয়ার আমানত।",
        },
      ],
      keyTakeaway:
        "দাজ্জাল এই ৪টি বিষয় দিয়েই মানবজাতিকে ধোঁকা দেবে: ধর্ম ও ঈমান, সম্পদ ও খাদ্য, গুপ্ত জ্ঞান এবং পরাক্রমশালী ক্ষমতা। সূরা কাহাফের গভীর উপলব্ধি আমাদের এই ফেতনা থেকে সুরক্ষা দেয়।",
      checklist: [
        "বৃহস্পতিবার মাগরিব থেকে শুক্রবার মাগরিবের মধ্যকার সময়ে সূরা কাহাফ তিলাওয়াত করা",
        "সূরা কাহাফের প্রথম ও শেষ ১০ আয়াত অর্থসহ মুখস্থ করে নেওয়া",
        "চারটি শিক্ষাকে নিজের প্রাত্যহিক জীবনের সিদ্ধান্তের সাথে মিলিয়ে দেখা",
      ],
      closingDua:
        "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، وَمِنْ عَذَابِ جَهَنَّمَ، وَمِنْ فِتْنَةِ الْمَحْيَا وَالْمَمَاتِ، وَمِنْ شَرِّ فِتْنَةِ الْمَسِيحِ الدَّجَّالِ\n'হে আল্লাহ! আমি আপনার নিকট কবরের আযাব, জাহান্নামের শাস্তি, জীবন ও মৃত্যুর ফেতনা এবং দাজ্জালের অনিষ্টকর ফেতনা থেকে আশ্রয় চাই।' (সহিহ বুখারি)",
    },
  },
  {
    slug: "guarding-the-tongue-digital-age",
    image: "/images/blogs/guarding-tongue.png",
    category: "sunnah",
    categoryNameEn: "Sunnah & Character",
    categoryNameBn: "সুন্নাহ ও আদব",
    titleEn: "Mindful Speech in the Digital Age: The Sunnah of Guarding the Tongue",
    titleBn: "সোশ্যাল মিডিয়ার যুগে জবান ও চোখের হেফাজত: সুন্নাহর নির্দেশনা",
    excerptEn:
      "'Whoever guarantees for me what is between his two jaws, I guarantee for him Paradise.' Practical Islamic etiquette for online comments, chats, and daily speech.",
    excerptBn:
      "'যে ব্যক্তি মুখের জবানের হেফাজতের নিশ্চয়তা দেবে, আমি তার জান্নাতের জামিন হব।' ডিজিটাল যুগে শব্দ ব্যবহারের সতর্কতা ও দায়িত্ববোধ।",
    authorEn: "Deen Islam Editorial",
    authorBn: "দ্বীন ইসলাম সম্পাদনা পরিষদ",
    date: "Oct 10, 2026",
    readTimeEn: "5 min read",
    readTimeBn: "৫ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 5,
    views: 73,
    arabicVerse: "مَّا يَلْفِظُ مِن قَوْلٍ إِلَّا لَدَيْهِ رَقِيبٌ عَتِيدٌ",
    verseTranslationEn:
      "Man does not utter any word except that with him is an observer prepared [to record].",
    verseTranslationBn:
      "মানুষ যে কথাই উচ্চারণ করে, তা লিপিবদ্ধ করার জন্য তৎপর প্রহরী তার পাশেই রয়েছে।",
    verseSource: "Surah Qaf (50:18)",
    contentEn: {
      intro:
        "In modern life, the concept of the 'tongue' extends far beyond spoken vocal cords. Our fingers—typing comments, forwarding unverified messages, and reacting in chat groups—are active instruments of speech. The angels Raqib and Atid record every keystroke just as meticulously as every spoken whisper.",
      sections: [
        {
          heading: "1. The Weight of an Unchecked Sentence",
          body: "The Prophet ﷺ cautioned: 'A servant may speak a word pleasing to Allah, thinking it insignificant, yet Allah raises him degrees because of it; and a servant may speak a word displeasing to Allah, thinking it insignificant, yet it plunges him into the depths of Hellfire' (Bukhari). How many sarcastic comments or careless accusations do we leave online without a second thought?",
        },
        {
          heading: "2. The Disease of Ghibah (Backbiting)",
          body: "Speaking about a fellow believer behind their back in a way they would dislike is described in the Quran as eating the flesh of one's dead brother. In online spaces, screenshots, gossip groups, and public ridicule amplify backbiting to hundreds or thousands of readers, multiplying the spiritual debt.",
        },
        {
          heading: "3. The 3-Filter Rule Before Hitting 'Send'",
          body: "Before speaking or posting, ask: Is it truthful (Haqq)? Is it necessary (Hajah)? Is it kind or constructive (Khayr)? The golden rule taught by the Prophet ﷺ remains universally profound: 'Whoever believes in Allah and the Last Day, let him speak good or remain silent.'",
        },
      ],
      keyTakeaway:
        "Your social media timeline is an open record of your heart. Treat every typed post and comment as a permanent document presented to you on the Day of Resurrection.",
      checklist: [
        "Pause for 5 seconds before sending any angry or controversial message",
        "Refrain from sharing any news or rumor until thoroughly verified",
        "Leave group chats that engage in ridicule, slander, or vulgarity",
        "Speak words of encouragement, truth, and reconciliation whenever you open your mouth",
      ],
      closingDua:
        "اللَّهُمَّ اجْعَلْ صَمْتِي فِكْرًا، وَنُطْقِي ذِكْرًا، وَنَظَرِي عِبْرَةً\n'O Allah, make my silence contemplation, my speech remembrance, and my glance an opportunity for insight.'",
    },
    contentBn: {
      intro:
        "বর্তমান ডিজিটাল যুগে 'মুখের কথা' শুধু মুখের শব্দের মধ্যেই সীমাবদ্ধ নয়। আমাদের আঙুল দিয়ে টাইপ করা প্রতিটি কমেন্ট, শেয়ার, ফরোয়ার্ড করা বার্তা বা চ্যাটগ্রুপের বক্তব্য সবই আমাদের বক্তব্যের অন্তর্ভুক্ত। ফেরেশতারা আমাদের প্রতিটি কিবোর্ড ক্লিকের হিসাব ঠিক তেমনই রাখছেন যেমন রাখতেন মুখের উচ্চারিত শব্দের।",
      sections: [
        {
          heading: "১. একটি অসাবধান বাক্যের ভয়াবহতা",
          body: "রাসূলুল্লাহ ﷺ সতর্ক করেছেন, 'বান্দা কখনো কখনো এমন কোনো কথা বলে যা আল্লাহর অসন্তোষের কারণ হয়, সে বিষয়টিকে সামান্য মনে করে; অথচ সেই একটি কথার কারণে সে জাহান্নামের অতল গহ্বরে পতিত হয়।' (সহিহ বুখারি)। ফেসবুকে বা আড্ডায় কাউকে খোঁচা দিয়ে দেওয়া একটি কমেন্ট হয়তো আমাদের নেক আমলগুলো নিঃশেষ করে দিতে পারে।",
        },
        {
          heading: "২. গিবত বা পরনিন্দার বিষাক্ত ব্যাধি",
          body: "কুরআনে কোনো ভাইয়ের পেছনে এমন কথা বলা যা সে অপছন্দ করে—তাকে নিজের মৃত ভাইয়ের গোশত খাওয়ার সাথে তুলনা করা হয়েছে। ডিজিটাল যুগে কোনো ব্যক্তির ব্যক্তিগত ত্রুটি ভাইরাল করা বা গ্রুপে উপহাস করা এই গুনাহের মাত্রাকে হাজার গুণে বাড়িয়ে দেয়।",
        },
        {
          heading: "৩. কোনো কিছু পোস্ট বা বলার আগে ৩টি ফিল্টার",
          body: "কথা বলা বা কমেন্ট করার আগে নিজেকে ৩টি প্রশ্ন করুন: ১. এটি কি সত্য ও তথ্যভিত্তিক? ২. এটি কি আসলেই বলা প্রয়োজন? ৩. এটি কি কোনো কল্যাণ বা সমাধানের সূচনা করবে? রাসূল ﷺ বলেছেন: 'যে ব্যক্তি আল্লাহ ও শেষ দিবসের প্রতি বিশ্বাস রাখে, সে যেন ভালো কথা বলে অথবা চুপ থাকে।'",
        },
      ],
      keyTakeaway:
        "আপনার সোশ্যাল মিডিয়া পোস্ট বা মন্তব্য আপনার আমলনামারই অংশ। এমন কিছু লিখবেন না যা কিয়ামতের দিন নিজের বিরুদ্ধেই প্রমাণ হিসেবে দাঁড়াবে।",
      checklist: [
        "রাগান্বিত অবস্থায় কোনো মেসেজ বা কমেন্ট না পাঠিয়ে ৫ সেকেন্ড নীরব থাকা",
        "যাচাই না করে কোনো চাঞ্চল্যকর খবর বা স্ক্রিনশট শেয়ার না করা",
        "যেসব চ্যাটগ্রুপে গিবত বা কটু কথা হয় তা থেকে নিজেকে বিরত রাখা",
        "কারও অনুপস্থিতিতে সবসময় তার ইতিবাচক দিক ও সম্মান রক্ষা করে কথা বলা",
      ],
      closingDua:
        "اللَّهُمَّ طَهِّرْ قَلْبِي مِنَ النِّفَاقِ، وَعَمَلِي مِنَ الرِّيَاءِ، وَلِسَانِي مِنَ الْكَذِبِ\n'হে আল্লাহ! আমার অন্তরকে নিফাক থেকে, আমার আমলকে রিয়া (লোকদেখানো ভাব) থেকে এবং আমার জবানকে মিথ্যা থেকে পবিত্র রাখুন।'",
    },
  },
  {
    slug: "etiquette-of-accepted-dua",
    image: "/images/blogs/etiquette-dua.png",
    category: "worship",
    categoryNameEn: "Daily Worship",
    categoryNameBn: "দৈনন্দিন ইবাদত",
    titleEn: "The Etiquette of Accepted Dua: Golden Times and Conditions for Supplication",
    titleBn: "দোয়া কবুলের সোনালী শর্ত ও মোক্ষম মুহূর্তগুলো",
    excerptEn:
      "Tahajjud, between Adhan and Iqamah, in Sujood, and during travel—how to present your deepest needs with true reverence, persistence, and conviction.",
    excerptBn:
      "তাহাজ্জুদের নীরবতায়, আজান ও ইকামতের মধ্যবর্তী সময়ে এবং সিজদারত অবস্থায় দোয়া করার আদব ও কবুলিয়াত লাভের মোক্ষম সুযোগ।",
    authorEn: "Deen Islam Editorial",
    authorBn: "দ্বীন ইসলাম সম্পাদনা পরিষদ",
    date: "Oct 4, 2026",
    readTimeEn: "5 min read",
    readTimeBn: "৫ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 6,
    views: 65,
    arabicVerse: "وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ",
    verseTranslationEn:
      "And when My servants ask you concerning Me, indeed I am near. I respond to the invocation of the supplicant when he calls upon Me.",
    verseTranslationBn:
      "আর যখন আমার বান্দারা আমার সম্পর্কে আপনাকে জিজ্ঞেস করে, নিশ্চয়ই আমি নিকটে। আমি প্রার্থনাকারীর ডাকে সাড়া দিই যখন সে আমাকে ডাকে।",
    verseSource: "Surah Al-Baqarah (2:186)",
    contentEn: {
      intro:
        "Dua is the very essence of worship. It is not merely asking for favors from an almighty creator; it is the ultimate realization of our utter poverty and Allah's infinite sovereignty. When practiced according to the Prophetic tradition, supplication transforms anxiety into tranquil certainty.",
      sections: [
        {
          heading: "1. The Golden Protocol of Supplication",
          body: "Begin by glorifying Allah with His magnificent names (Asma ul-Husna), followed by sending blessings upon the Prophet Muhammad ﷺ. Acknowledge your faults with Istighfar before stating your requests. Conclude again with salawat upon the Messenger ﷺ.",
        },
        {
          heading: "2. The Power of Certainty (Yaqeen)",
          body: "Never say: 'O Allah, forgive me if You will.' The Prophet ﷺ instructed us to call upon Allah with absolute certainty that the prayer will be granted. Allah does not answer a dua from an absent, heedless heart. Pour your soul into the supplication.",
        },
        {
          heading: "3. Sacred Windows of Acceptance",
          body: "Maximize the blessed times: the last third of the night when Allah descends to the lowest heaven, the precious hour on Friday afternoon, during rain, in the vulnerability of Sujood, and when fasting right before Iftar.",
        },
      ],
      keyTakeaway:
        "Never abandon a dua because you haven't seen immediate results. Allah grants either exactly what you asked, or something vastly better, or stores it as an eternal reward for you in the Hereafter.",
      checklist: [
        "Praise Allah and send blessings on the Prophet ﷺ at the start and end of dua",
        "Make heartfelt dua in Sujood in every daily prayer",
        "Wake up 15 minutes before Fajr to make Tahajjud dua in solitude",
        "Avoid haram food and income, as they construct an invisible barrier to dua",
      ],
      closingDua:
        "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ\n'Our Lord, give us in this world [that which is] good and in the Hereafter [that which is] good and protect us from the punishment of the Fire.' (Al-Baqarah 2:201)",
    },
    contentBn: {
      intro:
        "দোয়া হলো ইবাদতের মূল মগজ। দোয়া কেবল চাওয়া-পাওয়ার তালিকা নয়; এটি হলো বান্দার নিজের অসহায়ত্ব প্রকাশ এবং মহান আল্লাহর অসীম ক্ষমতার সামনে নিজেকে সঁপে দেওয়া। দোয়ার সুন্নাহসম্মত আদব জানা থাকলে তা অন্তরে অপার্থিব প্রশান্তি সৃষ্টি করে।",
      sections: [
        {
          heading: "১. দোয়া করার সোনালী শিষ্টাচার",
          body: "দোয়ার শুরুতে বিনয়ের সাথে আল্লাহর গুণবাচক নামের প্রশংসা করুন, তারপর রাসূলুল্লাহ ﷺ-এর ওপর দরুদ পাঠ করুন। নিজের গুনাহের জন্য ক্ষমা চেয়ে নিয়ে তারপর নিজের প্রয়োজনগুলো আল্লাহর কাছে তুলে ধরুন। দোয়ার শেষেও দরুদ শরিফ পাঠ করুন।",
        },
        {
          heading: "২. অটল বিশ্বাস ও একনিষ্ঠতা (ইয়াকীন)",
          body: "কখনো এভাবে দোয়া করবেন না—'হে আল্লাহ, যদি ইচ্ছা হয় তবে আমাকে ক্ষমা করুন।' বরং দৃঢ় বিশ্বাসের সাথে চান। নবীজি ﷺ বলেছেন, 'তোমরা আল্লাহর কাছে কবুল হওয়ার পূর্ণ বিশ্বাস নিয়ে দোয়া করো।' অমনোযোগ ও উদাসীন অন্তরের দোয়া আল্লাহ কবুল করেন না।",
        },
        {
          heading: "৩. দোয়া কবুলের বিশেষ মুহূর্তসমূহ",
          body: "দোয়া কবুলের বিশেষ কিছু সময়কে কাজে লাগান: রাতের শেষ তৃতীয়াংশ (তাহাজ্জুদ), জুমার দিনের শেষ প্রহর (আসরের পর), বৃষ্টির সময়, সিজদারত অবস্থা এবং আজান ও ইকামতের মধ্যবর্তী মুহূর্ত।",
        },
      ],
      keyTakeaway:
        "দেরি হচ্ছে দেখে দোয়া করা ছেড়ে দেবেন না। আল্লাহ হয়তো আপনাকে ঠিক সেই বস্তুটি দেবেন, অথবা তার চেয়েও উত্তম কোনো কিছু দেবেন, নতুবা আখিরাতে আপনার জন্য মহাপুরস্কার হিসেবে জমা রাখবেন।",
      checklist: [
        "দোয়ার শুরুতে আল্লাহর হামদ ও রাসুলের ওপর দরুদ পাঠ করা",
        "প্রতিটি নামাজের সিজদায় একাগ্রচিত্তে রবের কাছে দোয়া করা",
        "হারাম খাদ্য ও উপার্জন পরিহার করা, কারণ তা দোয়া কবুলের প্রধান অন্তরায়",
        "আল্লাহর ফয়সালার ওপর ভরসা রেখে অবিরাম দোয়া চালিয়ে যাওয়া",
      ],
      closingDua:
        "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ\n'হে আমাদের প্রতিপালক! আমাদের দুনিয়াতে কল্যাণ দিন এবং আখেরাতেও কল্যাণ দিন এবং আমাদেরকে জাহান্নামের আজাব থেকে রক্ষা করুন।' (সূরা বাকারা: ২০১)",
    },
  },
  {
    slug: "tawakkul-in-times-of-anxiety",
    image: "/images/blogs/tawakkul.png",
    category: "faith",
    categoryNameEn: "Faith & Heart",
    categoryNameBn: "ঈমান ও আত্মশুদ্ধি",
    titleEn: "Tawakkul in Times of Anxiety: Anchoring Your Heart to Allah's Decree",
    titleBn: "উদ্বেগ ও অস্থিরতায় তাওয়াক্কুল: অন্তরের প্রকৃত প্রশান্তির সন্ধান",
    excerptEn:
      "Tying your camel while entrusting the outcome to Allah. How the Prophets navigated seemingly insurmountable worldly trials with serene inner peace.",
    excerptBn:
      "চেষ্টা ও প্রস্তুতি গ্রহণ করে ফলাফল আল্লাহর ওপর সোপর্দ করা—নবীদের জীবনে কঠিন পরীক্ষায় তাওয়াক্কুলের অপার্থিব নমুনা।",
    authorEn: "Scholars & Research Board",
    authorBn: "গবেষণা ও ইসলামিক স্টাডিজ বোর্ড",
    date: "Sep 27, 2026",
    readTimeEn: "6 min read",
    readTimeBn: "৬ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 7,
    views: 89,
    arabicVerse: "وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ",
    verseTranslationEn:
      "And whoever relies upon Allah - then He is sufficient for him. Indeed, Allah will accomplish His purpose.",
    verseTranslationBn:
      "আর যে ব্যক্তি আল্লাহর ওপর তাওয়াক্কুল (ভরসা) করে, তার জন্য তিনিই যথেষ্ট। নিশ্চয় আল্লাহ তাঁর কাজ সম্পন্ন করবেনই।",
    verseSource: "Surah At-Talaq (65:3)",
    contentEn: {
      intro:
        "Modern life subjects human minds to unprecedented cognitive overload and chronic uncertainty. We worry about finances, health, career trajectories, and loved ones. Tawakkul is not a passive surrender; it is the ultimate active state of internal peace combined with outward diligence.",
      sections: [
        {
          heading: "1. Tie Your Camel First",
          body: "When a Bedouin asked the Prophet ﷺ whether to tie his camel or rely on Allah, the Messenger replied: 'Tie her and rely upon Allah' (Tirmidhi). Islam rejects fatalism. We utilize all permissible resources and effort, but we place our trust solely in the Lord of the means, not in the means themselves.",
        },
        {
          heading: "2. The Prophet's ﷺ Calm in the Cave of Thawr",
          body: "When Abu Bakr (RA) panicked as the Quraysh stood inches above their heads, the Prophet ﷺ serenely comforted him: 'What do you think of two, whose third is Allah?' When your faith is anchored in the Almighty, anxiety has no room to breathe.",
        },
      ],
      keyTakeaway:
        "Do everything within your capacity with sincere diligence, and leave everything beyond your capacity to the Creator of the universe with absolute contentment.",
      checklist: [
        "Take all practical, ethical steps to resolve your worldly challenges",
        "Surrender the outcome to Allah, knowing His timing is flawless",
        "Recite: 'Hasbunallahu wa ni'mal wakeel' (Allah is sufficient for us, and He is the best Disposer of affairs) whenever worried",
      ],
      closingDua:
        "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ\n'Allah is sufficient for us, and He is the best Disposer of affairs.' (Surah Ali 'Imran 3:173)",
    },
    contentBn: {
      intro:
        "আধুনিক জীবনে ভবিষ্যতের অনিশ্চয়তা ও মানসিক অস্থিরতা বহু মানুষকে গ্রাস করে। ক্যারিয়ার, রিজিক, সন্তান কিংবা অসুস্থতা নিয়ে আমাদের দুশ্চিন্তার শেষ নেই। তাওয়াক্কুল হলো বাহ্যিক পরিশ্রম অব্যাহত রেখে অন্তরের সমস্ত ভরসা একমাত্র আল্লাহর ওপর অর্পণ করার নাম।",
      sections: [
        {
          heading: "১. আগে উট বাঁধুন, তারপর ভরসা করুন",
          body: "এক বেদুইন নবীজি ﷺ-কে জিজ্ঞেস করল, আমি কি উট বেঁধে আল্লাহর ওপর ভরসা করব, নাকি মুক্ত রেখে ভরসা করব? নবীজি বললেন: 'আগে উট বাঁধো, তারপর আল্লাহর ওপর ভরসা করো।' (তিরমিজি)। ইসলাম অলসতাকে সমর্থন করে না; সাধ্যমতো সর্বোচ্চ চেষ্টা করে ফলাফলের দায়িত্ব আল্লাহর ওপর সোপর্দ করাই প্রকৃত তাওয়াক্কুল।",
        },
        {
          heading: "২. সাওর পর্বতের গুহায় প্রশান্তির নমুনা",
          body: "কাফেররা যখন গুহার মুখে এসে দাঁড়িয়েছিল এবং আবু বকর (রা.) শঙ্কিত হয়েছিলেন, তখন প্রিয়নবী ﷺ শান্ত কণ্ঠে বলেছিলেন: 'হে আবু বকর! তুমি সেই দুজনের ব্যাপারে কী ভাবছ, যাদের তৃতীয়জন হলেন স্বয়ং আল্লাহ?' অন্তরে আল্লাহর উপস্থিতি অনুভব করলে দুনিয়ার কোনো ভয়ই আর গ্রাস করতে পারে না।",
        },
      ],
      keyTakeaway:
        "আপনার সাধ্যের মধ্যে যা আছে তা সম্পূর্ণ সততার সাথে করুন, আর যা আপনার সাধ্যের বাইরে তা পরম করুণাময় আল্লাহর ওপর নিশ্চিন্তে ছেড়ে দিন।",
      checklist: [
        "যেকোনো সমস্যার সমাধানে বৈধ ও বাস্তবসম্মত সকল উদ্যোগ গ্রহণ করা",
        "উদ্যোগ শেষে ফলাফলের জন্য অস্থির না হয়ে আল্লাহর সুন্দরতম ফয়সালার অপেক্ষা করা",
        "অস্থিরতা লাগলেই পাঠ করা: 'হাসবুনাল্লাহু ওয়া নি'মাল ওয়াকিল'",
      ],
      closingDua:
        "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ\n'আল্লাহই আমাদের জন্য যথেষ্ট এবং তিনিই সর্বোত্তম কর্মবিধায়ক।' (সূরা আলে ইমরান: ১৭৩)",
    },
  },
  {
    slug: "small-consistent-deeds",
    image: "/images/blogs/consistent-deeds.png",
    category: "sunnah",
    categoryNameEn: "Sunnah & Character",
    categoryNameBn: "সুন্নাহ ও আদব",
    titleEn: "Small Consistent Deeds: The Secret to Becoming Beloved to Allah",
    titleBn: "ক্ষুদ্র কিন্তু নিয়মিত আমল: আল্লাহর প্রিয়তম বান্দা হওয়ার সহজ পথ",
    excerptEn:
      "'The most beloved deeds to Allah are those that are consistent, even if they are small.' The psychology of spiritual habit formation in Islam.",
    excerptBn:
      "'আল্লাহর নিকট সর্বাধিক প্রিয় আমল তা-ই যা নিয়মিত করা হয়, যদিও তা অল্প হয়।' স্থায়ী নেক অভ্যাসের অপরিসীম গুরুত্ব।",
    authorEn: "Deen Islam Editorial",
    authorBn: "দ্বীন ইসলাম সম্পাদনা পরিষদ",
    date: "Sep 19, 2026",
    readTimeEn: "4 min read",
    readTimeBn: "৪ মিনিট পাঠ",
    featured: false,
    published: true,
    order: 8,
    views: 77,
    arabicVerse: "أَحَبُّ الأَعْمَالِ إِلَى اللَّهِ تَعَالَى أَدْوَمُهَا وَإِنْ قَلَّ",
    verseTranslationEn:
      "The most beloved of deeds to Allah are those that are most consistent, even if they are small.",
    verseTranslationBn:
      "আল্লাহ তায়ালার নিকট সর্বাধিক প্রিয় আমল তা-ই, যা নিয়মিতভাবে অব্যাহত রাখা হয়—যদিও তা পরিমাণে অল্প হয়।",
    verseSource: "Sahih Muslim (782)",
    contentEn: {
      intro:
        "Many believers experience intense bursts of spiritual enthusiasm—praying tahajjud for three nights or reading a whole Juz—only to crash into weeks of spiritual lethargy. The Prophetic approach to personal growth is rooted in micro-consistency: unshakeable, sustainable habits that steadily elevate the soul.",
      sections: [
        {
          heading: "1. The Power of Small Beginnings",
          body: "Water drops that fall continuously upon a hard stone will eventually carve through it, whereas a sudden flood washes away without leaving lasting shape. Two rak'ahs of Duha prayed every morning or one page of Quran read daily changes the spiritual architecture of a person far more than occasional marathon worship.",
        },
        {
          heading: "2. Guarding Against Spiritual Burnout",
          body: "When the Prophet ﷺ saw a rope tied between pillars in the mosque for Zaynab (RA) to lean on during exhaustive voluntary prayer, he ordered it untied: 'Let one of you pray according to their energy; when you feel tired, sit down.' Moderation preserves love for worship.",
        },
      ],
      keyTakeaway:
        "Choose two small acts of worship today that you will commit to never abandoning, no matter how busy or tired you feel.",
      checklist: [
        "Commit to reading just 1 page of the Quran every single day",
        "Give a small charity (even a few coins or a smile) on a weekly basis",
        "Keep 2 rak'ahs of Witr or Duha as an unbroken daily habit",
      ],
      closingDua:
        "اللَّهُمَّ حَبِّبْ إِلَيْنَا الإِيمَانَ وَزَيِّنْهُ فِي قُلُوبِنَا، وَكَرِّهْ إِلَيْنَا الْكُفْرَ وَالْفُسُوقَ وَالْعِصْيَانَ\n'O Allah, make faith beloved to us and beautify it in our hearts, and make disbelief, defiance, and disobedience hateful to us.' (Ahmad)",
    },
    contentBn: {
      intro:
        "অনেক সময় আমরা হঠাৎ আবেগের বশে অনেক বেশি ইবাদত শুরু করি—কয়েক রাত তাহাজ্জুদ পড়ে বা এক দিনে দুই পারা কুরআন পড়ে হঠাৎ আবার ক্লান্ত হয়ে একেবারে সব ছেড়ে দিই। অথচ রাসুলুল্লাহ ﷺ আমাদের যে পথ শিখিয়েছেন তা হলো স্থায়ী ও অবিচল অভ্যাস গঠন।",
      sections: [
        {
          heading: "১. ফোঁটা ফোঁটা পানির শক্তি",
          body: "পাথরের ওপর যদি অবিরাম এক ফোঁটা করে পানি পড়তে থাকে, তবে এক সময় সেই কঠিন পাথরও খোদাই হয়ে যায়। কিন্তু হঠাৎ এক বালতি পানি ঢাললে পাথর অপরিবর্তিতই থাকে। তেমনি প্রতিদিন মাত্র এক পৃষ্ঠা কুরআন তিলাওয়াত বা প্রতিদিন সকালে দুই রাকাত চাশতের নামাজ বছরের পর বছর অব্যাহত রাখলে মানুষের অন্তরের ভেতরে স্থায়ী বিপ্লব ঘটে যায়।",
        },
        {
          heading: "২. অতিরিক্ত চাপ ও ক্লান্তি পরিহার",
          body: "নবীজি ﷺ ইবাদতে অহেতুক চরমপন্থা পরিহার করতে নির্দেশ দিয়েছেন। তিনি বলেছেন, 'তোমরা ততটুকুই আমল গ্রহণ করো যতটুকু নিয়মিত চালিয়ে যাওয়ার সামর্থ্য রাখো।' নিয়মিত অল্প আমল আল্লাহর কাছে বহুগুণে প্রিয়।",
        },
      ],
      keyTakeaway:
        "আজই এমন দুটি ছোট আমল ঠিক করুন যা আপনি জীবনে কখনো বাদ দেবেন না—হোক তা মাত্র ২ মিনিটের জিকির বা প্রতিদিন আধা পৃষ্ঠা কুরআন।",
      checklist: [
        "প্রতিদিন নিয়ম করে কমপক্ষে ১ পৃষ্ঠা কুরআন তিলাওয়াত করা",
        "সপ্তাহে বা মাসে সাধ্যমতো নির্দিষ্ট একটি সদকা অব্যাহত রাখা",
        "প্রতি রাতে ঘুমানোর আগে বিতর নামাজ সম্পন্ন করে ঘুমানো",
      ],
      closingDua:
        "اللَّهُمَّ حَبِّبْ إِلَيْنَا الإِيمَانَ وَزَيِّنْهُ فِي قُلُوبِنَا، وَكَرِّهْ إِلَيْنَا الْكُفْرَ وَالْفُסُوقَ وَالْعِصْيَانَ\n'হে আল্লাহ! আমাদের অন্তরে ঈমানকে প্রিয় করে দিন এবং তা আমাদের হৃদয়ে শোভামণ্ডিত করুন; আর কুফরি, পাপাচার ও অবাধ্যতাকে আমাদের দৃষ্টিতে ঘৃণ্য করে দিন।' (মুসনাদে আহমাদ)",
    },
  },
];

const categoryNames = {
  worship: { en: "Daily Worship", bn: "দৈনন্দিন ইবাদত" },
  faith: { en: "Faith & Heart", bn: "ঈমান ও আত্মশুদ্ধি" },
  quran: { en: "Quran Insights", bn: "কুরআনের শিক্ষা" },
  sunnah: { en: "Sunnah & Character", bn: "সুন্নাহ ও আদব" },
  lifestyle: { en: "Islamic Lifestyle", bn: "ইসলামিক লাইফস্টাইল" },
};

function formatDoc(doc, requestedLang = "en", adminView = false) {
  if (!doc) return null;
  const cat = clean(doc.category || "worship", 50);
  const catMeta = categoryNames[cat] || {
    en: doc.categoryNameEn || "General",
    bn: doc.categoryNameBn || "সাধারণ",
  };

  const translations = doc.translations || {};
  if (!translations.bn && (doc.titleBn || doc.excerptBn)) {
    translations.bn = {
      title: doc.titleBn || "",
      excerpt: doc.excerptBn || "",
      author: doc.authorBn || "দ্বীন ইসলাম সম্পাদনা পরিষদ",
      readTime: doc.readTimeBn || "৫ মিনিট পাঠ",
      categoryName: doc.categoryNameBn || catMeta.bn,
      verseTranslation: doc.verseTranslationBn || "",
      content: doc.contentBn || {
        intro: "",
        sections: [],
        keyTakeaway: "",
        checklist: [],
        closingDua: "",
      },
    };
  }

  const code = clean(requestedLang || "en", 20);
  const trans = code !== "en" ? translations[code] : null;

  return {
    id: doc._id ? doc._id.toString() : doc.slug,
    _id: doc._id ? doc._id.toString() : doc.slug,
    slug: doc.slug,
    image: doc.image || "/images/blogs/fajr-adhkar.png",
    category: cat,
    categoryNameEn: doc.categoryNameEn || catMeta.en,
    categoryNameBn: doc.categoryNameBn || catMeta.bn,
    titleEn: doc.titleEn || "",
    titleBn: doc.titleBn || "",
    excerptEn: doc.excerptEn || "",
    excerptBn: doc.excerptBn || "",
    authorEn: doc.authorEn || "Deen Islam Editorial",
    authorBn: doc.authorBn || "দ্বীন ইসলাম সম্পাদনা পরিষদ",
    date: doc.date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    readTimeEn: doc.readTimeEn || "5 min read",
    readTimeBn: doc.readTimeBn || "৫ মিনিট পাঠ",
    featured: Boolean(doc.featured),
    published: doc.published !== false,
    publicationTargets: doc.publicationTargets,
    order: Number(doc.order) || 1,
    views: Number(doc.views) || 0,
    arabicVerse: doc.arabicVerse || "",
    verseTranslationEn: doc.verseTranslationEn || "",
    verseTranslationBn: doc.verseTranslationBn || "",
    verseSource: doc.verseSource || "",
    contentEn: doc.contentEn || {
      intro: "",
      sections: [],
      keyTakeaway: "",
      checklist: [],
      closingDua: "",
    },
    contentBn: doc.contentBn || {
      intro: "",
      sections: [],
      keyTakeaway: "",
      checklist: [],
      closingDua: "",
    },
    translations,
    // Localized fields:
    title: trans?.title || (code === "bn" ? doc.titleBn : null) || doc.titleEn || "",
    excerpt: trans?.excerpt || (code === "bn" ? doc.excerptBn : null) || doc.excerptEn || "",
    author: trans?.author || (code === "bn" ? doc.authorBn : null) || doc.authorEn || "",
    readTime: trans?.readTime || (code === "bn" ? doc.readTimeBn : null) || doc.readTimeEn || "",
    categoryName: trans?.categoryName || (code === "bn" ? doc.categoryNameBn : null) || doc.categoryNameEn || catMeta.en,
    verseTranslation: trans?.verseTranslation || (code === "bn" ? doc.verseTranslationBn : null) || doc.verseTranslationEn || "",
    content: trans?.content || (code === "bn" ? doc.contentBn : null) || doc.contentEn,
    language: trans ? code : (code === "bn" && doc.titleBn ? "bn" : "en"),
    hasTranslation: code === "en" ? true : Boolean(trans || (code === "bn" && doc.titleBn)),
    availableLanguages: Array.from(new Set(["en", "bn", ...Object.keys(translations)])),
    createdAt: doc.createdAt || new Date(),
    updatedAt: doc.updatedAt || new Date(),
  };
}

async function seedBlogs(blogsCollection) {
  if (!blogsCollection) return;
  try {
    for (const post of INITIAL_BLOGS) {
      await blogsCollection.updateOne(
        { slug: post.slug },
        {
          $setOnInsert: {
            ...post,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }
  } catch (error) {
    console.error("Failed to seed initial blogs:", error);
  }
}

function createBlogsRouter(getCollection, adminKey, jwtSecret) {
  const router = express.Router();

  const authenticateAdmin = (req, res, next) => {
    if (adminKey && req.get("x-admin-key") === adminKey) return next();
    try {
      const auth = clean(req.get("authorization"), 500).replace(/^Bearer\s+/i, "");
      const payload = jwt.verify(auth, jwtSecret);
      const isAllowed =
        payload.role === "admin" ||
        payload.role === "super_admin" ||
        payload.role === "moderator" ||
        payload.permissions?.includes("*") ||
        payload.permissions?.includes("blogs.manage");
      if (!isAllowed) throw new Error("role");
      req.adminUser = payload;
      next();
    } catch {
      return res.status(401).json({ message: "Admin session is invalid or expired." });
    }
  };

  // 1. PUBLIC: Get all published blogs (with category & search filtering)
  router.get("/api/blogs", async (req, res) => {
    try {
      const col = getCollection();
      const { category, search, featured, limit, language } = req.query;
      const reqLang = clean(language || "en", 20);
      const query = { published: { $ne: false }, ...visibleOnPlatform(req) };

      if (category && category !== "all") {
        query.category = String(category);
      }
      if (featured === "true") {
        query.featured = true;
      }
      if (search) {
        const regex = new RegExp(clean(search, 100), "i");
        query.$or = [
          { titleEn: regex },
          { titleBn: regex },
          { excerptEn: regex },
          { excerptBn: regex },
          { authorEn: regex },
          { authorBn: regex },
        ];
      }

      const maxLimit = Math.min(Number(limit) || 100, 200);
      const docs = await col
        .find(query)
        .sort({ featured: -1, order: 1, createdAt: -1 })
        .limit(maxLimit)
        .toArray();

      res.set("Cache-Control", "no-store, max-age=0");
      res.json({
        data: docs.map((d) => formatDoc(d, reqLang, false)),
        total: docs.length,
      });
    } catch (error) {
      console.error("Public blogs API error:", error);
      res.status(500).json({ message: "Unable to load blogs." });
    }
  });

  // 2. PUBLIC: Get single blog by slug or ID and increment views
  router.get("/api/blogs/:slug", async (req, res) => {
    try {
      const col = getCollection();
      const slugOrId = clean(req.params.slug, 120);
      const reqLang = clean(req.query.language || "en", 20);

      let query = { slug: slugOrId };
      if (ObjectId.isValid(slugOrId)) {
        query = { $or: [{ slug: slugOrId }, { _id: new ObjectId(slugOrId) }] };
      }

      const doc = await col.findOneAndUpdate(
        { $and: [query, { published: { $ne: false } }, visibleOnPlatform(req)] },
        { $inc: { views: 1 } },
        { returnDocument: "after" }
      );

      const targetDoc = doc?.value || doc;
      if (!targetDoc) {
        return res.status(404).json({ message: "Blog post not found." });
      }

      res.set("Cache-Control", "no-store, max-age=0");
      res.json({ data: formatDoc(targetDoc, reqLang, false) });
    } catch (error) {
      console.error("Public blog detail API error:", error);
      res.status(500).json({ message: "Unable to load blog post." });
    }
  });

  // 3. ADMIN: Get all blogs (including unpublished and stats)
  router.get("/api/admin/blogs", authenticateAdmin, async (req, res) => {
    try {
      const col = getCollection();
      const { category, search, language } = req.query;
      const reqLang = clean(language || "en", 20);
      const query = {};

      if (category && category !== "all") {
        query.category = String(category);
      }
      if (search) {
        const regex = new RegExp(clean(search, 100), "i");
        query.$or = [
          { titleEn: regex },
          { titleBn: regex },
          { excerptEn: regex },
          { excerptBn: regex },
          { authorEn: regex },
          { authorBn: regex },
        ];
      }

      const docs = await col
        .find(query)
        .sort({ order: 1, createdAt: -1 })
        .toArray();

      const allDocs = await col.find({}, { projection: { published: 1, featured: 1 } }).toArray();
      const summary = {
        total: allDocs.length,
        published: allDocs.filter((d) => d.published !== false).length,
        drafts: allDocs.filter((d) => d.published === false).length,
        featured: allDocs.filter((d) => d.featured === true).length,
      };

      res.set("Cache-Control", "no-store");
      res.json({
        data: docs.map((d) => formatDoc(d, reqLang, true)),
        summary,
      });
    } catch (error) {
      console.error("Admin blogs fetch error:", error);
      res.status(500).json({ message: "Unable to load blogs." });
    }
  });

  // 4. ADMIN: Get single blog
  router.get("/api/admin/blogs/:id", authenticateAdmin, async (req, res) => {
    try {
      const col = getCollection();
      const id = clean(req.params.id, 80);
      const reqLang = clean(req.query.language || "en", 20);
      let query = { slug: id };
      if (ObjectId.isValid(id)) {
        query = { $or: [{ _id: new ObjectId(id) }, { slug: id }] };
      }
      const doc = await col.findOne(query);
      if (!doc) return res.status(404).json({ message: "Blog not found." });
      res.json({ data: formatDoc(doc, reqLang, true) });
    } catch (error) {
      res.status(500).json({ message: "Unable to load blog." });
    }
  });

  // 5. ADMIN: Create new blog post
  router.post("/api/admin/blogs", authenticateAdmin, async (req, res) => {
    try {
      const col = getCollection();
      const body = req.body || {};

      const titleEn = clean(body.titleEn, 300);
      const titleBn = clean(body.titleBn, 300);
      if (!titleEn && !titleBn) {
        return res.status(400).json({ message: "Blog title in English or Bengali is required." });
      }

      let slug = slugify(body.slug || titleEn || titleBn);
      if (!slug) slug = `blog-${Date.now()}`;

      // Check slug collision
      const existing = await col.findOne({ slug });
      if (existing) {
        slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`;
      }

      const cat = clean(body.category || "worship", 50);
      const catMeta = categoryNames[cat] || {
        en: clean(body.categoryNameEn, 100) || "General",
        bn: clean(body.categoryNameBn, 100) || "সাধারণ",
      };

      const newPost = {
        slug,
        image: clean(body.image, 500) || "/images/blogs/fajr-adhkar.png",
        category: cat,
        categoryNameEn: catMeta.en,
        categoryNameBn: catMeta.bn,
        titleEn: titleEn || titleBn,
        titleBn: titleBn || titleEn,
        excerptEn: clean(body.excerptEn, 1500),
        excerptBn: clean(body.excerptBn, 1500),
        authorEn: clean(body.authorEn, 150) || "Deen Islam Editorial",
        authorBn: clean(body.authorBn, 150) || "দ্বীন ইসলাম সম্পাদনা পরিষদ",
        date: clean(body.date, 60) || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        readTimeEn: clean(body.readTimeEn, 50) || "5 min read",
        readTimeBn: clean(body.readTimeBn, 50) || "৫ মিনিট পাঠ",
        featured: Boolean(body.featured),
        published: body.published !== false, ...publicationFields(body),
        order: Number(body.order) || 1,
        views: 0,
        arabicVerse: clean(body.arabicVerse, 1000),
        verseTranslationEn: clean(body.verseTranslationEn, 1500),
        verseTranslationBn: clean(body.verseTranslationBn, 1500),
        verseSource: clean(body.verseSource, 300),
        contentEn: {
          intro: clean(body.contentEn?.intro, 5000),
          sections: (Array.isArray(body.contentEn?.sections) ? body.contentEn.sections : []).map((s) => ({
            heading: clean(s.heading, 250),
            body: clean(s.body, 15000),
          })),
          keyTakeaway: clean(body.contentEn?.keyTakeaway, 2000),
          checklist: (Array.isArray(body.contentEn?.checklist) ? body.contentEn.checklist : []).map((item) => clean(item, 500)).filter(Boolean),
          closingDua: clean(body.contentEn?.closingDua, 2000),
        },
        contentBn: {
          intro: clean(body.contentBn?.intro, 5000),
          sections: (Array.isArray(body.contentBn?.sections) ? body.contentBn.sections : []).map((s) => ({
            heading: clean(s.heading, 250),
            body: clean(s.body, 15000),
          })),
          keyTakeaway: clean(body.contentBn?.keyTakeaway, 2000),
          checklist: (Array.isArray(body.contentBn?.checklist) ? body.contentBn.checklist : []).map((item) => clean(item, 500)).filter(Boolean),
          closingDua: clean(body.contentBn?.closingDua, 2000),
        },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await col.insertOne(newPost);
      res.status(201).json({
        message: "Blog post published successfully.",
        data: formatDoc({ ...newPost, _id: result.insertedId }),
      });
    } catch (error) {
      console.error("Create blog error:", error);
      res.status(500).json({ message: "Unable to create blog post." });
    }
  });

  // 6. ADMIN: Update blog post
  router.put("/api/admin/blogs/:id", authenticateAdmin, async (req, res) => {
    try {
      const col = getCollection();
      const id = clean(req.params.id, 80);
      const body = req.body || {};
      const language = clean(body.language || "en", 20);

      let query = { slug: id };
      if (ObjectId.isValid(id)) {
        query = { $or: [{ _id: new ObjectId(id) }, { slug: id }] };
      }

      const existing = await col.findOne(query);
      if (!existing) {
        return res.status(404).json({ message: "Blog post not found." });
      }

      if (language === "en") {
        const cat = clean(body.category || existing.category || "worship", 50);
        const catMeta = categoryNames[cat] || {
          en: clean(body.categoryNameEn, 100) || existing.categoryNameEn || "General",
          bn: clean(body.categoryNameBn, 100) || existing.categoryNameBn || "সাধারণ",
        };

        const updateDoc = {
          image: body.image === undefined ? existing.image : clean(body.image, 1500),
          category: cat,
          categoryNameEn: catMeta.en,
          categoryNameBn: catMeta.bn,
          titleEn: clean(body.titleEn || body.title, 300) || existing.titleEn,
          titleBn: clean(body.titleBn, 300) || existing.titleBn,
          excerptEn: clean(body.excerptEn || body.excerpt, 1500) || existing.excerptEn,
          excerptBn: clean(body.excerptBn, 1500) || existing.excerptBn,
          authorEn: clean(body.authorEn || body.author, 150) || existing.authorEn,
          authorBn: clean(body.authorBn, 150) || existing.authorBn,
          date: clean(body.date, 60) || existing.date,
          readTimeEn: clean(body.readTimeEn || body.readTime, 50) || existing.readTimeEn,
          readTimeBn: clean(body.readTimeBn, 50) || existing.readTimeBn,
          featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
          published: body.published !== undefined ? Boolean(body.published) : existing.published, ...publicationFields(body),
          order: body.order !== undefined ? Number(body.order) : existing.order,
          arabicVerse: body.arabicVerse !== undefined ? clean(body.arabicVerse, 1000) : existing.arabicVerse,
          verseTranslationEn: body.verseTranslationEn !== undefined ? clean(body.verseTranslationEn, 1500) : (body.verseTranslation !== undefined ? clean(body.verseTranslation, 1500) : existing.verseTranslationEn),
          verseTranslationBn: body.verseTranslationBn !== undefined ? clean(body.verseTranslationBn, 1500) : existing.verseTranslationBn,
          verseSource: body.verseSource !== undefined ? clean(body.verseSource, 300) : existing.verseSource,
          updatedAt: new Date(),
        };

        if (body.contentEn || body.content) {
          const rawContent = body.contentEn || body.content;
          updateDoc.contentEn = {
            intro: clean(rawContent.intro, 5000),
            sections: (Array.isArray(rawContent.sections) ? rawContent.sections : []).map((s) => ({
              heading: clean(s.heading, 250),
              body: clean(s.body, 15000),
            })),
            keyTakeaway: clean(rawContent.keyTakeaway, 2000),
            checklist: (Array.isArray(rawContent.checklist) ? rawContent.checklist : []).map((item) => clean(item, 500)).filter(Boolean),
            closingDua: clean(rawContent.closingDua, 2000),
          };
        }

        if (body.contentBn) {
          updateDoc.contentBn = {
            intro: clean(body.contentBn.intro, 5000),
            sections: (Array.isArray(body.contentBn.sections) ? body.contentBn.sections : []).map((s) => ({
              heading: clean(s.heading, 250),
              body: clean(s.body, 15000),
            })),
            keyTakeaway: clean(body.contentBn.keyTakeaway, 2000),
            checklist: (Array.isArray(body.contentBn.checklist) ? body.contentBn.checklist : []).map((item) => clean(item, 500)).filter(Boolean),
            closingDua: clean(body.contentBn.closingDua, 2000),
          };
        }

        await col.updateOne({ _id: existing._id }, { $set: updateDoc });
      } else {
        // language !== "en" (Handles all other 194 languages including bn, ar, ur, etc.)
        const rawContent = body.content || body.contentBn || body.contentEn || {};
        const translationDoc = {
          title: clean(body.title || body.titleBn || body.titleEn, 300),
          excerpt: clean(body.excerpt || body.excerptBn || body.excerptEn, 1500),
          author: clean(body.author || body.authorBn || body.authorEn, 150),
          readTime: clean(body.readTime || body.readTimeBn || body.readTimeEn, 50),
          categoryName: clean(body.categoryName || body.categoryNameBn || body.categoryNameEn, 100),
          verseTranslation: clean(body.verseTranslation || body.verseTranslationBn || body.verseTranslationEn, 1500),
          content: {
            intro: clean(rawContent.intro, 5000),
            sections: (Array.isArray(rawContent.sections) ? rawContent.sections : []).map((s) => ({
              heading: clean(s.heading, 250),
              body: clean(s.body, 15000),
            })),
            keyTakeaway: clean(rawContent.keyTakeaway, 2000),
            checklist: (Array.isArray(rawContent.checklist) ? rawContent.checklist : []).map((item) => clean(item, 500)).filter(Boolean),
            closingDua: clean(rawContent.closingDua, 2000),
          },
        };

        const updateSet = {
          [`translations.${language}`]: translationDoc,
          updatedAt: new Date(),
        };

        if (language === "bn") {
          updateSet.titleBn = translationDoc.title;
          updateSet.excerptBn = translationDoc.excerpt;
          updateSet.authorBn = translationDoc.author;
          updateSet.readTimeBn = translationDoc.readTime;
          updateSet.categoryNameBn = translationDoc.categoryName;
          updateSet.verseTranslationBn = translationDoc.verseTranslation;
          updateSet.contentBn = translationDoc.content;
        }

        if (body.image !== undefined) updateSet.image = clean(body.image, 1500);
        if (body.arabicVerse !== undefined) updateSet.arabicVerse = clean(body.arabicVerse, 1000);
        if (body.verseSource !== undefined) updateSet.verseSource = clean(body.verseSource, 300);

        await col.updateOne({ _id: existing._id }, { $set: updateSet });
      }

      const updated = await col.findOne({ _id: existing._id });
      const cleanup = await cleanupReplacedImages(existing, updated);

      res.json({
        message: (language === "en" ? "Blog post updated successfully." : `Translation for '${language}' saved successfully.`) + cleanup,
        data: formatDoc(updated, language, true),
      });
    } catch (error) {
      console.error("Update blog error:", error);
      res.status(500).json({ message: "Unable to update blog post." });
    }
  });

  // 7. ADMIN: Quick toggle featured / published status
  router.patch("/api/admin/blogs/:id/toggle", authenticateAdmin, async (req, res) => {
    try {
      const col = getCollection();
      const id = clean(req.params.id, 80);
      const { field } = req.body;

      if (!["featured", "published"].includes(field)) {
        return res.status(400).json({ message: "Invalid toggle field." });
      }

      let query = { slug: id };
      if (ObjectId.isValid(id)) {
        query = { $or: [{ _id: new ObjectId(id) }, { slug: id }] };
      }

      const existing = await col.findOne(query);
      if (!existing) {
        return res.status(404).json({ message: "Blog not found." });
      }

      const currentVal = field === "published" ? existing.published !== false : Boolean(existing.featured);
      const newVal = !currentVal;

      await col.updateOne({ _id: existing._id }, { $set: { [field]: newVal, updatedAt: new Date() } });
      res.json({
        message: `${field} status updated to ${newVal}.`,
        [field]: newVal,
      });
    } catch (error) {
      res.status(500).json({ message: "Unable to toggle blog status." });
    }
  });

  // 8. ADMIN: Delete blog post
  router.delete("/api/admin/blogs/:id", authenticateAdmin, async (req, res) => {
    try {
      const col = getCollection();
      const id = clean(req.params.id, 80);

      let query = { slug: id };
      if (ObjectId.isValid(id)) {
        query = { $or: [{ _id: new ObjectId(id) }, { slug: id }] };
      }

      const result = await col.deleteOne(query);
      if (result.deletedCount === 0) {
        return res.status(404).json({ message: "Blog post not found." });
      }

      res.json({ message: "Blog post deleted successfully." });
    } catch (error) {
      console.error("Delete blog error:", error);
      res.status(500).json({ message: "Unable to delete blog post." });
    }
  });

  return router;
}

module.exports = {
  createBlogsRouter,
  seedBlogs,
  INITIAL_BLOGS,
};


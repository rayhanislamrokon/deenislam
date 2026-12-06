import {
  LayoutDashboard, UsersRound, Gift, PackageCheck, UserRoundPlus, ShieldCheck, ClipboardPenLine, FileX, UserRoundMinus, ScrollText, Smartphone, Megaphone, Trophy, ChartNoAxesCombined, ReceiptText, LibraryBig, FileText, Leaf, Compass, Landmark, Handshake, BookOpen, BookOpenCheck, BookCopy, Scroll, BookMarked, Images, Sparkles, HandHeart, ListChecks, CalendarClock, Info, Shield, FileCheck, LifeBuoy, BellRing, Mail, ClipboardCheck, Newspaper, MessagesSquare, CircleUserRound, KeyRound, History, ListOrdered,
} from "lucide-react";
import styles from "./AdminNavIcon.module.css";
import { ContactRound } from "lucide-react";

const icons = {
  publicTeam: [ContactRound, "teal"],
  overview: [LayoutDashboard, "green"],
  users: [UsersRound, "blue"],
  grant: [Gift, "amber"],
  packages: [PackageCheck, "violet"],
  team: [UserRoundPlus, "teal"],
  access: [ShieldCheck, "indigo"],
  contentRequests: [ClipboardPenLine, "violet"],
  contentDeletion: [FileX, "rose"],
  userDeletion: [UserRoundMinus, "rose"],
  audit: [ScrollText, "indigo"],
  device: [Smartphone, "sky"],
  adHistory: [Megaphone, "orange"],
  adRewards: [Trophy, "amber"],
  adRevenue: [ChartNoAxesCombined, "green"],
  billing: [ReceiptText, "teal"],
  books: [LibraryBig, "indigo"],
  pdfBooks: [FileText, "rose"],
  lifestyle: [Leaf, "green"],
  prophets: [Compass, "amber"],
  history: [Landmark, "orange"],
  sahaba: [Handshake, "teal"],
  quran: [BookOpen, "green"],
  tafsir: [BookOpenCheck, "violet"],
  tafsirBooks: [BookCopy, "indigo"],
  hadith: [Scroll, "amber"],
  hadithBooks: [BookMarked, "teal"],
  homeEvents: [Images, "sky"],
  featured: [Sparkles, "violet"],
  duas: [HandHeart, "rose"],
  amol: [ListChecks, "green"],
  prayer: [CalendarClock, "blue"],
  about: [Info, "sky"],
  privacy: [Shield, "teal"],
  terms: [FileCheck, "indigo"],
  help: [LifeBuoy, "orange"],
  notifications: [BellRing, "amber"],
  newsletter: [Mail, "blue"],
  volunteers: [ClipboardCheck, "green"],
  blogs: [Newspaper, "violet"],
  masala: [MessagesSquare, "orange"],
  profile: [CircleUserRound, "sky"],
  password: [KeyRound, "amber"],
  myActivity: [History, "indigo"],
  myEdits: [ListOrdered, "teal"],
} as const;

export default function NavIcon({ name }: { name: keyof typeof icons }) {
  const [Icon, tone] = icons[name];
  return (
    <span className={styles.icon} data-tone={tone} aria-hidden="true">
      <Icon size={16} strokeWidth={1.9} />
    </span>
  );
}

# DeenIslam source map

Scope: first-party source inventory and structural scan; not a completed line-by-line review.

## app/src

### app/src/components/AppBackButton.tsx

51 lines.

```text
export function AppBackButton({
```

### app/src/components/AppRefreshControl.tsx

17 lines.

```text
export function registerPageRefresh(handler: () => void) {
export const APP_REFRESH_CONTROL = (
```

### app/src/components/dailyPrayer/CircularProgress.tsx

3 lines.

```text
export function CircularProgress({completed,total}:{completed:number;total:number}){const pct=Math.round(completed/total*100),c=2*Math.PI*47;return <View style={s.root}><
```

### app/src/components/dailyPrayer/DailyPrayerIcon.tsx

7 lines.

```text
export type DailyPrayerIconName='mosque'|'check'|'moon'|'hands'|'beads'|'book'|'bulb'|'goodDeed'|'reflection'|'star'|'leaf'|'calendar'|'crown'|'chart'|'chevron';
export function DailyPrayerIcon({name,size=24,color='#075C43'}:{name:DailyPrayerIconName;size?:number;color?:string;strokeWidth?:number}){if(name==='beads')return <Tasbih
function Tasbih({size,color}:{size:number;color:string}){const dots=[[12,3.1],[16.1,4.2],[19.1,7.1],[20.1,11],[19.2,14.8],[16.4,17.7],[12.8,19],[9.1,18.3],[6,16.1],[4.2,1
```

### app/src/components/dailyPrayer/FocusSection.tsx

5 lines.

```text
export function FocusSection({text}:{text?:string}){return <><View style={s.head}><DailyPrayerIcon name="leaf" size={26}/><Text style={s.title}>Today's Focus</Text><View 
```

### app/src/components/dailyPrayer/HeaderSection.tsx

5 lines.

```text
export function HeaderSection({date,onBack}:{date:Date;onBack:()=>void}){return <View style={s.root}><Pressable accessibilityRole="button" accessibilityLabel="Go back" on
```

### app/src/components/dailyPrayer/PrayerItem.tsx

4 lines.

```text
export function PrayerItem({item,onPress}:{item:DailyPrayerItem;onPress:()=>void}){const done=item.status==='completed',current=item.status==='current';return <Pressable 
```

### app/src/components/dailyPrayer/ProgressHero.tsx

29 lines.

```text
export function ProgressHero({ completed, points, focusText }: { completed: number; points: number; focusText?: string }) {
function Stat({kind,value,label}:{kind:'fire'|'star'|'chart'|'book';value:string;label:string}){
```

### app/src/components/dailyPrayer/QuranTaskCard.tsx

4 lines.

```text
export function QuranTaskCard({task,onRead}:{task:DailyTask;onRead:()=>void;onListen:()=>void;onDownload:()=>void}){return <View style={s.card}><View style={s.icon}><Dail
```

### app/src/components/dailyPrayer/RewardBadge.tsx

4 lines.

```text
export function RewardBadge({points}:{points:number}){return <View style={s.badge}><DailyPrayerIcon name="star" size={14} color="#D9A526"/><Text style={s.text}>+{points}<
```

### app/src/components/dailyPrayer/SalahTimeline.tsx

4 lines.

```text
export function SalahTimeline({items,onPrayerPress}:{items:DailyPrayerItem[];onPrayerPress:(id:string)=>void}){return <><View style={s.head}><DailyPrayerIcon name="mosque
```

### app/src/components/dailyPrayer/TaskCard.tsx

8 lines.

```text
export function TaskCard({task,onPress}:{task:DailyTask;onPress:()=>void}){const done=task.status==='completed';return <View style={[s.card,done&&s.done]}><View style={s.
```

### app/src/components/dailyPrayer/TaskFilter.tsx

4 lines.

### app/src/components/DualCalendarModal.tsx

315 lines.

```text
function hijriParts(date: Date): HijriParts {
function addDays(date: Date, days: number) {
function firstHijriDay(date: Date) {
function nextHijriMonth(date: Date, direction: number) {
export function DualCalendarModal({
```

### app/src/components/GlobalActionFeedback.tsx

220 lines.

```text
export function GlobalActionFeedback() {
```

### app/src/components/LibraryCategoryIcon.tsx

31 lines.

```text
export function LibraryCategoryIcon({ name }: { name: string }) {
```

### app/src/components/LivePrayerCard.tsx

233 lines.

```text
export function LivePrayerCard({ language }: { language: string }) {
```

### app/src/components/QuranMark.tsx

35 lines.

```text
export function QuranMark({ size = 116 }: QuranMarkProps) {
```

### app/src/data/adamPart1Article.ts

3 lines.

```text
export const ADAM_PART1_ARTICLE =
```

### app/src/data/adamPart2Article.ts

3 lines.

```text
export const ADAM_PART2_ARTICLE =
```

### app/src/data/adamPart3Article.ts

3 lines.

```text
export const ADAM_PART3_ARTICLE =
```

### app/src/data/adamPart4Article.ts

3 lines.

```text
export const ADAM_PART4_ARTICLE =
```

### app/src/data/adamPart5Article.ts

2 lines.

```text
export const ADAM_PART5_ARTICLE="# Part 5 — The Deception of Shaytan and the Forbidden Tree\r\n\r\n## The Enemy Begins His First Attack\r\n\r\nAdam (A.S.) and his wife we
```

### app/src/data/adamPart6Article.ts

2 lines.

```text
export const ADAM_PART6_ARTICLE="# Part 6 — The Repentance of Adam (A.S.) and Allah’s Forgiveness\r\n\r\n## The Moment After the Mistake\r\n\r\nAdam (A.S.) and his wife h
```

### app/src/data/adamPart7Article.ts

2 lines.

```text
export const ADAM_PART7_ARTICLE="# Part 7 — The Beginning of Life on Earth\r\n\r\n## A New World Begins\r\n\r\nAdam (A.S.) had repented.\r\n\r\nAllah had accepted his rep
```

### app/src/data/adamPart8Article.ts

2 lines.

```text
export const ADAM_PART8_ARTICLE="# Part 8 — Adam (A.S.) as the First Prophet and Teacher of Humanity\r\n\r\n## Humanity Needed More Than Survival\r\n\r\nAdam (A.S.) had b
```

### app/src/data/adamStory.ts

13 lines.

```text
export const ADAM_STORY_PARTS=[
```

### app/src/data/additionalDuas.ts

27 lines.

```text
export const ADDITIONAL_DUAS: ZikrPreset[] = [
```

### app/src/data/dailyPrayerDemoData.ts

4 lines.

```text
export const DAILY_PRAYERS:DailyPrayerItem[]=[{id:'fajr',name:'Fajr',time:'5:12 AM',status:'current'},{id:'dhuhr',name:'Dhuhr',time:'12:28 PM',status:'upcoming'},{id:'asr
export const DAILY_TASKS:DailyTask[]=[{id:'dua',type:'dua',title:"Today's Dua",subtitle:'Rabbi zidni ilma',instruction:'Read 3 times',rewardPoints:10,status:'pending'},{i
```

### app/src/data/duaDisplayNames.ts

47 lines.

```text
export const DUA_DISPLAY_NAMES: Record<string,string> = {
```

### app/src/data/extraQuranicDuas.ts

33 lines.

```text
export type QuranicDua = {
export const EXTRA_QURANIC_DUAS: QuranicDua[] = [
```

### app/src/data/hisnulMuslim100.ts

106 lines.

```text
export const HISNUL_MUSLIM_100: ZikrPreset[] = [
```

### app/src/data/hisnulMuslimRemaining.ts

187 lines.

```text
export const HISNUL_MUSLIM_REMAINING: ZikrPreset[] = [
```

### app/src/data/homeCategoryCopy.ts

73 lines.

```text
export function getHomeCopy(language: string): HomeCopy {
```

### app/src/data/homeCopy.ts

25 lines.

```text
export const HOME_ENGLISH = {
export type HomeCopy = typeof HOME_ENGLISH;
export type HomeCopyKey = keyof HomeCopy;
export const HOME_LOCAL: Partial<Record<string, HomeCopy>> = {
```

### app/src/data/homeLanguages.ts

991 lines.

```text
export type HomeLanguageOption = { code: string; short: string; label: string };
export const HOME_LANGUAGES: HomeLanguageOption[] = [
```

### app/src/data/moreDuas.ts

22 lines.

```text
export const MORE_DUAS: ZikrPreset[] = [
```

### app/src/data/prophetStories.ts

31 lines.

```text
export type ProphetPart={title:string;story:string;reference:string};
export type ProphetStory={name:string;arabic:string;summary:string;parts:ProphetPart[]};
export const PROPHET_STORIES:ProphetStory[]=[
```

### app/src/data/reciters.ts

11 lines.

```text
export type Reciter = { id:string; name:string; style:string; initials:string; bitrate?:64|128|192; popular?:boolean };
export const RECITERS:Reciter[]=[
export const DEFAULT_RECITER=RECITERS[0];
export const ayahAudioUrl=(reciterId:string,ayahNumber:number)=>`https://cdn.islamic.network/quran/audio/128/${reciterId}/${ayahNumber}.mp3`;
```

### app/src/data/uiText.ts

79 lines.

```text
export function installTranslationPack(language: string, strings: Record<string, string>): void {
function localizedDayPeriod(language: string, period: 'AM' | 'PM'): string {
export function uiText(language: string, english: string): string {
export function translateCopy<T extends Record<string, string>>(language: string, copy: T, excluded: ReadonlyArray<keyof T> = []): T {
export function localizedDate(language: string, date: Date): string {
export function localizedNumber(language: string, value: number): string {
```

### app/src/data/zikrPresets.ts

90 lines.

```text
export type ZikrPreset={label:string;names:string[];arabic:string;meaning:string;source?:string};
export const DUA_PRESETS: ZikrPreset[] = [
export const EXTRA_ZIKR_PRESETS:ZikrPreset[]=[
```

### app/src/screens/AccountDeletionStatusScreen.tsx

31 lines.

```text
export function AccountDeletionStatusScreen({onSignOut,onContact,onRestored}:{onSignOut:()=>void;onContact:()=>void;onRestored:()=>void}){
function Row({label,value}:{label:string;value:string}){return <View style={s.row}><Text style={s.rowLabel}>{label}</Text><Text numberOfLines={2} style={s.rowValue}>{valu
```

### app/src/screens/AccountProfileScreen.tsx

312 lines.

```text
export function AccountProfileScreen({ onBack }: { onBack: () => void }) {
function Row({
```

### app/src/screens/AIChatScreen.tsx

808 lines.

```text
function answerFor(question: string): Pick<Message, "text" | "source"> {
function ActionButton({
function BackIcon() {
function EditIcon() {
function MicIcon() {
function VoiceIcon({ send }: { send: boolean }) {
export function AIChatScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/AIChatScreenV2.tsx

1035 lines.

```text
function BackIcon() {
function HistoryIcon() {
function MicIcon() {
function SendIcon() {
function AnswerCard({ item }: { item: Message }) {
export function AIChatScreenV2({ onBack }: { onBack: () => void }) {
```

### app/src/screens/AmolScreen.tsx

352 lines.

```text
function plainText(value = "") {
export function AmolScreen({
```

### app/src/screens/AqidahLifeScreen.tsx

2758 lines.

```text
function TopicSection({
export function AqidahLifeScreen({
```

### app/src/screens/BillingHistoryScreen.tsx

240 lines.

```text
export function BillingHistoryScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/BlogsScreen.tsx

201 lines.

```text
async function fetchBlogData(path: string) {
function BlogImage({ image }: { image?: string }) {
export function BlogsScreen({ language, onBack }: { language: string; onBack: () => void }) {
```

### app/src/screens/BookmarksLibraryScreen.tsx

287 lines.

```text
export function BookmarksLibraryScreen({
```

### app/src/screens/BookReaderScreen.tsx

1023 lines.

```text
function normalizeRichText(value: string) {
function cleanText(value: string) {
export function BookReaderScreen({
```

### app/src/screens/BooksScreen.tsx

735 lines.

```text
export function BooksScreen({
```

### app/src/screens/ChangePasswordScreen.tsx

244 lines.

```text
export function ChangePasswordScreen({
```

### app/src/screens/ContactScreen.tsx

86 lines.

```text
export function ContactScreen({ onBack, initialName = "", initialEmail = "" }: { onBack: () => void; initialName?: string; initialEmail?: string }) {
```

### app/src/screens/CreateAccountScreen.tsx

543 lines.

```text
function Icon({
function GoogleIcon() {
function AppleIcon() {
function HeaderArt() {
function Field({
function Social({
export function CreateAccountScreen({
```

### app/src/screens/DailyCompanionScreen.tsx

315 lines.

```text
function BackIcon() {
function GearIcon() {
function BookIcon() {
export function DailyCompanionScreen({
```

### app/src/screens/DailyPrayerScreen.tsx

1416 lines.

```text
export function DailyPrayerScreen({
```

### app/src/screens/DownloadedLibraryScreen.tsx

978 lines.

```text
function OfflineSurahReader({
export function DownloadedLibraryScreen({
```

### app/src/screens/DownloadsScreen.tsx

366 lines.

```text
function SectionIcon({ name }: { name: OfflineSection }) {
export function DownloadsScreen({
```

### app/src/screens/DuasAmolHubScreen.tsx

310 lines.

```text
function ChoiceCard({
export function DuasAmolHubScreen({
```

### app/src/screens/DuasCollectionScreen.tsx

353 lines.

```text
export function DuasCollectionScreen({
```

### app/src/screens/DuasScreen.tsx

189 lines.

```text
export function DuasScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/EarnPremiumScreen.tsx

701 lines.

```text
export function EarnPremiumScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/FinalCompanionScreen.tsx

439 lines.

```text
function FeatureIcon({ type }: { type: Feature["icon"] }) {
function FeatureCard({ item }: { item: Feature }) {
function Arrow({ color = "#003F36" }: { color?: string }) {
export function FinalCompanionScreen({
```

### app/src/screens/FiqhScreen.tsx

344 lines.

```text
export function FiqhScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/ForgotPasswordScreen.tsx

416 lines.

```text
export function ForgotPasswordScreen({ onBack, onComplete }: Props) {
```

### app/src/screens/ForgotPasswordScreenV2.tsx

511 lines.

```text
function Envelope() {
function Arrow({ back = false }: { back?: boolean }) {
export function ForgotPasswordScreenV2({ onBack, onComplete }: Props) {
```

### app/src/screens/ForgotPasswordScreenV3.tsx

611 lines.

```text
function EyeIcon({ visible }: { visible: boolean }) {
export function ForgotPasswordScreenV3({ onBack, onComplete }: Props) {
function Action({
function Secondary({
function Divider() {
```

### app/src/screens/HadithCollectionScreen.tsx

648 lines.

```text
export type HadithCollection = {
export type HadithItem = {
export function HadithCollectionScreen({
```

### app/src/screens/HadithReaderScreen.tsx

605 lines.

```text
export type ReaderCollection = { title: string };
export type ReaderHadith = {
function findCommentary(text: string) {
function findArabicCommentary(text: string) {
export function HadithReaderScreen({
function Row({ label, value }: { label: string; value: string }) {
```

### app/src/screens/HadithScreen.tsx

1124 lines.

```text
export function HadithScreen({
function Head({
function Cover({ x }: { x: Col }) {
function Card({
function Empty({ text }: { text: string }) {
```

### app/src/screens/HadithSearchScreen.tsx

370 lines.

```text
export type SearchCollection = { id: string; title: string; arabic?: string };
export type SearchHadith = {
export function HadithSearchScreen({
```

### app/src/screens/HelpCenterScreen.tsx

114 lines.

```text
export function HelpCenterScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/HomeScreen.tsx

2486 lines.

```text
async function resolveLocationName(
function BellIcon() {
function HomeIcon({
function ProfileIcon() {
function CalendarModal({
function QuickAccessIcon({ name }: { name: string }) {
export function HomeScreen(p: Props) {
function FormattedInfoText({ text }: { text: string }) {
function Nav({
```

### app/src/screens/IslamicHistoryScreen.tsx

1055 lines.

```text
function EraCard({
export function IslamicHistoryScreen({
```

### app/src/screens/JuzReaderScreen.tsx

301 lines.

```text
function Back() {
function SectionHeader({ section }: { section: QuranJuzSection }) {
function Ayah({ ayah, language }: { ayah: QuranAyah; language: string }) {
export function JuzReaderScreen({
```

### app/src/screens/KnowledgeLibraryScreen.tsx

315 lines.

```text
function GlobeIcon() {
function ArrowIcon() {
function BookIcon() {
function CrescentSeal() {
export function KnowledgeLibraryScreen({
```

### app/src/screens/LibraryScreen.tsx

343 lines.

```text
export function LibraryScreen({
function Continue({
```

### app/src/screens/LocalizedDuasScreen.tsx

422 lines.

```text
export function LocalizedDuasScreen({
```

### app/src/screens/LoginScreen.tsx

581 lines.

```text
function Icon({
function Google() {
function Apple() {
function Emblem() {
function Field({
function Social({
export function LoginScreen({
```

### app/src/screens/NearbyMosquesScreen.tsx

307 lines.

```text
function distance(a: number, b: number, c: number, d: number) {
export function NearbyMosquesScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/NewsletterScreen.tsx

140 lines.

```text
export function NewsletterScreen({ onBack }: { onBack: () => void }) {
async function subscribe() {
function Benefit({ icon, text }: { icon: string; text: string }) {
```

### app/src/screens/NoInternetScreen.tsx

269 lines.

```text
export function NoInternetScreen({
```

### app/src/screens/NotificationDetailScreen.tsx

48 lines.

```text
export function NotificationDetailScreen({ notice, onBack }: { notice: AppNotice; onBack: () => void }) {
```

### app/src/screens/NotificationScreen.tsx

471 lines.

```text
export function NotificationScreen({
```

### app/src/screens/PrayerScreen.tsx

1253 lines.

```text
export function PrayerScreen({
```

### app/src/screens/ProfileScreen.tsx

1069 lines.

```text
function Icon({
function SettingRow({
function CreditCard({
export function ProfileScreen({
```

### app/src/screens/ProphetDetailScreen.article.tsx

355 lines.

```text
export function ProphetDetailScreen({
```

### app/src/screens/ProphetDetailScreen.new.tsx

195 lines.

```text
export function ProphetDetailScreen({
```

### app/src/screens/ProphetDetailScreen.tsx

531 lines.

```text
export function ProphetDetailScreen({
```

### app/src/screens/ProphetsListScreen.new.tsx

178 lines.

```text
export function ProphetsListScreen({
```

### app/src/screens/ProphetsListScreen.tsx

178 lines.

```text
export function ProphetsListScreen({
```

### app/src/screens/ProphetsScreen.tsx

233 lines.

```text
export function ProphetsScreen({
```

### app/src/screens/ProphetStoriesScreen.tsx

190 lines.

```text
export function ProphetStoriesScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/QiblaScreen.tsx

460 lines.

```text
function qiblaBearing(latitude: number, longitude: number) {
function compassHeading(x: number, y: number) {
function instruction(relative: number) {
export function QiblaScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/QuranAudioPlayerScreen.tsx

592 lines.

```text
function Icon({
export function QuranAudioPlayerScreen({
function Tool({ icon, label }: { icon: IconName; label: string }) {
```

### app/src/screens/QuranScreen.tsx

2635 lines.

```text
function Icon({
function Tab({
function SurahRow({
function JuzRow({
function BottomItem({
export function QuranScreen({
function FullQuranReader({
```

### app/src/screens/QuranSearchScreen.tsx

492 lines.

```text
function Icon({
function HighlightText({ text, query }: { text: string; query: string }) {
function ResultCard({
export function QuranSearchScreen({
```

### app/src/screens/ReadListenScreen.tsx

455 lines.

```text
function GuidanceEmblem() {
function Arrow({ color = "#FFF" }: { color?: string }) {
function FeatureIcon({ type }: { type: FeatureType }) {
function Feature({ item }: { item: (typeof FEATURES)[number] }) {
export function ReadListenScreen({ onBack, onNext, onSkip, onSignIn }: Props) {
```

### app/src/screens/ReciterScreen.tsx

357 lines.

```text
function Icon({
function Avatar({ reciter, size = 54 }: { reciter: Reciter; size?: number }) {
export function ReciterScreen({
function Bottom({
```

### app/src/screens/RemoveAdsScreen.tsx

254 lines.

```text
export function RemoveAdsScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/SearchScreen.tsx

413 lines.

```text
function Icon({
function Chip({ label, active }: { label: string; active?: boolean }) {
function Label({ children }: { children: string }) {
export function SearchScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/SeerahScreen.tsx

221 lines.

```text
export function SeerahScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/SplashScreen.tsx

53 lines.

```text
export function SplashScreen() {
```

### app/src/screens/StoryArticleScreen.tsx

183 lines.

```text
export function StoryArticleScreen({
```

### app/src/screens/SubscriptionScreen.tsx

883 lines.

```text
export function SubscriptionScreen({ onBack }: { onBack: () => void }) {
```

### app/src/screens/SurahReaderScreen.tsx

837 lines.

```text
function Icon({
function Pattern() {
function VerseActions() {
function VerseCard({
export function SurahReaderScreen({
```

### app/src/screens/TafsirScreen.tsx

2044 lines.

```text
function Icon({
export function TafsirScreen({
```

### app/src/screens/TasbihScreen.tsx

2456 lines.

```text
function Icon({
function HeroPattern() {
function HeroDecor() {
function Beads() {
function MiniBeads() {
function FavoriteStar({
function RoundButton({
export function TasbihScreen({
```

### app/src/screens/ZakatCalculatorScreen.tsx

635 lines.

```text
export function ZakatCalculatorScreen({ onBack }: { onBack: () => void }) {
function Row({
```

### app/src/services/actionFeedback.ts

46 lines.

```text
export type FeedbackState =
export const subscribeActionFeedback = (listener: Listener) => {
export function showActionToast(
export function showDownloadProgress(title: string, progress: number) {
export function finishDownload(title: string) {
export function failDownload(title: string) {
```

### app/src/services/admob.ts

72 lines.

```text
export type RewardPayload = { amount: number; type: string };
export type AdRevenuePayload = {
export type RewardedCallbacks = {
export type RewardedController = {
export const isExpoGo = Constants.appOwnership === "expo";
export async function initializeMobileAds() {
export function createRewardedController(
```

### app/src/services/appKnowledge.ts

309 lines.

```text
function words(value: string) {
function score(value: string, terms: string[]) {
export type DetectedLanguage = "bn" | "ar" | "en";
export function detectLanguage(value: string): DetectedLanguage {
export function appKnowledgeFor(question: string) {
export function localDirectAnswer(
export function localLibraryAnswer(
export function localKnowledgeAnswer(question: string) {
```

### app/src/services/auth.ts

326 lines.

```text
export async function getInstallationId() {
export async function registerDeviceInstallation() {
export async function trackAdEvent(
export async function trackAdRevenue(input: {
export async function trackContentEngagement(input: {
export type AuthUser = { id: string; name: string; email: string; accountStatus?: "active" | "deleted"; deletionRequestedAt?: string | null };
export type AccountProfile = AuthUser & {
export type RegisterInput = { name: string; email: string; password: string };
export type LoginInput = { email: string; password: string };
export type ResetPasswordInput = {
async function request<T>(path: string, init?: RequestInit): Promise<T> {
export async function register(input: RegisterInput): Promise<AuthUser> {
export async function login(
export async function requestPasswordReset(
export async function verifyPasswordResetCode(
export async function resetPassword(
export async function loginWithGoogle(idToken: string): Promise<AuthUser> {
export const getStoredToken = async () =>
export async function getAccountProfile(): Promise<AccountProfile> {
export type BillingTransaction = {
export async function getBillingHistory(): Promise<{
export const logout = async () => {
export async function changePassword(
export async function deleteAccount(): Promise<void> {
export type AccountDeletionStatus = { accountStatus: "active" | "deleted"; requestStatus: "pending" | "processing" | "approved" | "rejected" | "restored" | null; requeste
export async function getAccountDeletionStatus(): Promise<AccountDeletionStatus> {
```

### app/src/services/bookmarks.ts

57 lines.

```text
export type BookmarkItem = {
export async function listBookmarks() {
export async function saveBookmark(item: Omit<BookmarkItem, "createdAt">) {
export async function removeBookmark(id: string) {
export async function toggleBookmarkItem(
```

### app/src/services/contentSync.ts

53 lines.

```text
async function readRevision() {
export function subscribeToContentUpdates(onUpdate: () => void) {
```

### app/src/services/deenAI.ts

51 lines.

```text
export type DeenAIMessage = { role: "assistant" | "user"; text: string };
export async function askDeenAI(messages: DeenAIMessage[]): Promise<{
```

### app/src/services/localePreference.ts

49 lines.

```text
export const LANGUAGE_KEY = "deenislam_language";
export const LANGUAGE_MANUAL_KEY = "deenislam_language_manual";
export const COUNTRY_KEY = "deenislam_country_code";
export async function resolveInitialLocale(): Promise<{ country: string; language: string }> {
export async function saveManualLanguage(language: string) {
```

### app/src/services/mediaUrl.ts

19 lines.

```text
export function resolveMediaUrl(value?: string | null): string | undefined {
```

### app/src/services/offlineDownloads.ts

226 lines.

```text
export type OfflineSection =
export type DownloadRecord = {
export const OFFLINE_SECTIONS: {
async function json(url: string) {
export async function listDownloads(): Promise<DownloadRecord[]> {
async function saveIndex(rows: DownloadRecord[]) {
export async function readOfflineSection<T = unknown>(
async function fetchSection(
export async function downloadSection(
export async function removeDownload(id: string) {
export const formatDownloadSize = (bytes: number) =>
```

### app/src/services/offlineQuran.ts

258 lines.

```text
async function ensureRoot() {
async function readManifest(): Promise<OfflineManifest> {
async function writeManifest(manifest: OfflineManifest) {
export async function listOfflineSurahs(reciterId?: string) {
export async function saveSurahOffline(
export async function removeSurahOffline(
export async function readOfflineSurah(
export async function localAyahAudioUri(
export async function listOfflineJuz(reciterId?: string) {
export async function saveJuzOffline(
export async function removeJuzOffline(juzNumber: number, reciterId: string) {
export async function readOfflineJuz(juzNumber: number, reciterId?: string) {
export async function removeAllOfflineJuz(juzNumber: number) {
```

### app/src/services/prayerNotifications.ts

102 lines.

```text
export const FAJR_PRAYER_CHANNEL = "fajr-prayer-azan-v1";
export const REGULAR_PRAYER_CHANNEL = "regular-prayer-azan-v1";
async function notifications() {
export async function preparePrayerNotifications() {
export async function schedulePrayerAlarm(prayer: string, date: Date) {
export async function cancelPrayerAlarm(id?: string) {
export async function syncPrayerAlarms(
```

### app/src/services/pushNotifications.ts

155 lines.

```text
export type AppNotice = {
export async function loadPushNotificationModule() {
async function headers() {
async function json(path: string, init?: RequestInit) {
export async function registerPushNotifications() {
export async function disablePushNotifications() {
export async function listNotifications() {
export async function getNotification(id: string) {
export async function markNotificationRead(id: string) {
export async function deleteNotification(id: string) {
export async function markAllNotificationsRead() {
```

### app/src/services/quran.ts

315 lines.

```text
export type QuranAyah = {
export function ayahTranslation(ayah: QuranAyah, language: string) {
export function ayahArabicText(ayah: QuranAyah, surahNumber: number) {
function bengaliWord(value: string) {
export function bengaliTransliteration(value: string) {
export function ayahTransliteration(ayah: QuranAyah, language: string) {
export type QuranSurah = {
export type QuranSurahSummary = Omit<QuranSurah, "ayahs">;
export type QuranJuzSection = Omit<QuranSurah, "numberOfAyahs">;
export type QuranJuz = { number: number; sections: QuranJuzSection[] };
export type QuranEdition = {
export async function getTranslationEditions(): Promise<QuranEdition[]> {
export async function getSurah(
export async function getSurahs(language = "en"): Promise<QuranSurahSummary[]> {
export async function getJuz(
export type QuranSearchResult = {
export type QuranSearchSuggestion = {
export async function searchQuran(
```

### app/src/services/rewardedPremium.ts

93 lines.

```text
export type RewardProgress = {
export type RewardHistory = {
async function headers() {
async function request<T>(path: string, init?: RequestInit): Promise<T> {
export const getRewardProgress = () =>
export const getRewardHistory = () =>
export const confirmClientReward = (input: {
export const consumePremiumUse = () =>
export const consumeContentCredit = (type: string) =>
```

### app/src/services/tasbih.ts

76 lines.

```text
export type TasbihItem = {
export type TasbihHistoryEntry = {
export type TasbihSettings = {
export type TasbihProgress = {
async function request<T>(
export const loadTasbihProgress = () => request<TasbihProgress | null>("GET");
export const saveTasbihProgress = (progress: TasbihProgress) =>
```

### app/src/services/translation.ts

57 lines.

```text
export type TranslationLanguage = {
export async function getTranslationLanguages(): Promise<
export async function loadSavedTranslationPack(
```

### app/src/theme/colors.ts

10 lines.

```text
export const COLORS = {
```

### app/src/types/dailyPrayer.ts

104 lines.

```text
export type TaskStatus = "pending" | "inProgress" | "completed";
export type DailyTaskType =
export type DailyTask = {
export type PrayerStatus = "completed" | "current" | "upcoming";
export type DailyPrayerItem = {
```

## web/app

### web/app/ads/route.ts

12 lines.

```text
export function GET() {
```

### web/app/ads.txt/route.ts

12 lines.

```text
export function GET() {
```

### web/app/chatgpt-auth.ts

87 lines.

```text
export type ChatGPTUser = {
export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
export async function requireChatGPTUser(
export function chatGPTSignInPath(returnTo: string): string {
export function chatGPTSignOutPath(returnTo = "/"): string {
function safeRelativeReturnPath(value: string): string {
function isReservedAuthPath(pathname: string): boolean {
function safeDecodeURIComponent(value: string): string | null {
```

### web/app/components/AdSenseScript.tsx

23 lines.

```text
export function AdSenseScript() {
```

### web/app/components/AdSenseUnit.tsx

80 lines.

```text
export function AdSenseUnit({
```

### web/app/components/BlogWorkspace.tsx

2283 lines.

```text
export interface BlogPost {
export function BlogWorkspace({
async function fetchBlogs() {
```

### web/app/components/DeenIcon.tsx

153 lines.

```text
export function DeenIcon({
```

### web/app/components/FeatureWorkspace.tsx

7843 lines.

```text
function deviceId() {
async function json(path: string, init?: RequestInit) {
export function FeatureWorkspace({
function Feature({
function IslamicCalendar({ onBack, language }: { onBack: () => void; language: string }) {
function NotificationsInbox({ onBack }: { onBack: () => void }) {
function ManagedInfoPage({
function HelpCenterWorkspace({
function SupportContent({ feature }: { feature: string }) {
function IslamicBooks({
function SahabaLibrary({
function Lifestyle({ query, language }: { query: string; language: string }) {
function LifestyleSection({
function groupAyahsByPage(ayahs: Ayah[]) {
function WebFullQuran({
function Quran({
function DuasAmol({ query, language }: { query: string; language: string }) {
function AmolLibrary({
function Duas({ query, language }: { query: string; language: string }) {
function Hadith({ query }: { query: string }) {
function Prayer({ tracker }: { tracker: boolean }) {
function DailyTasks() {
function Qibla() {
function Tasbih() {
function TasbihHistoryPanel({
function Zakat() {
function AI({ language }: { language: string }) {
function Saved({ type }: { type: string }) {
function Account({ language }: { language: string }) {
function openProfilePage(slug: string) {
function closeProfilePage() {
function ProfileGroup({
function ProphetArticle({ story }: { story: string }) {
function Prophets({
function Knowledge({ title, query }: { title: string; query: string }) {
function Status({ loading, error }: { loading: boolean; error: string }) {
function bookmark(title: string, section: string) {
function download(title: string, _content: string) {
```

### web/app/components/HadithWorkspace.tsx

965 lines.

```text
async function loadCollection(collection: Collection, language: string) {
function savedProgress(id: string) {
function saveProgress(id: string, no: string, index: number) {
function findEnglishCommentary(rows: Commentary[], text: string) {
function findArabicCommentary(rows: Commentary[], text: string) {
function saveBookmark(item: Hadith) {
export function HadithWorkspace({
function CollectionCard({
```

### web/app/components/IslamicHistoryWorkspace.tsx

598 lines.

```text
export function IslamicHistoryWorkspace({
```

### web/app/components/MasalaWorkspace.tsx

839 lines.

```text
export interface MasalaPart {
export interface MasalaTopic {
export interface MasalaCategory {
export function MasalaWorkspace({
```

### web/app/components/RewardedWebAd.tsx

135 lines.

```text
function loadGpt() {
export function RewardedWebAd({ disabled, onReward }: Props) {
```

### web/app/components/SiteFooter.tsx

219 lines.

```text
export function SiteFooter({ navigate, act }: SiteFooterProps) {
function FooterColumn({
```

### web/app/components/TafsirWorkspace.tsx

571 lines.

```text
export function TafsirWorkspace({
```

### web/app/components/WebPushNotifications.tsx

109 lines.

```text
function deviceId() {
function applicationServerKey(value: string) {
export default function WebPushNotifications() {
async function enable() {
```

### web/app/data/homeLanguages.ts

991 lines.

```text
export type HomeLanguageOption = { code: string; short: string; label: string };
export const HOME_LANGUAGES: HomeLanguageOption[] = [
```

### web/app/globals.css

26963 lines.

### web/app/layout.tsx

177 lines.

```text
export const metadata: Metadata = {
export default function RootLayout({
function gtag(){dataLayer.push(arguments);}
```

### web/app/not-found.tsx

19 lines.

```text
export default function NotFound() {
```

### web/app/notification/[id]/page.tsx

46 lines.

```text
export default function NotificationArticle({ params }: { params: Promise<{ id: string }> }) {
```

### web/app/page.tsx

1675 lines.

```text
export default function Home() {
function Heading({ title, onClick }: { title: string; onClick: () => void }) {
```

### web/app/robots.ts

21 lines.

```text
export default function robots(): MetadataRoute.Robots {
```

### web/app/seo.ts

485 lines.

```text
export type PageSeo = {
export const SITE_URL = "https://deenislam.app";
export const NON_INDEXABLE_SLUGS = new Set([
export const INDEXABLE_SLUGS = new Set([
export const VALID_FEATURE_SLUGS = new Set([
export function getSeoForSlug(slug?: string): PageSeo {
export function slugFromPath(pathname: string): string {
```

### web/app/services/localePreference.ts

98 lines.

```text
export type DetectedLocale = { country: string; language: string };
export async function detectWebLocale(): Promise<DetectedLocale> {
```

### web/app/services/webTranslation.ts

109 lines.

```text
export type WebTranslationTable = Record<string, string>;
async function loadBundledTranslationPack(
export async function loadWebTranslationPack(
```

### web/app/sitemap.ts

20 lines.

```text
export default function sitemap(): MetadataRoute.Sitemap {
```

### web/app/[feature]/page.tsx

44 lines.

```text
export async function generateMetadata({ params }: FeaturePageProps): Promise<Metadata> {
```

### web/app/[feature]/[...detail]/page.tsx

51 lines.

```text
export async function generateMetadata({ params }: DetailPageProps): Promise<Metadata> {
```

## admin-panel/app

### admin-panel/app/about-content/page.tsx

19 lines.

```text
export default function AboutContentPage(){
async function load(showMessage=false){setLoading(true);if(showMessage)setMessage("");try{const response=await fetch(API+"/api/admin/about-content?refresh="+Date.now(),{h
async function save(event:FormEvent){event.preventDefault();setSaving(true);setMessage("");try{const response=await fetch(API+"/api/admin/about-content",{method:"PUT",hea
```

### admin-panel/app/access-control/page.tsx

11 lines.

```text
async function json(r:Response){if(!(r.headers.get("content-type")||"").includes("application/json"))throw Error("Restart the backend server, then refresh this page.");re
export default function AccessControl(){const[team,setTeam]=useState<any[]>([]),[loading,setLoading]=useState(true),[saving,setSaving]=useState(""),[editing,setEditing]=u
```

### admin-panel/app/activity-log/page.tsx

8 lines.

```text
async function body(r:Response){if(!(r.headers.get("content-type")||"").includes("application/json"))throw Error("Restart the backend server to activate activity logs.");
export default function ActivityLog(){const[items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[message,setMessage]=useState(""),[search,setSearch]=u
```

### admin-panel/app/ad-revenue/page.tsx

9 lines.

```text
export default function AdRevenue(){const[data,setData]=useState<Payload>({totals:{},impressions:0,items:[]}),[loading,setLoading]=useState(true),[error,setError]=useStat
```

### admin-panel/app/ad-rewards/page.tsx

22 lines.

```text
export default function AdRewards(){const[data,setData]=useState<Payload|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[search,setSearch]=
async function load(){setLoading(true);setError("");try{const params=new URLSearchParams({limit:"500",access});if(search.trim())params.set("search",search.trim());const r
```

### admin-panel/app/amol/AmolPartBuilder.tsx

49 lines.

```text
export type AmolSubPage = {
export type AmolPart = {
export default function AmolPartBuilder({
```

### admin-panel/app/amol/page.tsx

883 lines.

```text
export default function AmolAdmin() {
```

### admin-panel/app/billing-history/page.tsx

6 lines.

```text
export default function BillingHistory(){const[data,setData]=useState<any>({summary:{transactions:0,paid:0,revenue:0,refunded:0},items:[]}),[search,setSearch]=useState(""
```

### admin-panel/app/blogs/page.tsx

2945 lines.

```text
export interface BlogContentStructure {
export interface BlogTranslationData {
export interface AdminBlogPost {
export default function BlogsAdminPage() {
async function load() {
function handleNewArticle() {
function handleEditArticle(post: AdminBlogPost) {
async function handleToggle(id: string, field: "featured" | "published") {
async function executeDelete() {
async function handleSave(e: FormEvent) {
```

### admin-panel/app/book-library/page.tsx

1052 lines.

```text
export default function BookLibrary() {
async function load() {
async function view(book: any) {
async function edit(book: any) {
async function updateBook(event: React.FormEvent) {
async function remove(book: any) {
async function importPdf(event: React.FormEvent) {
```

### admin-panel/app/books/BookPageBuilder.tsx

481 lines.

```text
export default function BookPageBuilder({
```

### admin-panel/app/books/BookPdfUploader.tsx

4 lines.

```text
export default function BookPdfUploader({language,loading,onSelect}:Props){return <section className="pdfBox"><div className="pdfHead"><div><b>SELECT THE COMPLETE BOOK PD
```

### admin-panel/app/chatgpt-auth.ts

87 lines.

```text
export type ChatGPTUser = {
export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
export async function requireChatGPTUser(
export function chatGPTSignInPath(returnTo: string): string {
export function chatGPTSignOutPath(returnTo = "/"): string {
function safeRelativeReturnPath(value: string): string {
function isReservedAuthPath(pathname: string): boolean {
function safeDecodeURIComponent(value: string): string | null {
```

### admin-panel/app/components/AdminHeaderTools.tsx

51 lines.

```text
export default function AdminHeaderTools(){
```

### admin-panel/app/components/AdminLanguagePicker.tsx

34 lines.

```text
export const ADMIN_LANGUAGES=HOME_LANGUAGES.filter(item=>!["iw","jw"].includes(item.code));
export default function AdminLanguagePicker({value,onChange,section,statusFor,completeFor,disabled}:Props){
```

### admin-panel/app/components/AdminPermissionGuard.tsx

31 lines.

```text
export default function AdminPermissionGuard(){
```

### admin-panel/app/components/ContentEngagementSummary.tsx

56 lines.

```text
export default function ContentEngagementSummary() {
```

### admin-panel/app/components/PermissionAwareOverview.tsx

20 lines.

```text
export default function PermissionAwareOverview() {
```

### admin-panel/app/components/StandaloneAdminNav.tsx

33 lines.

```text
export default function StandaloneAdminNav({active}:{active:string}){
```

### admin-panel/app/components/VisitorAnalyticsSummary.tsx

160 lines.

```text
export default function VisitorAnalyticsSummary() {
```

### admin-panel/app/daily-featured-content/page.tsx

28 lines.

```text
export default function DailyFeaturedContentPage(){
async function json(response:Response){const raw=await response.text();try{return raw?JSON.parse(raw):{}}catch{throw Error(response.status===404?"Daily content API is not
async function load(){setLoading(true);setMessage("");try{const [contentResponse,surahResponse,hadithResponse]=await Promise.all([fetch(`${API}/api/admin/daily-featured-c
async function loadAyahs(surahNumber:number){try{const response=await fetch(`${API}/api/admin/quran/surahs/${surahNumber}`,{headers:headers()}),body=await json(response);
async function loadHadithCollection(collectionId:string,managed:any[]=managedHadiths){setHadithCollection(collectionId);setHadithLoading(true);setHadithQuery("");try{cons
function update(kind:keyof Form,key:keyof Card,value:string|boolean){setForm(current=>({...current,[kind]:{...current[kind],[key]:value}}))}
async function chooseSurah(value:number){setForm(current=>({...current,ayah:{...current.ayah,surahNumber:value,ayahNumber:1}}));await loadAyahs(value)}
function chooseAyah(value:number){const ayah=ayahs.find(item=>Number(item.numberInSurah)===value),surah=surahs.find(item=>Number(item.number)===Number(form.ayah.surahNumb
function chooseHadith(id:string){const row=hadiths.find(item=>item.id===id);if(!row)return;setForm(current=>({...current,hadith:{...current.hadith,sourceType:"hadith",had
async function save(event:FormEvent){event.preventDefault();setSaving(true);setMessage("");try{const response=await fetch(`${API}/api/admin/daily-featured-content`,{metho
```

### admin-panel/app/daily-prayer/page.tsx

1080 lines.

```text
async function json(r: Response) {
export default function DailyPrayerControl() {
async function load() {
function task(index: number, key: string, value: any) {
function changeTaskType(index: number, type: string) {
function prayer(index: number, value: string) {
async function uploadTaskImage(index: number, file?: File) {
function addTask() {
function reorderTask(from: number, to: number) {
function editTaskCard(index: number) {
function duplicateTask(index: number) {
function newPlan() {
async function save(e: FormEvent) {
function edit(plan: any) {
async function remove(plan: any) {
```

### admin-panel/app/daily-prayer/TaskSourceFields.tsx

977 lines.

```text
export default function TaskSourceFields({ api, token, item, onPatch, onAddExtra }: Props) {
async function applyQuran() {
async function applyTafsir() {
function applyDua(addAnother = false) {
function applyAmol(row: any, addAnother = false) {
function applyBook() {
function applySahaba() {
function applyLifestyle() {
function applyProphet() {
function applyHistory() {
function hadithTask(row: any) {
async function applyHadith(row: any, addAnother = false) {
```

### admin-panel/app/daily-prayer/UploadedContentPicker.tsx

19 lines.

```text
export default function UploadedContentPicker({api,token,type,onSelect}:{api:string;token:string;type:string;onSelect:(value:Selection)=>void}){
function select(item:any){if(type==="dua"||type==="duas"||type==="dhikr")onSelect({title:type==="dhikr"?item.name:"Today's Dua",subtitle:plain(item.pronunciation)||item.n
async function applyAyahRange(){if(!selectedSurah)return;setRangeLoading(true);setError("");try{const headers={"Content-Type":"application/json",Authorization:"Bearer "+t
```

### admin-panel/app/deletion-requests/page.tsx

6 lines.

```text
async function json(response:Response){const type=response.headers.get("content-type")||"";if(!type.includes("application/json"))throw Error("Restart the backend server t
export default function DeletionRequests(){const[items,setItems]=useState<any[]>([]),[loading,setLoading]=useState(true),[working,setWorking]=useState(""),[message,setMes
```

### admin-panel/app/duas/DuaCategoryPicker.tsx

80 lines.

```text
export default function DuaCategoryPicker({ value, categories, onChange }: Props) {
```

### admin-panel/app/duas/page.tsx

35 lines.

```text
function Preview({form}:{form:any}){
export default function DuasAdmin(){
```

### admin-panel/app/globals.css

1183 lines.

### admin-panel/app/hadith/page.tsx

1111 lines.

```text
export default function HadithAdmin() {
async function load() {
async function uploadCover(file?: File) {
async function saveBook(e: FormEvent) {
async function edit(row: any, lang = language) {
async function save(e: FormEvent) {
```

### admin-panel/app/hadith-books/page.tsx

754 lines.

```text
export default function HadithBooksPage() {
```

### admin-panel/app/help-content/page.tsx

69 lines.

```text
export default function HelpContentPage() {
async function load(showMessage = false) {
async function save(event: FormEvent) {
```

### admin-panel/app/home-events/page.tsx

634 lines.

```text
export default function HomeEventsAdmin() {
async function load() {
async function upload(file?: File) {
async function save(event: FormEvent) {
async function remove(item: EventCard) {
```

### admin-panel/app/islamic-history/page.tsx

513 lines.

```text
export default function IslamicHistoryManager() {
```

### admin-panel/app/islamic-lifestyle/page.tsx

1679 lines.

```text
export default function LifestyleContentPage() {
```

### admin-panel/app/islamic-lifestyle/RichTextEditor.tsx

1830 lines.

```text
export const commitRichTextUploads = () => {
export default function RichTextEditor({
```

### admin-panel/app/layout.tsx

44 lines.

```text
export const metadata: Metadata = {
export default function RootLayout({
```

### admin-panel/app/lib/adminPermissions.ts

23 lines.

```text
export const ADMIN_PERMISSION_GROUPS=[
export const ADMIN_ROLE_DEFAULTS:Record<string,string[]>={
export const NAV_PERMISSION:Record<string,string>={
export function tokenPermissions(token:string){try{const body=token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");const payload=JSON.parse(atob(body));return Array.is
export function hasPermission(values:string[],permission:string){return values.includes("*")||values.includes(permission)}
```

### admin-panel/app/lib/imageUpload.ts

76 lines.

```text
export async function convertImageToWebP(file: File, quality = 0.86): Promise<File> {
export async function prepareWebPUpload(file: File) {
export async function deleteManagedImage(
export async function uploadImageToS3(apiBase: string, token: string, file: File) {
```

### admin-panel/app/masala/page.tsx

630 lines.

```text
export default function MasalaAdmin({ inline = false }: { inline?: boolean }) {
async function request(path: string, options: RequestInit = {}) {
async function load() { try { setItems((await request('')).data); } catch(e) { setMessage(e instanceof Error ? e.message : 'Unable to load'); } }
async function deleteCategory(item: Category) {
```

### admin-panel/app/newsletter/page.tsx

79 lines.

```text
export default function NewsletterAdminPage() {
async function readJson(response: Response) {
async function load() {
async function remove(item: Subscriber) {
function exportCsv() {
```

### admin-panel/app/notifications/page.tsx

803 lines.

```text
export default function NotificationsAdmin() {
async function load() {
async function upload(file?: File) {
async function send(event: FormEvent) {
async function remove(item: Notice) {
```

### admin-panel/app/page.tsx

4444 lines.

```text
function NavIcon({ name }: { name: string }) {
function AnalyticsBars({
export default function Home() {
async function openSession(sessionToken: string) {
async function login(e: FormEvent) {
async function requestReset(e: FormEvent) {
async function verifyResetCode(e: FormEvent) {
async function resetPassword(e: FormEvent) {
async function loadAnalyticsRange(
function analyticsPreset(days: number) {
async function loadAdHistory(page = 1) {
async function changeAdminPassword(e: FormEvent) {
async function banUser(user: any) {
async function deleteUser(user: any) {
async function updateComplimentaryPremium(user: any) {
async function uploadCover(file: File | null) {
async function deletePdfPageImages(pages: any[]) {
async function removePdf() {
async function extractPdf(file: File | null) {
async function addBook(e: FormEvent) {
async function batchImportPdfs(fileList: FileList | null) {
async function editBook(book: any) {
async function clearBookForm() {
async function clearBook(book: any) {
async function save(e: FormEvent) {
```

### admin-panel/app/premium-packages/page.tsx

35 lines.

```text
export default function PremiumPackages(){const[items,setItems]=useState<Plan[]>([]),[form,setForm]=useState<Plan>(blank),[editing,setEditing]=useState(""),[loading,setLo
async function load(){setLoading(true);try{const r=await fetch(API+"/api/admin/premium-plans",{headers:authHeaders()}),j=await r.json();if(!r.ok)throw Error(j.message);se
function edit(item:Plan){setEditing(item.id);setForm({...item});window.scrollTo({top:0,behavior:"smooth"})}
function clear(){setEditing("");setForm({...blank,order:items.length+1})}
async function save(e:FormEvent){e.preventDefault();setSaving(true);setMessage("");try{const path=editing?"/api/admin/premium-plans/"+encodeURIComponent(editing):"/api/ad
async function remove(item:Plan){if(!confirm("Remove "+item.name+"? Existing subscribers will use the safe fallback until moved to another plan."))return;const r=await fe
```

### admin-panel/app/privacy-content/page.tsx

19 lines.

```text
export default function PrivacyContentPage(){
async function load(showMessage=false){setLoading(true);if(showMessage)setMessage("");try{const response=await fetch(API+"/api/admin/privacy-content?refresh="+Date.now(),
async function save(event:FormEvent){event.preventDefault();setSaving(true);setMessage("");try{const response=await fetch(API+"/api/admin/privacy-content",{method:"PUT",h
```

### admin-panel/app/prophets/page.tsx

28 lines.

```text
export default function ProphetsManager(){
```

### admin-panel/app/prophets/preview/page.tsx

14 lines.

```text
export default function ProphetPreviewPage(){
```

### admin-panel/app/quran/bengaliTransliteration.ts

7 lines.

```text
function word(value:string){const clean=value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');if(!clean)return value;if(special[clean]
export function bengaliTransliteration(value:string){return value.split(/(\s+|[-–—,.;:!?()[\]{}'“”]+)/).map(part=>/^[A-Za-zÀ-ž]+$/.test(part)?word(part):part).join('')}
```

### admin-panel/app/quran/page.tsx

86 lines.

```text
export default function QuranManager(){
```

### admin-panel/app/sahaba/page.tsx

1159 lines.

```text
async function json(r: Response) {
export default function SahabaAdmin() {
async function load() {
async function upload(file: File | null) {
async function removeCover() {
async function save(e: FormEvent) {
async function edit(item: any) {
async function remove(item: any) {
```

### admin-panel/app/tafsir/page.tsx

1469 lines.

```text
export default function TafsirManager() {
```

### admin-panel/app/tafsir-books/page.tsx

657 lines.

```text
export default function TafsirBooksPage() {
```

### admin-panel/app/team/page.tsx

24 lines.

```text
async function responseBody(response:Response){const type=response.headers.get("content-type")||"";if(!type.includes("application/json"))throw Error("Admin API is not upd
export default function TeamPage(){
async function load(value=token){setLoading(true);setMessage("");try{const r=await fetch(API+"/api/admin/team",{headers:headers(value)}),j=await responseBody(r);if(!r.ok)
async function create(e:FormEvent){e.preventDefault();if(form.role==="super_admin"&&!confirm("Create this account as Super Admin? It will receive complete access, includi
function updateLocal(id:string,key:string,value:any){setTeam(rows=>rows.map(row=>row.id===id?{...row,[key]:value}:row))}
async function save(member:any){setSaving(member.id);setMessage("");try{const r=await fetch(API+"/api/admin/team/"+member.id,{method:"PATCH",headers:headers(),body:JSON.s
```

### admin-panel/app/terms-content/page.tsx

16 lines.

```text
export default function TermsContentPage(){
async function load(showMessage=false){setLoading(true);if(showMessage)setMessage("");try{const response=await fetch(API+"/api/admin/terms-content?refresh="+Date.now(),{h
async function save(event:FormEvent){event.preventDefault();setSaving(true);setMessage("");try{const response=await fetch(API+"/api/admin/terms-content",{method:"PUT",hea
```

### admin-panel/app/user-deletion-requests/page.tsx

19 lines.

```text
async function json(response:Response){const type=response.headers.get("content-type")||"";if(!type.includes("application/json"))throw Error("Restart the backend server t
export default function UserDeletionRequests(){
async function decide(id:string,decision:"approve"|"reject"|"restore"){const restore=decision==="reject"||decision==="restore";if(!confirm(restore?"Restore this user acco
```

## server/src

### server/src/about-content-admin.js

103 lines.

```text
function auth(req, secret) {
function canManage(p) {
function createAboutContentRouter(getSettings, jwtSecret) {
router.get("/api/about-content", async (_req, res) => {
router.get("/api/admin/about-content", async (_req, res) => {
router.put("/api/admin/about-content", async (req, res) => {
```

### server/src/account-password.js

69 lines.

```text
function createAccountPasswordRouter(getUsers, jwtSecret) {
router.patch("/api/account/password", async (req, res) => {
```

### server/src/admin-audit.js

189 lines.

```text
function createAdminAuditRouter(getLogs, getAdmins, jwtSecret) {
router.get("/api/admin/activity-log", async (req, res) => {
function startAdminAuditCleanup(
```

### server/src/admin-panel/index.js

107 lines.

```text
function pdfChapterTitle(page){const lines=String(page?.text||'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean).slice(0,14),pattern=/^(?:(?:chapter|part|section)\
function pdfOcrLanguages(code,name){const key=String(code||'').toLowerCase().split('-')[0],map={af:'afr',am:'amh',ar:'ara',as:'asm',az:'aze',be:'bel',bn:'ben',bo:'bod',bs
function embeddedPdfTextIsUsable(code,text){const key=String(code||'').toLowerCase().split('-')[0],sample=String(text||'');if(key==='bn')return(sample.match(/[\u0980-\u09
function structurePdfChapters(pages){const lastPage=Math.max(0,...pages.map(page=>Number(page.number)||0)),byNumber=new Map(pages.map(page=>[Number(page.number),page])),c
function clean(body){const f=body.features||{};return{appName:String(body.appName||defaults.appName).trim().slice(0,80),announcement:String(body.announcement||'').trim().
function cleanPremiumPlan(body,existing={}){
async function premiumPlans(getSettings){const saved=await getSettings().findOne({_id:'premium_plans'});return Array.isArray(saved?.items)&&saved.items.length?saved.items
function createAppAdminRouter(getSettings,getUsers,getBooks,getAdmins,getDevices,getAnalytics,getRewardAccounts,getRewardedAdEvents,getBillingTransactions,adminKey,auth={
function html(){return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>DeenIslam Admin</title><style>*{box-siz
```

### server/src/amol-seed.js

219 lines.

```text
async function seedAmolContent(books) {
```

### server/src/audit-quran-translations.js

51 lines.

### server/src/blog-admin.js

1252 lines.

```text
function formatDoc(doc, requestedLang = "en", adminView = false) {
async function seedBlogs(blogsCollection) {
function createBlogsRouter(getCollection, adminKey, jwtSecret) {
router.get("/api/blogs", async (req, res) => {
router.get("/api/blogs/:slug", async (req, res) => {
router.get("/api/admin/blogs", authenticateAdmin, async (req, res) => {
router.get("/api/admin/blogs/:id", authenticateAdmin, async (req, res) => {
router.post("/api/admin/blogs", authenticateAdmin, async (req, res) => {
router.put("/api/admin/blogs/:id", authenticateAdmin, async (req, res) => {
router.patch("/api/admin/blogs/:id/toggle", authenticateAdmin, async (req, res) => {
router.delete("/api/admin/blogs/:id", authenticateAdmin, async (req, res) => {
```

### server/src/books-admin.js

196 lines.

```text
function text(v, max = 3000000) {
function slugify(v) {
function publicBook(x, withContent = false) {
function createBooksRouter(getBooks, adminKey) {
function adminHtml() {
```

### server/src/bulk-cache-quran-translations.js

211 lines.

```text
async function json(url, options) {
async function saveLanguage(
async function googleLanguage(surahs, language) {
async function main() {
```

### server/src/bulk-translate-quran-budgeted.js

197 lines.

```text
async function translateBatch(texts, target) {
async function main() {
```

### server/src/bulk-translate-quran-next15-batch2.js

179 lines.

```text
async function translate(texts, target) {
async function main() {
```

### server/src/bulk-translate-quran-next15.js

179 lines.

```text
async function translate(texts, target) {
async function main() {
```

### server/src/check-bukhari-numbering.js

26 lines.

### server/src/contact-support.js

71 lines.

```text
function createContactSupportRouter() {
router.post("/api/contact-support", async (req, res) => {
function escapeHtml(value) {
function supportEmailTemplate({ name, email, subject, message, source, receivedAt }) {
```

### server/src/content-engagement-admin.js

82 lines.

```text
function authenticate(req, secret) {
function allowedSections(admin) {
function createContentEngagementAdminRouter(getAnalytics, jwtSecret) {
router.get("/api/admin/content-engagement", async (req, res) => {
```

### server/src/content-sync.js

104 lines.

```text
function sendEvent(response, revision, updatedAt) {
function createContentSyncRouter(getSettings) {
router.get("/api/content/version", async (_req, res) => {
router.get("/api/content/events", async (_req, res) => {
function createContentRevisionMiddleware(getSettings) {
```

### server/src/daily-featured-content-admin.js

116 lines.

```text
function authenticate(req, secret) {
function cleanCard(input, fallback) {
function publicData(item) {
async function localizedData(item, lang, sources) {
function createDailyFeaturedContentRouter(getSettings, jwtSecret, sources) {
router.get("/api/daily-featured-content", async (_req, res) => {
router.get("/api/admin/daily-featured-content", async (_req, res) => {
router.put("/api/admin/daily-featured-content", async (req, res) => {
```

### server/src/daily-prayer-admin.js

664 lines.

```text
async function loadTafsirRange(collection, sourceId, surahNumber, start, end) {
function auth(req, secret) {
function canManage(p) {
function normalize(body, date) {
function publicPlan(item) {
async function hydrateQuranAyahs(item, getSources) {
async function hydrateTafsirAyahs(item, getSources) {
async function hydrateHadithTasks(item, getSources) {
function createDailyPrayerRouter(
router.get("/api/daily-prayer/today", async (req, res) => {
router.get("/api/admin/daily-prayer/content-options", async (req, res) => {
router.get("/api/admin/daily-prayer/quran/:number", async (req, res) => {
router.get("/api/admin/daily-prayer/tafsir-sources", async (req, res) => {
router.get("/api/admin/daily-prayer/tafsir/:sourceId/:surahNumber", async (req, res) => {
router.get("/api/admin/daily-prayer", async (req, res) => {
router.put("/api/admin/daily-prayer/:date", async (req, res) => {
router.delete("/api/admin/daily-prayer/:date", async (req, res) => {
```

### server/src/deletion-approval.js

218 lines.

```text
function createDeletionApprovalRouter(getRequests, getUsers, jwtSecret, port) {
router.get("/api/admin/deletion-requests", async (req, res) => {
router.get("/api/admin/user-deletion-requests", async (req, res) => {
router.patch(
```

### server/src/dua-admin.js

170 lines.

```text
function createDuaRouter(getCollection, adminKey, jwtSecret) {
router.get("/api/admin/duas", admin, async (req, res) => {
router.post("/api/admin/duas", admin, async (req, res) => {
router.put("/api/admin/duas/:id", admin, async (req, res) => {
router.delete("/api/admin/duas/:id", admin, async (req, res) => {
router.get("/api/duas/admin-content", async (req, res) => {
```

### server/src/find-legacy-prophet-content.js

46 lines.

### server/src/format-tafsir-content.js

131 lines.

```text
function formatPlainCommentary(value) {
function formatCommentary(value) {
async function main() {
```

### server/src/hadith-admin.js

826 lines.

```text
function findCommentary(text) {
async function safeResponseJson(response) {
function createHadithRouter(getCollection, adminKey, jwtSecret) {
router.get("/api/admin/hadith/collections", admin, async (req, res) => {
router.post("/api/admin/hadith/collections", admin, async (req, res) => {
router.put("/api/admin/hadith/collections/:id", admin, async (req, res) => {
router.delete(
router.get("/api/hadith/collection-cards", async (req, res) => {
router.get("/api/admin/hadith", admin, async (req, res) => {
router.post("/api/admin/hadith", admin, async (req, res) => {
router.put("/api/admin/hadith/:id", admin, async (req, res) => {
router.delete("/api/admin/hadith/:id", admin, async (req, res) => {
router.get("/api/hadith/admin-content", async (req, res) => {
router.get("/api/hadith/collections/:collectionId", async (req, res) => {
router.post("/api/hadith/explanation", (req, res) => {
router.post("/api/admin/hadith/commentary-match", admin, (req, res) => {
router.get(
```

### server/src/help-content-admin.js

54 lines.

```text
function auth(req, secret) {
function canManage(payload) {
function createHelpContentRouter(getSettings, jwtSecret) {
router.get("/api/help-content", async (_req, res) => {
router.get("/api/admin/help-content", async (_req, res) => {
router.put("/api/admin/help-content", async (req, res) => {
```

### server/src/home-events-admin.js

118 lines.

```text
function admin(req, secret) {
function clean(body, existing = {}) {
function createHomeEventsRouter(getCollection, jwtSecret) {
router.get("/api/home-events", async (_req, res) => {
router.get("/api/admin/home-events", async (_req, res) => {
router.post("/api/admin/home-events", async (req, res) => {
router.put("/api/admin/home-events/:id", async (req, res) => {
router.delete("/api/admin/home-events/:id", async (req, res) => {
```

### server/src/index.js

1992 lines.

```text
app.put(
app.get(/^\/api\/media\/(.+)$/, async (req, res) => {
async function requestCountryCode(req) {
function optionalUserId(req) {
function requireUser(req, res, next) {
app.get("/health", (_q, s) => s.json({ ok: true }));
app.post("/api/translate", (_req, res) =>
app.get("/api/translate/languages", (_req, res) => {
app.get("/api/translations/:language", async (req, res) => {
function safeAiTimeZone(value) {
function aiDayKey(date, timeZone) {
function aiNextMidnight(date, timeZone) {
async function reserveAiUse(userId, timeZone) {
async function refundAiUse(reservation) {
app.post("/api/ai/chat", requireUser, async (req, res) => {
app.post("/api/devices/register", async (req, res) => {
app.post("/api/analytics/visit", async (req, res) => {
app.post("/api/analytics/events", async (req, res) => {
app.get("/api/tasbih/progress", async (req, res) => {
app.put("/api/tasbih/progress", async (req, res) => {
async function localize(items, lv) {
app.get("/api/quran/editions", async (_q, res) => {
app.get("/api/quran/surahs", async (req, res) => {
app.get("/api/quran/surahs/:number", async (req, res) => {
app.get("/api/quran/juz/:number", async (req, res) => {
app.get("/api/quran/search", async (req, res) => {
app.post("/api/auth/register", async (req, res) => {
app.post("/api/auth/login", async (req, res) => {
app.get("/api/auth/google-config", (_req, res) => {
app.post("/api/auth/google", async (req, res) => {
app.get("/api/account/billing-history", async (req, res) => {
app.get("/api/account/profile", async (req, res) => {
app.delete("/api/account", async (req, res) => {
app.get("/api/account/deletion-status", async (req, res) => {
async function start() {
```

### server/src/inspect-quran-aggregation.js

45 lines.

### server/src/inspect-quran-document.js

33 lines.

### server/src/inspect-quran-full-aggregation.js

58 lines.

### server/src/inspect-quran-progress.js

27 lines.

### server/src/islamic-history-admin.js

205 lines.

```text
function createIslamicHistoryRouter(getCollection, adminKey, jwtSecret) {
router.get("/api/islamic-history", async (req, res) => {
router.get("/api/admin/islamic-history", admin, async (_req, res) => {
router.post("/api/admin/islamic-history", admin, async (req, res) => {
router.put("/api/admin/islamic-history/:id", admin, async (req, res) => {
router.delete("/api/admin/islamic-history/:id", admin, async (req, res) => {
```

### server/src/islamic-history-seed.js

304 lines.

```text
async function seedIslamicHistory(collection) {
```

### server/src/islamic-scope.js

244 lines.

```text
function normalize(value) {
function termMatches(text, term) {
function classifyIslamicScope(
function outOfScopeMessage(language) {
```

### server/src/lifestyle-admin.js

353 lines.

```text
function createLifestyleRouter(getCollection, adminKey, jwtSecret) {
function adminHtml() {
```

### server/src/masala-admin.js

63 lines.

```text
function createMasalaRouter(getCollection, adminKey, secret) {
router.get(['/api/masala', '/api/admin/masala'], (req, res, next) => req.path.includes('/admin/') ? auth(req, res, next) : next(), async (req, res) => {
router.post('/api/admin/masala', auth, save);
router.put('/api/admin/masala/:id', auth, save);
router.delete('/api/admin/masala/:id', auth, async (req, res) => {
```

### server/src/newsletter-admin.js

81 lines.

```text
function canManage(req, secret) {
function createNewsletterRouter(getCollection, jwtSecret) {
router.post("/api/newsletter/subscribe", async (req, res) => {
router.get("/api/admin/newsletter", async (req, res) => {
router.delete("/api/admin/newsletter/:id", async (req, res) => {
```

### server/src/notification-admin.js

447 lines.

```text
async function sendExpo(messages) {
function createNotificationRouter(getTokens, getNotices, getDeliveries, jwtSecret) {
router.get("/api/notifications/web-public-key", (_req, res) => {
router.post("/api/notifications/web-register", async (req, res) => {
router.post("/api/notifications/register", async (req, res) => {
router.post("/api/notifications/unregister", async (req, res) => {
router.get("/api/notifications", async (req, res) => {
router.patch("/api/notifications/:id/read", async (req, res) => {
router.delete("/api/notifications/:id", async (req, res) => {
router.post("/api/notifications/read-all", async (req, res) => {
router.get("/api/notifications/:id", async (req, res) => {
router.get("/api/admin/notifications", async (_req, res) => {
router.delete("/api/admin/notifications/:id", async (req, res) => {
router.post("/api/admin/notifications", async (req, res) => {
```

### server/src/password-reset.js

195 lines.

```text
function createPasswordResetRouter(getUsers, mail) {
router.post("/api/auth/forgot-password", async (req, res) => {
router.post("/api/auth/verify-reset-code", async (req, res) => {
router.post("/api/auth/reset-password", async (req, res) => {
```

### server/src/privacy-content-admin.js

90 lines.

```text
function auth(req, secret) {
function canManage(p) {
function createPrivacyContentRouter(getSettings, jwtSecret) {
router.get("/api/privacy-content", async (_req, res) => {
router.get("/api/admin/privacy-content", async (_req, res) => {
router.put("/api/admin/privacy-content", async (req, res) => {
```

### server/src/prophets-admin.js

179 lines.

```text
function createProphetsRouter(getCollection, adminKey, jwtSecret) {
router.get("/api/prophets", async (req, res) => {
router.get("/api/admin/prophets", admin, async (_req, res) => {
router.post("/api/admin/prophets", admin, async (req, res) => {
router.put("/api/admin/prophets/:id", admin, async (req, res) => {
router.delete("/api/admin/prophets/:id", admin, async (req, res) => {
```

### server/src/quran-admin.js

192 lines.

```text
function createQuranAdminRouter(getSurahs, adminKey, jwtSecret) {
router.get("/api/admin/quran/surahs", admin, async (_req, res) => {
router.get("/api/admin/quran/surahs/:number", admin, async (req, res) => {
router.put(
```

### server/src/repair-pdf-page-images.js

104 lines.

```text
async function run() {
```

### server/src/rewards.js

566 lines.

```text
function safeTimeZone(value) {
function dayKey(date, timeZone) {
function nextLocalMidnight(date, timeZone) {
function summary(account = {}, timeZone = "UTC") {
function owner(req, secret) {
async function accountFor(accounts, ownerKey) {
async function recordReward(accounts, account, timeZone) {
function base64Url(value) {
async function verifyingKeys() {
async function verifySsv(req) {
function createRewardsRouter(getAccounts, getEvents, jwtSecret) {
router.get("/api/rewards/admob/progress", async (req, res) => {
router.get("/api/rewards/admob/history", async (req, res) => {
router.post("/api/rewards/admob/client-earned", async (req, res) => {
router.post("/api/rewards/gam/client-earned", async (req, res) => {
router.post("/api/rewards/premium/consume", async (req, res) => {
router.post("/api/rewards/content/consume", async (req, res) => {
router.get("/api/rewards/admob/ssv", async (req, res) => {
```

### server/src/run-amol-seed.js

23 lines.

```text
async function run() {
```

### server/src/s3-books.js

191 lines.

```text
function config() {
async function createBookCoverUpload({ fileName, contentType }) {
async function storeWebPImage(token, input) {
async function storePdfPageImage({ input, fileName, pageNumber }) {
async function deleteBookCover(key) {
function managedMediaKey(value) {
function collectManagedMediaKeys(value, keys = new Set(), seen = new Set()) {
async function deleteStoredImages(value) {
async function deleteReplacedImages(previous, next) {
async function getStoredImage(key) {
```

### server/src/sahaba-seed.js

333 lines.

```text
async function seedSahabaBiographies(books) {
```

### server/src/seed-adam-full-story.js

81 lines.

```text
function literal(file, marker, open, close) {
```

### server/src/seed-amol-demo.js

76 lines.

```text
async function run() {
```

### server/src/seed-lifestyle-categories.js

160 lines.

```text
async function run() {
```

### server/src/seed-lifestyle-chapters.js

139 lines.

```text
function literalAfter(marker, open, close) {
function contentFor(chapter) {
async function main() {
```

### server/src/seed-masala-demo.js

22 lines.

```text
async function run() {
```

### server/src/seed-pdf-demo-book.js

116 lines.

```text
async function run() {
```

### server/src/seed-prophets.js

83 lines.

```text
function arrayAfter(marker) {
```

### server/src/seed-quran.js

83 lines.

```text
async function getEdition(edition) {
async function seed() {
```

### server/src/seed-ui-translations.js

152 lines.

```text
async function googleTranslate(texts, target) {
async function main() {
```

### server/src/tafsir-admin.js

1286 lines.

```text
async function seedTafsirData(collection) {
async function fetchQuranComSources() {
function createTafsirRouter(getCollection, adminKey, jwtSecret) {
router.get("/api/tafsir/sources", async (req, res) => {
router.get(
router.get("/api/admin/tafsir", admin, async (req, res) => {
router.post("/api/admin/tafsir", admin, async (req, res) => {
router.post("/api/admin/tafsir/bulk", admin, async (req, res) => {
router.put("/api/admin/tafsir/:id", admin, async (req, res) => {
router.delete("/api/admin/tafsir/:id", admin, async (req, res) => {
router.get("/api/admin/tafsir/sources", admin, async (req, res) => {
router.post("/api/admin/tafsir/sources", admin, async (req, res) => {
router.put("/api/admin/tafsir/sources/:id", admin, async (req, res) => {
router.delete("/api/admin/tafsir/sources/:id", admin, async (req, res) => {
```

### server/src/terms-content-admin.js

54 lines.

```text
function auth(req, secret) {
function canManage(payload) {
function createTermsContentRouter(getSettings, jwtSecret) {
router.get("/api/terms-content", async (_req, res) => {
router.get("/api/admin/terms-content", async (_req, res) => {
router.put("/api/admin/terms-content", async (req, res) => {
```

### server/src/test-existing-hadith-admin-jwt.js

26 lines.

### server/src/test-existing-hadith-admin.js

25 lines.

### server/src/test-lifestyle-crud-jwt.js

91 lines.

```text
async function request(path, options = {}) {
async function run() {
```

### server/src/test-lifestyle-crud.js

81 lines.

```text
async function request(path, options = {}) {
async function run() {
```

### server/src/test-lifestyle-i18n-jwt.js

82 lines.

### server/src/test-lifestyle-i18n-public.js

76 lines.

### server/src/test-lifestyle-i18n.js

65 lines.

```text
async function main() {
```

### server/src/test-prophets-i18n.js

86 lines.

### server/src/test-quran-admin-auth.js

42 lines.

### server/src/test-quran-admin.js

38 lines.

### server/src/translate-surah-metadata.js

239 lines.

```text
async function google(path, options = {}, attempt = 0) {
async function translateMany(values, target) {
async function main() {
```

### server/src/verify-prophet-stories.js

99 lines.

```text
function arrayAfter(marker) {
```

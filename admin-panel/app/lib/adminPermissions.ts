export const ADMIN_PERMISSION_GROUPS=[
 ["Dashboard & Users",[["dashboard.view","Overview"],["users.view","Users"],["premium.manage","Grant Premium"],["devices.view","Device IDs"]]],
 ["Team & Security",[["admins.manage","Add Team Member & Access Control"],["deletions.review","Content & User Deletion Requests"],["audit.view","Admin Activity Log"],["settings.manage","Change Password / App Settings"]]],
 ["Ads & Billing",[["ads.view","Ad History"],["rewards.view","Ad Rewards Analytics"],["revenue.view","Ad Revenue"],["billing.view","Billing History"],["premium_packages.manage","Premium Packages"]]],
 ["Books & Learning",[["books.manage","Books Manager"],["pdf_books.manage","PDF Books Manager"],["lifestyle.manage","Lifestyle Categories"],["prophets.manage","Prophets Content"],["islamic_history.manage","Islamic History"],["sahaba.manage","Sahaba Content"],["blogs.manage","Blogs & Articles"],["masala.manage","Masala"]]],
 ["Quran & Hadith",[["quran.manage","Quran Content"],["tafsir.manage","Tafsir Content & Tafsir Books"],["hadith.manage","Hadith Content & Hadith Books"]]],
 ["Worship & Pages",[["duas.manage","Duas Content"],["daily_prayer.manage","Daily Prayer Control"],["amol.manage","Amol Content"],["about.manage","About Page"],["privacy.manage","Privacy Policy"],["notifications.manage","Push Notifications & Home Event Slider"],["newsletter.manage","Newsletter Subscribers"]]],
 ["Actions",[["users.manage","Manage users"],["content.publish","Publish content"],["content.delete","Delete content"]]],
 ["Volunteer Applications",[["volunteers.manage","Review Volunteer Applications"]]],
 ["Islamic Questions",[["islamic_questions.manage","Reply to and publish Islamic Questions"]]],
] as const;

export const ADMIN_ROLE_DEFAULTS:Record<string,string[]>={
 admin:["dashboard.view","users.view","devices.view","books.manage","pdf_books.manage","quran.manage","tafsir.manage","hadith.manage","duas.manage","amol.manage","sahaba.manage","daily_prayer.manage","lifestyle.manage","prophets.manage","islamic_history.manage","blogs.manage","masala.manage","newsletter.manage","content.publish"],
 moderator:["dashboard.view","quran.manage","tafsir.manage","hadith.manage","duas.manage","amol.manage","books.manage","pdf_books.manage","lifestyle.manage","prophets.manage","blogs.manage"],
};

export const NAV_PERMISSION:Record<string,string>={
 "Overview":"dashboard.view","Users":"users.view","Grant Premium":"premium.manage","Premium Packages":"premium_packages.manage","Add Team Member":"admins.manage","Access Control":"admins.manage","Content Deletion Requests":"deletions.review","User Deletion Requests":"deletions.review","Deletion Requests":"deletions.review","Admin Activity Log":"audit.view","All Activity Logs":"audit.view","Device IDs":"devices.view","Ad History":"ads.view","Ad Rewards Analytics":"rewards.view","Ad Revenue":"revenue.view","Billing History":"billing.view","Books Manager":"books.manage","PDF Books Manager":"pdf_books.manage","Book Library":"pdf_books.manage","Lifestyle Categories":"lifestyle.manage","Prophets Content":"prophets.manage","Islamic History":"islamic_history.manage","Sahaba Content":"sahaba.manage","Quran Content":"quran.manage","Tafsir Content":"tafsir.manage","Tafsir Books":"tafsir.manage","Hadith Content":"hadith.manage","Hadith Books":"hadith.manage","Duas Content":"duas.manage","Daily Prayer Control":"daily_prayer.manage","About Page":"about.manage","Privacy Policy":"privacy.manage","Push Notifications":"notifications.manage","Home Event Slider":"notifications.manage","Newsletter":"newsletter.manage","Blogs & Articles":"blogs.manage","Amol Content":"amol.manage","Change Password":"settings.manage",
};

export function tokenPermissions(token:string){
  try{
    if(!token) return [];
    const body=token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
    const payload=JSON.parse(atob(body));
    if(payload.adminRole === "super_admin"){
      return ["*"];
    }
    return Array.isArray(payload.permissions) ? payload.permissions.filter((value:unknown)=>typeof value === "string") : [];
  }catch{
    return [];
  }
}
export function hasPermission(values:string[],permission:string){return values.includes("*")||values.includes(permission)}


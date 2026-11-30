import {
  CalendarDays,
  CloudSun,
  Dumbbell,
  Fuel,
  Gift,
  House,
  KeyRound,
  Mail,
  MapPinned,
  Newspaper,
  Plane,
  ReceiptPoundSterling,
  Settings,
  ShoppingBasket,
  Tag,
  Trophy,
  Tv,
  Package,
  Cake,
  Trash2 as BinIcon,
  Flame,
  ReceiptText,
  Luggage,
  Brain,
  Footprints,
  TrainFront,
  CircleParking,
  Ticket,
  type LucideIcon, Map as MapIcon, Sparkles as SparklesIcon, Bell, Car, FolderLock, Compass, Wallet, ChefHat, Hammer as HomeIcon, LayoutGrid, Search, Presentation, Smartphone, CalendarHeart, Goal } from "lucide-react";

export type Section = {
  href: string;
  label: string;
  short?: string;
  icon: LucideIcon;
  /** CSS variable for the section colour */
  color: string;
  phase: number;
  blurb: string;
  group: Hub;
  /** Extra words people might search for */
  keywords?: string;
};

export const sections: Section[] = [
  { href: "/", label: "Home", short: "Home", icon: House, color: "var(--accent)", phase: 1, group: "Today", blurb: "Your day at a glance.", keywords: "home dashboard start" },
  { href: "/alerts", label: "Alerts", icon: Bell, color: "var(--c-news)", phase: 6, group: "Today", blurb: "Everything that needs your attention, in one place.", keywords: "notifications warnings due overdue" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, color: "var(--c-travel)", phase: 1, group: "Today", blurb: "Bills, matches, trips and reminders in one calendar.", keywords: "diary events schedule dates plan" },

  { href: "/bills", label: "Bills", icon: ReceiptPoundSterling, color: "var(--c-money)", phase: 2, group: "Money", blurb: "Track bills, due dates and monthly spending.", keywords: "direct debit payments due subscriptions" },
  { href: "/shopping", label: "Shopping list", short: "Shopping", icon: ShoppingBasket, color: "var(--c-shop)", phase: 2, group: "Food & shopping", blurb: "Supermarket lists you can tick off as you go.", keywords: "groceries supermarket list tesco aldi" },
  { href: "/meals", label: "Meal planner", short: "Meals", icon: ChefHat, color: "var(--c-shop)", phase: 3, group: "Food & shopping", blurb: "Plan the week's meals and send the ingredients to your shopping list.", keywords: "dinner recipes food cooking week" },
  { href: "/home", label: "Household", icon: HomeIcon, color: "var(--c-money)", phase: 3, group: "Home", blurb: "Cleaning rota, maintenance and garden jobs that come back round.", keywords: "cleaning chores jobs rota garden maintenance" },
  { href: "/mail", label: "Email", icon: Mail, color: "var(--c-news)", phase: 3, group: "Home", blurb: "Your Yahoo inbox, rental alerts and important mail at a glance.", keywords: "inbox yahoo messages" },
  { href: "/bins", label: "Bin day", short: "Bins", icon: BinIcon, color: "var(--c-money)", phase: 3, group: "Home", blurb: "Which bins go out this week — and a nudge the night before.", keywords: "rubbish recycling collection" },
  { href: "/birthdays", label: "Birthdays", icon: Cake, color: "var(--c-shop)", phase: 3, group: "Home", blurb: "Never miss one: countdowns, ages, gift ideas and reminders.", keywords: "presents gifts friends family" },
  { href: "/warranties", label: "Warranties & returns", short: "Warranties", icon: ReceiptText, color: "var(--c-tv)", phase: 3, group: "Money", blurb: "Return windows and warranties, with a reminder before they run out.", keywords: "returns receipts refund guarantee" },
  { href: "/parcels", label: "Parcels", icon: Package, color: "var(--c-shop)", phase: 3, group: "Food & shopping", blurb: "Every tracking number in one list — tap to see where it is.", keywords: "delivery tracking royal mail evri amazon courier" },
  { href: "/rent", label: "Homes to rent", short: "Renting", icon: KeyRound, color: "var(--c-travel)", phase: 3, group: "Home", blurb: "Search Rightmove, Zoopla and OpenRent in one tap, instant alerts, and social housing.", keywords: "rightmove zoopla openrent house flat move" },
  { href: "/documents", label: "Documents", icon: FolderLock, color: "var(--c-tv)", phase: 2, group: "Home", blurb: "Private wallet for insurance, warranties, receipts and bookings.", keywords: "insurance files passport wallet" },
  { href: "/wishlist", label: "Wish list", icon: Gift, color: "var(--c-shop)", phase: 2, group: "Money", blurb: "Things you want, with target prices and price drops.", keywords: "wants price drop gifts" },

  { href: "/weather", label: "Weather", icon: CloudSun, color: "var(--c-travel)", phase: 3, group: "Out & about", blurb: "Live forecast for where you are.", keywords: "forecast rain temperature warnings" },
  { href: "/deals", label: "Deals", icon: Tag, color: "var(--c-shop)", phase: 3, group: "Money", blurb: "Verified deals from the retailers you care about.", keywords: "offers discounts sales vouchers" },
  { href: "/packing", label: "Packing lists", short: "Packing", icon: Luggage, color: "var(--c-travel)", phase: 3, group: "Out & about", blurb: "Tell it where and how long — it builds a checklist from the weather there.", keywords: "suitcase trip checklist holiday" },
  { href: "/travel", label: "Travel", icon: Plane, color: "var(--c-travel)", phase: 3, group: "Out & about", blurb: "Destinations map, weather and one-tap flight, hotel and holiday searches.", keywords: "flights holidays hotels abroad" },
  { href: "/ai", label: "AI assistant", short: "AI", icon: SparklesIcon, color: "var(--accent)", phase: 3, group: "Today", blurb: "Talk to it like a mate — it adds things to your calendar, shopping, meals and more, or answers anything.", keywords: "chat ask voice talk assistant helper siri hey siri" },
  { href: "/recap", label: "Monthly recap", short: "Recap", icon: CalendarHeart, color: "var(--c-news)", phase: 6, group: "Today", blurb: "Your month in LifeHub — Villa, habits, walks and plans. Shareable.", keywords: "wrapped month review summary stats" },
  { href: "/map", label: "Map", icon: MapIcon, color: "var(--c-discover)", phase: 3, group: "Out & about", blurb: "One big map: fuel prices, holidays abroad, saved places and sat-nav follow-me.", keywords: "sat nav navigation directions places" },
  { href: "/car", label: "Car", icon: Car, color: "var(--c-travel)", phase: 3, group: "Car", blurb: "Your vehicles, MOT, tax, insurance and running costs.", keywords: "mot tax insurance vehicle service" },
  { href: "/parking", label: "Parking timer", short: "Parking", icon: CircleParking, color: "var(--c-discover)", phase: 3, group: "Car", blurb: "Tap when you park — a countdown, a warning before it runs out, and the way back to the car.", keywords: "timer meter park" },
  { href: "/fuel", label: "Fuel", icon: Fuel, color: "var(--c-discover)", phase: 3, group: "Car", blurb: "Cheapest and nearest UK fuel prices.", keywords: "petrol diesel unleaded prices garage" },
  { href: "/trains", label: "Trains & buses", short: "Trains", icon: TrainFront, color: "var(--c-travel)", phase: 3, group: "Out & about", blurb: "Live departures from Shrewsbury, plus a heads-up if your usual train is late.", keywords: "bus departures rail timetable" },
  { href: "/whatson", label: "What's on", icon: Ticket, color: "var(--c-sport)", phase: 3, group: "Out & about", blurb: "Gigs, comedy, shows and markets in and around Shrewsbury.", keywords: "gigs events concerts comedy tickets" },
  { href: "/explore", label: "Explore", icon: MapPinned, color: "var(--c-discover)", phase: 3, group: "Out & about", blurb: "Restaurants, pubs, days out and events near you.", keywords: "restaurants pubs food eat out days out near me" },

  { href: "/news", label: "News", icon: Newspaper, color: "var(--c-news)", phase: 4, group: "Sport & TV", blurb: "Live headlines from the BBC — top stories, UK, football and sport.", keywords: "bbc headlines" },
  { href: "/sport", label: "Sport", icon: Trophy, color: "var(--c-sport)", phase: 4, group: "Sport & TV", blurb: "Live scores, fixtures, tables and football news.", keywords: "football villa scores fixtures tables premier league" },
  { href: "/scores", label: "Scores & fixtures", short: "Scores", icon: Goal, color: "var(--c-sport)", phase: 4, group: "Sport & TV", blurb: "Results, fixtures, live scores and tables — every English league and Europe's top leagues.", keywords: "results fixtures live scores tables championship league one league two la liga serie a bundesliga ligue 1 champions league" },
  { href: "/tv", label: "TV guide", short: "TV", icon: Tv, color: "var(--c-tv)", phase: 4, group: "Sport & TV", blurb: "What's on now and tonight across UK Freeview channels.", keywords: "guide freeview channels tonight" },

  { href: "/move", label: "Walk & run", short: "Move", icon: Footprints, color: "var(--c-health)", phase: 5, group: "Health", blurb: "Track a walk or run with GPS — route, distance, pace and steps.", keywords: "walk run gps steps exercise" },
  { href: "/habits", label: "Habits", icon: Flame, color: "var(--c-health)", phase: 5, group: "Health", blurb: "Tick off your daily habits and keep the streaks going.", keywords: "streaks routine daily" },
  { href: "/quiz", label: "Daily quiz", short: "Quiz", icon: Brain, color: "var(--c-sport)", phase: 4, group: "Sport & TV", blurb: "Five questions a day — football, Villa and general knowledge. Keep your streak!", keywords: "trivia questions game" },
  { href: "/health", label: "Health", icon: Dumbbell, color: "var(--c-health)", phase: 5, group: "Health", blurb: "Apple Watch activity, food diary and nutrition.", keywords: "apple watch food calories nutrition diary" },

  { href: "/showcase", label: "Show off mode", short: "Show off", icon: Presentation, color: "var(--accent)", phase: 6, group: "App", blurb: "A full-screen tour of LifeHub to show people what it can do.", keywords: "showcase demo tour impress present" },
  { href: "/widget", label: "Home Screen widget", short: "Widget", icon: Smartphone, color: "var(--c-sport)", phase: 6, group: "App", blurb: "Put LifeHub on your iPhone Home Screen and Lock Screen.", keywords: "widget home screen lock screen scriptable iphone" },
  { href: "/settings", label: "Settings", icon: Settings, color: "var(--c-news)", phase: 1, group: "App", blurb: "Theme, dashboard and notification preferences.", keywords: "profile preferences theme notifications pin" },
];

/** The iPhone bottom bar: Home · Apps · (search orb) · AI · Alerts. "#search" opens the search palette. */
export const APPS: Section = { href: "/menu", label: "All apps", short: "Apps", icon: LayoutGrid, color: "var(--accent)", phase: 1, group: "App", blurb: "Every part of LifeHub on one screen." };
export const SEARCH: Section = { href: "#search", label: "Search", short: "Search", icon: Search, color: "var(--accent)", phase: 1, group: "App", blurb: "" };
export const mobileTabs: Section[] = [
  sections[0],
  APPS,
  SEARCH,
  sections.find((s) => s.href === "/ai")!,
  sections.find((s) => s.href === "/alerts")!,
];

export const groups = ["Today", "Money", "Food & shopping", "Home", "Car", "Out & about", "Sport & TV", "Health", "App"] as const;
export type Hub = (typeof groups)[number];

/** Hubs bunch related sections together; each hub page shows tabs for its sections. */
export const hubs: { id: Hub; icon: LucideIcon; color: string; tagline: string }[] = [
  { id: "Today", icon: SparklesIcon, color: "var(--accent)", tagline: "Your day, alerts and the assistant" },
  { id: "Out & about", icon: Compass, color: "var(--c-discover)", tagline: "Weather, maps, trains and trips" },
  { id: "Money", icon: Wallet, color: "var(--c-money)", tagline: "Bills, deals and returns" },
  { id: "Food & shopping", icon: ChefHat, color: "var(--c-shop)", tagline: "Lists, meals and parcels" },
  { id: "Home", icon: HomeIcon, color: "var(--c-travel)", tagline: "Jobs, bins, birthdays and paperwork" },
  { id: "Car", icon: Car, color: "var(--c-discover)", tagline: "MOT, fuel and parking" },
  { id: "Sport & TV", icon: Trophy, color: "var(--c-sport)", tagline: "Villa, scores, quiz and telly" },
  { id: "Health", icon: Dumbbell, color: "var(--c-health)", tagline: "Activity, food and habits" },
];
const HUB_ORDER = ["/", "/calendar", "/alerts", "/ai", "/recap", "/bills", "/deals", "/wishlist", "/warranties", "/shopping", "/meals", "/parcels", "/home", "/bins", "/birthdays", "/documents", "/mail", "/rent", "/car", "/fuel", "/parking", "/weather", "/map", "/explore", "/whatson", "/trains", "/travel", "/packing", "/sport", "/scores", "/quiz", "/tv", "/news", "/health", "/move", "/habits", "/showcase", "/widget", "/settings"];
export const hubSections = (hub: Hub) => sections.filter((s) => s.group === hub).sort((a, b) => HUB_ORDER.indexOf(a.href) - HUB_ORDER.indexOf(b.href));

/** Forgiving search across every page: name, hub, blurb and keywords. Best matches first. */
export function searchSections(query: string): Section[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored: { s: Section; score: number }[] = [];
  for (const s of sections) {
    const name = `${s.label} ${s.short ?? ""}`.toLowerCase();
    const keys = (s.keywords ?? "").toLowerCase();
    const hay = `${name} ${s.group.toLowerCase()} ${keys} ${s.blurb.toLowerCase()}`;
    if (!words.every((w) => hay.includes(w))) continue;
    let score = 0;
    if (name.startsWith(q)) score += 100;
    else if (name.split(/\s+/).some((w) => w.startsWith(words[0]))) score += 60;
    else if (name.includes(q)) score += 40;
    if (keys.split(/\s+/).some((k) => k.startsWith(words[0]))) score += 25;
    scored.push({ s, score });
  }
  return scored.sort((a, b) => b.score - a.score).map((x) => x.s);
}

export function findSection(href: string) {
  return sections.find((s) => s.href === href);
}

export const phaseNames: Record<number, string> = {
  1: "Foundations",
  2: "Personal management",
  3: "Discovery & shopping",
  4: "Sport & entertainment",
  5: "Health & fitness",
  6: "Notifications & polish",
};

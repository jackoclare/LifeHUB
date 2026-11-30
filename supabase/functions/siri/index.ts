// LifeHub for Siri — "Hey Siri, LifeHub" → say anything → Siri reads the answer out.
// Same brain as the `ai` function (copied helpers below), but signed in with Jack's private link token
// (health_tokens, the same token as the Apple Health link) instead of the app's session, and the things
// it adds are saved here on the server. Replies are plain text so the Shortcut can "Speak Text".
//
// Original header of the shared helpers:
// LifeHub AI — free models only, no card needed.
//   Main:   Groq (console.groq.com) free plan — fast open models, doesn't train on your data.  Secret: GROQ_API_KEY
//   Backup: Google Gemini free tier (aistudio.google.com), used only if Groq is busy.        Secret: GEMINI_API_KEY (optional)
//           Note: Google may use free-tier prompts to improve its products.
// Optional overrides: GROQ_CHAT_MODEL, GROQ_VISION_MODEL, GEMINI_MODEL.
// Signed-in users only; a daily cap keeps it inside the free limits.
// Each chat includes a short read-only summary of the person's own LifeHub data (calendar, bills, meals, car, jobs, lists).
import { createClient } from "npm:@supabase/supabase-js@2";

const GROQ_KEY = (Deno.env.get("GROQ_API_KEY") ?? "").trim();
const GEMINI_KEY = (Deno.env.get("GEMINI_API_KEY") ?? "").trim();
const MAX_CHATS = 200;

// Preferred models, best first. If Groq retires one, the first available match from its live model list is used.
const CHAT_PREFS = [Deno.env.get("GROQ_CHAT_MODEL"), "openai/gpt-oss-120b", "moonshotai/kimi-k2", "qwen/qwen3", "llama-3.3-70b"].filter(Boolean) as string[];
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-flash-latest";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, GET, OPTIONS",
};
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function bump(userId: string) {
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const { data } = await admin.from("ai_usage").select("chats,images").eq("user_id", userId).eq("day", day).maybeSingle();
  const used = (data?.chats as number | undefined) ?? 0;
  if (used >= MAX_CHATS) return false;
  await admin.from("ai_usage").upsert({ user_id: userId, day, chats: used + 1, images: data?.images ?? 0 });
  return true;
}

let groqModels: { at: number; ids: string[] } | null = null;
async function pickGroqModel(prefs: string[], refresh = false): Promise<string> {
  if (refresh || !groqModels || Date.now() - groqModels.at > 6 * 3600e3) {
    try {
      const r = await fetch("https://api.groq.com/openai/v1/models", { headers: { authorization: `Bearer ${GROQ_KEY}` } });
      const j = await r.json();
      groqModels = { at: Date.now(), ids: ((j?.data ?? []) as { id: string; active?: boolean }[]).filter((m) => m.active !== false).map((m) => m.id) };
    } catch {
      groqModels = { at: Date.now(), ids: [] };
    }
  }
  for (const p of prefs) {
    const hit = groqModels.ids.find((id) => id === p) ?? groqModels.ids.find((id) => id.startsWith(p));
    if (hit) return hit;
  }
  return prefs[0];
}

// A compact, read-only snapshot of the person's own LifeHub data, so the AI can answer "what have I got on?" etc.
async function lifeContext(userId: string) {
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const now = new Date();
  const today = day(now);
  const in14 = day(new Date(now.getTime() + 14 * 86400e3));
  const weekAgo = day(new Date(now.getTime() - 1 * 86400e3));
  const q = <T>(p: PromiseLike<{ data: T | null }>) => Promise.resolve(p).then((r) => r.data).catch(() => null);
  const [events, bills, meals, cars, jobs, settings, money, goals, shopping, wishes] = await Promise.all([
    q(admin.from("calendar_events").select("title,event_date,event_time,kind").eq("user_id", userId).gte("event_date", today).lte("event_date", in14).order("event_date").limit(25)),
    q(admin.from("bills").select("name,amount,frequency,next_due_date,category").eq("user_id", userId).eq("is_active", true).order("next_due_date").limit(30)),
    q(admin.from("meal_plan").select("day,slot,title").eq("user_id", userId).gte("day", weekAgo).lte("day", in14).order("day").limit(40)),
    q(admin.from("vehicles").select("nickname,make,model,reg,mot_due,tax_due,insurance_due,service_due,mileage").eq("user_id", userId).limit(5)),
    q(admin.from("home_tasks").select("name,area,next_due,every_days").eq("user_id", userId).lte("next_due", in14).order("next_due").limit(15)),
    q(admin.from("user_settings").select("prefs").eq("user_id", userId).maybeSingle()),
    q(admin.from("finance_profile").select("monthly_income,payday").eq("user_id", userId).maybeSingle()),
    q(admin.from("savings_goals").select("name,target,saved,target_date").eq("user_id", userId).limit(10)),
    q(admin.from("shopping_items").select("name,quantity,checked").eq("user_id", userId).eq("checked", false).limit(40)),
    q(admin.from("wishlist_items").select("name,current_price,target_price").eq("user_id", userId).eq("purchased", false).limit(15)),
  ]);
  const lines: string[] = [];
  const list = <T>(label: string, rows: T[] | null | undefined, f: (r: T) => string) => {
    if (rows?.length) lines.push(`${label}:\n${rows.map((r) => `- ${f(r)}`).join("\n")}`);
  };
  type R = Record<string, unknown>;
  list("Calendar (next 14 days)", events as R[], (e) => `${e.event_date}${e.event_time ? " " + String(e.event_time).slice(0, 5) : ""} ${e.title} (${e.kind})`);
  list("Bills", bills as R[], (b) => `${b.name}: £${Number(b.amount).toFixed(2)} ${b.frequency}, next due ${b.next_due_date}${b.category ? `, ${b.category}` : ""}`);
  list("Meal plan", meals as R[], (m) => `${m.day} ${m.slot}: ${m.title}`);
  list("Vehicles", cars as R[], (v) => `${[v.nickname, v.make, v.model, v.reg].filter(Boolean).join(" ")} — MOT ${v.mot_due ?? "?"}, tax ${v.tax_due ?? "?"}, insurance ${v.insurance_due ?? "?"}, service ${v.service_due ?? "?"}`);
  list("Household jobs due", jobs as R[], (j) => `${j.name} (${j.area ?? "home"}) due ${j.next_due}`);
  list("Savings goals", goals as R[], (g) => `${g.name}: £${g.saved ?? 0} of £${g.target}${g.target_date ? ` by ${g.target_date}` : ""}`);
  list("Shopping list (not yet bought)", shopping as R[], (i) => `${i.name}${Number(i.quantity) > 1 ? ` x${i.quantity}` : ""}`);
  list("Wish list", wishes as R[], (w) => `${w.name}${w.current_price ? ` now £${w.current_price}` : ""}${w.target_price ? ` (target £${w.target_price})` : ""}`);
  const m = money as R | null;
  if (m?.monthly_income || m?.payday) lines.push(`Money: income £${m.monthly_income ?? "?"} a month, payday day ${m.payday ?? "?"}`);
  const p = (settings as { prefs?: R } | null)?.prefs;
  if (p) {
    const teams = ((p.teams as { name?: string }[] | undefined) ?? []).map((t) => t.name).filter(Boolean).join(", ");
    lines.push(`Preferences: ${[teams && `teams ${teams}`, p.airport && `home airport ${p.airport}`, p.supermarket && `supermarket ${p.supermarket}`, (p.diet as string[] | undefined)?.length && `diet ${(p.diet as string[]).join(", ")}`].filter(Boolean).join("; ")}`);
  }
  // Next fixtures for favourite teams (TheSportsDB free key)
  const teamIds = ((p?.teams as { id?: string }[] | undefined) ?? []).map((t) => String(t.id)).filter((id) => /^\d{3,9}$/.test(id)).slice(0, 4);
  const fixtures: string[] = [];
  const seen = new Set<string>();
  await Promise.all(
    (teamIds.length ? teamIds : ["133601", "133914"]).map(async (id) => {
      try {
        const r = await fetch(`https://www.thesportsdb.com/api/v1/json/123/eventsnext.php?id=${id}`, { signal: AbortSignal.timeout(4000) });
        for (const e of ((await r.json())?.events ?? []).slice(0, 2) as Record<string, string>[]) {
          if (seen.has(e.idEvent)) continue;
          seen.add(e.idEvent);
          const ts = e.strTimestamp ? new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(e.strTimestamp) ? e.strTimestamp : `${e.strTimestamp}Z`) : null;
          const when = ts ? ts.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" }) : e.dateEvent;
          fixtures.push(`${when}: ${e.strHomeTeam} (home) v ${e.strAwayTeam} (away) — ${e.strLeague}${e.strVenue ? `, at ${e.strVenue}` : ""}`);
        }
      } catch {
        /* feed slow — skip */
      }
    }),
  );
  if (fixtures.length) lines.push(`Upcoming matches for his teams:\n${fixtures.map((f) => `- ${f}`).join("\n")}`);
  // Put the weekday next to every date — the AI is bad at working out weekdays itself
  const withDays = lines.join("\n\n").replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (d) => `${new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })} (${d})`);
  return withDays.slice(0, 7500);
}

async function chatCall(base: string, key: string, model: string, messages: unknown[], opts: { json?: boolean; maxTokens?: number } = {}) {
  const r = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model, messages, max_tokens: opts.maxTokens ?? 1200, temperature: 0.6, ...(opts.json ? { response_format: { type: "json_object" } } : {}) }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, j?.error?.message ?? `AI error ${r.status}`);
  const text = j?.choices?.[0]?.message?.content ?? "";
  return String(text).replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}

const ACTIONS_GUIDE = (iso: string) => `ADDING THINGS: when Jack asks you to add, put, book in, schedule, plan, remember or remind him about something, do it. At the very END of your reply add one line:
<actions>[ ...JSON objects... ]</actions>
Allowed objects (use only these):
{"type":"calendar","title":"Dentist","date":"YYYY-MM-DD","time":"HH:MM" or null,"kind":"personal"|"reminder"|"travel"}   — appointments, plans, events; "remind me to…" = kind "reminder" (default time 09:00 if he gives none for a reminder)
{"type":"shopping","items":[{"name":"Milk","quantity":1}]}   — anything to buy at the shops / groceries
{"type":"wishlist","name":"PS5 Pro","target_price":number or null}   — things he wants to buy one day / gift ideas
{"type":"meal","day":"YYYY-MM-DD","slot":"breakfast"|"lunch"|"dinner","title":"Spag bol","ingredients":["mince","spaghetti"]}   — meals for a day
{"type":"homejob","name":"Clean the oven","next_due":"YYYY-MM-DD" or null,"every_days":number or null}   — chores around the house
{"type":"birthday","name":"Mum","date":"MM-DD","year":number or null}   — someone's birthday
{"type":"parcel","number":"tracking number exactly as said, no spaces","label":"what it is"}   — track a parcel
{"type":"warranty","item":"Air fryer","shop":"Argos" or null,"return_days":30 or null,"warranty_years":1 or null}   — something he bought, to remember returns/warranty
{"type":"habit","name":"Gym"}   — he did a habit today ("I went to the gym", "done my 10k steps")
{"type":"parking","minutes":120 or null}   — he's just parked (null = no time limit)
{"type":"packing","place":"Málaga","start":"YYYY-MM-DD" or null,"days":4}   — he's going away and wants a packing list
{"type":"activity","kind":"walk"|"run"}   — he's starting a walk or run now (opens the tracker)
Today is ${iso}. Coming days: ${nextDays(iso)}. Work out real dates from that list ("Tuesday" = the next Tuesday, "tomorrow", "next Friday"). Split one sentence into several objects if he mentions several things, each in the right place. Capitalise names nicely. In the visible reply just confirm in a few friendly words what you've added (no JSON, no dates in YYYY-MM-DD). Never add actions for questions, and never invent things he didn't ask for.`;

const nextDays = (from: string) =>
  Array.from({ length: 14 }, (_, i) => {
    const d = new Date(`${from}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    return `${d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" })} ${d.toISOString().slice(0, 10)}`;
  }).join(", ");
const iso = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const hm = (v: unknown) => (typeof v === "string" && /^\d{1,2}:\d{2}$/.test(v) ? v.padStart(5, "0") : null);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function splitActions(raw: string): { text: string; actions: Record<string, unknown>[] } {
  const m = raw.match(/<actions>([\s\S]*?)<\/actions>/i);
  if (!m) return { text: raw, actions: [] };
  const text = raw.replace(m[0], "").trim();
  let list: unknown = [];
  try {
    const inner = m[1].trim().replace(/^```(?:json)?|```$/g, "");
    list = JSON.parse(inner);
  } catch {
    return { text, actions: [] };
  }
  const out: Record<string, unknown>[] = [];
  for (const a of (Array.isArray(list) ? list : [list]).slice(0, 12) as Record<string, unknown>[]) {
    if (!a || typeof a !== "object") continue;
    if (a.type === "calendar" && str(a.title, 200) && iso(a.date)) out.push({ type: "calendar", title: str(a.title, 200), date: iso(a.date), time: hm(a.time), kind: ["personal", "reminder", "travel"].includes(String(a.kind)) ? a.kind : "personal" });
    else if (a.type === "shopping" && Array.isArray(a.items)) {
      const items = (a.items as Record<string, unknown>[]).map((i) => ({ name: str(i?.name, 120), quantity: Math.min(99, Math.max(1, Math.round(Number(i?.quantity) || 1))) })).filter((i) => i.name).slice(0, 30);
      if (items.length) out.push({ type: "shopping", items });
    } else if (a.type === "wishlist" && str(a.name, 120)) out.push({ type: "wishlist", name: str(a.name, 120), target_price: Number(a.target_price) > 0 ? Math.round(Number(a.target_price) * 100) / 100 : null });
    else if (a.type === "meal" && iso(a.day) && ["breakfast", "lunch", "dinner"].includes(String(a.slot)) && str(a.title, 120))
      out.push({ type: "meal", day: iso(a.day), slot: a.slot, title: str(a.title, 120), ingredients: (Array.isArray(a.ingredients) ? a.ingredients : []).map((x) => str(x, 50)).filter(Boolean).slice(0, 15) });
    else if (a.type === "birthday" && str(a.name, 80) && /^\d{2}-\d{2}$/.test(String(a.date))) out.push({ type: "birthday", name: str(a.name, 80), date: a.date, year: Number(a.year) > 1900 && Number(a.year) < 2100 ? Math.round(Number(a.year)) : null });
    else if (a.type === "parcel" && /^[A-Z0-9]{6,40}$/i.test(String(a.number ?? "").replace(/[\s-]/g, ""))) out.push({ type: "parcel", number: String(a.number).replace(/[\s-]/g, "").toUpperCase(), label: str(a.label, 60) || "Parcel" });
    else if (a.type === "warranty" && str(a.item, 120)) out.push({ type: "warranty", item: str(a.item, 120), shop: str(a.shop, 60) || null, return_days: Number(a.return_days) > 0 ? Math.min(730, Math.round(Number(a.return_days))) : null, warranty_years: Number(a.warranty_years) > 0 ? Math.min(25, Math.round(Number(a.warranty_years))) : null });
    else if (a.type === "habit" && str(a.name, 60)) out.push({ type: "habit", name: str(a.name, 60) });
    else if (a.type === "parking") out.push({ type: "parking", minutes: Number(a.minutes) > 0 ? Math.min(1440, Math.round(Number(a.minutes))) : null });
    else if (a.type === "packing" && str(a.place, 80)) out.push({ type: "packing", place: str(a.place, 80), start: iso(a.start), days: Math.min(30, Math.max(1, Math.round(Number(a.days) || 3))) });
    else if (a.type === "activity" && ["walk", "run"].includes(String(a.kind))) out.push({ type: "activity", kind: a.kind });
    else if (a.type === "homejob" && str(a.name, 120)) out.push({ type: "homejob", name: str(a.name, 120), next_due: iso(a.next_due), every_days: Number(a.every_days) > 0 ? Math.min(3650, Math.round(Number(a.every_days))) : null });
  }
  return { text, actions: out };
}


const text = (b: string, status = 200) => new Response(b, { status, headers: { ...cors, "content-type": "text/plain; charset=utf-8" } });
const ukDay = (d = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Europe/London" });

type Prefs = Record<string, unknown> & { birthdays?: unknown[]; habits?: { id: string; name: string; emoji: string; done: string[] }[]; parcels?: unknown[]; warranties?: unknown[] };

async function readPrefs(userId: string): Promise<Prefs> {
  const { data } = await admin.from("user_settings").select("prefs").eq("user_id", userId).maybeSingle();
  return ((data?.prefs ?? {}) as Prefs) || {};
}
async function writePrefs(userId: string, p: Prefs) {
  const { error } = await admin.from("user_settings").upsert({ user_id: userId, prefs: p, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/** Save what the AI decided to add — the server-side twin of src/lib/aiActions.ts runActions. */
async function save(userId: string, actions: Record<string, unknown>[]): Promise<string[]> {
  const notes: string[] = [];
  for (const a of actions) {
    try {
      if (a.type === "calendar") {
        const { error } = await admin.from("calendar_events").insert({ user_id: userId, title: a.title, event_date: a.date, event_time: a.time ?? null, kind: a.kind ?? "personal" });
        if (error) throw error;
      } else if (a.type === "shopping") {
        let { data: lists } = await admin.from("shopping_lists").select("id").eq("user_id", userId).order("created_at").limit(1);
        if (!lists?.length) lists = (await admin.from("shopping_lists").insert({ user_id: userId, name: "Weekly shop" }).select("id")).data ?? [];
        const listId = lists?.[0]?.id;
        if (!listId) throw new Error("no list");
        const items = a.items as { name: string; quantity: number }[];
        const { error } = await admin.from("shopping_items").insert(items.map((i) => ({ user_id: userId, list_id: listId, name: i.name, quantity: i.quantity ?? 1 })));
        if (error) throw error;
      } else if (a.type === "wishlist") {
        const { error } = await admin.from("wishlist_items").insert({ user_id: userId, name: a.name, priority: 2, target_price: a.target_price ?? null });
        if (error) throw error;
      } else if (a.type === "meal") {
        const { error } = await admin.from("meal_plan").insert({ user_id: userId, day: a.day, slot: a.slot, title: a.title, ingredients: a.ingredients ?? [] });
        if (error) throw error;
      } else if (a.type === "homejob") {
        const { error } = await admin.from("home_tasks").insert({ user_id: userId, name: a.name, next_due: a.next_due ?? null, every_days: a.every_days ?? null });
        if (error) throw error;
      } else if (a.type === "birthday") {
        const p = await readPrefs(userId);
        await writePrefs(userId, { ...p, birthdays: [...(p.birthdays ?? []), { id: crypto.randomUUID(), name: a.name, date: a.date, year: a.year ?? null }] });
      } else if (a.type === "parcel") {
        const p = await readPrefs(userId);
        await writePrefs(userId, { ...p, parcels: [{ id: crypto.randomUUID(), number: a.number, courier: "other", label: a.label ?? "Parcel", added: new Date().toISOString() }, ...(p.parcels ?? [])] });
      } else if (a.type === "warranty") {
        const p = await readPrefs(userId);
        const bought = ukDay();
        const returnBy = a.return_days ? ukDay(new Date(Date.now() + Number(a.return_days) * 86400e3)) : null;
        const warrantyUntil = a.warranty_years ? `${Number(bought.slice(0, 4)) + Number(a.warranty_years)}${bought.slice(4)}` : null;
        await writePrefs(userId, { ...p, warranties: [...(p.warranties ?? []), { id: crypto.randomUUID(), item: a.item, shop: a.shop ?? undefined, bought, returnBy, warrantyUntil }] });
      } else if (a.type === "habit") {
        const p = await readPrefs(userId);
        const today = ukDay();
        const name = String(a.name).toLowerCase();
        const habits = p.habits ?? [];
        const found = habits.find((h) => h.name.toLowerCase().includes(name) || name.includes(h.name.toLowerCase()));
        const next = found ? habits.map((h) => (h.id === found.id && !h.done.includes(today) ? { ...h, done: [today, ...h.done] } : h)) : [...habits, { id: crypto.randomUUID(), name: String(a.name), emoji: "✅", done: [today] }];
        await writePrefs(userId, { ...p, habits: next });
      } else if (a.type === "parking") {
        const p = await readPrefs(userId);
        const started = new Date();
        await writePrefs(userId, { ...p, parking: { started: started.toISOString(), expires: a.minutes ? new Date(started.getTime() + Number(a.minutes) * 60e3).toISOString() : null } });
      } else if (a.type === "packing") {
        notes.push(`Open LifeHub to build your ${a.place} packing list.`);
      } else if (a.type === "activity") {
        notes.push(`Open LifeHub and tap Walk and run to start tracking.`);
      }
    } catch (e) {
      console.error("siri save", a.type, e);
      notes.push(`I couldn't save the ${a.type === "calendar" ? "calendar entry" : a.type} — try it in the app.`);
    }
  }
  return notes;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(token)) return text("Your LifeHub Siri link is missing its code. Copy it again from LifeHub, AI page.", 401);
  const { data: t } = await admin.from("health_tokens").select("user_id").eq("token", token).maybeSingle();
  if (!t) return text("That LifeHub link isn't valid any more. Copy it again from the AI page in LifeHub.", 401);
  const userId = t.user_id as string;
  if (req.method === "GET") return text("LifeHub is connected. Say something after Hey Siri, LifeHub.");
  if (!(GROQ_KEY.length > 20 || GEMINI_KEY.length > 20)) return text("The LifeHub AI isn't switched on.", 503);

  let said = "";
  try {
    const raw = await req.text();
    if (raw.trim().startsWith("{")) {
      const j = JSON.parse(raw);
      said = String(j.text ?? j.message ?? j.q ?? "");
    } else said = new URLSearchParams(raw).get("text") ?? raw;
  } catch {
    /* fall through */
  }
  said = said.trim().slice(0, 1000);
  if (!said) return text("I didn't catch that. Try again.");
  if (!(await bump(userId))) return text("You've used today's AI limit. Try again tomorrow.");

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const isoToday = ukDay();
  const context = await lifeContext(userId).catch(() => "");
  const now = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
  const messages = [
    {
      role: "system",
      content: `You are Jack's personal assistant, LifeHub, answering through Siri — your reply will be READ OUT LOUD. Jack lives near Shrewsbury, Shropshire (UK) and supports Aston Villa. Today is ${today}, time ${now}.
Speak naturally in 1–3 short sentences. No lists, no bullet points, no emojis, no markdown, no URLs. Say dates like "Wednesday the 2nd" and times like "quarter past eight". UK spelling, prices in pounds. You can't browse the web, so if a fact may have changed recently, say you're not certain.
${ACTIONS_GUIDE(isoToday)}

Jack's own LifeHub data (read-only). Use it for questions about his plans, bills, meals, car, jobs, shopping, goals or matches; never invent entries.

${context || "(no LifeHub data yet)"}`,
    },
    { role: "user", content: said },
  ];

  const clean = (s: string) =>
    s
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^\s*[-*•]\s+/gm, "")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .replace(/\s+\n/g, "\n")
      .trim();

  const reply = async (base: string, key: string, model: string) => {
    const { text: t, actions } = splitActions(await chatCall(base, key, model, messages, { maxTokens: 600 }));
    const notes = actions.length ? await save(userId, actions) : [];
    return text([clean(t) || (actions.length ? "Done." : "Sorry, I didn't get that."), ...notes].join(" "));
  };

  const errors: string[] = [];
  if (GROQ_KEY) {
    for (const refresh of [false, true]) {
      try {
        return await reply("https://api.groq.com/openai/v1", GROQ_KEY, await pickGroqModel(CHAT_PREFS, refresh));
      } catch (e) {
        const err = e as ApiError;
        errors.push(err.message);
        if (!(err.status === 404 || /model/i.test(err.message)) || refresh) break;
      }
    }
  }
  if (GEMINI_KEY) {
    try {
      return await reply("https://generativelanguage.googleapis.com/v1beta/openai", GEMINI_KEY, GEMINI_MODEL);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  console.error("siri ai", errors);
  return text(errors.some((m) => /rate|limit|busy|quota|429/i.test(m)) ? "The AI is busy right now. Give it a minute and try again." : "Sorry, I couldn't answer that just now.");
});

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Diagnostic: which UK fuel price feeds can this server reach, how fresh are they and how many garages?
 * GET /api/fuel-probe            → Fuel Finder reachability (no credentials sent)
 * GET /api/fuel-probe?feeds=1    → every known retailer feed (CMA open-data scheme), with two User-Agents
 */
const FEEDS: Record<string, string> = {
  Asda: "https://storelocator.asda.com/fuel_prices_data.json",
  "Esso / Tesco Alliance": "https://fuelprices.esso.co.uk/latestdata.json",
  Tesco: "https://www.tesco.com/fuel_prices/fuel_prices_data.json",
  JET: "https://jetlocal.co.uk/fuel_prices_data.json",
  Morrisons: "https://www.morrisons.com/fuel-prices/fuel.json",
  Moto: "https://moto-way.com/fuel-price/fuel_prices.json",
  Rontec: "https://www.rontec-servicestations.co.uk/fuel-prices/data/fuel_prices_data.json",
  SGN: "https://www.sgnretail.uk/files/data/SGN_daily_fuel_prices.json",
  "Motor Fuel Group": "https://fuel.motorfuelgroup.com/fuel_prices_data.json",
  bp: "https://www.bp.com/en_gb/united-kingdom/home/fuelprices/fuel_prices_data.json",
  "Sainsbury's": "https://api.sainsburys.co.uk/v1/exports/latest/fuel_prices_data.json",
  Applegreen: "https://applegreenstores.com/fuel-prices/data.json",
  Ascona: "https://fuelprices.asconagroup.co.uk/newfuel.json",
  Karan: "https://api2.krlmedia.com/integration/live_price/krl",
  Shell: "https://www.shell.co.uk/fuel-prices-data.html",
};
const BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function probe(url: string, ua: string) {
  try {
    const r = await fetch(url, { headers: { accept: "application/json,text/html;q=0.8", "user-agent": ua }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    const text = await r.text();
    let stations: number | null = null;
    let updated: string | null = null;
    try {
      const j = JSON.parse(text);
      stations = Array.isArray(j?.stations) ? j.stations.length : null;
      updated = j?.last_updated ?? null;
    } catch {
      /* not JSON */
    }
    const jsonLinks = stations == null ? [...new Set(text.match(/https?:\/\/[^"'\s<>]+\.json/g) ?? [])].slice(0, 5) : [];
    return { status: r.status, stations, updated, bytes: text.length, jsonLinks };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("feeds") !== null) {
    const out: Record<string, unknown> = {};
    await Promise.all(
      Object.entries(FEEDS).map(async ([name, url]) => {
        const plain = await probe(url, "MyLifeHub/1.0 (personal fuel price viewer)");
        out[name] = "status" in plain && plain.status === 200 && plain.stations ? { ...plain, ua: "app" } : { app: plain, browser: { ...(await probe(url, BROWSER)) } };
      }),
    );
    return NextResponse.json(out);
  }
  try {
    const r = await fetch("https://www.fuel-finder.service.gov.uk/api/v1/pfs?batch-number=1", { headers: { accept: "application/json" }, cache: "no-store" });
    const body = (await r.text()).slice(0, 160);
    return NextResponse.json({ status: r.status, cache: r.headers.get("x-cache"), body, region: process.env.VERCEL_REGION ?? null });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) });
  }
}

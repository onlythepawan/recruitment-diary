import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.resolve("data");
const LIVE_RECORDS_FILE = path.join(DATA_DIR, "live-records.json");
const PORTALS_CONFIG_FILE = path.join(DATA_DIR, "portals.json");
const HEARTBEAT_FILE = path.join(DATA_DIR, "heartbeat.json");

const DEFAULT_PORTALS = [
  { name: "MADE EASY", url: "https://www.madeeasy.in/latest-govt-engineering-jobs", stream: "ENGG" },
  { name: "TESTBOOK", url: "https://testbook.com/news/sarkari-job-alerts/", stream: "NON-TECH" },
  { name: "ADDA247", url: "https://www.adda247.com/jobs/latest-post/", stream: "NON-TECH" },
  { name: "SARKARI NETWORK", url: "https://sarkarinetwork.com/todays-updates/", stream: "NON-TECH" },
  { name: "SARKARI RESULT", url: "https://www.sarkariresult.com/", stream: "NON-TECH" }
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(PORTALS_CONFIG_FILE)) {
    fs.writeFileSync(PORTALS_CONFIG_FILE, JSON.stringify({ portals: DEFAULT_PORTALS }, null, 2));
  }
  if (!fs.existsSync(LIVE_RECORDS_FILE)) {
    fs.writeFileSync(LIVE_RECORDS_FILE, JSON.stringify({ updatedAt: null, hash: "", records: [] }, null, 2));
  }
  if (!fs.existsSync(HEARTBEAT_FILE)) {
    fs.writeFileSync(HEARTBEAT_FILE, JSON.stringify({ lastHeartbeat: new Date().toISOString(), runCount: 0 }, null, 2));
  }
}

function getCurrentMonthCode() {
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const now = new Date();
  return `${months[now.getMonth()]}${String(now.getFullYear()).slice(-2)}`;
}

function extractLinksFromHtml(html, portal) {
  const discovered = [];
  const anchorRegex = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const keywords = /(recruitment|vacancy|exam|admit card|result|gate|ssc|rrb|ibps|drdo|isro|bhel|bel|nic|assistant|engineer|officer|apprentice|admission)/i;
  let match;

  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = match[1].trim();
    const cleanTitle = match[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (!cleanTitle || cleanTitle.length < 18 || cleanTitle.length > 130) continue;
    if (!keywords.test(cleanTitle)) continue;
    if (/^(javascript:|mailto:|#)/i.test(rawHref)) continue;

    let fullUrl = rawHref;
    try {
      fullUrl = new URL(rawHref, portal.url).toString();
    } catch {
      continue;
    }

    const idHash = crypto.createHash("sha1").update(fullUrl).digest("hex").slice(0, 10);
    const isEngg = /(b\.?tech|computer|cse|it\b|engineer|gate|scientist|technical|diploma)/i.test(cleanTitle);
    const isAdmission = /(admission|entrance|cmat|gate|net\b|b\.?ed|m\.?tech|pg)/i.test(cleanTitle);
    const videoSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${cleanTitle} notification form fill up`)}`;

    discovered.push({
      id: `auto-${idHash}`,
      title: cleanTitle,
      month: getCurrentMonthCode(),
      category: isAdmission ? "ADMISSION" : "JOB",
      stream: isEngg ? "ENGG" : (portal.stream || "NON-TECH"),
      start: "Live Update",
      deadline: "SOON",
      deadlineTime: "SOON",
      exam: "SOON",
      resultDate: "SOON",
      fees: "Check Portal",
      vacancy: "-",
      selection: "VIA CBT",
      status: "Pending",
      portal: portal.name.toUpperCase(),
      videoUrl: videoSearchUrl,
      detailsUrl: fullUrl,
      applyUrl: fullUrl,
      remarks: `Auto-synced from ${portal.name} (${new Date().toLocaleDateString("en-IN")})`
    });

    if (discovered.length >= 12) break;
  }
  return discovered;
}

async function fetchPortalSafely(portal) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(portal.url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml"
      }
    });
    if (!response.ok) {
      console.warn(`[SKIP] ${portal.name} returned HTTP ${response.status}`);
      return [];
    }
    const html = await response.text();
    return extractLinksFromHtml(html, portal);
  } catch (err) {
    console.warn(`[SAFE-ERROR] ${portal.name}: ${err.message}`);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  try {
    ensureDataFiles();

    let portalConfig = { portals: DEFAULT_PORTALS };
    try {
      portalConfig = JSON.parse(fs.readFileSync(PORTALS_CONFIG_FILE, "utf8"));
    } catch {
      console.warn("[WARN] Invalid portals.json, falling back to DEFAULT_PORTALS.");
    }

    const portals = Array.isArray(portalConfig.portals) && portalConfig.portals.length > 0
      ? portalConfig.portals
      : DEFAULT_PORTALS;

    let existingPayload = { updatedAt: null, hash: "", records: [] };
    try {
      existingPayload = JSON.parse(fs.readFileSync(LIVE_RECORDS_FILE, "utf8"));
    } catch {
      console.warn("[WARN] Invalid live-records.json, starting fresh structure.");
    }

    const existingMap = new Map((existingPayload.records || []).map((r) => [r.id, r]));

    for (const portal of portals) {
      console.log(`Checking ${portal.name}...`);
      const items = await fetchPortalSafely(portal);
      for (const item of items) {
        if (!existingMap.has(item.id)) {
          existingMap.set(item.id, item);
        }
      }
      await sleep(2500);
    }

    const mergedRecords = Array.from(existingMap.values()).slice(0, 150);
    const contentHash = crypto
      .createHash("sha256")
      .update(JSON.stringify(mergedRecords.map((r) => ({ id: r.id, title: r.title, exam: r.exam, resultDate: r.resultDate }))))
      .digest("hex");

    if (contentHash !== existingPayload.hash) {
      const updatedPayload = {
        updatedAt: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST",
        hash: contentHash,
        records: mergedRecords
      };
      fs.writeFileSync(LIVE_RECORDS_FILE, JSON.stringify(updatedPayload, null, 2));
      console.log("New recruitment updates saved to data/live-records.json");
    } else {
      console.log("No new changes detected — zero-waste skip.");
    }

    let heartbeat = { lastHeartbeat: null, runCount: 0 };
    try {
      heartbeat = JSON.parse(fs.readFileSync(HEARTBEAT_FILE, "utf8"));
    } catch {
      heartbeat = { lastHeartbeat: null, runCount: 0 };
    }

    const lastTime = heartbeat.lastHeartbeat ? new Date(heartbeat.lastHeartbeat).getTime() : 0;
    const daysSinceLastHeartbeat = (Date.now() - lastTime) / (1000 * 60 * 60 * 24);

    if (daysSinceLastHeartbeat >= 20) {
      fs.writeFileSync(
        HEARTBEAT_FILE,
        JSON.stringify(
          {
            lastHeartbeat: new Date().toISOString(),
            istTime: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
            runCount: (heartbeat.runCount || 0) + 1,
            status: "ACTIVE_CRON_KEEPALIVE"
          },
          null,
          2
        )
      );
      console.log("20-day keep-alive heartbeat timestamp updated.");
    }
  } catch (fatalErr) {
    console.error("[FATAL-SYNC-ERROR]", fatalErr);
    process.exitCode = 1;
  }
}

main();

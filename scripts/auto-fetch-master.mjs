import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import {
  PORTAL_ENDPOINTS,
  fetchSinglePortal,
  verifySingleUrlOnServer,
  isLandingOrCategoryUrl,
  isAuthenticRecruitmentTitle
} from "../api/fetch-portals.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const MASTER_DATA_PATH = path.join(ROOT_DIR, "master-data.js");

const DRY_RUN = process.argv.includes("--dry-run");
const MAX_DEEP_VERIFICATIONS_PER_RUN = 24;
const REQUIRED_RECORD_FIELDS = ["id", "title", "month", "category", "stream", "portal", "detailsUrl"];

function getIstNowParts() {
  const istMs = Date.now() + 330 * 60 * 1000;
  const d = new Date(istMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hh: d.getUTCHours(),
    mm: d.getUTCMinutes()
  };
}

function formatPortalPublishedIst(rawIso = "") {
  if (!rawIso) return "";
  const ts = Date.parse(rawIso);
  if (!ts || Number.isNaN(ts)) return "";
  return new Date(ts).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function getCurrentMonthCodeIst() {
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const { year, month } = getIstNowParts();
  return `${months[month - 1]}${String(year).slice(-2)}`;
}

function getTodayDDMMYYYYIst() {
  const { year, month, day } = getIstNowParts();
  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
}

function getFormattedIstDateAndTime() {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const { month, day, hh, mm } = getIstNowParts();
  const dateStr = `${String(day).padStart(2, "0")} ${months[month - 1]}`;
  const ampm = hh >= 12 ? "PM" : "AM";
  const hr12 = String(hh % 12 || 12).padStart(2, "0");
  const timeStr = `${hr12}:${String(mm).padStart(2, "0")} ${ampm}`;
  return { dateStr, timeStr };
}

function parseDmyToEpochEndOfDayIst(dmy) {
  const m = String(dmy || "").trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dd = Number(m[1]);
  const mm = Number(m[2]);
  const yyyy = Number(m[3]);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null;
  // 23:59:59 IST converted to UTC ms
  return Date.UTC(yyyy, mm - 1, dd, 23, 59, 59, 999) - 330 * 60 * 1000;
}

function isPastDmyIst(dmy) {
  const endMs = parseDmyToEpochEndOfDayIst(dmy);
  if (endMs === null) return false;
  return Date.now() > endMs;
}

function createStableId(url) {
  let h = 2166136261;
  const s = String(url || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `live-${(h >>> 0).toString(36)}`;
}

function getFingerprint(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/\b(202[0-9]|recruitment|vacancy|vacancies|notification|online|form|apply|admit\s*card|result|answer\s*key|syllabus|scorecard|cut\s*off|out|declared|released|check|download|post|posts|various)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 6)
    .join(" ");
}

function normalizeHeadlineTitle(raw = "") {
  return String(raw || "")
    .replace(/\s+/g, " ")
    .replace(/\s*[-|–]\s*(Check|Download|Apply\s*Online|Out\s*Now|Live\s*Now|Here).*$/i, "")
    .trim();
}

function detectMilestoneType(title = "") {
  const t = String(title || "").toLowerCase();
  if (/\b(admit\s*card|hall\s*ticket|call\s*letter|exam\s*city)\b/i.test(t)) return "ADMIT_CARD";
  if (/\b(answer\s*key|response\s*sheet)\b/i.test(t)) return "ANSWER_KEY";
  if (/\b(result|score\s*card|scorecard|merit\s*list|cut\s*off|cutoff|final\s*selection)\b/i.test(t)) return "RESULT";
  return "";
}

function isEligibleForDiary(rec) {
  const text = `${rec.title || ""} ${rec.remarks || ""} ${rec.eligibility || ""}`.toLowerCase();
  const hasCsIt = /\b(b\.?tech|b\.?e\.?|computer\s*science|cse|cs\s*\/\s*it|cs\/it|information\s*technology|it\s*officer|programmer|data\s*scien|software|artificial\s*intelligence|machine\s*learning|\bai\b|\bda\b|gate\s*(?:cs|da)|csa)\b/i.test(text);
  const hasMca = /\b(mca|master\s*of\s*computer\s*applications)\b/i.test(text);
  if (hasMca && !hasCsIt) return false;

  const isGeneralOrNonTech = /\b(10th|12th|10\+2|matric|intermediate|higher\s*secondary|senior\s*secondary|date\s*sheet|datesheet|time\s*table|timetable|board\s*exam|cbse|icse|bseb|up\s*board|mp\s*board|rbse|hbse|constable|group\s*d|chsl|b\.?ed|tet\b|uptet|ctet|stet|ncet|itep|cmat|civil\s*judge|pcs\s*j|any\s*bachelor|graduate|clerk|assistant)\b/i.test(text);
  const isEnggText = /\b(b\.?tech|b\.?e\.?|m\.?tech|m\.?e\.?|engineer|engineering|scientist|gate|polytechnic|apprentice|technical)\b/i.test(text);
  const hasOtherBranch = /\b(electrical|mechanical|civil|electronics|ece|eee|instrumentation|chemical|metallurgy|mining|automobile|aeronautical|biotech|textile|production|industrial\s*eng)\b/i.test(text);

  if (isGeneralOrNonTech && !isEnggText && !hasOtherBranch) return true;
  if (hasOtherBranch && !hasCsIt) return false;
  if (isEnggText && !hasCsIt) return false;
  return true;
}

function inferCategoryAndStream(title = "", excerpt = "") {
  const hay = `${title} ${excerpt}`.toLowerCase();
  const isAdmission = /\b(admission|counselling|counseling|m\.?tech|ph\.?d|entrance|gate\s*202\d|iit|nit|iiit|bitsat|jee|cuet|cet|viteee|comedk)\b/i.test(hay) &&
    !/\b(recruitment|vacancy|vacancies|post|posts|officer|engineer|apprentice|clerk)\b/i.test(hay);
  const isTech = /\b(b\.?tech|b\.?e\.?|computer\s*science|cse|cs\/it|data\s*scien|artificial\s*intelligence|machine\s*learning|software|programmer|it\s*officer|gate\s*(?:cs|da)|isro|drdo|bel|barc|nic|nielit|c-?dac|engineer)\b/i.test(hay);

  return {
    category: isAdmission ? "ADMISSION" : "JOB",
    stream: isTech ? "ENGG_CS" : "NON-TECH"
  };
}

function isOfficialDomainUrl(url = "") {
  return /(\.(gov\.in|nic\.in|ac\.in|org\.in|res\.in|edu\.in|co\.in|net\.in)|(\/\/|\.)(grid-india\.in|nielit\.in))(\/|$)/i.test(String(url || ""));
}

function isPlaceholder(val = "") {
  const s = String(val || "").trim();
  return !s || s === "-" || /^(tba|soon|n\/a|na|to be announced)$/i.test(s);
}

function loadMasterDataset(filePath) {
  const src = fs.readFileSync(filePath, "utf8");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  if (!Array.isArray(ctx.MASTER_RECORDS) || ctx.MASTER_RECORDS.length < 50) {
    throw new Error(`Invalid baseline MASTER_RECORDS (count=${Array.isArray(ctx.MASTER_RECORDS) ? ctx.MASTER_RECORDS.length : "not-array"})`);
  }
  const directLinks =
    ctx.DIRECT_RECORD_VERIFIED_LINKS && typeof ctx.DIRECT_RECORD_VERIFIED_LINKS === "object"
      ? ctx.DIRECT_RECORD_VERIFIED_LINKS
      : {};
  const syncHistory = Array.isArray(ctx.PORTAL_SYNC_HISTORY) ? ctx.PORTAL_SYNC_HISTORY : [];
  return { records: ctx.MASTER_RECORDS, directLinks, syncHistory };
}

function validateAndSerializeMasterDataset(records, directLinks, syncHistory, minCount) {
  if (!Array.isArray(records) || records.length < minCount) {
    throw new Error(`Integrity failure: record count dropped from ${minCount} to ${Array.isArray(records) ? records.length : 0}`);
  }
  const seenIds = new Set();
  for (const rec of records) {
    for (const field of REQUIRED_RECORD_FIELDS) {
      if (!rec || typeof rec[field] !== "string" || !rec[field].trim()) {
        throw new Error(`Invalid record missing field "${field}": ${JSON.stringify(rec && rec.id)}`);
      }
    }
    if (seenIds.has(rec.id)) {
      throw new Error(`Duplicate record id detected: ${rec.id}`);
    }
    seenIds.add(rec.id);
  }

  const fmt = (val) => JSON.stringify(val, null, 2).replace(/^/gm, "          ").trimStart();
  const safeSyncHistory = Array.isArray(syncHistory) ? syncHistory.slice(0, 36) : [];
  const body = [
    "/* Static Verified Dataset for Recruitment Diary */",
    `var MASTER_RECORDS = ${fmt(records)};`,
    `var DIRECT_RECORD_VERIFIED_LINKS = ${fmt(directLinks || {})};`,
    `var PORTAL_SYNC_HISTORY = ${fmt(safeSyncHistory)};`
  ].join("\n") + "\n";

  // Verify generated JS executes cleanly in fresh vm sandbox
  const verifyCtx = {};
  vm.createContext(verifyCtx);
  vm.runInContext(body, verifyCtx);
  if (
    !Array.isArray(verifyCtx.MASTER_RECORDS) ||
    verifyCtx.MASTER_RECORDS.length !== records.length ||
    !verifyCtx.DIRECT_RECORD_VERIFIED_LINKS ||
    !Array.isArray(verifyCtx.PORTAL_SYNC_HISTORY)
  ) {
    throw new Error("Serialized master-data.js failed VM verification");
  }
  return body;
}

function enrichExistingRecord(existing, verified, post) {
  let changed = false;

  if (verified.startDate && isPlaceholder(existing.start)) {
    existing.start = verified.startDate;
    changed = true;
  }

  // Strictly enforce: starting date must NEVER be saved as application deadline
  if (verified.deadline && verified.deadline !== existing.start && verified.deadline !== verified.startDate) {
    if (isPlaceholder(existing.deadline)) {
      existing.deadline = verified.deadline;
      existing.deadlineTime = existing.deadlineTime && !isPlaceholder(existing.deadlineTime) ? existing.deadlineTime : "11:59 PM";
      changed = true;
    }
  }

  if (verified.examDate && isPlaceholder(existing.exam)) {
    existing.exam = verified.examDate;
    changed = true;
  }
  if (verified.resultDate && isPlaceholder(existing.resultDate)) {
    existing.resultDate = verified.resultDate;
    changed = true;
  }
  if (verified.fees && isPlaceholder(existing.fees)) {
    existing.fees = verified.fees;
    changed = true;
  }
  if (verified.vacancy && isPlaceholder(existing.vacancy)) {
    existing.vacancy = verified.vacancy;
    changed = true;
  }

  const candidateApply = verified.officialUrl || post.officialUrl || "";
  if (candidateApply && isOfficialDomainUrl(candidateApply) && !isOfficialDomainUrl(existing.applyUrl)) {
    existing.applyUrl = candidateApply;
    changed = true;
  }

  const milestone = detectMilestoneType(post.title);
  if (milestone === "RESULT" && verified.resultDate && isPlaceholder(existing.resultDate)) {
    existing.resultDate = verified.resultDate;
    changed = true;
  }
  if (post.publishedAt && !existing.publishedAt) {
    existing.publishedAt = post.publishedAt;
    existing.publishedAtLabel = formatPortalPublishedIst(post.publishedAt);
    changed = true;
  }

  return changed;
}

async function runAutoFetch() {
  const { records: existingRecords, directLinks, syncHistory: existingSyncHistory } = loadMasterDataset(MASTER_DATA_PATH);
  const baselineCount = existingRecords.length;
  const workingRecords = existingRecords.map((r) => ({ ...r }));
  const workingDirectLinks = { ...directLinks };
  const runTs = Date.now();
  const { dateStr: istDateStr, timeStr: istTimeStr } = getFormattedIstDateAndTime();

  let autoExpiredCount = 0;
  let fixedDateCollisionCount = 0;

  // Step 1: Deterministic date hygiene across existing records
  for (const rec of workingRecords) {
    if (rec.start && rec.deadline && !isPlaceholder(rec.start) && rec.deadline === rec.start) {
      rec.deadline = "-";
      rec.deadlineTime = "-";
      fixedDateCollisionCount++;
    }
    if (rec.status === "Pending" && !isPlaceholder(rec.deadline) && isPastDmyIst(rec.deadline)) {
      rec.status = "Skipped";
      autoExpiredCount++;
    }
  }

  // Step 2: Resilient parallel portal fetch with automatic single-retry for failed portals
  let portalSettlements = await Promise.allSettled(
    PORTAL_ENDPOINTS.map((portal) => fetchSinglePortal(portal, false))
  );

  const retryIndices = [];
  for (let i = 0; i < PORTAL_ENDPOINTS.length; i++) {
    const s = portalSettlements[i];
    if (s.status !== "fulfilled" || !s.value || !s.value.ok) {
      retryIndices.push(i);
    }
  }
  if (retryIndices.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const retryResults = await Promise.allSettled(
      retryIndices.map((idx) => fetchSinglePortal(PORTAL_ENDPOINTS[idx], false))
    );
    retryIndices.forEach((origIdx, rIdx) => {
      portalSettlements[origIdx] = retryResults[rIdx];
    });
  }

  const byUrl = new Map();
  const byId = new Map();
  const byFingerprint = new Map();
  for (const rec of workingRecords) {
    byId.set(rec.id, rec);
    if (rec.detailsUrl) byUrl.set(rec.detailsUrl.toLowerCase(), rec);
    const fp = getFingerprint(rec.title);
    if (fp) byFingerprint.set(fp, rec);
  }

  let verifyCount = 0;
  let addedCount = 0;
  let updatedCount = 0;
  const portalLogs = [];
  const newSyncEntries = [];
  const newRecords = [];
  const todayStr = getTodayDDMMYYYYIst();
  const currentMonthCode = getCurrentMonthCodeIst();

  for (let i = 0; i < PORTAL_ENDPOINTS.length; i++) {
    const portal = PORTAL_ENDPOINTS[i];
    const settled = portalSettlements[i];
    if (settled.status !== "fulfilled" || !settled.value || !settled.value.ok) {
      const reason = settled.status === "rejected"
        ? settled.reason?.message || "rejected"
        : (settled.value?.error || `status:${settled.value?.status || "empty"}`);
      portalLogs.push(`${portal.name}: SKIPPED (${reason})`);
      newSyncEntries.push({
        ts: runTs + (PORTAL_ENDPOINTS.length - i),
        date: istDateStr,
        time: istTimeStr,
        portal: portal.name,
        status: "skipped",
        scanned: 0,
        added: 0,
        updated: 0,
        detail: `Retry scheduled (${reason})`
      });
      continue;
    }

    const posts = Array.isArray(settled.value.posts) ? settled.value.posts : [];
    let portalAdded = 0;
    let portalUpdated = 0;

    for (const post of posts) {
      if (!post || !post.link || !post.title) continue;
      if (!isAuthenticRecruitmentTitle(post.title)) continue;
      if (isLandingOrCategoryUrl(post.link, portal)) continue;

      const cleanTitle = normalizeHeadlineTitle(post.title);
      const fp = getFingerprint(cleanTitle);
      const matched =
        byUrl.get(post.link.toLowerCase()) ||
        byId.get(createStableId(post.link)) ||
        (fp ? byFingerprint.get(fp) : null);

      const milestone = detectMilestoneType(cleanTitle);

      // Skip standalone old admit/result posts that aren't tied to an existing tracked card
      if (!matched && milestone && !/\b(notification|recruitment|vacancy|apply|online\s*form)\b/i.test(cleanTitle)) {
        continue;
      }

      // Check eligibility before spending a network verification call
      if (!matched && !isEligibleForDiary({ title: cleanTitle, remarks: post.excerpt || "" })) {
        continue;
      }

      if (verifyCount >= MAX_DEEP_VERIFICATIONS_PER_RUN) continue;
      verifyCount++;

      const verified = await verifySingleUrlOnServer(post.link, cleanTitle);
      if (!verified || !verified.ok || verified.hasAuthenticNotification === false) continue;

      if (matched) {
        if (enrichExistingRecord(matched, verified, post)) {
          updatedCount++;
          portalUpdated++;
        }
        continue;
      }

      // For brand-new additions: enforce real verified non-start deadline when deadline is present
      let resolvedDeadline = verified.deadline || post.deadline || "-";
      const resolvedStart = verified.startDate || post.startDate || "-";
      if (resolvedDeadline === resolvedStart && !isPlaceholder(resolvedStart)) {
        resolvedDeadline = "-";
      }
      if (!isPlaceholder(resolvedDeadline) && isPastDmyIst(resolvedDeadline)) {
        continue; // Do not inject already-expired applications as brand-new cards
      }

      const { category, stream } = inferCategoryAndStream(cleanTitle, post.excerpt || "");
      const officialApply = verified.officialUrl || verified.notificationUrl || post.officialUrl || verified.url || post.link;
      const newCard = {
        id: createStableId(verified.url || post.link),
        title: cleanTitle,
        month: currentMonthCode,
        category,
        stream,
        eligibility: stream === "ENGG_CS" ? "B.Tech CS / IT / DA" : "Graduate / 10+2 Eligible",
        start: resolvedStart,
        deadline: resolvedDeadline,
        deadlineTime: isPlaceholder(resolvedDeadline) ? "-" : "11:59 PM",
        exam: verified.examDate || post.examDate || "-",
        resultDate: verified.resultDate || post.resultDate || "-",
        fees: verified.fees || post.fees || "-",
        vacancy: verified.vacancy || post.vacancy || "-",
        selection: "VIA CBT",
        experience: verified.experience || "Fresher",
        status: "Pending",
        portal: portal.name,
        publishedAt: post.publishedAt || verified.publishedAt || "",
        publishedAtLabel: formatPortalPublishedIst(post.publishedAt || verified.publishedAt || ""),
        addedAt: runTs,
        addedDate: istDateStr,
        addedTime: istTimeStr,
        videoUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanTitle)}`,
        detailsUrl: verified.url || post.link,
        applyUrl: officialApply,
        linkVerified: true,
        remarks: `Auto-Verified via GitHub Sync (${portal.name}) on ${todayStr}`
      };

      const hasValidField = (v) => {
        const s = String(v || "").trim();
        return Boolean(s && !/^(?:-|–|—|n\/?a|na|tba|soon|unknown|none|null|not\s*(?:disclosed|available|specified)|0+)$/i.test(s));
      };
      if (!newCard.resultFlag && !newCard.admitCardFlag && !newCard.answerKeyFlag && !hasValidField(newCard.deadline) && !hasValidField(newCard.exam) && !hasValidField(newCard.resultDate)) {
        continue;
      }

      if (!byId.has(newCard.id) && !byUrl.has(newCard.detailsUrl.toLowerCase())) {
        newRecords.push(newCard);
        workingDirectLinks[newCard.id] = {
          portal: newCard.portal,
          detailsUrl: newCard.detailsUrl,
          applyUrl: newCard.applyUrl,
          videoUrl: newCard.videoUrl
        };
        byId.set(newCard.id, newCard);
        byUrl.set(newCard.detailsUrl.toLowerCase(), newCard);
        if (fp) byFingerprint.set(fp, newCard);
        addedCount++;
        portalAdded++;
      }
    }

    portalLogs.push(`${portal.name}: OK (${posts.length} scanned, +${portalAdded} new, ~${portalUpdated} updated)`);
    newSyncEntries.push({
      ts: runTs + (PORTAL_ENDPOINTS.length - i),
      date: istDateStr,
      time: istTimeStr,
      portal: portal.name,
      status: "synced",
      scanned: posts.length,
      added: portalAdded,
      updated: portalUpdated,
      detail: `${posts.length} scanned, +${portalAdded} new, ~${portalUpdated} updated`
    });
  }

  const finalRecords = [...newRecords, ...workingRecords];
  const mergedSyncHistory = [...newSyncEntries, ...existingSyncHistory].slice(0, 36);
  const serialized = validateAndSerializeMasterDataset(finalRecords, workingDirectLinks, mergedSyncHistory, baselineCount);
  const currentDisk = fs.readFileSync(MASTER_DATA_PATH, "utf8");
  const hasRealChanges = serialized !== currentDisk;

  if (hasRealChanges && !DRY_RUN) {
    fs.writeFileSync(MASTER_DATA_PATH, serialized, "utf8");
  }

  console.log("=== Recruitment Diary Auto-Fetch Summary ===");
  console.log(`Mode: ${DRY_RUN ? "DRY-RUN" : "WRITE"}`);
  console.log(`Baseline cards: ${baselineCount} -> Final cards: ${finalRecords.length}`);
  console.log(`New verified: ${addedCount} | Enriched: ${updatedCount} | Auto-expired: ${autoExpiredCount} | Date-fixed: ${fixedDateCollisionCount}`);
  console.log(`Deep link verifications used: ${verifyCount}/${MAX_DEEP_VERIFICATIONS_PER_RUN}`);
  for (const line of portalLogs) console.log(` - ${line}`);
  console.log(`File modified: ${hasRealChanges && !DRY_RUN ? "YES" : "NO"}`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summaryMd = [
      `### Recruitment Diary Hourly Auto-Sync (${todayStr})`,
      `- **Records:** ${baselineCount} -> ${finalRecords.length} (+${addedCount} new verified, ~${updatedCount} enriched, ${autoExpiredCount} auto-expired)`,
      `- **master-data.js updated:** ${hasRealChanges && !DRY_RUN ? "Yes (commit triggered)" : "No changes"}`,
      "",
      ...portalLogs.map((l) => `- ${l}`)
    ].join("\n");
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summaryMd}\n`, "utf8");
  }
}

runAutoFetch().catch((err) => {
  console.error("Auto-fetch aborted safely without altering master-data.js:", err?.message || err);
  process.exit(1);
});

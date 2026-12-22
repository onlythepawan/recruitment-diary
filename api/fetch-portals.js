// Vercel Serverless Function: /api/fetch-portals
// Fetches and verifies all 6 recruitment portals with portal-specific parsing rules
// and authentic notification validation within Vercel Hobby 10s execution limits.

const PORTAL_ENDPOINTS = [
  {
    name: "SARKARI NETWORK",
    url: "https://sarkarinetwork.com/todays-updates/",
    wpApi: "https://sarkarinetwork.com/wp-json/wp/v2/posts?per_page=15",
    mode: "wp",
    allowedHosts: ["sarkarinetwork.com", "www.sarkarinetwork.com", "sarkari.network"],
    rejectPathRe: /^\/(editorial-policy|privacy-policy|contact|about|disclaimer|terms)/i
  },
  {
    name: "SARKARI RESULT CM",
    url: "https://sarkariresult.com.cm/",
    wpApi: "https://sarkariresult.com.cm/wp-json/wp/v2/posts?per_page=15",
    mode: "wp",
    allowedHosts: ["sarkariresult.com.cm", "www.sarkariresult.com.cm"],
    rejectPathRe: /^\/(editorial-policy|privacy-policy|contact|about|disclaimer|terms)/i
  },
  {
    name: "SARKARI ROJGAR",
    url: "https://sarkarirojgar.com.in/all-india-jobs/",
    wpApi: "https://sarkarirojgar.com.in/wp-json/wp/v2/posts?per_page=25",
    mode: "wp",
    allowedHosts: ["sarkarirojgar.com.in", "www.sarkarirojgar.com.in"],
    rejectPathRe: /^\/(editorial-policy|privacy-policy|contact|about|disclaimer|terms|arunachal-pradesh|himachal-pradesh|jammu-and-kashmir|uttar-pradesh|bihar|rajasthan|madhya-pradesh|maharashtra|delhi)\/?$/i
  },
  {
    name: "CAREERPOWER",
    url: "https://www.careerpower.in/government-jobs.html",
    wpApi: "https://www.careerpower.in/blog/wp-json/wp/v2/posts?per_page=15",
    mode: "wp",
    allowedHosts: ["careerpower.in", "www.careerpower.in"],
    rejectPathRe: /^\/(government-jobs\.html|blog\/?$|blog\/category\/|blog\/tag\/|privacy|contact|about|disclaimer|terms)/i
  },
  {
    name: "SARKARI HUB",
    url: "https://sarkarihub.net/",
    wpApi: "",
    mode: "html",
    searchHtmlUrl: (q) => `https://sarkarihub.net/?s=${q}`,
    allowedHosts: ["sarkarihub.net", "www.sarkarihub.net"],
    rejectPathRe: /^\/(tools\/|news\/|privacy|contact|about|disclaimer|terms|category\/|tag\/|$)/i
  },
  {
    name: "ADDA247",
    url: "https://www.adda247.com/jobs/latest-post/",
    wpApi: "",
    mode: "html",
    searchHtmlUrl: (q) => `https://www.adda247.com/jobs/?s=${q}`,
    allowedHosts: ["adda247.com", "www.adda247.com", "bankersadda.com", "www.bankersadda.com"],
    requirePathPrefixRe: /^\/(jobs|exams|engineering-jobs|teaching-jobs-exam)\//i,
    rejectPathRe: /^\/(jobs\/latest-post\/?$|jobs\/category\/|jobs\/tag\/|exams\/category\/|exams\/?[a-z0-9-]*\/?$)/i
  },
  {
    name: "MADE EASY",
    url: "https://www.madeeasy.in/latest-govt-engineering-jobs",
    wpApi: "https://www.madeeasy.in/blog/wp-json/wp/v2/posts?per_page=20",
    mode: "wp",
    allowedHosts: ["madeeasy.in", "www.madeeasy.in"],
    rejectPathRe: /(\.aspx$|coursedetail|faculty-panel|gaterank|solutions_pdf|^\/(exams\/(ese|gate|psus)\/?$|whats-new\/?$|home\/))/i
  }
];

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const RECRUITMENT_KEYWORDS =
  /(recruitment|vacancy|vacancies|exam|admit card|result|answer key|gate|ssc|rrb|ibps|drdo|isro|bhel|bel|nic|barc|nhpc|rcfl|tnpsc|upsssc|bpsc|uppsc|assistant|engineer|officer|apprentice|admission|notification|online form|date\s*sheet|datesheet|time\s*table|timetable|intermediate|12th|10th|matric|board\s*exam|cbse|bseb|up\s*board)/i;

const NON_NOTIFICATION_GUIDE_RE =
  /\b(without\s+gate|complete\s+list\s+of|complete\s+guide|last\s*minute\s*tips|preparation\s+tips|career\s+tips|top\s+colleges|how\s+to\s+prepare|microsoft\s+outage|kanya\s+utthan\s+yojana|education\s+news\s+today|daily\s+\d+\s+minutes|meditation|rank\s*predictor|classroom\s+course|flexi\s+classroom|best\s+books)\b/i;

const AGGREGATOR_HOST_RE =
  /(sarkarinetwork\.com|sarkari\.network|sarkariresult\.|sarkariresulttools\.|sarkarirojgar\.|sarkarihub\.|adda247\.com|bankersadda\.com|madeeasy\.in|madeeasyprime\.com|resultbharat\.com|testbook\.com|youtube\.com|youtu\.be|google\.com|t\.me|whatsapp\.com|facebook\.com|instagram\.com|twitter\.com|x\.com|linkedin\.com|play\.google\.com|apple\.com)/i;

const OFFICIAL_DOMAIN_RE =
  /(\.(gov\.in|nic\.in|ac\.in|org\.in|res\.in|edu\.in|co\.in|net\.in)|(\/\/|\.)(grid-india\.in|nielit\.in))(\/|$)/i;

function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;|&#0*38;/gi, "&")
    .replace(/&nbsp;|&#0*160;/gi, " ")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, " - ")
    .replace(/&#8217;|&#8216;|&rsquo;|&lsquo;|&#0*39;/gi, "'")
    .replace(/&#8220;|&#8221;|&rdquo;|&ldquo;|&quot;|&#0*34;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function stripHtmlChrome(html = "") {
  return String(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ");
}

function extractMainArticleHtml(strippedHtml = "") {
  let scope = String(strippedHtml || "")
    .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, " ")
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, " ")
    .replace(/<aside\b[^>]*>[\s\S]*?<\/aside>/gi, " ")
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, " ");

  const containerMatch =
    scope.match(/<(?:article|div|section)\b[^>]*(?:entry-content|td-post-content|post-content|article-content|the-content)[^>]*>[\s\S]{300,}/i) ||
    scope.match(/<main\b[^>]*>[\s\S]{300,}/i) ||
    scope.match(/<article\b[^>]*>[\s\S]{300,}/i);
  if (containerMatch) {
    scope = containerMatch[0];
  } else {
    const h1Idx = scope.search(/<h1\b[^>]*>/i);
    if (h1Idx > 0) scope = scope.slice(h1Idx);
  }

  // Strip site-wide sidebar/header ticker text if still present before "Important Dates"
  const impIdx = scope.search(/Important\s*Dates|Short\s*Details\s*Of\s*Advt/i);
  if (impIdx > 2500) {
    const h1Before = scope.lastIndexOf("<h1", impIdx);
    scope = scope.slice(h1Before > 0 ? h1Before : Math.max(0, impIdx - 1200));
  }
  const endCut = scope.search(/(?:Related\s*Posts|Latest\s*Posts|Disclaimer\s*:|Leave\s+a\s+Reply|Comments\s*<\/h)/i);
  if (endCut > 250) {
    scope = scope.slice(0, endCut);
  }
  return scope;
}

function normalizeExtractedDateStr(rawDate = "") {
  const s = String(rawDate || "").trim();
  if (!s) return "";
  const slashMatch = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (slashMatch) {
    const dd = slashMatch[1].padStart(2, "0");
    const mm = slashMatch[2].padStart(2, "0");
    let yyyy = slashMatch[3];
    if (yyyy.length === 2) yyyy = `20${yyyy}`;
    return `${dd}/${mm}/${yyyy}`;
  }
  const months = {
    jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
    jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12"
  };
  const named = s.match(/^(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})$/i);
  if (named) {
    const dd = named[1].padStart(2, "0");
    const mm = months[named[2].toLowerCase().slice(0, 3)] || "01";
    return `${dd}/${mm}/${named[3]}`;
  }
  return s;
}

function isLandingOrCategoryUrl(rawUrl = "", portal = null) {
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return true;
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const cleanSeg = path.replace(/\//g, "");
    const isOfficialHost = !portal && OFFICIAL_DOMAIN_RE.test(parsed.toString());

    if (!isOfficialHost && (!cleanSeg || cleanSeg.length < 6)) return true;
    if (parsed.search && /(\?|&)(s|q)=/i.test(parsed.search)) return true;
    if (/^\/(category|tag|tags|author|page|feed|wp-json|wp-content|wp-admin)\b/i.test(path)) return true;
    if (/^\/(todays-updates|latest-post|latest-jobs|latest-govt-engineering-jobs|jobs\/latest-post|admit-card|result|results|answer-key|syllabus|privacy-policy|editorial-policy|contact-us|contact|about-us|about|disclaimer|terms-and-conditions|terms)\/?$/i.test(path)) {
      return true;
    }
    if (!isOfficialHost && /^\/(admission|admissions)\/?$/i.test(path)) return true;

    if (portal) {
      if (Array.isArray(portal.allowedHosts) && !portal.allowedHosts.some((h) => host === h || host.endsWith("." + h))) {
        return true;
      }
      if (portal.rejectPathRe && portal.rejectPathRe.test(path)) return true;
      if (portal.requirePathPrefixRe && host.includes("adda247.com") && !portal.requirePathPrefixRe.test(path)) return true;
      if (portal.name === "ADDA247" && host.includes("adda247.com")) {
        // Adda247 category hubs look like /jobs/sbi-clerk/ (2 path segments, no recruitment/notification/year)
        const parts = path.split("/").filter(Boolean);
        if (parts.length <= 2 && !/(notification|recruitment|vacancy|admit|result|2025|2026|2027)/i.test(path)) {
          return true;
        }
      }
    }
    return false;
  } catch {
    return true;
  }
}

function isAuthenticRecruitmentTitle(title = "") {
  const clean = String(title || "").trim();
  if (!clean || clean.length < 16 || clean.length > 165) return false;
  if (NON_NOTIFICATION_GUIDE_RE.test(clean)) return false;
  return RECRUITMENT_KEYWORDS.test(clean);
}

function buildKeywords(text = "") {
  return String(text || "")
    .toLowerCase()
    .replace(/([a-z0-9])-([a-z0-9])/g, "$1$2")
    .replace(/\b(2024|2025|2026|2027|recruitment|vacancy|vacancies|notification|online|form|apply|exam|examination|admission|batch|latest|update|post|posts|out|check|eligibility|salary|link|technical|various)\b/gi, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function extractStructuredMetadataFromText(visibleText = "") {
  // Remove top marquee/ticker phrases like "Various Applications Last Date : ..." if any remain
  const txt = String(visibleText || "")
    .replace(/Various\s+Applications\s+Last\s+Date\s*[:\-–]?\s*\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}/gi, " ")
    .replace(/(?:All\s+Today's\s+Updates|Last\s+Date\s+Calendar|Updates\s+Calendar)[\s\S]{0,600}?(?=Important\s*Dates|Short\s*Details|Notification\s*Out|Starting\s*Date)/i, " ");
  const datePattern = "(\\d{1,2}[\\/\\-.]\\d{1,2}[\\/\\-.]\\d{2,4}|\\d{1,2}\\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\s+\\d{4})";
  const matchDate = (labelRe) => {
    const m = txt.match(new RegExp(`${labelRe}\\s*[:\\-–]?\\s*${datePattern}`, "i"));
    return m ? normalizeExtractedDateStr(m[1]) : "";
  };
  const startDate = matchDate("(?:apply\\s+start(?:\\s+date)?|start\\s+date|starting\\s+date|online\\s+apply\\s+start|registration\\s+starts?(?:\\s+from)?)");
  const deadline = matchDate("(?:last\\s*date(?:\\s+(?:for|to)\\s+apply(?:\\s+online)?)?|apply\\s+last\\s*date|closing\\s*date|submission\\s*deadline|form\\s+last\\s+date)");
  const examDate = matchDate("(?:exam(?:ination)?\\s*date|cbt\\s*exam\\s*date|date\\s+of\\s+exam|written\\s+exam\\s+date)");
  const resultDate = matchDate("(?:result\\s*(?:declared|date|out|published)|merit\\s*list\\s*(?:release|date))");

  let fees = "";
  const feeMatch = txt.match(/(?:general\s*(?:\/|\s*&\s*|\s+and\s+)?obc(?:\s*\/|\s*,\s*ews)?|gen\s*\/\s*obc(?:\s*\/\s*ews)?|application\s*fee)\s*[:\-–]?\s*(?:rs\.?|₹|inr)?\s*(\d{1,5})(?:\s*(?:\/-|rupees))?/i);
  if (feeMatch) {
    const amt = Number(feeMatch[1]);
    if (amt === 0) fees = "₹0 (Free)";
    else {
      const scMatch = txt.match(/(?:sc\s*\/\s*st(?:\s*\/\s*ph|\s*\/\s*female)?)\s*[:\-–]?\s*(?:rs\.?|₹|nil|exempted|free)?\s*(\d{1,5}|nil|exempted|free)?/i);
      const scAmt = scMatch && scMatch[1] ? (/nil|exempted|free/i.test(scMatch[1]) ? "₹0" : `₹${scMatch[1]}`) : "₹0";
      fees = `₹${amt} / ${scAmt}`;
    }
  } else if (/no\s+(?:application\s+)?fee|fee\s*[:\-]?\s*(?:nil|free|exempted|₹\s*0|rs\.?\s*0\b)/i.test(txt)) {
    fees = "₹0 (Free)";
  }

  let vacancy = "";
  const vacMatch = txt.match(/(?:total\s*(?:post|posts|vacanc(?:y|ies))|no\.?\s*of\s*vacanc(?:y|ies))\s*[:\-–]?\s*(\d[\d,]{0,6})/i);
  if (vacMatch) vacancy = `${vacMatch[1]} Posts`;

  let experience = "Fresher";
  const hasExp = /(\d+\s*(?:\+)?\s*(?:year|years|yr|yrs)\s*(?:of\s*)?(?:relevant\s*|post[- ]qualification\s*|work\s*)?experience|experience\s*(?:required|mandatory|essential))/i.test(txt);
  const hasFresher = /\b(fresher|no\s+experience\s+required|fresh\s+graduates?)\b/i.test(txt);
  if (hasExp && hasFresher) experience = "Both";
  else if (hasExp) experience = "Experienced";

  return { startDate, deadline, examDate, resultDate, fees, vacancy, experience };
}

function findPortalConfigByUrl(rawUrl = "") {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return PORTAL_ENDPOINTS.find((p) => p.allowedHosts.some((h) => host === h || host.endsWith("." + h))) || null;
  } catch {
    return null;
  }
}

function extractOfficialLinksFromHtml(rawHtml = "") {
  let officialUrl = "";
  let notificationUrl = "";
  const anchorRe = /<a\b[^>]*href=["'](https?:\/\/[^"'\s<>]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(rawHtml)) !== null) {
    const href = match[1].replace(/[.,;!?]+$/, "").trim();
    const label = decodeHtmlEntities(match[2]).toLowerCase();
    if (!href || AGGREGATOR_HOST_RE.test(href)) continue;

    const isPdf = /\.pdf($|\?)/i.test(href);
    const isOfficialDom = OFFICIAL_DOMAIN_RE.test(href);
    const isNotifLabel = /(notification|advertisement|advt|brochure|notice|official\s*pdf|download\s*pdf)/i.test(label);
    const isApplyLabel = /(apply|registration|online\s*form|official\s*website|official\s*portal|visit\s*now|click\s*here)/i.test(label);

    if (!notificationUrl && (isPdf || isNotifLabel) && (isOfficialDom || isPdf)) {
      notificationUrl = href;
    }
    if (!officialUrl && (isOfficialDom || isApplyLabel) && !isPdf) {
      officialUrl = href;
    }
    if (officialUrl && notificationUrl) break;
  }

  if (!officialUrl) {
    const plainMatches = String(rawHtml).match(/https?:\/\/[^\s<>"')]+/gi) || [];
    for (const url of plainMatches) {
      const cleaned = url.replace(/[.,;!?]+$/, "");
      if (AGGREGATOR_HOST_RE.test(cleaned)) continue;
      if (/\.pdf($|\?)/i.test(cleaned)) {
        if (!notificationUrl) notificationUrl = cleaned;
      } else if (!officialUrl && OFFICIAL_DOMAIN_RE.test(cleaned)) {
        officialUrl = cleaned;
      }
    }
  }
  return { officialUrl: officialUrl || notificationUrl, notificationUrl };
}

function extractPostsFromHtml(html, portal) {
  const posts = [];
  const seen = new Set();
  const anchorRe = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(html)) !== null) {
    const rawHref = match[1].trim();
    if (!rawHref || /^(javascript:|mailto:|tel:)/i.test(rawHref)) continue;
    let link = rawHref;
    try {
      link = new URL(rawHref, portal.url).toString();
    } catch {
      continue;
    }
    if (seen.has(link) || isLandingOrCategoryUrl(link, portal)) continue;
    const title = decodeHtmlEntities(match[2]);
    if (!isAuthenticRecruitmentTitle(title)) continue;
    seen.add(link);
    posts.push({ title, link, excerpt: "", officialUrl: "", notificationUrl: "" });
    if (posts.length >= 20) break;
  }
  return posts;
}

async function fetchPortalHtmlFallback(portal, customUrl = "", limit = 20) {
  const targetUrl = customUrl || portal.url;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9"
      }
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      return { name: portal.name, url: portal.url, ok: false, status: response.status, via: "html-fallback", posts: [] };
    }
    const html = await response.text();
    const posts = extractPostsFromHtml(html, portal).slice(0, limit);
    return {
      name: portal.name,
      url: portal.url,
      ok: posts.length > 0,
      status: posts.length > 0 ? 200 : 204,
      via: "html-fallback",
      posts
    };
  } catch (err) {
    clearTimeout(timeoutId);
    return {
      name: portal.name,
      url: portal.url,
      ok: false,
      via: "html-fallback",
      error: err?.name === "AbortError" ? "Timeout" : "FetchError",
      posts: []
    };
  }
}

async function fetchSinglePortal(portal, isDelta = false) {
  const postLimit = isDelta ? 5 : 15;
  if (portal.mode === "html" || !portal.wpApi) {
    return await fetchPortalHtmlFallback(portal, "", postLimit);
  }
  const wpEndpoint = isDelta
    ? `${portal.wpApi.split("?")[0]}?per_page=5&_fields=id,date,modified,link,title,excerpt`
    : portal.wpApi;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4200);
  try {
    const response = await fetch(wpEndpoint, {
      signal: controller.signal,
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept": "application/json"
      }
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      return await fetchPortalHtmlFallback(portal, "", postLimit);
    }
    const rawPosts = await response.json();
    if (!Array.isArray(rawPosts)) {
      return await fetchPortalHtmlFallback(portal, "", postLimit);
    }

    const posts = [];
    for (const post of rawPosts) {
      const title = decodeHtmlEntities(post?.title?.rendered || "");
      const rawContent = `${post?.excerpt?.rendered || ""} ${post?.content?.rendered || ""}`;
      const excerpt = decodeHtmlEntities(post?.excerpt?.rendered || "");
      const { officialUrl, notificationUrl } = extractOfficialLinksFromHtml(rawContent);
      const articleMeta = post?.content?.rendered
        ? extractStructuredMetadataFromText(decodeHtmlEntities(stripHtmlChrome(post.content.rendered)))
        : null;
      const link = String(post?.link || "").trim();
      const publishedAt = String(post?.modified || post?.date || "").trim();
      if (!isAuthenticRecruitmentTitle(title)) continue;
      if (isLandingOrCategoryUrl(link, portal)) continue;
      posts.push({
        title,
        link,
        excerpt,
        officialUrl,
        notificationUrl,
        publishedAt,
        ...(articleMeta || {})
      });
    }

    if (posts.length === 0) {
      return await fetchPortalHtmlFallback(portal, "", postLimit);
    }
    return { name: portal.name, url: portal.url, ok: true, status: 200, via: isDelta ? "wp-delta" : "wp-api", posts };
  } catch {
    clearTimeout(timeoutId);
    return await fetchPortalHtmlFallback(portal, "", postLimit);
  }
}

async function verifySingleUrlOnServer(targetUrl, queryText = "") {
  const portal = findPortalConfigByUrl(targetUrl);
  if (!targetUrl || isLandingOrCategoryUrl(targetUrl, portal)) {
    return { ok: false, status: 400, reason: "landing_or_invalid_url" };
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4800);
  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9"
      }
    });
    clearTimeout(timeoutId);
    const finalUrl = response.url || targetUrl;
    if (!response.ok || isLandingOrCategoryUrl(finalUrl, portal)) {
      return {
        ok: false,
        status: response.status,
        finalUrl,
        reason: response.ok ? "redirected_to_landing" : "http_error"
      };
    }

    // Read full document (many modern WP/Next portals place 40-380 KB of head/CSS before <h1>)
    const isOfficialDomain = OFFICIAL_DOMAIN_RE.test(finalUrl);
    const rawHtml = (await response.text()).slice(0, 700000);
    const strippedHtml = stripHtmlChrome(rawHtml);
    const articleHtml = extractMainArticleHtml(strippedHtml);
    const titleTag = decodeHtmlEntities(rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "");
    const h1Text = decodeHtmlEntities(strippedHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || "");
    const visibleText = decodeHtmlEntities(articleHtml);
    const rawMeta = rawHtml.slice(0, 12000).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
    const lowerText = `${titleTag} ${h1Text} ${visibleText} ${finalUrl} ${isOfficialDomain ? decodeHtmlEntities(rawMeta) : ""}`
      .toLowerCase()
      .replace(/([a-z0-9])-([a-z0-9])/g, "$1$2");

    if (/\b(404\s*not\s*found|page\s*not\s*found|error\s*404|nothing\s*found|sorry,\s*no\s*posts\s*matched)\b/i.test(lowerText.slice(0, 8000))) {
      return { ok: false, status: 404, finalUrl, reason: "soft_404" };
    }
    if (NON_NOTIFICATION_GUIDE_RE.test(h1Text || titleTag)) {
      return { ok: false, status: 422, finalUrl, reason: "non_notification_guide" };
    }

    const keywords = buildKeywords(queryText);
    if (keywords.length > 0) {
      const hits = keywords.filter((kw) => lowerText.includes(kw)).length;
      const minRequired = isOfficialDomain ? 1 : Math.min(2, keywords.length);
      if (hits < minRequired) {
        return { ok: false, status: response.status, finalUrl, reason: "keyword_mismatch" };
      }
    }

    const { officialUrl, notificationUrl } = extractOfficialLinksFromHtml(articleHtml);
    const extracted = extractStructuredMetadataFromText(visibleText);
    const pubDateMatch =
      rawHtml.match(/<meta[^>]+property=["']article:(?:modified_time|published_time)["'][^>]+content=["']([^"']+)["']/i) ||
      rawHtml.match(/<time[^>]+datetime=["']([^"']+)["']/i) ||
      rawHtml.match(/"date(?:Modified|Published)"\s*:\s*"([^"]+)"/i);
    const publishedAt = pubDateMatch ? pubDateMatch[1].trim() : "";
    const hasNotificationSignals =
      isOfficialDomain ||
      Boolean(notificationUrl || officialUrl || extracted.deadline || extracted.examDate || extracted.vacancy) ||
      /(last\s*date|apply\s*online|official\s*notification|advertisement|advt|application\s*fee|eligibility|vacanc|admit\s*card|result|answer\s*key|important\s*dates)/i.test(lowerText);

    return {
      ok: true,
      status: response.status,
      url: finalUrl,
      title: h1Text || titleTag,
      officialUrl: officialUrl || (isOfficialDomain ? finalUrl : ""),
      notificationUrl,
      publishedAt,
      deadline: extracted.deadline,
      startDate: extracted.startDate,
      examDate: extracted.examDate,
      resultDate: extracted.resultDate,
      fees: extracted.fees,
      vacancy: extracted.vacancy,
      experience: extracted.experience,
      hasAuthenticNotification: hasNotificationSignals
    };
  } catch (err) {
    clearTimeout(timeoutId);
    return { ok: false, status: 0, reason: err?.name === "AbortError" ? "timeout" : "fetch_error" };
  }
}

async function searchSinglePortalCandidate(portal, encodedQ, keywords) {
  if (portal.wpApi && portal.mode !== "html") {
    const origin = portal.wpApi.split("/wp-json/")[0];
    const searchApi = `${origin}/wp-json/wp/v2/posts?search=${encodedQ}&per_page=6`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch(searchApi, {
        signal: ctrl.signal,
        headers: { "User-Agent": BROWSER_UA, "Accept": "application/json" }
      });
      clearTimeout(t);
      if (res.ok) {
        const posts = await res.json();
        if (Array.isArray(posts)) {
          for (const post of posts) {
            const link = String(post?.link || "").trim();
            const title = decodeHtmlEntities(post?.title?.rendered || "");
            if (!link || !isAuthenticRecruitmentTitle(title) || isLandingOrCategoryUrl(link, portal)) continue;
            const lowerTitle = title.toLowerCase();
            const hits = keywords.filter((kw) => lowerTitle.includes(kw)).length;
            if (hits >= Math.min(2, keywords.length)) {
              const rawContent = `${post?.excerpt?.rendered || ""} ${post?.content?.rendered || ""}`;
              const { officialUrl, notificationUrl } = extractOfficialLinksFromHtml(rawContent);
              return { portal: portal.name, url: link, title, officialUrl, notificationUrl };
            }
          }
        }
      }
    } catch {
      clearTimeout(t);
    }
  }

  // HTML-based portals (Sarkari Hub, Adda247) or WP search fallback: scan listing & site search HTML
  const htmlUrlsToScan = [];
  if (typeof portal.searchHtmlUrl === "function") htmlUrlsToScan.push(portal.searchHtmlUrl(encodedQ));
  htmlUrlsToScan.push(portal.url);

  for (const scanUrl of htmlUrlsToScan) {
    const htmlRes = await fetchPortalHtmlFallback(portal, scanUrl);
    if (!htmlRes.ok || !Array.isArray(htmlRes.posts)) continue;
    for (const post of htmlRes.posts) {
      const lowerTitle = post.title.toLowerCase();
      const hits = keywords.filter((kw) => lowerTitle.includes(kw)).length;
      if (hits >= Math.min(2, keywords.length)) {
        return {
          portal: portal.name,
          url: post.link,
          title: post.title,
          officialUrl: post.officialUrl || "",
          notificationUrl: post.notificationUrl || ""
        };
      }
    }
  }
  return null;
}

async function resolveDirectArticleAcrossPortals(queryText, preferredPortal = "") {
  const keywords = buildKeywords(queryText);
  if (keywords.length === 0) return { ok: false, url: "" };
  const encodedQ = encodeURIComponent(keywords.slice(0, 6).join(" "));
  const prefUpper = String(preferredPortal || "").toUpperCase().trim();

  const orderedPortals = [...PORTAL_ENDPOINTS].sort((a, b) => {
    if (prefUpper && a.name === prefUpper) return -1;
    if (prefUpper && b.name === prefUpper) return 1;
    return PORTAL_ENDPOINTS.indexOf(a) - PORTAL_ENDPOINTS.indexOf(b);
  });

  const searches = await Promise.allSettled(
    orderedPortals.map((portal) => searchSinglePortalCandidate(portal, encodedQ, keywords))
  );

  for (const resItem of searches) {
    if (resItem.status !== "fulfilled" || !resItem.value) continue;
    const candidate = resItem.value;
    const verified = await verifySingleUrlOnServer(candidate.url, queryText);
    if (verified.ok && verified.hasAuthenticNotification !== false) {
      return {
        ok: true,
        portal: candidate.portal,
        url: verified.url || candidate.url,
        title: candidate.title || verified.title,
        officialUrl: verified.officialUrl || candidate.officialUrl || "",
        notificationUrl: verified.notificationUrl || candidate.notificationUrl || ""
      };
    }
  }
  return { ok: false, url: "" };
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  const urlObj = new URL(req.url || "/", "https://recruitmentdiary.vercel.app");
  const action = (urlObj.searchParams.get("action") || "portals").toLowerCase();

  if (action === "verify") {
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=1800");
    const targetUrl = urlObj.searchParams.get("url") || "";
    const queryText = urlObj.searchParams.get("q") || "";
    const result = await verifySingleUrlOnServer(targetUrl, queryText);
    return res.status(200).json(result);
  }

  if (action === "resolve") {
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=1800");
    const queryText = urlObj.searchParams.get("q") || "";
    const preferredPortal = urlObj.searchParams.get("portal") || "";
    const result = await resolveDirectArticleAcrossPortals(queryText, preferredPortal);
    return res.status(200).json(result);
  }

  const mode = (urlObj.searchParams.get("mode") || "full").toLowerCase();
  const isDelta = mode === "delta";
  res.setHeader(
    "Cache-Control",
    isDelta ? "s-maxage=900, stale-while-revalidate=600" : "s-maxage=1800, stale-while-revalidate=900"
  );
  const singlePortalName = String(urlObj.searchParams.get("portal") || "").toUpperCase().trim();
  const targetEndpoints = singlePortalName
    ? PORTAL_ENDPOINTS.filter((p) => p.name === singlePortalName)
    : PORTAL_ENDPOINTS;

  const settledResults = await Promise.allSettled(
    targetEndpoints.map((portal) => fetchSinglePortal(portal, isDelta))
  );

  const portals = settledResults.map((item, idx) => {
    if (item.status === "fulfilled") return item.value;
    return {
      name: targetEndpoints[idx].name,
      url: targetEndpoints[idx].url,
      ok: false,
      posts: []
    };
  });

  return res.status(200).json({
    ok: true,
    fetchedAt: new Date().toISOString(),
    portals
  });
}

export {
  PORTAL_ENDPOINTS,
  fetchSinglePortal,
  verifySingleUrlOnServer,
  decodeHtmlEntities,
  isLandingOrCategoryUrl,
  isAuthenticRecruitmentTitle
};

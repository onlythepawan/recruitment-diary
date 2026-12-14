// Vercel Serverless Function: /api/fetch-portals
// Fetches all 6 WordPress recruitment portals in parallel with 7.5s per-portal timeout
// and 30-minute Vercel Edge CDN caching to prevent rate-limits and 504 timeouts.

const PORTAL_ENDPOINTS = [
  {
    name: "SARKARI NETWORK",
    url: "https://sarkarinetwork.com/todays-updates/",
    wpApi: "https://sarkarinetwork.com/wp-json/wp/v2/posts?per_page=15"
  },
  {
    name: "SARKARI RESULT CM",
    url: "https://sarkariresult.com.cm/",
    wpApi: "https://sarkariresult.com.cm/wp-json/wp/v2/posts?per_page=15"
  },
  {
    name: "SARKARI ROJGAR",
    url: "https://sarkarirojgar.com.in/",
    wpApi: "https://sarkarirojgar.com.in/wp-json/wp/v2/posts?per_page=15"
  },
  {
    name: "SARKARI HUB",
    url: "https://sarkarihub.net/",
    wpApi: "https://sarkarihub.net/wp-json/wp/v2/posts?per_page=15"
  },
  {
    name: "ADDA247",
    url: "https://www.adda247.com/jobs/latest-post/",
    wpApi: "https://www.adda247.com/wp-json/wp/v2/posts?per_page=15"
  },
  {
    name: "MADE EASY",
    url: "https://www.madeeasy.in/latest-govt-engineering-jobs",
    wpApi: "https://www.madeeasy.in/blog/wp-json/wp/v2/posts?per_page=15"
  }
];

const RECRUITMENT_KEYWORDS = /(recruitment|vacancy|exam|admit card|result|gate|ssc|rrb|ibps|drdo|isro|bhel|bel|nic|assistant|engineer|officer|apprentice|admission|notification|online form|date\s*sheet|datesheet|time\s*table|timetable|intermediate|12th|10th|matric|board\s*exam|cbse|bseb|up\s*board)/i;

const AGGREGATOR_HOST_RE = /(sarkarinetwork\.com|sarkariresult\.|sarkarirojgar\.|sarkarihub\.|adda247\.com|bankersadda\.com|madeeasy\.in|resultbharat\.com|testbook\.com|youtube\.com|youtu\.be|google\.com|t\.me|whatsapp\.com|facebook\.com|instagram\.com|twitter\.com|x\.com)/i;

function isLandingOrCategoryUrl(rawUrl = "") {
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return true;
    const path = parsed.pathname.toLowerCase();
    const cleanSeg = path.replace(/\//g, "");
    if (!cleanSeg || cleanSeg.length < 6) return true;
    if (parsed.search && /(\?|&)(s|q)=/i.test(parsed.search)) return true;
    if (/^\/(category|tag|tags|author|page|feed|wp-json|wp-content|wp-admin)\b/i.test(path)) return true;
    if (/^\/(todays-updates|latest-post|latest-jobs|latest-govt-engineering-jobs|jobs\/latest-post|admit-card|result|results|answer-key|syllabus|admission|admissions|privacy-policy|contact-us|contact|about-us|about|disclaimer|terms-and-conditions|terms)\/?$/i.test(path)) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

function buildKeywords(text = "") {
  return String(text || "")
    .toLowerCase()
    .replace(/\b(2024|2025|2026|2027|recruitment|vacancy|vacancies|notification|online|form|apply|exam|examination|admission|batch|latest|update)\b/gi, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

function extractOfficialUrlFromText(rawHtmlOrText = "") {
  const hrefMatch = String(rawHtmlOrText).match(/href=["'](https?:\/\/[^"'\s<>]+)["']/i);
  if (hrefMatch && !AGGREGATOR_HOST_RE.test(hrefMatch[1])) {
    return hrefMatch[1];
  }
  const plainMatches = String(rawHtmlOrText).match(/https?:\/\/[^\s<>"')]+/gi) || [];
  for (const url of plainMatches) {
    const cleaned = url.replace(/[.,;!?]+$/, "");
    if (!AGGREGATOR_HOST_RE.test(cleaned)) {
      return cleaned;
    }
  }
  return "";
}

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

function extractPostsFromHtml(html, portalUrl) {
  const posts = [];
  const seen = new Set();
  const anchorRe = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(html)) !== null) {
    const rawHref = match[1].trim();
    if (!rawHref || /^(javascript:|mailto:)/i.test(rawHref)) continue;
    let link = rawHref;
    try {
      link = new URL(rawHref, portalUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(link) || seen.has(link) || isLandingOrCategoryUrl(link)) continue;
    const title = decodeHtmlEntities(match[2]);
    if (!title || title.length < 16 || title.length > 145) continue;
    if (!RECRUITMENT_KEYWORDS.test(title)) continue;
    seen.add(link);
    posts.push({ title, link, excerpt: "", officialUrl: "" });
    if (posts.length >= 15) break;
  }
  return posts;
}

async function fetchPortalHtmlFallback(portal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3800);
  try {
    const response = await fetch(portal.url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml"
      }
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      return { name: portal.name, url: portal.url, ok: false, status: response.status, posts: [] };
    }
    const html = await response.text();
    const posts = extractPostsFromHtml(html, portal.url);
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
      error: err?.name === "AbortError" ? "Timeout" : "FetchError",
      posts: []
    };
  }
}

async function fetchSinglePortalWp(portal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3800);
  try {
    const response = await fetch(portal.wpApi, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; RecruitmentDiaryBot/1.0; +https://vercel.app)",
        "Accept": "application/json"
      }
    });
    clearTimeout(timeoutId);
    if (!response.ok) {
      return await fetchPortalHtmlFallback(portal);
    }
    const rawPosts = await response.json();
    if (!Array.isArray(rawPosts)) {
      return await fetchPortalHtmlFallback(portal);
    }

    const posts = [];
    for (const post of rawPosts) {
      const title = decodeHtmlEntities(post?.title?.rendered || "");
      const rawExcerpt = post?.excerpt?.rendered || "";
      const excerpt = decodeHtmlEntities(rawExcerpt);
      const officialUrl = extractOfficialUrlFromText(rawExcerpt);
      const link = String(post?.link || "").trim();
      if (!title || !link || title.length < 16 || title.length > 145) continue;
      if (isLandingOrCategoryUrl(link)) continue;
      if (!RECRUITMENT_KEYWORDS.test(title)) continue;
      posts.push({ title, link, excerpt, officialUrl });
    }

    return { name: portal.name, url: portal.url, ok: true, status: 200, posts };
  } catch {
    clearTimeout(timeoutId);
    return await fetchPortalHtmlFallback(portal);
  }
}

async function verifySingleUrlOnServer(targetUrl, queryText = "") {
  if (!targetUrl || isLandingOrCategoryUrl(targetUrl)) {
    return { ok: false, status: 400, reason: "landing_or_invalid_url" };
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml"
      }
    });
    clearTimeout(timeoutId);
    const finalUrl = response.url || targetUrl;
    if (!response.ok || isLandingOrCategoryUrl(finalUrl)) {
      return { ok: false, status: response.status, finalUrl, reason: response.ok ? "redirected_to_landing" : "http_error" };
    }
    const html = (await response.text()).slice(0, 28000);
    const lower = html.toLowerCase();
    const headChunk = lower.slice(0, 6000);
    if (/\b(404\s*not\s*found|page\s*not\s*found|error\s*404|nothing\s*found|sorry,\s*no\s*posts\s*matched)\b/i.test(headChunk)) {
      return { ok: false, status: 404, finalUrl, reason: "soft_404" };
    }
    const keywords = buildKeywords(queryText);
    if (keywords.length > 0) {
      const hits = keywords.filter((kw) => lower.includes(kw)).length;
      if (hits < Math.min(2, keywords.length)) {
        return { ok: false, status: response.status, finalUrl, reason: "keyword_mismatch" };
      }
    }
    return { ok: true, status: response.status, url: finalUrl };
  } catch (err) {
    clearTimeout(timeoutId);
    return { ok: false, status: 0, reason: err?.name === "AbortError" ? "timeout" : "fetch_error" };
  }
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
    orderedPortals.map(async (portal) => {
      const origin = portal.wpApi.split("/wp-json/")[0];
      const searchApi = `${origin}/wp-json/wp/v2/posts?search=${encodedQ}&per_page=5`;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3200);
      try {
        const res = await fetch(searchApi, {
          signal: ctrl.signal,
          headers: { "User-Agent": "Mozilla/5.0 (compatible; RecruitmentDiaryBot/1.0)", "Accept": "application/json" }
        });
        clearTimeout(t);
        if (!res.ok) return null;
        const posts = await res.json();
        if (!Array.isArray(posts)) return null;
        for (const post of posts) {
          const link = String(post?.link || "").trim();
          const title = decodeHtmlEntities(post?.title?.rendered || "");
          if (!link || !title || isLandingOrCategoryUrl(link)) continue;
          const lowerTitle = title.toLowerCase();
          const hits = keywords.filter((kw) => lowerTitle.includes(kw)).length;
          if (hits >= Math.min(2, keywords.length)) {
            const rawExcerpt = post?.excerpt?.rendered || "";
            return {
              portal: portal.name,
              url: link,
              title,
              officialUrl: extractOfficialUrlFromText(rawExcerpt)
            };
          }
        }
        return null;
      } catch {
        clearTimeout(t);
        return null;
      }
    })
  );

  for (const resItem of searches) {
    if (resItem.status !== "fulfilled" || !resItem.value) continue;
    const candidate = resItem.value;
    const verified = await verifySingleUrlOnServer(candidate.url, queryText);
    if (verified.ok) {
      return {
        ok: true,
        portal: candidate.portal,
        url: verified.url || candidate.url,
        title: candidate.title,
        officialUrl: candidate.officialUrl || ""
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

  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=900");

  const settledResults = await Promise.allSettled(
    PORTAL_ENDPOINTS.map((portal) => fetchSinglePortalWp(portal))
  );

  const portals = settledResults.map((item, idx) => {
    if (item.status === "fulfilled") return item.value;
    return {
      name: PORTAL_ENDPOINTS[idx].name,
      url: PORTAL_ENDPOINTS[idx].url,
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
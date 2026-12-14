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
    if (!/^https?:\/\//i.test(link) || seen.has(link)) continue;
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
      if (!RECRUITMENT_KEYWORDS.test(title)) continue;
      posts.push({ title, link, excerpt, officialUrl });
    }

    return { name: portal.name, url: portal.url, ok: true, status: 200, posts };
  } catch {
    clearTimeout(timeoutId);
    return await fetchPortalHtmlFallback(portal);
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=900");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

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
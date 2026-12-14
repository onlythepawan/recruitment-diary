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

function decodeHtmlEntities(str = "") {
  return String(str)
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, " - ")
    .replace(/&#8217;|&#8216;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&#8220;|&#8221;|&rdquo;|&ldquo;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchSinglePortalWp(portal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7500);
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
      return { name: portal.name, url: portal.url, ok: false, status: response.status, posts: [] };
    }
    const rawPosts = await response.json();
    if (!Array.isArray(rawPosts)) {
      return { name: portal.name, url: portal.url, ok: false, status: 502, posts: [] };
    }

    const posts = [];
    for (const post of rawPosts) {
      const title = decodeHtmlEntities(post?.title?.rendered || "");
      const excerpt = decodeHtmlEntities(post?.excerpt?.rendered || "");
      const link = String(post?.link || "").trim();
      if (!title || !link || title.length < 16 || title.length > 145) continue;
      if (!RECRUITMENT_KEYWORDS.test(title)) continue;
      posts.push({ title, link, excerpt });
    }

    return { name: portal.name, url: portal.url, ok: true, status: 200, posts };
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
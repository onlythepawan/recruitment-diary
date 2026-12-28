// Vercel Serverless Function: /api/push-notify
// Quota-safe Web Push (VAPID) endpoint for closed-app notifications on mobile & desktop.
// Configure VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, and PUSH_API_SECRET
// in Vercel Environment Variables (and GitHub Secrets for scheduled sends).

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const publicKey = process.env.VAPID_PUBLIC_KEY || "";
  const privateKey = process.env.VAPID_PRIVATE_KEY || "";
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@recruitmentdiary.vercel.app";
  const configured = Boolean(publicKey && privateKey);

  if (req.method === "GET") {
    return res.status(200).json({
      ok: true,
      configured,
      publicKey: configured ? publicKey : null,
      note: configured
        ? "Web Push VAPID is configured."
        : "Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Vercel env vars to enable closed-app push."
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  if (!configured) {
    return res.status(200).json({
      ok: false,
      configured: false,
      error: "VAPID keys not configured yet."
    });
  }

  const secret = process.env.PUSH_API_SECRET || "";
  if (secret) {
    const auth = req.headers.authorization || "";
    if (auth !== `Bearer ${secret}`) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
  }

  const { subscription, title, body, url } = req.body || {};
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({ ok: false, error: "Missing push subscription endpoint." });
  }

  try {
    const webpush = (await import("web-push")).default;
    webpush.setVapidDetails(subject, publicKey, privateKey);
    const payload = JSON.stringify({
      title: String(title || "Recruitment Diary"),
      body: String(body || "New recruitment update available."),
      url: String(url || "/")
    });
    await webpush.sendNotification(subscription, payload, { TTL: 3600 });
    return res.status(200).json({ ok: true, sent: true });
  } catch (err) {
    return res.status(err?.statusCode === 410 ? 410 : 500).json({
      ok: false,
      error: err?.message || "Push send failed."
    });
  }
}

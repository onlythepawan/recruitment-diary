
    function getLiveTodayDate() {
      const now = new Date();
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }

    function normalizeRecruitmentTitle(rawTitle) {
      if (!rawTitle) return "";
      return String(rawTitle)
        .replace(/<[^>]*>/g, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&nbsp;/gi, " ")
        .replace(/&#8211;|&#8212;|&ndash;|&mdash;/gi, " - ")
        .replace(/&#8217;|&#8216;|&rsquo;|&lsquo;/gi, "'")
        .replace(/&#8220;|&#8221;|&rdquo;|&ldquo;/gi, '"')
        .replace(/\s+/g, " ")
        .trim();
    }

    function formatCleanDisplayTitle(rawTitle, rec = null) {
      let clean = normalizeRecruitmentTitle(rawTitle || "");
      if (!clean) return "";
      if (rec && rec.userEdited) return clean;

      // Strip ANY SEO/blog suffix after colon when preceded by a year or common recruitment noun
      clean = clean.replace(/(\b202[4-9](?:\s*[-–]\s*\d{2,4})?)\s*:\s*.*$/i, "$1");
      clean = clean.replace(/\s*:\s*(?:\d[\d,+]*\s*(?:posts?|vacanc(?:y|ies)|seats?|recruitments?|openings?|jobs?|bharti)|salary|eligib\w*|apply\b|check\b|how\s+to|exam\s+(?:date|details?|pattern)|subject[\s-]*wise|short\s+notes?|registration|selection\s+process|important\s+dates?|syllabus|pdf|download|step[\s-]*by[\s-]*step|last\s+date|direct\s+link|notification\s+out|complete\s+details?).*$/i, "");

      // Strip trailing SEO phrases ("for 350+ Posts...", "for 166 Recruitment...", "Out, Total...", ", Check Eligibility...", ", Apply Online...")
      clean = clean
        .replace(/\s+\bfor\s+\d[\d,+]*\s*(?:expected\s*)?(?:posts?|vacanc(?:y|ies)|seats?|candidates?|recruitments?|openings?|jobs?|bharti)?\b.*$/i, "")
        .replace(/\s+\bfor\s+(?:posts?|vacanc(?:y|ies)|various\s+posts?)\b.*$/i, "")
        .replace(/\s+\bout\s*,\s*(?:total|check|\d).*$/i, "")
        .replace(/\s*,\s*(?:check\s+eligib\w*|eligib\w*|salary|registration|exam\s+dates?|exam\s+details?|apply\s+online|selection\s+process|last\s+date|download|direct\s+link|pdf).*$/i, "")
        .replace(/\s*\|\s*(?:apply\s+online|download|check|eligib\w*|sarkari|notification|latest|pdf).*$/i, "")
        .replace(/\s*(?:[-–—]\s*)?(?:last\s+date\s+today|closing\s+today|closing\s+soon|last\s+date\s+extended|date\s+extended|today\s+last\s+date|apply\s+now|apply\s+online|eligib\w*\s+(?:and|&)\s+apply|check\s+details?)\s*$/i, "")
        .replace(/\s*(?:[\/&,\-–—]|\band\b)?\s*\bNA[\s\-–—]*(?:I|II|1|2)\b/gi, "")
        .replace(/[\s,:\-–—]+$/g, "")
        .trim();

      // Extract year (prefer year inside title, else from record dates/month)
      let year = "";
      const titleYearMatch = clean.match(/\b(202[4-9])\b/);
      if (titleYearMatch) {
        year = titleYearMatch[1];
      } else if (rec && typeof rec === "object") {
        const candidates = [rec.exam, rec.deadline, rec.start, rec.resultDate];
        for (let i = 0; i < candidates.length; i++) {
          const ym = String(candidates[i] || "").match(/\b(202[4-9])\b/);
          if (ym) { year = ym[1]; break; }
        }
        if (!year && rec.month) {
          const mm = String(rec.month).match(/(\d{2})$/);
          if (mm) year = `20${mm[1]}`;
        }
      }

      // Canonical type: ONLY Admission or Recruitment (since top tag already displays ADMIT CARD / EXAM / ANSWER KEY / RESULT!)
      const isAdmission = (rec && rec.category === "ADMISSION") || /\badmission\b/i.test(clean);
      const typeLabel = isAdmission ? "Admission" : "Recruitment";

      // Remove scattered type/milestone/noise words & year from core name so we format strictly as: <Name> <Recruitment|Admission> <Year>
      let core = clean
        .replace(/\b202[4-9](?:\s*[-–]\s*\d{2,4})?\b/g, " ")
        .replace(/\s*(?:[-–—]\s*)?\b(?:last\s+date\s+today|closing\s+today|closing\s+soon|last\s+date\s+extended|date\s+extended|today\s+last\s+date|apply\s+now|apply\s+online)\b/gi, " ")
        .replace(/\b(?:recruitment|online\s+form|notification|vacancy|vacancies|admission|syllabus|final\s+notice|short\s+notice|notice|result|merit\s*list|scorecard|admit\s*card|hall\s*ticket|answer\s*key|exam\s*date\s*sheet|time\s*table|datesheet|schedule|examination|released|release|exam|notes|out|form)\b/gi, " ")
        .replace(/[\s,:\-–—\/]+$/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();

      if (!core) core = clean;
      return year ? `${core} ${typeLabel} ${year}` : `${core} ${typeLabel}`;
    }

    function detectLifecycleMilestoneType(rawText = "") {
      const lower = normalizeRecruitmentTitle(rawText || "").toLowerCase();
      if (!lower) return null;
      if (/\b(final\s*result|exam\s*result|mains\s*result|prelims\s*result|tier[\s-]*[12]\s*result|result\s*declared|result\s*out|result\s*202[567]|scorecard|merit\s*list|cut\s*off)\b/i.test(lower)) {
        return "RESULT";
      }
      if (/\b(exam\s*admit\s*card|admit\s*card|hall\s*ticket|call\s*letter|e[\s-]*admit\s*card|city\s*intimation)\b/i.test(lower)) {
        return "ADMIT_CARD";
      }
      if (/\b(answer\s*key|response\s*sheet|objection\s*link)\b/i.test(lower)) {
        return "ANSWER_KEY";
      }
      if (/\b(exam\s*date|exam\s*schedule|date\s*sheet|datesheet|time\s*table|timetable|postponed|revised\s*schedule)\b/i.test(lower)) {
        return "EXAM_DATE";
      }
      return null;
    }

    function normalizeBaseRecruitmentTitle(rawTitle) {
      let clean = normalizeRecruitmentTitle(rawTitle || "");
      if (!clean) return "";

      const yearMatch = clean.match(/\b(202[4-7](?:-\d{2})?)\b/);
      const preservedYear = yearMatch ? yearMatch[1] : "";

      clean = clean
        .replace(/@\S+/gi, " ")
        .replace(/\s*[-–—|:]\s*(?:final\s*result|exam\s*result|result|admit\s*card|hall\s*ticket|call\s*letter|answer\s*key|exam\s*date|declared|out|released|download|check\s*here|latest\s*update|(?:\d+(?:st|nd|rd|th)|gds\s*\d+(?:st|nd|rd|th))?\s*merit\s*list(?:\s*pdf)?(?:\s*download)?).*$/i, "")
        .replace(/\b(?:vacancy\s*exam\s*admit\s*card|exam\s*admit\s*card|e[\s-]*admit\s*card|admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation)\b/gi, " ")
        .replace(/\b(?:(?:\d+(?:st|nd|rd|th)|final|revised)\s*)?(?:merit\s*list(?:\s*pdf)?(?:\s*download)?|scorecard(?:\s*out)?)\b/gi, " ")
        .replace(/\b(?:final\s*result\s*declared|exam\s*result\s*declared|result\s*declared|final\s*result|exam\s*result|mains\s*result|prelims\s*result|result\s*out|scorecard\s*out|merit\s*list\s*out|result)\b/gi, " ")
        .replace(/\b(?:official\s*answer\s*key|answer\s*key|response\s*sheet)\b/gi, " ")
        .replace(/\b(?:exam\s*date\s*announced|exam\s*date\s*out|exam\s*date)\b/gi, " ")
        .replace(/\b(?:declared|released|download\s*link|pdf\s*download|out\s*now)\b/gi, " ")
        .replace(/\(\s*\)/g, " ")
        .replace(/[-–—|:]+\s*$/g, "")
        .replace(/\s+/g, " ")
        .trim();

      if (!/\b(recruitment|vacancy|examination|exam|admission|admissions|form|batch|apprentice|scientist|officer|clerk|constable|assistant|engineer|teacher|test)\b/i.test(clean)) {
        clean = `${clean} Recruitment`;
      } else {
        clean = clean
          .replace(/\badmissions\b/gi, "Admission")
          .replace(/\b(?:vacancy|vacancies|online\s*form)\b/gi, "Recruitment")
          .replace(/\badmission\s+form\b/gi, "Admission")
          .replace(/\badmission\s+recruitment\b/gi, "Admission")
          .replace(/\brecruitment\s+online\b/gi, "Recruitment");
      }

      if (preservedYear && !new RegExp(`\\b${preservedYear}\\b`).test(clean)) {
        clean = `${clean} ${preservedYear}`;
      }

      return clean.replace(/\s+/g, " ").trim();
    }

    function extractStructuredDatesFromContext(contextText = "") {
      const clean = normalizeRecruitmentTitle(contextText || "");
      const result = { deadline: "", exam: "", resultDate: "" };
      if (!clean) return result;

      const dlMatch = clean.match(/(?:last\s*date|closing\s*date|deadline|apply\s*(?:till|up\s*to|before)|registration\s*ends?)\s*[:\-–—]?\s*(\d{2}\/\d{2}\/\d{4})/i);
      if (dlMatch && parseIndianDate(dlMatch[1])) {
        result.deadline = dlMatch[1];
      }

      const exMatch = clean.match(/(?:exam\s*date|written\s*exam|cbt\s*exam|exam\s*held\s*on|scheduled\s*on)\s*[:\-–—]?\s*(\d{2}\/\d{2}\/\d{4})/i);
      if (exMatch && parseIndianDate(exMatch[1])) {
        result.exam = exMatch[1];
      }

      const resMatch = clean.match(/(?:result\s*date|declared\s*on|result\s*out\s*on)\s*[:\-–—]?\s*(\d{2}\/\d{2}\/\d{4})/i);
      if (resMatch && parseIndianDate(resMatch[1])) {
        result.resultDate = resMatch[1];
      }

      if (!result.deadline && !result.exam && !result.resultDate) {
        const anyDate = clean.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
        if (anyDate && parseIndianDate(anyDate[1])) {
          const milestone = detectLifecycleMilestoneType(clean);
          if (milestone === "RESULT") result.resultDate = anyDate[1];
          else if (milestone === "ADMIT_CARD" || milestone === "EXAM_DATE" || milestone === "ANSWER_KEY") result.exam = anyDate[1];
          // Never guess an unlabeled date (like Starting Date / Updated On) as an application Deadline
        }
      }

      return result;
    }

    function isHistoricalYearMismatchDeadline(title = "", deadlineStr = "") {
      const mYear = String(title || "").match(/\b(202[0-7])\b/g);
      const dd = parseIndianDate(deadlineStr);
      if (!mYear || !dd) return false;
      const maxTitleYear = Math.max(...mYear.map(Number));
      return maxTitleYear <= 2025 && dd.getFullYear() >= 2026 && dd.getMonth() >= 2;
    }

    function sanitizeLegacyMilestoneRecords(recordList) {
      if (!Array.isArray(recordList)) return false;
      let mutated = false;
      const todayStr = new Date().toLocaleDateString("en-IN");

      for (const rec of recordList) {
        if (!rec || !rec.title) continue;
        const origTitle = String(rec.title).trim();
        const milestone = detectLifecycleMilestoneType(origTitle);
        const cleanBaseTitle = normalizeBaseRecruitmentTitle(origTitle);

        if (cleanBaseTitle && cleanBaseTitle !== origTitle) {
          rec.title = cleanBaseTitle;
          mutated = true;
        }
        if (rec.category === "ADMISSION" && typeof isStrictAdmissionTitle === "function" && !isStrictAdmissionTitle(rec.title, rec.remarks || "")) {
          rec.category = "JOB";
          mutated = true;
        }
        if (rec.experience === "Fresher" && /\b(sco|specialist\s*cadre|ldce|min\.?\s*\d+\s*yr|post[- ]qualification\s*exp)\b/i.test(`${rec.title} ${rec.eligibility || ""}`)) {
          rec.experience = "Experienced";
          mutated = true;
        }

        if (milestone) {
          if (milestone === "ADMIT_CARD") rec.admitCardFlag = true;
          else if (milestone === "RESULT") rec.resultFlag = true;
          else if (milestone === "ANSWER_KEY") rec.answerKeyFlag = true;

          if (/^(completed|declared|admit\s*card\s*out|closed\s*\(past\))$/i.test(String(rec.exam || "").trim())) {
            rec.exam = "-";
            mutated = true;
          }
          if (/^(declared|closed\s*\(past\))$/i.test(String(rec.resultDate || "").trim())) {
            rec.resultDate = "-";
            mutated = true;
          }
          if (rec.deadline === todayStr || (rec.start && rec.deadline && rec.start === rec.deadline)) {
            rec.deadline = "-";
            rec.deadlineTime = "-";
            if (rec.status === "Pending") {
              rec.status = "Skipped";
            }
            mutated = true;
          }
        }
        if (/check\s*portal/i.test(String(rec.fees || ""))) {
          rec.fees = "-";
          mutated = true;
        }
        if (rec.exam) {
          const cleanedExam = String(rec.exam).replace(/\s*\((?:held|tier-\d+\s*held)\)/gi, "").trim();
          if (cleanedExam !== rec.exam) { rec.exam = cleanedExam; mutated = true; }
        }
        if (rec.resultDate) {
          const cleanedRes = String(rec.resultDate).replace(/\s*\((?:declared|final\s*out|prelims\s*out|interview\s*list)\)/gi, "").trim();
          if (cleanedRes !== rec.resultDate) { rec.resultDate = cleanedRes; mutated = true; }
        }
      }

      return mutated;
    }

    function createStableHashId(str) {
      let hash = 2166136261;
      for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i);
        hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
      }
      return "live-" + (hash >>> 0).toString(36);
    }

    function getCurrentMonthCode(dateObj = new Date()) {
      const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
      const m = monthNames[dateObj.getMonth()] || "DEC";
      const yy = String(dateObj.getFullYear()).slice(-2);
      const code = `${m}${yy}`;
      return ALL_MONTHS.includes(code) ? code : "DEC26";
    }

    const ALL_MONTHS = ["ALL", "JAN27", "DEC26", "NOV26", "OCT26", "SEP26", "AUG26", "JUL26", "MAY26", "APR26", "MAR26", "FEB26", "JAN26"];

    const PORTAL_PRIORITY_ORDER = [
      "SARKARI NETWORK",
      "SARKARI RESULT CM",
      "SARKARI ROJGAR",
      "CAREERPOWER",
      "SARKARI HUB",
      "ADDA247",
      "MADE EASY"
    ];

    function getPortalPriorityRank(portalName) {
      const normalized = String(portalName || "").toUpperCase().trim();
      if (normalized === "SARKARI RESULT") return 1;
      if (normalized === "RESULT BHARAT" || normalized === "TESTBOOK") return 0;
      if (normalized === "MEDICO") return PORTAL_PRIORITY_ORDER.indexOf("MADE EASY");
      const idx = PORTAL_PRIORITY_ORDER.indexOf(normalized);
      return idx === -1 ? 99 : idx;
    }

    const DEFAULT_PORTAL_SOURCES = [
      {
        name: "SARKARI NETWORK",
        url: "https://sarkarinetwork.com/todays-updates/",
        wpApi: "https://sarkarinetwork.com/wp-json/wp/v2/posts?per_page=12",
        stream: "NON-TECH",
        locked: true
      },
      {
        name: "SARKARI RESULT CM",
        url: "https://sarkariresult.com.cm/",
        wpApi: "https://sarkariresult.com.cm/wp-json/wp/v2/posts?per_page=12",
        stream: "NON-TECH",
        locked: true
      },
      {
        name: "SARKARI ROJGAR",
        url: "https://sarkarirojgar.com.in/all-india-jobs/",
        wpApi: "https://sarkarirojgar.com.in/wp-json/wp/v2/posts?per_page=15",
        stream: "NON-TECH",
        locked: true
      },
      {
        name: "CAREERPOWER",
        url: "https://www.careerpower.in/government-jobs.html",
        wpApi: "https://www.careerpower.in/blog/wp-json/wp/v2/posts?per_page=12",
        stream: "NON-TECH",
        locked: true
      },
      {
        name: "SARKARI HUB",
        url: "https://sarkarihub.net/",
        wpApi: "https://sarkarihub.net/wp-json/wp/v2/posts?per_page=12",
        stream: "NON-TECH",
        locked: true
      },
      {
        name: "ADDA247",
        url: "https://www.adda247.com/jobs/latest-post/",
        wpApi: "https://www.adda247.com/wp-json/wp/v2/posts?per_page=12",
        stream: "NON-TECH",
        locked: true
      },
      {
        name: "MADE EASY",
        url: "https://www.madeeasy.in/latest-govt-engineering-jobs",
        wpApi: "https://www.madeeasy.in/blog/wp-json/wp/v2/posts?per_page=12",
        stream: "ENGG",
        locked: true
      }
    ];

    const NOTIFICATIONS_STORAGE_KEY = "rd_pro_notifications_v1";
    const ARCHIVED_NOTIFS_STORAGE_KEY = "rd_pro_archived_notifications_v1";
    const DISMISSED_NOTIFS_STORAGE_KEY = "rd_pro_dismissed_notifications_v1";
    const MAX_NOTIF_HISTORY = 100;

    let appNotifications = [];
    let archivedNotifications = [];
    let dismissedNotificationIds = [];
    let drawerViewMode = "all"; // "all" | "archive" | "unread" | "starred"
    let deferredInstallPrompt = null;

    // MASTER_RECORDS loaded from ./master-data.js


    let records = [];
    let trashedRecords = [];
    let trashedNews = [];
    let permanentlyDeletedKeys = [];
    const TRASH_RECORDS_STORAGE_KEY = "rd_pro_trashed_records_v1";
    const TRASH_NEWS_STORAGE_KEY = "rd_pro_trashed_news_v1";
    const PERM_DELETED_KEYS_STORAGE_KEY = "rd_pro_perm_deleted_keys_v1";
    const TIME_VERSIONS_STORAGE_KEY = "rd_pro_time_versions_v1";
    const AUTO_BACKUP_SETTINGS_KEY = "rd_pro_autobackup_settings_v1";
    const AUTO_BACKUP_VAULT_KEY = "rd_pro_autobackup_vault_v1";
    const MAX_TIME_VERSIONS = 35;
    let timeVersionHistory = [];
    let currentTimeVersionIndex = -1;
    let isRestoringTimeVersion = false;
    let autoBackupEnabled = true;
    let autoBackupLastSavedAt = "";
    let autoBackupDownloadFileEnabled = false;
    let currentTab = (() => {
      try {
        return sessionStorage.getItem("rd_active_tab") || "dashboard";
      } catch (_e) {
        return "dashboard";
      }
    })();
    let currentMonth = "ALL";
    let urgentOnlyFilter = false;
    let quickChipFilter = "ALL";
    let quickTrackFilter = "ALL";
    let newsChipFilter = "ALL";
    let notifPriorityFilter = "ALL";
    let userPrefs = {
      themeMode: "light",
      fontScale: 100,
      showKpis: true,
      compact: false,
      hideSkipped: false,
      sortBy: "default"
    };
    let activityLog = [];
    const runtimeDiagnostics = {
      bootStartMs: (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now(),
      bootMs: 0,
      lastCloudSyncMs: 0,
      lastCloudSyncTime: "",
      errors: []
    };
    let realtimeChannel = null;
    let realtimeStatus = "standby";
    let pendingCloudPush = false;

    function captureRuntimeError(source, msg) {
      try {
        const entry = {
          time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          source: String(source || "runtime"),
          message: String(msg || "Unknown error").slice(0, 140)
        };
        runtimeDiagnostics.errors.unshift(entry);
        if (runtimeDiagnostics.errors.length > 20) runtimeDiagnostics.errors.length = 20;
        renderSystemHealthUi();
      } catch (_ignore) {}
    }

    if (typeof window !== "undefined") {
      window.addEventListener("error", function(ev) {
        if (ev && ev.message) captureRuntimeError("window.error", ev.message);
      });
      window.addEventListener("unhandledrejection", function(ev) {
        const reason = ev && ev.reason;
        const msg = (reason && reason.message) ? reason.message : String(reason || "Promise rejected");
        captureRuntimeError("promise", msg);
      });
    }

    function logActivity(action, detail, extraMeta = null) {
      try {
        const customTs = Number(extraMeta && extraMeta.ts) || 0;
        const dObj = customTs > 0 ? new Date(customTs) : new Date();
        const entry = {
          ts: customTs > 0 ? customTs : Date.now(),
          time: (extraMeta && extraMeta.time) ? String(extraMeta.time) : dObj.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
          date: (extraMeta && extraMeta.date) ? String(extraMeta.date) : dObj.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
          action: String(action || "Update"),
          portal: (extraMeta && extraMeta.portal) ? String(extraMeta.portal).toUpperCase().trim() : "",
          recordId: (extraMeta && extraMeta.recordId) ? String(extraMeta.recordId) : "",
          detail: String(detail || "").slice(0, 90)
        };
        activityLog.unshift(entry);
        if (activityLog.length > 50) activityLog.length = 50;
        renderActivityLogUi();
      } catch (_ignore) {}
    }

    function logRecruitmentAddedActivity(rec, sourcePortal = "", customTs = 0) {
      try {
        if (!rec || !rec.title) return;
        const recId = String(rec.id || "");
        const portalName = String(sourcePortal || rec.portal || "PORTAL").toUpperCase().trim() || "PORTAL";
        const cleanTitle = normalizeRecruitmentTitle(rec.title).slice(0, 90) || String(rec.title).slice(0, 90);
        const alreadyLogged = Array.isArray(activityLog) && activityLog.some(item =>
          item && ((recId && item.recordId === recId) || (item.portal === portalName && item.detail === cleanTitle && String(item.action || "").indexOf("Added") === 0))
        );
        if (alreadyLogged) return;
        const resolvedTs = Number(customTs || rec.addedAt || rec.discoveredAt || 0) || Date.now();
        logActivity("Added Recruitment", cleanTitle, {
          ts: resolvedTs,
          date: rec.addedDate ? String(rec.addedDate) : "",
          time: rec.addedTime ? String(rec.addedTime) : "",
          portal: portalName,
          recordId: recId
        });
      } catch (_ignore) {}
    }

    function syncMasterNewAdditionsToActivity() {
      try {
        const list = Array.isArray(records) ? records : [];
        let changed = false;
        for (const rec of list) {
          if (rec && Number(rec.addedAt) > 0) {
            const beforeLen = activityLog.length;
            logRecruitmentAddedActivity(rec, rec.portal, rec.addedAt);
            if (activityLog.length !== beforeLen) changed = true;
          }
        }
        if (changed) renderActivityLogUi();
      } catch (_ignore) {}
    }

    function getPortalSyncActivityEntries() {
      const rawHistory = (typeof PORTAL_SYNC_HISTORY !== "undefined" && Array.isArray(PORTAL_SYNC_HISTORY))
        ? PORTAL_SYNC_HISTORY
        : [];
      return rawHistory.map(item => ({
        ts: Number(item && item.ts) || 0,
        date: String((item && item.date) || ""),
        time: String((item && item.time) || ""),
        portal: String((item && item.portal) || "PORTAL"),
        detail: String((item && item.detail) || ""),
        status: String((item && item.status) || "synced")
      }));
    }

    function renderActivityLogUi() {
      const listEl = document.getElementById("hub-activity-list");
      const badgeEl = document.getElementById("hub-activity-count-badge");
      const userEntries = Array.isArray(activityLog) ? [...activityLog].sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0)) : [];

      if (badgeEl) badgeEl.textContent = String(userEntries.length);
      if (!listEl) return;
      if (userEntries.length === 0) {
        listEl.innerHTML = `<div class="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-[10.5px] text-slate-500 dark:text-slate-400 text-center">No private account activity logged yet.</div>`;
        return;
      }

      listEl.innerHTML = userEntries.slice(0, 35).map(item => `
        <div class="px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/75 border border-slate-200/70 dark:border-slate-700/70 flex items-start justify-between gap-2 text-[10px]">
          <div class="min-w-0">
            <span class="font-bold text-indigo-700 dark:text-indigo-300">${escapeHtml(item.action)}</span>
            ${item.portal ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[8.5px] font-bold uppercase align-middle">${escapeHtml(item.portal)}</span>` : ""}
            ${item.detail ? `<span class="text-slate-600 dark:text-slate-300"> — ${escapeHtml(item.detail)}</span>` : ""}
          </div>
          <span class="text-[9.5px] text-slate-400 shrink-0 tabular-nums whitespace-nowrap">${escapeHtml(item.date || "")} ${escapeHtml(item.time || "")}</span>
        </div>
      `).join("");
    }

    function clearActivityLog() {
      activityLog = [];
      renderActivityLogUi();
      persistData();
      showToast("Activity history cleared.");
    }

    function renderSystemHealthUi() {
      const pill = document.getElementById("hub-health-pill");
      const grid = document.getElementById("hub-health-metrics-grid");
      const errList = document.getElementById("hub-error-trace-list");
      const errCount = runtimeDiagnostics.errors.length;
      if (pill) {
        if (errCount > 0) {
          pill.textContent = `${errCount} Alert${errCount > 1 ? "s" : ""}`;
          pill.className = "px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 text-[9px] font-bold";
        } else {
          pill.textContent = "Healthy";
          pill.className = "px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 text-[9px] font-bold";
        }
      }
      if (grid) {
        const netLabel = (typeof navigator !== "undefined" && navigator.onLine === false) ? "Offline" : "Online";
        const bootStr = runtimeDiagnostics.bootMs ? `${Math.round(runtimeDiagnostics.bootMs)} ms` : "Ready";
        const syncStr = runtimeDiagnostics.lastCloudSyncMs ? `${Math.round(runtimeDiagnostics.lastCloudSyncMs)} ms` : "--";
        grid.innerHTML = `
          <div class="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700"><span class="text-slate-400 block text-[9px]">Boot Time</span><strong class="text-slate-800 dark:text-slate-100 tabular-nums">${escapeHtml(bootStr)}</strong></div>
          <div class="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700"><span class="text-slate-400 block text-[9px]">Cloud Sync Latency</span><strong class="text-slate-800 dark:text-slate-100 tabular-nums">${escapeHtml(syncStr)}</strong></div>
          <div class="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700"><span class="text-slate-400 block text-[9px]">Network / Queue</span><strong class="text-slate-800 dark:text-slate-100">${netLabel}${pendingCloudPush ? " (Queued)" : ""}</strong></div>
          <div class="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700"><span class="text-slate-400 block text-[9px]">Realtime Socket</span><strong class="text-slate-800 dark:text-slate-100 uppercase">${escapeHtml(realtimeStatus)}</strong></div>
        `;
      }
      if (errList) {
        const portalLogs = getPortalSyncActivityEntries();
        const latestSyncLabel = portalLogs.length > 0
          ? `${escapeHtml(portalLogs[0].date)} ${escapeHtml(portalLogs[0].time)}`
          : "Scheduled (06:00 AM IST start)";
        const syncHeaderHtml = `
          <div class="px-2 py-1 rounded-lg bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-between gap-2 text-[9.5px] font-semibold text-indigo-700 dark:text-indigo-300">
            <span>Global 3h Auto-Sync (All Portals)</span>
            <span class="shrink-0 tabular-nums">${latestSyncLabel}</span>
          </div>
        `;
        const portalRowsHtml = portalLogs.slice(0, 12).map(p => {
          const isSkip = p.status === "skipped";
          const pill = isSkip
            ? `<span class="px-1.5 py-0.5 rounded text-[8.5px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 shrink-0">RETRY</span>`
            : `<span class="px-1.5 py-0.5 rounded text-[8.5px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">SYNCED</span>`;
          return `
            <div class="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/75 border border-slate-200/70 dark:border-slate-700/70 flex items-start justify-between gap-2 text-[9.5px]">
              <div class="min-w-0 flex items-start gap-1.5">
                ${pill}
                <div class="min-w-0">
                  <span class="font-bold text-slate-700 dark:text-slate-200">${escapeHtml(p.portal)}</span>
                  ${p.detail ? `<span class="text-slate-500 dark:text-slate-400"> — ${escapeHtml(p.detail)}</span>` : ""}
                </div>
              </div>
              <span class="text-[9px] text-slate-400 shrink-0 tabular-nums whitespace-nowrap">${escapeHtml(p.date)} ${escapeHtml(p.time)}</span>
            </div>
          `;
        }).join("");
        const errHtml = errCount === 0
          ? `<div class="p-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-[10px] text-emerald-700 dark:text-emerald-300 text-center font-medium">Zero runtime errors recorded.</div>`
          : runtimeDiagnostics.errors.map(e => `
            <div class="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-[9.5px]">
              <div class="flex justify-between font-bold text-rose-700 dark:text-rose-300"><span>${escapeHtml(e.source)}</span><span>${escapeHtml(e.time)}</span></div>
              <div class="text-slate-700 dark:text-slate-200 break-words">${escapeHtml(e.message)}</div>
            </div>
          `).join("");
        errList.innerHTML = errHtml + syncHeaderHtml + portalRowsHtml;
      }
    }

    function runSystemHealthCheck() {
      const okData = Array.isArray(records) && records.length > 0;
      const okStorage = typeof getSafeAuthStorage === "function" && Boolean(getSafeAuthStorage());
      logActivity("Health Check", `${records.length} cards, Net=${(navigator && navigator.onLine) ? "Online" : "Offline"}`);
      renderSystemHealthUi();
      showToast(okData ? `Diagnostics OK: ${records.length} cards loaded (${Math.round(runtimeDiagnostics.bootMs || 0)}ms boot). Storage=${okStorage ? "Ready" : "Memory"}` : "Data array empty!");
    }

    function clearRuntimeErrors() {
      runtimeDiagnostics.errors = [];
      renderSystemHealthUi();
      showToast("Runtime error trace cleared.");
    }

    function applyThemeFromMode() {
      let useDark = false;
      if (userPrefs.themeMode === "dark") {
        useDark = true;
      } else if (userPrefs.themeMode === "system" && typeof window !== "undefined" && window.matchMedia) {
        useDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      }
      document.documentElement.classList.toggle("dark", useDark);
      ["light", "dark", "system"].forEach(m => {
        const btn = document.getElementById(`theme-btn-${m}`);
        if (!btn) return;
        const active = userPrefs.themeMode === m;
        btn.className = active
          ? "py-1.5 rounded-lg border text-[10.5px] font-bold bg-indigo-600 text-white border-indigo-600 shadow-2xs transition"
          : "py-1.5 rounded-lg border text-[10.5px] font-semibold bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-indigo-50 transition";
      });
    }

    function setThemeMode(mode) {
      if (mode !== "light" && mode !== "dark" && mode !== "system") mode = "light";
      userPrefs.themeMode = mode;
      applyThemeFromMode();
      logActivity("Theme Updated", mode.toUpperCase());
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
      showToast(`Theme set to ${mode.toUpperCase()}`);
    }

    function applyUserPrefsToUi() {
      applyThemeFromMode();
      const sc = Math.max(50, Math.min(150, Number(userPrefs.fontScale) || 100));
      const scaleFactor = sc / 100;
      if (document && document.documentElement && document.documentElement.style) {
        if (typeof document.documentElement.style.setProperty === "function") {
          document.documentElement.style.setProperty("--rd-ui-scale", String(scaleFactor));
        } else {
          document.documentElement.style["--rd-ui-scale"] = String(scaleFactor);
        }
      }
      const mainEl = (document && document.querySelector) ? document.querySelector("main") : null;
      if (mainEl && mainEl.style) {
        mainEl.style.zoom = String(scaleFactor);
      }
      const bottomTabsEl = (document && document.getElementById) ? document.getElementById("desktop-tabs") : null;
      if (bottomTabsEl && bottomTabsEl.style) {
        bottomTabsEl.style.zoom = String(scaleFactor);
      }
      const decBtn = document.getElementById("font-dec-btn");
      const incBtn = document.getElementById("font-inc-btn");
      if (decBtn) {
        decBtn.disabled = sc <= 50;
        decBtn.style.opacity = sc <= 50 ? "0.4" : "";
      }
      if (incBtn) {
        incBtn.disabled = sc >= 150;
        incBtn.style.opacity = sc >= 150 ? "0.4" : "";
      }
      const kpiStrip = document.getElementById("kpi-strip-section");
      if (kpiStrip) kpiStrip.classList.toggle("hidden", !userPrefs.showKpis);

      const kpiBtn = document.getElementById("pref-kpi-btn");
      if (kpiBtn) kpiBtn.textContent = `KPI Strip: ${userPrefs.showKpis ? "Shown" : "Hidden"}`;

      const densBtn = document.getElementById("pref-density-btn");
      if (typeof syncHubNotifToggleUi === "function") syncHubNotifToggleUi();
      if (densBtn) densBtn.textContent = `View: ${userPrefs.compact ? "Compact" : "Standard"}`;

      const skipBtn = document.getElementById("pref-skipped-btn");
      if (skipBtn) skipBtn.textContent = `Skipped: ${userPrefs.hideSkipped ? "Hidden" : "Shown"}`;

      const sortSel = document.getElementById("pref-sort-select");
      if (sortSel) sortSel.value = userPrefs.sortBy || "default";
    }

    function toggleDashboardPref(prefKey) {
      if (prefKey === "showKpis") userPrefs.showKpis = !userPrefs.showKpis;
      else if (prefKey === "compact") userPrefs.compact = !userPrefs.compact;
      else if (prefKey === "hideSkipped") userPrefs.hideSkipped = !userPrefs.hideSkipped;
      applyUserPrefsToUi();
      renderApp();
      logActivity("Widget Preference", `${prefKey}=${String(userPrefs[prefKey])}`);
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function setDashboardSortPref(sortVal) {
      userPrefs.sortBy = sortVal || "default";
      applyUserPrefsToUi();
      renderApp();
      logActivity("Sort Order", userPrefs.sortBy);
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function syncActiveTabHighlight(tabKey) {
      document.querySelectorAll(".nav-tab").forEach(btn => {
        const tabName = btn.getAttribute("data-tab");
        const active = tabName === tabKey;
        const iconWrap = btn.querySelector(".nav-icon-wrap");
        btn.className = active
          ? "nav-tab group relative flex flex-col items-center justify-center py-1.5 px-1 rounded-full text-[10px] font-bold tracking-wide transition-all duration-300 bg-gradient-to-b from-indigo-50/95 via-violet-50/85 to-indigo-100/75 dark:from-indigo-500/25 dark:via-violet-500/20 dark:to-indigo-600/25 text-indigo-700 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-400/35 shadow-[0_4px_16px_-2px_rgba(99,102,241,0.28),inset_0_1px_0_0_rgba(255,255,255,0.9)] dark:shadow-[0_4px_18px_-2px_rgba(99,102,241,0.36)]"
          : "nav-tab group relative flex flex-col items-center justify-center py-1.5 px-1 rounded-full text-[10px] font-semibold tracking-wide transition-all duration-300 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 border border-transparent active:scale-95";
        if (iconWrap) {
          iconWrap.className = active
            ? "nav-icon-wrap w-6 h-6 rounded-full flex items-center justify-center mb-0.5 transition-all duration-300 bg-gradient-to-tr from-indigo-500 to-violet-500 text-white shadow-[0_3px_10px_-1px_rgba(99,102,241,0.45)]"
            : "nav-icon-wrap w-6 h-6 rounded-full flex items-center justify-center mb-0.5 transition-all duration-300 text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300";
        }
      });
    }

    function reconcileZeroResultFiltersAfterTypeSwitch(kind) {
      const searchEl = document.getElementById("global-search");
      const hasSearch = Boolean(searchEl && searchEl.value.trim());
      if (hasSearch || getFilteredRecords().length > 0) return;

      if (kind === "chip") quickTrackFilter = "ALL";
      else if (kind === "track") quickChipFilter = "ALL";
      if (getFilteredRecords().length > 0) return;

      if (currentTab !== "dashboard") {
        currentTab = "dashboard";
        syncActiveTabHighlight("dashboard");
      }
      if (getFilteredRecords().length > 0) return;

      const streamEl = document.getElementById("filter-stream");
      if (streamEl && streamEl.value !== "ALL") streamEl.value = "ALL";
      if (getFilteredRecords().length > 0) { renderMonthPills(); return; }

      if (currentMonth !== "ALL") currentMonth = "ALL";
      const portalEl = document.getElementById("filter-portal");
      if (portalEl && portalEl.value !== "ALL") portalEl.value = "ALL";
      const statusEl = document.getElementById("filter-status");
      if (statusEl && statusEl.value !== "ALL") statusEl.value = "ALL";
      urgentOnlyFilter = false;
      renderMonthPills();
    }

    function setQuickChipFilter(val) {
      if (!val || val === "ALL") {
        quickChipFilter = "ALL";
        quickTrackFilter = "ALL";
        if (currentTab === "jobs" || currentTab === "admissions" || currentTab === "results") {
          currentTab = "dashboard";
          syncActiveTabHighlight("dashboard");
        }
      } else {
        quickChipFilter = (quickChipFilter === val) ? "ALL" : val;
        if (quickChipFilter !== "ALL" && (currentTab === "jobs" || currentTab === "admissions" || currentTab === "results")) {
          currentTab = "dashboard";
          syncActiveTabHighlight("dashboard");
        }
      }
      reconcileZeroResultFiltersAfterTypeSwitch("chip");
      renderApp();
    }

    function setQuickTrackFilter(val) {
      quickTrackFilter = (quickTrackFilter === val || !val || val === "ALL") ? "ALL" : val;
      if (currentTab === "results") {
        currentTab = "dashboard";
        syncActiveTabHighlight("dashboard");
      }
      const streamEl = document.getElementById("filter-stream");
      if (streamEl && streamEl.value !== "ALL") {
        const isTechStream = streamEl.value === "TECH_PG" || streamEl.value === "TECH_UG" || streamEl.value === "ENGG_CS" || streamEl.value === "ENGG_DA";
        if (((quickTrackFilter === "TECH" || quickTrackFilter === "CSDA") && !isTechStream) || (quickTrackFilter === "NONTECH" && isTechStream)) {
          streamEl.value = "ALL";
          renderMonthPills();
        }
      }
      reconcileZeroResultFiltersAfterTypeSwitch("track");
      renderApp();
    }

    function isCsDaEligibleRecord(rec) {
      if (!rec) return false;
      if (rec.stream === "ENGG_CS" || rec.stream === "ENGG_DA") return true;
      const qual = `${getEligibilityLabel(rec)} ${rec.eligibility || ""}`.toLowerCase();
      const hay = `${qual} ${rec.title || ""} ${rec.remarks || ""}`.toLowerCase();
      return /\b(computer\s*science|cse|cs\s*\/\s*it|cs\/it|csa|information\s*technology|it\s*officer|data\s*scien|artificial\s*intelligence|\bai\b|machine\s*learning|\bml\b|\bda\b|gate\s*(?:cs|da)|bca|mca|b\.?sc\s*(?:it|cs|computer)|m\.?sc\s*(?:it|cs|computer)|b\.?tech.*(?:cs|it|ai|data)|m\.?tech.*(?:cs|it|ai|data)|b\.?tech|b\.?e\.?|software|programmer|nielit|nic\b|meity|c-?dac|pgee|scientist)\b/i.test(hay) &&
        !/\b(10th\s*\+\s*iti)\b/i.test(qual);
    }

    function isTechRecord(rec) {
      if (!rec) return false;
      if (rec.stream === "TECH_PG" || rec.stream === "TECH_UG" || rec.stream === "ENGG_CS" || rec.stream === "ENGG_DA" || rec.stream === "ENGG") return true;
      const qual = `${getEligibilityLabel(rec)} ${rec.eligibility || ""} ${rec.title || ""}`.toLowerCase();
      return /\b(b\.?tech|b\.?e\.?|m\.?tech|m\.?e\.?|bca|mca|b\.?sc\s*(?:it|cs|computer)|m\.?sc\s*(?:it|cs|computer)|computer\s*science|cse|cs\s*\/\s*it|cs\/it|information\s*technology|gate\s*(?:cs|da)|data\s*scien|artificial\s*intelligence|\bai\b|machine\s*learning|scientist\s*\/?\s*engineer|software)\b/i.test(qual);
    }

    function setNewsChipFilter(val) {
      newsChipFilter = val || "ALL";
      renderApp();
    }

    function renderQuickFilterChipsBar() {
      const bar = document.getElementById("quick-filter-chips-bar");
      if (!bar) return;
      const mkBtnCls = (active) => active
        ? "px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-[10.5px] font-bold uppercase tracking-tight border transition whitespace-nowrap shrink-0 bg-indigo-600 text-white border-indigo-600 shadow-2xs"
        : "px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-[10.5px] font-bold uppercase tracking-tight border transition whitespace-nowrap shrink-0 bg-white/90 hover:bg-indigo-50 dark:bg-slate-800/90 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-indigo-100/90 dark:border-slate-700";

      const isNews = currentTab === "results";
      if (isNews) {
        const newsItems = [
          { id: "ALL", label: "ALL" },
          { id: "EXTENDED", label: "EXTENDED" },
          { id: "ADMIT", label: "ADMIT" },
          { id: "EXAM", label: "EXAM" },
          { id: "ANSWER", label: "ANSWER" },
          { id: "RESULT", label: "RESULT" }
        ];
        bar.innerHTML = newsItems.map(it => {
          const active = newsChipFilter === it.id;
          return `<button type="button" onclick="setNewsChipFilter('${it.id}')" class="${mkBtnCls(active)}">${escapeHtml(it.label)}</button>`;
        }).join("");
        return;
      }

      const allActive = quickChipFilter === "ALL" && quickTrackFilter === "ALL";
      bar.innerHTML = `
        <button type="button" id="chip-cat-all" onclick="setQuickChipFilter('ALL')" class="${mkBtnCls(allActive)}">ALL</button>
        <button type="button" id="chip-cat-job" onclick="setQuickChipFilter('JOB')" class="${mkBtnCls(quickChipFilter === "JOB")}">JOB</button>
        <button type="button" id="chip-cat-adm" onclick="setQuickChipFilter('ADMISSION')" class="${mkBtnCls(quickChipFilter === "ADMISSION")}">ADMISSION</button>
        <button type="button" id="chip-track-csda" onclick="setQuickTrackFilter('CSDA')" class="${mkBtnCls(quickTrackFilter === "CSDA")}">CS-DA</button>
        <button type="button" id="chip-track-tech" onclick="setQuickTrackFilter('TECH')" class="${mkBtnCls(quickTrackFilter === "TECH")}">TECH</button>
        <button type="button" id="chip-track-nontech" onclick="setQuickTrackFilter('NONTECH')" class="${mkBtnCls(quickTrackFilter === "NONTECH")}">NON-TECH</button>
      `;
    }

    function purgeAllNotificationsForRecord(recordId, recordTitle = "") {
      if (!recordId && !recordTitle) return false;
      const cleanTargetTitle = normalizeRecruitmentTitle(recordTitle || "").toLowerCase().trim();
      const targetCoreFp = getCoreApplicationFingerprint(recordTitle || "");

      const matchesTargetRecord = (notif) => {
        if (!notif) return false;
        if (recordId && notif.recordId === recordId) return true;
        if (recordId && typeof notif.id === "string" && notif.id.includes(recordId)) return true;
        if (cleanTargetTitle) {
          const nTitle = normalizeRecruitmentTitle(notif.title || "").toLowerCase().trim();
          if (nTitle && nTitle === cleanTargetTitle) return true;
        }
        if (targetCoreFp && targetCoreFp.length >= 6) {
          const nFp = getCoreApplicationFingerprint(notif.title || "");
          if (nFp && nFp === targetCoreFp) return true;
        }
        return false;
      };

      const prevActiveLen = appNotifications.length;
      const prevArchivedLen = archivedNotifications.length;
      const removedIds = [];

      appNotifications = appNotifications.filter(n => {
        if (matchesTargetRecord(n)) {
          if (n.id) removedIds.push(n.id);
          return false;
        }
        return true;
      });

      archivedNotifications = archivedNotifications.filter(n => {
        if (matchesTargetRecord(n)) {
          if (n.id) removedIds.push(n.id);
          return false;
        }
        return true;
      });

      removedIds.forEach(nid => {
        if (!dismissedNotificationIds.includes(nid)) {
          dismissedNotificationIds.push(nid);
        }
      });

      return appNotifications.length !== prevActiveLen || archivedNotifications.length !== prevArchivedLen;
    }

    function purgeOrphanAndTrashedNotifications() {
      const activeIds = new Set(records.map(r => r.id));
      const activeFps = new Set(
        records
          .map(r => getCoreApplicationFingerprint(r.title || ""))
          .filter(fp => fp && fp.length >= 6)
      );

      const isBelongingToActiveRecord = (notif) => {
        if (!notif) return false;
        if (notif.recordId && activeIds.has(notif.recordId)) return true;
        if (notif.recordId && !activeIds.has(notif.recordId)) return false;
        const fp = getCoreApplicationFingerprint(notif.title || "");
        if (fp && fp.length >= 6) return activeFps.has(fp);
        return false;
      };

      const prevLen = appNotifications.length + archivedNotifications.length;
      appNotifications = appNotifications.filter(isBelongingToActiveRecord);
      archivedNotifications = archivedNotifications.filter(isBelongingToActiveRecord);
      return (appNotifications.length + archivedNotifications.length) !== prevLen;
    }

    function moveRecordToTrash(id) {
      const idx = records.findIndex(r => r.id === id);
      if (idx === -1) return;
      const [removed] = records.splice(idx, 1);
      const trashedEntry = {
        ...removed,
        pinned: false,
        trashedAt: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
      };
      trashedRecords = [trashedEntry, ...trashedRecords.filter(t => t.id !== removed.id)];
      purgeAllNotificationsForRecord(removed.id, removed.title);
      purgeOrphanAndTrashedNotifications();
      persistData();
      persistTrashState();
      persistNotificationsState();
      if (currentCloudUser && getSupabaseClient()) {
        try {
          getSupabaseClient().from("user_applications").delete().eq("user_id", currentCloudUser.id).eq("record_id", removed.id).then(() => {}, () => {});
        } catch (_err) {}
      }
      recordTimeVersionSnapshot(`Moved to Trash: ${normalizeRecruitmentTitle(removed.title).slice(0, 28)}`);
      renderTrashBinList();
      renderMonthPills();
      renderApp();
      const drawer = document.getElementById("reminders-drawer");
      if (drawer && !drawer.classList.contains("hidden")) {
        renderNotificationsDrawerList();
      }
      showToast("Moved to Trash Bin & cleared all alerts, stars & archives.");
    }

    function restoreRecordFromTrash(id) {
      const idx = trashedRecords.findIndex(t => t.id === id);
      if (idx === -1) return;
      const [restored] = trashedRecords.splice(idx, 1);
      delete restored.trashedAt;
      const tokensToClear = new Set(getDeletedRecordTokens(restored));
      permanentlyDeletedKeys = permanentlyDeletedKeys.filter(k => !tokensToClear.has(k));
      dismissedNotificationIds = dismissedNotificationIds.filter(nid => !String(nid).includes(restored.id));

      if (!records.some(r => r.id === restored.id)) {
        records.unshift(restored);
      }
      persistData();
      persistTrashState();
      syncDeadlineNotifications();
      persistNotificationsState();
      recordTimeVersionSnapshot(`Restored from Trash: ${normalizeRecruitmentTitle(restored.title).slice(0, 26)}`);
      renderTrashBinList();
      renderMonthPills();
      renderApp();
      showToast("Application restored to dashboard!");
    }

    function permanentlyDeleteFromTrash(id) {
      const idx = trashedRecords.findIndex(t => t.id === id);
      if (idx === -1) return;
      const [removed] = trashedRecords.splice(idx, 1);
      const tokens = getDeletedRecordTokens(removed);
      tokens.forEach(tok => {
        if (!permanentlyDeletedKeys.includes(tok)) {
          permanentlyDeletedKeys.push(tok);
        }
      });
      purgeAllNotificationsForRecord(removed.id, removed.title);
      purgeOrphanAndTrashedNotifications();
      persistTrashState();
      persistNotificationsState();
      if (currentCloudUser && getSupabaseClient()) {
        try {
          getSupabaseClient().from("user_applications").delete().eq("user_id", currentCloudUser.id).eq("record_id", removed.id).then(() => {}, () => {});
        } catch (_err) {}
      }
      recordTimeVersionSnapshot(`Deleted Forever: ${normalizeRecruitmentTitle(removed.title).slice(0, 26)}`);
      renderTrashBinList();
      updateKpiCounts();
      const drawer = document.getElementById("reminders-drawer");
      if (drawer && !drawer.classList.contains("hidden")) {
        renderNotificationsDrawerList();
      }
      showToast("Permanently deleted & purged from alerts, stars & archive.");
    }

    function emptyTrashPermanently() {
      if (trashedRecords.length === 0 && trashedNews.length === 0) return;
      trashedRecords.forEach(item => {
        getDeletedRecordTokens(item).forEach(tok => {
          if (!permanentlyDeletedKeys.includes(tok)) {
            permanentlyDeletedKeys.push(tok);
          }
        });
        purgeAllNotificationsForRecord(item.id, item.title);
      });
      trashedNews.forEach(nItem => {
        const tok = `news:${nItem.id}`;
        if (!permanentlyDeletedKeys.includes(tok)) permanentlyDeletedKeys.push(tok);
      });
      trashedRecords = [];
      trashedNews = [];
      purgeOrphanAndTrashedNotifications();
      persistTrashState();
      persistNotificationsState();
      recordTimeVersionSnapshot("Emptied Trash Bin");
      renderTrashBinList();
      updateKpiCounts();
      if (currentTab === "results") renderApp();
      const drawer = document.getElementById("reminders-drawer");
      if (drawer && !drawer.classList.contains("hidden")) {
        renderNotificationsDrawerList();
      }
      showToast("Trash Bin emptied & purged from alerts, news, stars & archive.");
    }

    function moveNewsItemToTrash(newsId) {
      const allEntries = buildNewsFeedEntries(true);
      const target = allEntries.find(e => e.id === newsId);
      if (!target) return;
      const trashedEntry = {
        ...target,
        isNewsItem: true,
        trashedAt: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
      };
      trashedNews = [trashedEntry, ...trashedNews.filter(t => t.id !== newsId)];
      persistTrashState();
      renderTrashBinList();
      updateKpiCounts();
      if (currentTab === "results") renderNewsFeedView();
      showToast("News item moved to Trash Bin.");
    }

    function restoreNewsFromTrash(newsId) {
      const idx = trashedNews.findIndex(t => t.id === newsId);
      if (idx === -1) return;
      trashedNews.splice(idx, 1);
      const tok = `news:${newsId}`;
      permanentlyDeletedKeys = permanentlyDeletedKeys.filter(k => k !== tok);
      persistTrashState();
      renderTrashBinList();
      updateKpiCounts();
      if (currentTab === "results") renderNewsFeedView();
      showToast("News update restored!");
    }

    function permanentlyDeleteNewsFromTrash(newsId) {
      const idx = trashedNews.findIndex(t => t.id === newsId);
      if (idx === -1) return;
      trashedNews.splice(idx, 1);
      const tok = `news:${newsId}`;
      if (!permanentlyDeletedKeys.includes(tok)) permanentlyDeletedKeys.push(tok);
      persistTrashState();
      renderTrashBinList();
      updateKpiCounts();
      showToast("News item permanently deleted.");
    }

    let customPortalSources = [];
    let portalFetchDiagnostics = {};
    let pausedPortalUrls = new Set();
    let stoppedPortalUrls = new Set();
    const activePortalControllers = new Map();
    let isFetchingLivePortals = false;
    let stopFetchingRequested = false;
    let silentSyncTimerId = null;
    const PAUSED_PORTALS_STORAGE_KEY = "rd_pro_paused_portals_v1";

    let inMemoryPausedPortals = [];
    let inMemoryDailyPortalSuccess = {};
    let inMemorySlotHistory = {};
    let inMemoryAutoBackupVault = null;
    let inMemoryDeltaSyncTs = 0;

    function loadPausedPortals() {
      pausedPortalUrls = new Set(Array.isArray(inMemoryPausedPortals) ? inMemoryPausedPortals : []);
    }

    function persistPausedPortals() {
      inMemoryPausedPortals = Array.from(pausedPortalUrls);
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function isPortalSyncPaused(portalUrl) {
      return Boolean(portalUrl && pausedPortalUrls.has(portalUrl));
    }

    function togglePortalSyncPause(portalUrl, portalName = "") {
      if (!portalUrl) return;
      if (pausedPortalUrls.has(portalUrl)) {
        pausedPortalUrls.delete(portalUrl);
        stoppedPortalUrls.delete(portalUrl);
        persistPausedPortals();
        renderPortalFetchDiagnostics();
        if (typeof renderCustomPortalList === "function") renderCustomPortalList();
        showToast(`${portalName || "Portal"} sync resumed.`);
      } else {
        pausedPortalUrls.add(portalUrl);
        stopSinglePortalFetch(portalUrl, true);
        persistPausedPortals();
        renderPortalFetchDiagnostics();
        if (typeof renderCustomPortalList === "function") renderCustomPortalList();
        showToast(`${portalName || "Portal"} sync paused.`);
      }
    }

    function stopSinglePortalFetch(portalUrl, silent = false) {
      if (!portalUrl) return;
      stoppedPortalUrls.add(portalUrl);
      const ctrl = activePortalControllers.get(portalUrl);
      if (ctrl) {
        try { ctrl.abort(); } catch (_err) {}
        activePortalControllers.delete(portalUrl);
      }
      if ((portalFetchDiagnostics[portalUrl] && portalFetchDiagnostics[portalUrl].state === "fetching")) {
        const checkTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        portalFetchDiagnostics[portalUrl] = {
          ...(portalFetchDiagnostics[portalUrl] || {}),
          state: "stopped",
          time: checkTime,
          nextRetryAt: 0
        };
      }
      renderPortalFetchDiagnostics();
      if (!silent) showToast("Portal fetch stopped.");
    }

    function stopAllPortalFetches() {
      stopFetchingRequested = true;
      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      allSources.forEach(src => {
        stoppedPortalUrls.add(src.url);
        const ctrl = activePortalControllers.get(src.url);
        if (ctrl) {
          try { ctrl.abort(); } catch (_err) {}
          activePortalControllers.delete(src.url);
        }
        if ((portalFetchDiagnostics[src.url] && portalFetchDiagnostics[src.url].state === "fetching")) {
          const checkTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
          portalFetchDiagnostics[src.url] = {
            ...(portalFetchDiagnostics[src.url] || {}),
            state: "stopped",
            time: checkTime,
            nextRetryAt: 0
          };
        }
      });
      isFetchingLivePortals = false;
      const btn = document.getElementById("top-live-fetch-btn");
      const spinner = document.getElementById("top-fetch-spinner");
      if (btn) btn.classList.remove("opacity-85");
      if (spinner) spinner.classList.remove("animate-spin");
      renderPortalFetchDiagnostics();
      showToast("All portal fetches stopped.");
    }

    function setupDesktopPwaSupport() {
      try {
        function createPngAppIcon(size) {
          const canvas = document.createElement("canvas");
          if (!canvas || typeof canvas.getContext !== "function") return "";
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) return "";

          const r = Math.round(size * 0.22);
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.arcTo(size, 0, size, size, r);
          ctx.arcTo(size, size, 0, size, r);
          ctx.arcTo(0, size, 0, 0, r);
          ctx.arcTo(0, 0, size, 0, r);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, 0, size, size);
          grad.addColorStop(0, "#6366F1");
          grad.addColorStop(1, "#312E81");
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
          const docX = size * 0.25;
          const docY = size * 0.22;
          const docW = size * 0.40;
          const docH = size * 0.55;
          ctx.fillRect(docX, docY, docW, docH);

          ctx.strokeStyle = "#6366F1";
          ctx.lineWidth = Math.max(2, size * 0.045);
          ctx.lineCap = "round";
          [0.37, 0.49, 0.61].forEach((yf, idx) => {
            ctx.beginPath();
            ctx.moveTo(size * 0.33, size * yf);
            ctx.lineTo(size * (0.57 - idx * 0.04), size * yf);
            ctx.stroke();
          });

          const cx = size * 0.69;
          const cy = size * 0.67;
          const cr = size * 0.16;
          ctx.beginPath();
          ctx.arc(cx, cy, cr, 0, Math.PI * 2);
          ctx.fillStyle = "#10B981";
          ctx.fill();
          ctx.lineWidth = Math.max(2, size * 0.035);
          ctx.strokeStyle = "#312E81";
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx - cr * 0.42, cy);
          ctx.lineTo(cx - cr * 0.12, cy + cr * 0.32);
          ctx.lineTo(cx + cr * 0.45, cy - cr * 0.30);
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = Math.max(2, size * 0.045);
          ctx.stroke();

          return canvas.toDataURL("image/png");
        }

        const icon192 = createPngAppIcon(192);
        const icon512 = createPngAppIcon(512);
        const fallbackSvg = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" rx="44" fill="#4F46E5"/><rect x="46" y="42" width="76" height="106" rx="14" fill="#FFFFFF"/><circle cx="132" cy="128" r="32" fill="#10B981"/></svg>`
        );

        if ("serviceWorker" in navigator && /^https?:$/i.test(window.location.protocol)) {
          navigator.serviceWorker.register("./sw.js").catch(() => {});
        }
      } catch (e) {
        console.warn("PWA init safe fallback:", e);
      }

      window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
      });
    }

    async function triggerPwaAppInstall() {
      closeLogoPortalPopup();
      const isStandalone = (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
        (typeof navigator !== "undefined" && navigator.standalone === true);
      if (isStandalone) {
        showToast("Recruitment Diary is already installed on your device.");
        return;
      }
      if (deferredInstallPrompt) {
        try {
          deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice;
          if (choice && choice.outcome === "accepted") {
            showToast("Recruitment Diary installed on your device!");
          }
          deferredInstallPrompt = null;
          return;
        } catch (err) {
          console.warn("Install prompt fallback:", err);
        }
      }
      const ua = (typeof navigator !== "undefined" && navigator.userAgent) ? navigator.userAgent : "";
      if (window.self !== window.top) {
        showToast("Open this site directly in a standalone browser tab (HTTPS), then use your browser menu → Install App / Add to Home Screen.");
      } else if (/iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua)) {
        showToast("In Safari, tap Share (↑) → 'Add to Home Screen' to install Recruitment Diary.");
      } else if (/macintosh/i.test(ua) && /safari/i.test(ua) && !/chrome|chromium|edg/i.test(ua)) {
        showToast("In Safari, click File → 'Add to Dock' to install Recruitment Diary.");
      } else if (/firefox|fxios/i.test(ua)) {
        showToast("In Firefox, open the browser menu (⋮ / ☰) → 'Install' or 'Add app to Home screen'.");
      } else {
        showToast("Open your browser menu (⋮ / ⋯ / ☰) → 'Install app' or 'Add to Home screen' to install on any browser.");
      }
    }

    // ==================== 4-SLOT CALENDAR & REAL-TIME SCHEDULER ====================
    const CALENDAR_FETCH_SLOTS = [
      { id: "slot1_morning", label: "Morning", range: "06:00–10:29", startMin: 6 * 60, endMin: 10 * 60 + 29 },
      { id: "slot2_noon", label: "Midday", range: "10:30–15:29", startMin: 10 * 60 + 30, endMin: 15 * 60 + 29 },
      { id: "slot3_evening", label: "Evening", range: "15:30–19:29", startMin: 15 * 60 + 30, endMin: 19 * 60 + 29 },
      { id: "slot4_night", label: "Night", range: "19:30–23:59", startMin: 19 * 60 + 30, endMin: 23 * 60 + 59 }
    ];
    const SLOT_HISTORY_KEY = "rd_pro_calendar_slot_history_v1";
    const DAILY_PORTAL_SUCCESS_KEY = "rd_pro_daily_portal_success_v1";

    function getTodayIsoKey(dateObj = new Date()) {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }

    function getDailyPortalSuccessMap() {
      const todayKey = getTodayIsoKey();
      return inMemoryDailyPortalSuccess[todayKey] || {};
    }

    function markPortalSucceededToday(portalUrl) {
      if (!portalUrl) return;
      const todayKey = getTodayIsoKey();
      if (!inMemoryDailyPortalSuccess[todayKey]) inMemoryDailyPortalSuccess[todayKey] = {};
      inMemoryDailyPortalSuccess[todayKey][portalUrl] = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    }

    function formatCountdownSeconds(totalSec) {
      const safe = Math.max(0, Math.ceil(totalSec));
      const m = String(Math.floor(safe / 60)).padStart(2, "0");
      const s = String(safe % 60).padStart(2, "0");
      return `${m}:${s}`;
    }

    function getActiveCalendarSlot(now = new Date()) {
      const mins = now.getHours() * 60 + now.getMinutes();
      return CALENDAR_FETCH_SLOTS.find(s => mins >= s.startMin && mins <= s.endMin) || null;
    }

    function getSlotHistoryForToday() {
      const todayKey = getTodayIsoKey();
      return inMemorySlotHistory[todayKey] || {};
    }

    function markSlotCompletedForToday(slotId) {
      if (!slotId) return;
      const todayKey = getTodayIsoKey();
      if (!inMemorySlotHistory[todayKey]) inMemorySlotHistory[todayKey] = {};
      inMemorySlotHistory[todayKey][slotId] = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    }

    function renderLiveCalendarClockAndSlots() {
      const now = new Date();
      const dateEl = document.getElementById("live-calendar-date");
      const clockEl = document.getElementById("live-realtime-clock");
      const gridEl = document.getElementById("calendar-slots-grid");

      if (dateEl) {
        dateEl.textContent = `📅 ${now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`;
      }
      if (clockEl) {
        clockEl.textContent = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
      }
      if (gridEl) {
        const doneMap = getSlotHistoryForToday();
        const activeSlot = getActiveCalendarSlot(now);
        gridEl.innerHTML = CALENDAR_FETCH_SLOTS.map(slot => {
          const isDone = Boolean(doneMap[slot.id]);
          const isCurrent = activeSlot && activeSlot.id === slot.id;
          let badge = "• Wait";
          let style = "bg-white/80 dark:bg-slate-900/80 text-slate-500 border-slate-200/80 dark:border-slate-700/80";
          if (isDone) {
            badge = `✓ ${doneMap[slot.id]}`;
            style = "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300/70 dark:border-emerald-700/60";
          } else if (isCurrent) {
            badge = "⏳ Active";
            style = "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300/70 dark:border-amber-700/60";
          }
          return `
            <div class="px-2 py-1 rounded-lg border ${style} flex items-center justify-between gap-1">
              <span class="truncate">${slot.label}</span>
              <span class="shrink-0">${badge}</span>
            </div>
          `;
        }).join("");
      }
    }

    function checkAndTriggerScheduledSlotFetch() {
      if (isFetchingLivePortals) return;
      const now = new Date();
      const activeSlot = getActiveCalendarSlot(now);
      if (!activeSlot) return;
      const doneMap = getSlotHistoryForToday();
      if (doneMap[activeSlot.id]) return;

      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      const dailySuccessMap = getDailyPortalSuccessMap();
      const unfetchedPortals = allSources.filter(src => !dailySuccessMap[src.url]);

      if (unfetchedPortals.length === 0) {
        markSlotCompletedForToday(activeSlot.id);
        renderLiveCalendarClockAndSlots();
        return;
      }

      fetchAllPortalsDirectlyInBrowser(false, activeSlot.label, unfetchedPortals);
    }

    // ==================== STRICT COMPUTER SCIENCE ENGINEERING ELIGIBILITY FILTER ====================
    function isComputerScienceEligibleRecord(rec) {
      if (!rec) return false;
      if (rec.id && Array.isArray(MASTER_RECORDS) && MASTER_RECORDS.some(m => m.id === rec.id)) {
        return true;
      }
      const text = `${rec.title || ""} ${rec.remarks || ""} ${rec.stream || ""} ${rec.eligibility || ""}`.toLowerCase();

      const hasBtechCsIt = /\b(b\.?tech|b\.?e\.?|computer\s*science|cse|cs\s*\/\s*it|cs\/it|information\s*technology|it\s*officer|it\s*\/|systems|programmer|data\s*scien|software|artificial\s*intelligence|machine\s*learning|\bai\b|\bda\b|gate\s*(?:cs|da)|csa)\b/i.test(text);
      const hasMcaMention = /\b(mca|master\s*of\s*computer\s*applications)\b/i.test(text);
      const hasExplicitBtechCs = /\b(b\.?tech|b\.?e\.?|computer\s*science|cse|cs\s*\/\s*it|cs\/it|data\s*scien|artificial\s*intelligence|gate\s*(?:cs|da))\b/i.test(text);

      if (hasMcaMention && !hasExplicitBtechCs) {
        return false;
      }

      const isBoardOrDateSheetOrGeneral = /\b(10th|12th|10\+2|matric|intermediate|inter\s*level|higher\s*secondary|senior\s*secondary|date\s*sheet|datesheet|time\s*table|timetable|board\s*exam|cbse|icse|bseb|up\s*board|mp\s*board|rbse|hbse|constable|group\s*d|chsl|b\.?ed|tet\b|uptet|ctet|stet|ncet|itep|cmat|civil\s*judge|pcs\s*j|any\s*bachelor|graduate|clerk|assistant)\b/i.test(text);
      const isEnggOrTechText = rec.stream === "ENGG" || /\b(b\.?tech|b\.?e\.?|m\.?tech|m\.?e\.?|engineer|engineering|scientist|gate|polytechnic|apprentice|technical)\b/i.test(text);
      const hasOtherEnggBranchOnly = /\b(electrical|mechanical|civil|electronics|ece|eee|instrumentation|chemical|metallurgy|mining|automobile|aeronautical|biotech|textile|production|industrial\s*eng)\b/i.test(text);

      if (isBoardOrDateSheetOrGeneral && rec.stream !== "ENGG" && !hasOtherEnggBranchOnly) {
        return true;
      }

      if (hasOtherEnggBranchOnly && !hasBtechCsIt) {
        return false;
      }

      if (isEnggOrTechText && !hasBtechCsIt) {
        return false;
      }

      return true;
    }

    function isBoardDateSheetOrExamScheduleItem(rec) {
      if (!rec) return false;
      const text = `${rec.title || ""} ${rec.remarks || ""}`.toLowerCase();
      return /\b(date\s*sheet|datesheet|time\s*table|timetable|board\s*exam|intermediate|12th|10th|matric|cbse|icse|bseb|up\s*board|exam\s*schedule)\b/i.test(text);
    }

    function hasDecidedDeadline(rec) {
      if (!rec) return false;
      if (isBoardDateSheetOrExamScheduleItem(rec)) {
        return true;
      }
      if (!rec.deadline) return false;
      const dStr = String(rec.deadline).trim();
      if (!dStr || /^(soon|tba|to\s*be\s*announced|not\s*decided|n\/a|-|closed\s*\(past\))$/i.test(dStr)) {
        return false;
      }
      if (parseIndianDate(dStr) !== null) {
        return true;
      }
      return /\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}/i.test(dStr);
    }

    function loadTrashState() {
      try {
        const rawRec = localStorage.getItem(TRASH_RECORDS_STORAGE_KEY);
        const parsedRec = rawRec ? JSON.parse(rawRec) : null;
        if (Array.isArray(parsedRec)) trashedRecords = parsedRec;

        const rawNews = localStorage.getItem(TRASH_NEWS_STORAGE_KEY);
        const parsedNews = rawNews ? JSON.parse(rawNews) : null;
        if (Array.isArray(parsedNews)) trashedNews = parsedNews;

        const rawDel = localStorage.getItem(DELETED_KEYS_STORAGE_KEY);
        const parsedDel = rawDel ? JSON.parse(rawDel) : null;
        if (Array.isArray(parsedDel)) permanentlyDeletedKeys = parsedDel;
      } catch (_e) {}

      if (!Array.isArray(trashedRecords)) trashedRecords = [];
      if (!Array.isArray(trashedNews)) trashedNews = [];
      if (!Array.isArray(permanentlyDeletedKeys)) permanentlyDeletedKeys = [];
    }

    function persistTrashState() {
      try {
        localStorage.setItem(TRASH_RECORDS_STORAGE_KEY, JSON.stringify(trashedRecords));
        localStorage.setItem(TRASH_NEWS_STORAGE_KEY, JSON.stringify(trashedNews));
        localStorage.setItem(DELETED_KEYS_STORAGE_KEY, JSON.stringify(permanentlyDeletedKeys));
      } catch (_e) {}
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function getDeletedRecordTokens(item) {
      if (!item) return [];
      const tokens = [];
      if (item.id) tokens.push(`id:${String(item.id).trim()}`);
      if (item.detailsUrl) tokens.push(`url:${String(item.detailsUrl).trim().toLowerCase()}`);
      const fp = getCoreApplicationFingerprint(item.title || "");
      if (fp && fp.length >= 4) tokens.push(`fp:${fp}`);
      const cleanTitle = normalizeRecruitmentTitle(item.title || "").toLowerCase();
      if (cleanTitle) tokens.push(`title:${cleanTitle}`);
      return tokens;
    }

    function isRecordTrashedOrDeleted(item) {
      if (!item) return false;
      const candidateTokens = new Set(getDeletedRecordTokens(item));
      if (candidateTokens.size === 0) return false;

      if (typeof globalRemovedKeySet !== "undefined" && globalRemovedKeySet.size > 0) {
        for (const tok of candidateTokens) {
          if (globalRemovedKeySet.has(tok)) return true;
        }
      }
      for (const tr of trashedRecords) {
        const trTokens = getDeletedRecordTokens(tr);
        if (trTokens.some(tok => candidateTokens.has(tok))) return true;
      }
      for (const key of permanentlyDeletedKeys) {
        if (candidateTokens.has(key)) return true;
      }
      return false;
    }

    function isCurrentUserOwnerAccount() {
      const em = String((currentCloudUser && currentCloudUser.email) || "").trim().toLowerCase();
      return em === "pawanofficial2020@gmail.com";
    }

    function renderTrashBinList() {
      const listEl = document.getElementById("hub-trash-list");
      const badgeEl = document.getElementById("hub-trash-count-badge");
      const emptyBtn = document.getElementById("hub-empty-trash-btn");
      const globalWrap = document.getElementById("hub-global-hidden-wrap");
      const globalListEl = document.getElementById("hub-global-hidden-list");
      const totalTrashCount = trashedRecords.length + trashedNews.length;
      const isOwner = isCurrentUserOwnerAccount();
      if (badgeEl) {
        badgeEl.textContent = totalTrashCount;
        badgeEl.classList.toggle("hidden", totalTrashCount === 0);
      }
      if (emptyBtn) {
        emptyBtn.classList.toggle("hidden", totalTrashCount === 0);
      }
      if (!listEl) return;

      if (totalTrashCount === 0) {
        listEl.innerHTML = `<div class="py-2.5 px-2 text-center text-[10.5px] font-semibold text-slate-400">Personal Trash Bin is empty.</div>`;
      } else {
        const restoreIcon = `<svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 10h10a5 5 0 1 1 0 10H9M3 10l4-4M3 10l4 4"/></svg>`;
        const trashMeIcon = `<svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4h8v2m-1 0v14H9V6"/></svg>`;
        const globeDelIcon = `<svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path stroke-linecap="round" stroke-linejoin="round" d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`;

        const cardsHtml = trashedRecords.map(item => `
          <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
            <div class="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
              ${escapeHtml(normalizeRecruitmentTitle(item.title))}
            </div>
            <div class="text-[9.5px] font-semibold uppercase text-slate-400 truncate">CARD • ${escapeHtml(item.portal || "PORTAL")} • ${escapeHtml(item.trashedAt || "")}</div>
            <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button type="button" onclick="restoreRecordFromTrash('${escapeHtml(item.id)}')" aria-label="Restore" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[9.5px] font-bold transition whitespace-nowrap">
                ${restoreIcon}<span>Restore</span>
              </button>
              <button type="button" onclick="permanentlyDeleteFromTrash('${escapeHtml(item.id)}')" aria-label="Delete for Me" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[9.5px] font-bold transition whitespace-nowrap">
                ${trashMeIcon}<span>Delete for Me</span>
              </button>
              ${isOwner ? `<button type="button" onclick="permanentlyDeleteGloballyFromTrash('record','${escapeHtml(item.id)}')" aria-label="Delete Globally" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[9.5px] font-bold shadow-2xs transition whitespace-nowrap">
                ${globeDelIcon}<span>Delete Globally</span>
              </button>` : ""}
            </div>
          </div>
        `).join("");

        const newsHtml = trashedNews.map(item => `
          <div class="p-2.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/60 space-y-1.5">
            <div class="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
              📰 ${escapeHtml(item.title)}
            </div>
            <div class="text-[9.5px] font-semibold uppercase text-purple-600 dark:text-purple-300 truncate">NEWS • ${escapeHtml(item.portal || "PORTAL")} • ${escapeHtml(item.trashedAt || "")}</div>
            <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
              <button type="button" onclick="restoreNewsFromTrash('${escapeHtml(item.id)}')" aria-label="Restore" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[9.5px] font-bold transition whitespace-nowrap">
                ${restoreIcon}<span>Restore</span>
              </button>
              <button type="button" onclick="permanentlyDeleteNewsFromTrash('${escapeHtml(item.id)}')" aria-label="Delete for Me" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 dark:bg-slate-800 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[9.5px] font-bold transition whitespace-nowrap">
                ${trashMeIcon}<span>Delete for Me</span>
              </button>
              ${isOwner ? `<button type="button" onclick="permanentlyDeleteGloballyFromTrash('news','${escapeHtml(item.id)}')" aria-label="Delete Globally" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[9.5px] font-bold shadow-2xs transition whitespace-nowrap">
                ${globeDelIcon}<span>Delete Globally</span>
              </button>` : ""}
            </div>
          </div>
        `).join("");

        listEl.innerHTML = cardsHtml + newsHtml;
      }

      if (globalWrap && globalListEl) {
        if (isOwner && Array.isArray(globalRemovedEntries) && globalRemovedEntries.length > 0) {
          globalWrap.classList.remove("hidden");
          globalListEl.innerHTML = globalRemovedEntries.map(g => `
            <div class="p-2 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/50 flex items-center justify-between gap-2">
              <span class="text-[10px] font-semibold text-slate-700 dark:text-slate-200 truncate">${escapeHtml(g.title || g.record_id || g.item_key)}</span>
              <button type="button" onclick="restoreGlobalRemovedItem('${escapeHtml(g.item_key)}')" class="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase shrink-0">Unhide Live</button>
            </div>
          `).join("");
        } else {
          globalWrap.classList.add("hidden");
        }
      }
    }

    // ==================== LIVE URL VERIFICATION & AUTO-REPAIR ENGINE ====================
    const verifiedUrlCache = new Map();

    // DIRECT_RECORD_VERIFIED_LINKS loaded from ./master-data.js


    const OFFICIAL_ORG_PORTAL_MAP = [
      { pattern: /\b(aai|airports\s*authority)\b/i, apply: "https://www.aai.aero/en/careers/recruitment", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/aai-junior-executive-recruitment-2027/" },
      { pattern: /\b(meity|nielit|nic)\b/i, apply: "https://recruit.nielit.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/meity-scientist-b-recruitment-2026/" },
      { pattern: /\b(iffco)\b/i, apply: "https://www.iffco.in/en/corporate/careers", portal: "ADDA247", portalFallback: "https://www.adda247.com/engineering-jobs/iffco-recruitment-2026/" },
      { pattern: /\b(bank\s*of\s*baroda|\bbob\b)\b/i, apply: "https://ibpsonline.ibps.in/bobwmsnov26/", portal: "ADDA247", portalFallback: "https://www.bankersadda.com/bank-of-baroda-recruitment-2026/" },
      { pattern: /\b(sbi|state\s*bank)\b/i, apply: "https://ibpsonline.ibps.in/sbiscooct26/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/sbi-specialist-officer-recruitment-2026/" },
      { pattern: /\b(delhi\s*university|\bdu\b)\b/i, apply: "https://slc.uod.ac.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/delhi-university-du-assistant-recruitment-2026/" },
      { pattern: /\b(afcat|air\s*force)\b/i, apply: "https://afcat.edcil.co.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/air-force-afcat-1-2027/" },
      { pattern: /\b(sidbi)\b/i, apply: "https://ibpsonline.ibps.in/sidbiamnov26/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/sidbi-assistant-manager-manager-recruitment-2026/" },
      { pattern: /\b(asrb|icar)\b/i, apply: "https://online.cbexams.com/asrbreg2026/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/asrb-icar-technical-assistant-recruitment-2026/" },
      { pattern: /\b(nlc\s*india)\b/i, apply: "https://www.nlcindia.in/new_website/careers/CAREER.htm", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/nlc-india-executive-recruitment-2026/" },
      { pattern: /\b(cmat)\b/i, apply: "https://exams.nta.ac.in/CMAT/", portal: "SARKARI RESULT CM", portalFallback: "https://sarkariresult.com.cm/nta-cmat-2027-online-form/" },
      { pattern: /\b(coconut\s*development)\b/i, apply: "https://coconutboard.gov.in/Vacancy.aspx", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/coconut-development-board-recruitment-2026/" },
      { pattern: /\b(uppsc\s*pcs)\b/i, apply: "https://uppsc.up.nic.in/CandidatePages/Notifications.aspx", portal: "SARKARI RESULT CM", portalFallback: "https://sarkariresult.com.cm/uppsc-pcs-pre-online-form-2026/" },
      { pattern: /\b(uppsc)\b/i, apply: "https://uppsc.up.nic.in/CandidatePages/Notifications.aspx", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/uppsc-civil-judge-pcs-j-recruitment-2026/" },
      { pattern: /\b(bhel)\b/i, apply: "https://careers.bhel.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/bhel-engineer-trainee-and-supervisor-trainee-recruitment-2026/" },
      { pattern: /\b(bpsc)\b/i, apply: "https://bpsconline.bihar.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/bpsc-aedo-recruitment-2026/" },
      { pattern: /\b(bssc)\b/i, apply: "https://bssc.bihar.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/bihar-bssc-inter-level-recruitment-2025/" },
      { pattern: /\b(rrb|railway)\b/i, apply: "https://www.rrbapply.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/rrb-ntpc-graduate-level-recruitment-2026/" },
      { pattern: /\b(cwc|central\s*warehousing)\b/i, apply: "https://cewacor.nic.in/masterpage/career", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/cwc-junior-executive-recruitment-2026/" },
      { pattern: /\b(becil)\b/i, apply: "https://becilregistration.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/becil-aiims-capfims-recruitment-2026/" },
      { pattern: /\b(drrmlims)\b/i, apply: "https://drrmlims.ac.in/recruitment.php", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/drrmlims-programmer-recruitment-2026/" },
      { pattern: /\b(pgcil|powergrid|powertel)\b/i, apply: "https://careers.powergrid.in/recruitment-nextgen/h/login.aspx", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/pgcil-engineer-trainee-recruitment-2026/" },
      { pattern: /\b(c-?dot)\b/i, apply: "https://www.cdot.in/cdotweb/web/careers.php", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/c-dot-recruitment-2026/" },
      { pattern: /\b(tcs\s*nqt)\b/i, apply: "https://learning.tcsionhub.in/hub/national-qualifier-test/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/?s=TCS+NQT" },
      { pattern: /\b(ssc)\b/i, apply: "https://ssc.gov.in/login", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/ssc-chsl-recruitment-2026/" },
      { pattern: /\b(gate)\b/i, apply: "https://gate2027.iitm.ac.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/iit-gate-2027-online-form/" },
      { pattern: /\b(ibps)\b/i, apply: "https://www.ibps.in/", portal: "ADDA247", portalFallback: "https://www.bankersadda.com/ibps-clerk-2026/" },
      { pattern: /\b(uiic|uiicl|united\s*india)\b/i, apply: "https://uiic.co.in/en/careers/recruitment", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/uiic-ao-recruitment-2026/" },
      { pattern: /\b(indian\s*navy)\b/i, apply: "https://www.joinindiannavy.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/indian-navy-ssc-officer-recruitment-2026/" },
      { pattern: /\b(indian\s*army)\b/i, apply: "https://joinindianarmy.nic.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/indian-army-ssc-tech-68-recruitment-2026/" },
      { pattern: /\b(nicl|national\s*insurance)\b/i, apply: "https://nationalinsurance.nic.co.in/recruitment", portal: "ADDA247", portalFallback: "https://www.bankersadda.com/nicl-assistant-recruitment-2026/" },
      { pattern: /\b(pnb|punjab\s*national)\b/i, apply: "https://www.pnbindia.in/Recruitments.aspx", portal: "ADDA247", portalFallback: "https://www.bankersadda.com/pnb-lbo-recruitment-2026/" },
      { pattern: /\b(hartron)\b/i, apply: "https://www.hartron.org.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/hartron-junior-programmer-recruitment-2026/" },
      { pattern: /\b(isro)\b/i, apply: "https://www.isro.gov.in/Careers.html", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/isro-jpa-recruitment-2026/" },
      { pattern: /\b(dsssb)\b/i, apply: "https://dsssbonline.nic.in/", portal: "ADDA247", portalFallback: "https://www.adda247.com/teaching-jobs-exam/dsssb-tgt-exam-date-2026/" },
      { pattern: /\b(uptet|updeled)\b/i, apply: "https://updeled.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/uptet-2026-notification/" },
      { pattern: /\b(ippb|india\s*post\s*payments)\b/i, apply: "https://ibpsreg.ibps.in/ippbcsenov26/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/ippb-cyber-security-expert-recruitment-2026/" },
      { pattern: /\b(nsc|national\s*seeds)\b/i, apply: "https://www.indiaseeds.com/current-career", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/nsc-management-trainee-recruitment-2026/" },
      { pattern: /\b(barc|oces|dgfs)\b/i, apply: "https://www.barcocesexam.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/barc-oces-dgfs-recruitment-2027/" },
      { pattern: /\b(grid-?india|posoco)\b/i, apply: "https://www.grid-india.in/Careers", portal: "SARKARI RESULT CM", portalFallback: "https://sarkariresult.com.cm/grid-india-apprentice-online-form-2026/" },
      { pattern: /\b(rbi)\b/i, apply: "https://ibpsreg.ibps.in/rbiocsgaug26/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/rbi-bank-officers-grade-a-recruitment-2026/" },
      { pattern: /\b(jpsc)\b/i, apply: "https://www.jpsc.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/jpsc-civil-services-recruitment-2026/" },
      { pattern: /\b(hpsc)\b/i, apply: "https://hpsc.gov.in/en-us/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/hpsc-pgt-computer-science-recruitment-2026/" },
      { pattern: /\b(ncet)\b/i, apply: "https://ncet.samarth.ac.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/nta-ncet-2026-online-form/" },
      { pattern: /\b(nda)\b/i, apply: "https://upsconline.nic.in/", portal: "SARKARI HUB", portalFallback: "https://sarkarihub.net/upsc-nda-1-online-form-2027/" },
      { pattern: /\b(cds)\b/i, apply: "https://upsconline.nic.in/", portal: "SARKARI ROJGAR", portalFallback: "https://sarkarirojgar.com.in/upsc-cds-1-online-form-2027/" },
      { pattern: /\b(upsc)\b/i, apply: "https://upsconline.nic.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/upsc-capf-assistant-commandant-recruitment-2026/" },
      { pattern: /\b(idbi)\b/i, apply: "https://www.idbibank.in/idbi-bank-careers-current-openings.aspx", portal: "ADDA247", portalFallback: "https://www.bankersadda.com/idbi-jam-recruitment-2026/" },
      { pattern: /\b(iiit\s*hyderabad|pgee)\b/i, apply: "https://pgadmissions.iiit.ac.in/pgee/", portal: "SARKARI RESULT CM", portalFallback: "https://sarkariresult.com.cm/iiit-hyderabad-pgee-admission-2026/" },
      { pattern: /\b(iisc)\b/i, apply: "https://admissions.iisc.ac.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/iisc-bangalore-mtech-admission-2026/" },
      { pattern: /\b(nfsu)\b/i, apply: "https://www.nfsu.ac.in/career", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/nfsu-non-teaching-recruitment-2026/" },
      { pattern: /\b(iit\s*gandhinagar)\b/i, apply: "https://admissions.iitgn.ac.in/pgadmission/", portal: "SARKARI RESULT CM", portalFallback: "https://sarkariresult.com.cm/iit-gandhinagar-mtech-admission-2026/" },
      { pattern: /\b(hpcl)\b/i, apply: "https://jobs.hpcl.co.in/Recruit_New/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/hpcl-officer-recruitment-2026/" },
      { pattern: /\b(isi\s*kolkata)\b/i, apply: "https://www.isical.ac.in/~admission/", portal: "SARKARI RESULT CM", portalFallback: "https://sarkariresult.com.cm/isi-kolkata-admission-2026/" },
      { pattern: /\b(cdac|c-dac)\b/i, apply: "https://www.cdac.in/index.aspx?id=current_jobs", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/cdac-recruitment-2026/" },
      { pattern: /\b(bihar\s*police|csbc)\b/i, apply: "https://csbc.bihar.gov.in/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/bihar-police-constable-operator-vacancy-2026/" },
      { pattern: /\b(drdo|ceptam)\b/i, apply: "https://www.drdo.gov.in/drdo/ceptam-advertisement", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/drdo-ceptam-11-recruitment-2026/" },
      { pattern: /\b(bel\b|bharat\s*electronics)\b/i, apply: "https://bel-india.in/careers/", portal: "SARKARI NETWORK", portalFallback: "https://sarkarinetwork.com/bel-probationary-engineer-recruitment-2026/" }
    ];

    function resolveAuthenticOrgUrls(cleanTitle) {
      for (const entry of OFFICIAL_ORG_PORTAL_MAP) {
        if (entry.pattern.test(cleanTitle)) {
          return entry;
        }
      }
      return null;
    }

    function buildConciseSearchQuery(cleanTitle) {
      return normalizeRecruitmentTitle(cleanTitle || "")
        .replace(/\b(2025|2026|2027|2025-26|2026-27|batch|online\s*form|vacancy|vacancies|notification|admission|form|examination|exam|recruitment)\b/gi, " ")
        .replace(/[^a-zA-Z0-9\s./-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function isValidHttpUrl(u) {
      if (typeof u !== "string") return false;
      const trimmed = u.trim();
      if (!/^https?:\/\/[^/\s]+\.[^/\s]+/i.test(trimmed)) return false;
      try {
        const parsed = new URL(trimmed);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch (_err) {
        return false;
      }
    }

    const NON_NOTIFICATION_GUIDE_RE = /\b(without\s+gate|complete\s+list\s+of|complete\s+guide|last\s*minute\s*tips|preparation\s+tips|career\s+tips|top\s+colleges|how\s+to\s+prepare|microsoft\s+outage|kanya\s+utthan\s+yojana|daily\s+\d+\s+minutes|meditation|rank\s*predictor|classroom\s+course|flexi\s+classroom|best\s+books)\b/i;

    function isAuthenticNotificationHeadline(title = "") {
      const clean = String(title || "").replace(/\s+/g, " ").trim();
      if (!clean || clean.length < 16 || clean.length > 165) return false;
      if (NON_NOTIFICATION_GUIDE_RE.test(clean)) return false;
      return /(recruitment|vacancy|vacancies|exam|admit card|result|answer key|gate|ssc|rrb|ibps|drdo|isro|bhel|bel|nic|barc|nhpc|rcfl|tnpsc|upsssc|bpsc|uppsc|assistant|engineer|officer|apprentice|admission|notification|online form|date\s*sheet|datesheet|time\s*table|timetable|intermediate|12th|10th|matric|board\s*exam|cbse|bseb|up\s*board)/i.test(clean);
    }

    const OFFICIAL_DIRECT_DOMAIN_RE = /(\.(gov\.in|nic\.in|ac\.in|res\.in|edu\.in|co\.in|net\.in)|(\/\/|\.)(grid-india\.in|nielit\.in))(\/|$)/i;

    function inferPortalNameFromUrl(url, fallbackPortal = "SARKARI NETWORK") {
      try {
        const host = new URL(String(url || "").trim()).hostname.toLowerCase();
        if (/(sarkarinetwork\.com|sarkari\.network)/i.test(host)) return "SARKARI NETWORK";
        if (/sarkariresult\.com\.cm/i.test(host)) return "SARKARI RESULT CM";
        if (/sarkarirojgar\.com\.in/i.test(host)) return "SARKARI ROJGAR";
        if (/sarkarihub\.net/i.test(host)) return "SARKARI HUB";
        if (/(adda247\.com|bankersadda\.com)/i.test(host)) return "ADDA247";
        if (/madeeasy\.in/i.test(host)) return "MADE EASY";
        if (OFFICIAL_DIRECT_DOMAIN_RE.test(url)) return "OFFICIAL PORTAL";
      } catch (_err) {}
      return String(fallbackPortal || "SARKARI NETWORK").toUpperCase().trim();
    }

    function getExperienceTag(rec) {
      const explicit = String((rec && rec.experience) || "").trim();
      const hay = `${(rec && rec.title) || ""} ${(rec && rec.remarks) || ""} ${(rec && rec.eligibility) || ""}`.toLowerCase();
      if (/^both$/i.test(explicit) || /\b(fresher\s*(?:&|and|or|\/)\s*exp|experienced?\s*(?:&|and|\/)\s*fresher)\b/i.test(hay)) {
        return {
          label: "ANY EXP",
          cls: "bg-teal-50/85 dark:bg-teal-950/45 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-800/50"
        };
      }
      if (/^experienced$/i.test(explicit) || (/\b(experience[d]?|post[- ]qualification|min\.?\s*\d+\s*yr|manager\s*grade|assistant\s*manager|senior\s*engineer|deputy\s*manager)\b/i.test(hay) && !/\bfresher\b/i.test(hay))) {
        return {
          label: "EXP",
          cls: "bg-amber-50/85 dark:bg-amber-950/45 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/50"
        };
      }
      return {
        label: "FRESHER",
        cls: "bg-emerald-50/85 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/50"
      };
    }

    function isGenericPortalLandingUrl(url) {
      if (!isValidHttpUrl(url)) return true;
      try {
        const parsed = new URL(url.trim());
        const host = parsed.hostname.toLowerCase();
        const path = parsed.pathname.toLowerCase();
        const cleanSeg = path.replace(/\//g, "");
        const isOfficialHost = OFFICIAL_DIRECT_DOMAIN_RE.test(parsed.toString()) && !/(sarkari|adda247|bankersadda|madeeasy|testbook|resultbharat)/i.test(host);
        if (!isOfficialHost && (!cleanSeg || cleanSeg.length < 6)) return true;
        if (/(sarkariresulttools\.net|madeeasyprime\.com|gaterankpredictor\.madeeasy\.in)/i.test(host)) return true;
        if (parsed.search && /(\?|&)(s|q)=/i.test(parsed.search)) return true;
        if (/google\.com$/i.test(host) && /\/search/i.test(path)) return true;
        if (/^\/(category|tag|tags|author|page|feed|wp-json|wp-content|wp-admin|tools)\b/i.test(path)) return true;
        if (/^\/(todays-updates|latest-post|latest-jobs|latest-govt-engineering-jobs|jobs\/latest-post|news\/sarkari-job-alerts|admit-card|result|results|answer-key|syllabus|privacy-policy|editorial-policy|contact-us|contact|about-us|about|disclaimer|terms-and-conditions|terms|arunachal-pradesh|himachal-pradesh|jammu-and-kashmir)\/?$/i.test(path)) {
          return true;
        }
        if (!isOfficialHost && /^\/(admission|admissions)\/?$/i.test(path)) return true;
        if (/madeeasy\.in$/i.test(host) && /(\.aspx$|coursedetail|faculty-panel|solutions_pdf|^\/(exams\/(ese|gate|psus)\/?$|whats-new\/?$|home\/))/i.test(path)) {
          return true;
        }
        if (/sarkarihub\.net$/i.test(host) && /^\/news\//i.test(path)) return true;
        if (/(education-news-today|kanya-utthan|bbose)/i.test(path)) return true;
        if (/adda247\.com$/i.test(host)) {
          if (!/^\/(jobs|exams|engineering-jobs|teaching-jobs-exam)\//i.test(path)) return true;
          const segs = path.split("/").filter(Boolean);
          if (segs.length <= 2 && !/(notification|recruitment|vacancy|admit|result|2025|2026|2027)/i.test(path)) return true;
        }
        return false;
      } catch (_err) {
        return true;
      }
    }

    function getPortalFallbackSearchUrl(portalName, cleanTitle) {
      const mapped = resolveAuthenticOrgUrls(cleanTitle);
      if (mapped && mapped.portalFallback) return mapped.portalFallback;
      const p = (portalName || "SARKARI NETWORK").toUpperCase().trim();
      const shortQuery = buildConciseSearchQuery(cleanTitle) || cleanTitle;
      const q = encodeURIComponent(shortQuery);
      if (p === "MADE EASY") return `https://www.madeeasy.in/blog/?s=${q}`;
      if (p === "TESTBOOK") return `https://testbook.com/search?q=${q}`;
      if (p === "ADDA247") return `https://www.adda247.com/?s=${q}`;
      if (p === "RESULT BHARAT") return `https://www.google.com/search?q=${encodeURIComponent(`site:resultbharat.com ${shortQuery}`)}`;
      if (p === "SARKARI ROJGAR") return `https://sarkarirojgar.com.in/?s=${q}`;
      if (p === "SARKARI RESULT CM") return `https://sarkariresult.com.cm/?s=${q}`;
      if (p === "SARKARI HUB") return `https://sarkarihub.net/?s=${q}`;
      return `https://sarkarinetwork.com/?s=${q}`;
    }

    function getOfficialApplyFallbackUrl(cleanTitle) {
      const mapped = resolveAuthenticOrgUrls(cleanTitle);
      if (mapped && mapped.apply) return mapped.apply;
      const shortQuery = buildConciseSearchQuery(cleanTitle) || cleanTitle;
      return `https://www.google.com/search?q=${encodeURIComponent(`${shortQuery} official apply online registration`)}`;
    }

    function getVerifiedVideoFallbackUrl(cleanTitle) {
      const shortQuery = buildConciseSearchQuery(cleanTitle) || cleanTitle;
      return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${shortQuery} notification form fill up eligibility`)}`;
    }

    const verifiedUrlMetaCache = new Map();

    function extractVerificationKeywords(titleText = "") {
      return (buildConciseSearchQuery(titleText) || String(titleText || ""))
        .toLowerCase()
        .replace(/\b(2024|2025|2026|2027|recruitment|vacancy|vacancies|notification|online|form|apply|exam|examination|admission|latest|update)\b/gi, " ")
        .split(/\s+/)
        .filter(w => w.length >= 3);
    }

    async function verifyUrlLive(url, expectedKeywords = []) {
      if (!isValidHttpUrl(url) || isGenericPortalLandingUrl(url)) return false;
      const kwList = Array.isArray(expectedKeywords) ? expectedKeywords.filter(k => k && k.length >= 3) : [];
      const cacheKey = `${url}::${kwList.slice(0, 4).join(",")}`;
      if (verifiedUrlCache.has(cacheKey)) return verifiedUrlCache.get(cacheKey);

      if (/^https?:$/i.test(window.location.protocol)) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5200);
        try {
          const qParam = encodeURIComponent(kwList.join(" "));
          const res = await fetch(`/api/fetch-portals?action=verify&url=${encodeURIComponent(url)}&q=${qParam}`, { signal: ctrl.signal });
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            const isOk = Boolean(data && data.ok && data.hasAuthenticNotification !== false);
            if (isOk) {
              verifiedUrlMetaCache.set(url, {
                officialUrl: data.officialUrl || "",
                notificationUrl: data.notificationUrl || "",
                deadline: data.deadline || ""
              });
            }
            verifiedUrlCache.set(cacheKey, isOk);
            return isOk;
          }
        } catch (_err) {
          clearTimeout(timer);
        }
      }

      const probes = [
        (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`,
        (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`
      ];

      for (const buildProbe of probes) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 5000);
        try {
          const probeUrl = buildProbe(url);
          const res = await fetch(probeUrl, { signal: ctrl.signal, cache: "no-store" });
          clearTimeout(timer);
          if (!res.ok) continue;

          let bodyText = "";
          let httpCode = 200;
          if (probeUrl.includes("allorigins.win/get")) {
            const data = await res.json();
            httpCode = (data && data.status && data.status.http_code) || 200;
            bodyText = (data && data.contents) || "";
          } else {
            bodyText = await res.text();
          }

          if (httpCode >= 400 || !bodyText || bodyText.length < 300) {
            verifiedUrlCache.set(cacheKey, false);
            return false;
          }

          const lowerBody = bodyText.toLowerCase();
          const is404OrEmpty = /\b(404\s*not\s*found|page\s*not\s*found|error\s*404|nothing\s*found|no\s*results\s*found|sorry,\s*no\s*posts\s*matched)\b/i.test(lowerBody.slice(0, 6000));
          if (is404OrEmpty) {
            verifiedUrlCache.set(cacheKey, false);
            return false;
          }

          if (kwList.length > 0) {
            const hits = kwList.filter(kw => lowerBody.includes(kw.toLowerCase())).length;
            if (hits < Math.min(2, kwList.length)) {
              verifiedUrlCache.set(cacheKey, false);
              return false;
            }
          }

          verifiedUrlCache.set(cacheKey, true);
          return true;
        } catch (_err) {
          clearTimeout(timer);
        }
      }

      verifiedUrlCache.set(cacheKey, false);
      return false;
    }

    async function resolveDirectPortalArticleLive(portalName, cleanTitle) {
      const p = (portalName || "").toUpperCase().trim();
      const shortQuery = buildConciseSearchQuery(cleanTitle) || cleanTitle;

      if (/^https?:$/i.test(window.location.protocol)) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 7500);
        try {
          const res = await fetch(
            `/api/fetch-portals?action=resolve&q=${encodeURIComponent(shortQuery)}&portal=${encodeURIComponent(p)}`,
            { signal: ctrl.signal }
          );
          clearTimeout(timer);
          if (res.ok) {
            const data = await res.json();
            if (data && data.ok && isDirectPortalArticleUrl(data.url)) {
              return {
                url: data.url,
                portal: data.portal,
                officialUrl: data.officialUrl || data.notificationUrl || "",
                notificationUrl: data.notificationUrl || ""
              };
            }
          }
        } catch (_err) {
          clearTimeout(timer);
        }
      }

      const encodedQ = encodeURIComponent(shortQuery);
      const prioritySearchQueue = [
        { name: "SARKARI NETWORK", wp: `https://sarkarinetwork.com/wp-json/wp/v2/posts?search=${encodedQ}&per_page=5`, html: "https://sarkarinetwork.com/todays-updates/" },
        { name: "SARKARI RESULT CM", wp: `https://sarkariresult.com.cm/wp-json/wp/v2/posts?search=${encodedQ}&per_page=5`, html: "https://sarkariresult.com.cm/" },
        { name: "SARKARI ROJGAR", wp: `https://sarkarirojgar.com.in/wp-json/wp/v2/posts?search=${encodedQ}&per_page=5`, html: "https://sarkarirojgar.com.in/" },
        { name: "SARKARI HUB", wp: "", html: "https://sarkarihub.net/" },
        { name: "ADDA247", wp: "", html: "https://www.adda247.com/jobs/latest-post/" },
        { name: "MADE EASY", wp: `https://www.madeeasy.in/blog/wp-json/wp/v2/posts?search=${encodedQ}&per_page=5`, html: "https://www.madeeasy.in/latest-govt-engineering-jobs" }
      ];

      prioritySearchQueue.sort((a, b) => {
        if (p && a.name === p) return -1;
        if (p && b.name === p) return 1;
        return getPortalPriorityRank(a.name) - getPortalPriorityRank(b.name);
      });

      const keywords = extractVerificationKeywords(shortQuery);

      for (const source of prioritySearchQueue) {
        if (source.wp) {
          const candidates = [
            source.wp,
            `https://api.allorigins.win/raw?url=${encodeURIComponent(source.wp)}`
          ];

          for (const apiUrl of candidates) {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 4200);
            try {
              const res = await fetch(apiUrl, { signal: ctrl.signal, cache: "no-store" });
              clearTimeout(timer);
              if (!res.ok) continue;
              const posts = await res.json();
              if (!Array.isArray(posts) || posts.length === 0) continue;

              for (const post of posts) {
                const link = ((post && post.link) || "").trim();
                const titleHtml = ((post && post.title && post.title.rendered) || "").toLowerCase();
                if (!isDirectPortalArticleUrl(link) || !isAuthenticNotificationHeadline(titleHtml)) continue;
                const matchHits = keywords.filter(kw => titleHtml.includes(kw)).length;
                if (matchHits >= Math.min(2, keywords.length)) {
                  const officialUrl = extractOfficialApplyUrlFromContext((post && post.excerpt && post.excerpt.rendered) || "");
                  return { url: link, portal: source.name, officialUrl };
                }
              }
            } catch (_err) {
              clearTimeout(timer);
            }
          }
        } else if (source.html) {
          const html = await fetchHtmlThroughBrowserProxies(source.html, source.html);
          if (html) {
            const parsed = parsePortalHtmlInBrowser(html, { name: source.name, url: source.html });
            const matched = parsed.find(item => {
              const lowerT = (item.title || "").toLowerCase();
              return keywords.filter(kw => lowerT.includes(kw)).length >= Math.min(2, keywords.length);
            });
            if (matched && isDirectPortalArticleUrl(matched.detailsUrl)) {
              return { url: matched.detailsUrl, portal: source.name, officialUrl: matched.applyUrl || "" };
            }
          }
        }
      }

      return null;
    }

    async function verifyAndRepairRecordLinks(rec) {
      if (!rec) return { rec, updated: false };
      const cleanTitle = normalizeRecruitmentTitle(rec.title || "Government Recruitment 2026");
      const rawPortalUpper = (rec.portal || "SARKARI NETWORK").toUpperCase().trim();
      const verifiedPreset = DIRECT_RECORD_VERIFIED_LINKS[rec.id];
      const masterMatch = MASTER_RECORDS.find(m => m.id === rec.id);
      const mappedOrg = resolveAuthenticOrgUrls(cleanTitle);
      const keywords = extractVerificationKeywords(cleanTitle);

      let updated = false;

      if (rawPortalUpper === "SARKARI RESULT" || /sarkariresult\.com(?!\.cm)/i.test(rec.detailsUrl || "")) {
        rec.portal = "SARKARI RESULT CM";
        updated = true;
      }

      if (
        rawPortalUpper === "RESULT BHARAT" ||
        rawPortalUpper === "TESTBOOK" ||
        /(resultbharat\.com|testbook\.com)/i.test(rec.detailsUrl || "")
      ) {
        if (verifiedPreset && verifiedPreset.portal && isDirectPortalArticleUrl(verifiedPreset.detailsUrl)) {
          rec.portal = verifiedPreset.portal;
          rec.detailsUrl = verifiedPreset.detailsUrl;
        } else {
          rec.detailsUrl = "";
        }
        rec.linkVerified = false;
        updated = true;
      }

      const portalName = (rec.portal || "SARKARI NETWORK").toUpperCase().trim();

      if (verifiedPreset && (!rec.userEdited || isGenericPortalLandingUrl(rec.detailsUrl))) {
        if (verifiedPreset.portal && rec.portal !== verifiedPreset.portal) {
          rec.portal = verifiedPreset.portal;
          updated = true;
        }
        if (isDirectPortalArticleUrl(verifiedPreset.detailsUrl) && rec.detailsUrl !== verifiedPreset.detailsUrl) {
          rec.detailsUrl = verifiedPreset.detailsUrl;
          updated = true;
        }
        if (verifiedPreset.applyUrl && rec.applyUrl !== verifiedPreset.applyUrl) {
          rec.applyUrl = verifiedPreset.applyUrl;
          updated = true;
        }
        if (verifiedPreset.videoUrl && rec.videoUrl !== verifiedPreset.videoUrl) {
          rec.videoUrl = verifiedPreset.videoUrl;
          updated = true;
        }
      }

      const candidateDetails = (rec.detailsUrl || "").trim();
      let isCurrentAlive = false;
      if (isDirectPortalArticleUrl(candidateDetails)) {
        isCurrentAlive = await verifyUrlLive(candidateDetails, keywords);
      }

      if (isCurrentAlive) {
          const meta = verifiedUrlMetaCache.get(candidateDetails);
        if (meta) {
          if (applyVerifiedMetaToRecord(rec, meta)) updated = true;
        }
        rec._metaCheckedAt = Date.now();
        const matchedPortalFromUrl = inferPortalNameFromUrl(candidateDetails, rec.portal);
        if (matchedPortalFromUrl && rec.portal !== matchedPortalFromUrl) {
          rec.portal = matchedPortalFromUrl;
          updated = true;
        }
        if (rec.linkVerified !== true) {
          rec.linkVerified = true;
          updated = true;
        }
      } else {
        const resolvedArticle = await resolveDirectPortalArticleLive(portalName, cleanTitle);
        if (resolvedArticle && isDirectPortalArticleUrl(resolvedArticle.url)) {
          rec.detailsUrl = resolvedArticle.url;
          rec.portal = inferPortalNameFromUrl(resolvedArticle.url, resolvedArticle.portal || rec.portal);
          if (resolvedArticle.officialUrl && !isDirectOfficialApplyUrl(rec.applyUrl)) {
            rec.applyUrl = resolvedArticle.officialUrl;
          }
          rec.linkVerified = true;
          updated = true;
        } else {
          if (rec.detailsUrl !== "") {
            rec.detailsUrl = "";
            updated = true;
          }
          if (rec.linkVerified !== false) {
            rec.linkVerified = false;
            updated = true;
          }
        }
      }

      const rawApply = (rec.applyUrl || "").trim();
      if (!isValidHttpUrl(rawApply) || /google\.com\/search/i.test(rawApply)) {
        if (mappedOrg && mappedOrg.apply) {
          rec.applyUrl = mappedOrg.apply;
          updated = true;
        } else if (masterMatch && isDirectOfficialApplyUrl(masterMatch.applyUrl)) {
          rec.applyUrl = masterMatch.applyUrl;
          updated = true;
        } else {
          const fallbackApply = getOfficialApplyFallbackUrl(cleanTitle);
          if (rec.applyUrl !== fallbackApply) {
            rec.applyUrl = fallbackApply;
            updated = true;
          }
        }
      }

      const rawVideo = (rec.videoUrl || "").trim();
      const videoValid = isValidHttpUrl(rawVideo) && /youtube\.com\/(watch\?v=|results\?search_query=)|youtu\.be\//i.test(rawVideo);
      if (!videoValid) {
        rec.videoUrl = (masterMatch && isValidHttpUrl(masterMatch.videoUrl))
          ? masterMatch.videoUrl
          : getVerifiedVideoFallbackUrl(cleanTitle);
        updated = true;
      }

      return { rec, updated };
    }

    function applyVerifiedMetaToRecord(rec, meta) {
      if (!rec || !meta) return false;
      let updated = false;
      const bestOfficial = meta.officialUrl || meta.notificationUrl || "";
      if (bestOfficial && !isDirectOfficialApplyUrl(rec.applyUrl)) {
        rec.applyUrl = bestOfficial;
        updated = true;
      }
      if (meta.startDate && (!rec.start || rec.start === "-" || rec.start === rec.deadline)) {
        rec.start = meta.startDate;
        updated = true;
      }
      if (meta.deadline && !hasDecidedDeadline(rec)) {
        const normD = extractStructuredDatesFromContext(`last date: ${meta.deadline}`).deadline || meta.deadline;
        if (normD && normD !== rec.start && !isHistoricalYearMismatchDeadline(rec.title, normD)) {
          rec.deadline = normD;
          rec.deadlineTime = rec.deadlineTime && rec.deadlineTime !== "-" ? rec.deadlineTime : "11:59 PM";
          if (rec.status === "Pending" && isDeadlineExpiredExact(rec)) {
            rec.status = "Skipped";
          }
          updated = true;
        }
      }
      if (rec.deadline && isHistoricalYearMismatchDeadline(rec.title, rec.deadline)) {
        rec.deadline = "-";
        rec.deadlineTime = "-";
        if (rec.status === "Pending") rec.status = "Skipped";
        updated = true;
      }
      if (meta.fees && (!rec.fees || /^(check\s*portal|-|soon|n\/a)$/i.test(String(rec.fees).trim()))) {
        rec.fees = meta.fees;
        updated = true;
      }
      if (meta.examDate && (!rec.exam || /^(soon|tba|-|completed|admit\s*card\s*out)$/i.test(String(rec.exam).trim()))) {
        rec.exam = meta.examDate;
        updated = true;
      }
      if (meta.resultDate && (!rec.resultDate || /^(soon|tba|-|declared)$/i.test(String(rec.resultDate).trim()))) {
        rec.resultDate = meta.resultDate;
        updated = true;
      }
      if (meta.vacancy && (!rec.vacancy || rec.vacancy === "-")) {
        rec.vacancy = meta.vacancy.replace(/\s*posts?/i, "").trim();
        updated = true;
      }
      if (rec.experience === "Fresher" && /\b(sco|specialist\s*cadre|ldce|min\.?\s*\d+\s*yr|post[- ]qualification\s*exp)\b/i.test(rec.title + " " + (rec.eligibility || ""))) {
        rec.experience = "Experienced";
        updated = true;
      }
      if (meta.experience && !rec.userEdited) {
        if (meta.experience !== rec.experience && (meta.experience === "Experienced" || meta.experience === "Both" || !rec.experience)) {
          rec.experience = meta.experience;
          updated = true;
        }
      }
      if (rec.title && typeof isStrictAdmissionTitle === "function") {
        const expectedCat = isStrictAdmissionTitle(rec.title, rec.remarks || "") ? "ADMISSION" : "JOB";
        if (!rec.userEdited && rec.category === "ADMISSION" && expectedCat === "JOB") {
          rec.category = "JOB";
          updated = true;
        }
      }
      return updated;
    }

    async function verifyAndRepairAllRecordsBatch(forceAll = false) {
      let anyUpdated = false;
      const now = Date.now();
      const missingMetaQueue = !forceAll
        ? records.filter(r =>
            r && r.detailsUrl && !r._metaCheckedAt && r.status === "Pending" &&
            (!r.fees || r.fees === "-" || !r.vacancy || r.vacancy === "-" || isHistoricalYearMismatchDeadline(r.title, r.deadline))
          ).slice(0, 8)
        : [];
      const linkQueue = forceAll
        ? [...records]
        : records.filter(r => r && r.linkVerified !== true && (!r.detailsUrl || !DIRECT_RECORD_VERIFIED_LINKS[r.id]));
      const seenIds = new Set();
      const queue = [...linkQueue, ...missingMetaQueue].filter(r => {
        if (!r || seenIds.has(r.id)) return false;
        seenIds.add(r.id);
        return true;
      });
      if (queue.length === 0) return;
      const concurrency = 4;
      async function worker() {
        while (queue.length > 0) {
          const rec = queue.shift();
          if (!rec) break;
          rec._metaCheckedAt = now;
          const res = await verifyAndRepairRecordLinks(rec);
          if (res && res.updated) anyUpdated = true;
        }
      }
      await Promise.all(Array.from({ length: concurrency }, worker));
      if (anyUpdated) {
        autoExpireClosedPendingRecords();
        persistData();
        renderMonthPills();
        renderApp();
      }
    }

    function getSafeCardLinks(rec) {
      const cleanTitle = normalizeRecruitmentTitle((rec && rec.title) || "Government Recruitment 2026");
      let portalName = ((rec && rec.portal) || "SARKARI NETWORK").toUpperCase().trim();
      const verifiedPreset = (rec && rec.id) ? DIRECT_RECORD_VERIFIED_LINKS[rec.id] : null;
      const masterMatch = MASTER_RECORDS.find(m => m.id === (rec && rec.id));
      const mappedOrg = resolveAuthenticOrgUrls(cleanTitle);

      if (portalName === "SARKARI RESULT") portalName = "SARKARI RESULT CM";
      if (
        portalName === "RESULT BHARAT" ||
        portalName === "TESTBOOK" ||
        /(resultbharat\.com|testbook\.com)/i.test((rec && rec.detailsUrl) || "")
      ) {
        portalName = (verifiedPreset && verifiedPreset.portal) || (mappedOrg && mappedOrg.portal) || (masterMatch && masterMatch.portal) || "SARKARI NETWORK";
      }

      const rawDetails = ((rec && rec.detailsUrl) || "").trim();
      let detailsUrl = "";
      if ((rec && rec.linkVerified === false)) {
        detailsUrl = "";
      } else if (isDirectPortalArticleUrl(rawDetails) && !/sarkariresult\.com(?!\.cm)|resultbharat\.com|testbook\.com/i.test(rawDetails)) {
        detailsUrl = rawDetails;
      } else if (verifiedPreset && (!(rec && rec.userEdited) || isGenericPortalLandingUrl(rawDetails)) && isDirectPortalArticleUrl(verifiedPreset.detailsUrl)) {
        detailsUrl = verifiedPreset.detailsUrl;
        portalName = verifiedPreset.portal || portalName;
      } else if (masterMatch && isDirectPortalArticleUrl(masterMatch.detailsUrl) && !/sarkariresult\.com(?!\.cm)|resultbharat\.com|testbook\.com/i.test(masterMatch.detailsUrl || "")) {
        detailsUrl = masterMatch.detailsUrl;
      }

      const rawApply = ((rec && rec.applyUrl) || "").trim();
      let applyUrl = rawApply;
      if (verifiedPreset && (!(rec && rec.userEdited) || !isValidHttpUrl(rawApply))) {
        applyUrl = verifiedPreset.applyUrl;
      } else if (!isValidHttpUrl(rawApply) || /google\.com\/search/i.test(rawApply)) {
        applyUrl = (masterMatch && isValidHttpUrl(masterMatch.applyUrl))
          ? masterMatch.applyUrl
          : (mappedOrg && mappedOrg.apply ? mappedOrg.apply : getOfficialApplyFallbackUrl(cleanTitle));
      }

      const rawVideo = ((rec && rec.videoUrl) || "").trim();
      let videoUrl = rawVideo;
      if (verifiedPreset && (!(rec && rec.userEdited) || !isValidHttpUrl(rawVideo))) {
        videoUrl = verifiedPreset.videoUrl;
      } else if (!isValidHttpUrl(rawVideo) || !/youtube\.com\/(watch\?v=|results\?search_query=)|youtu\.be\//i.test(rawVideo)) {
        videoUrl = (masterMatch && isValidHttpUrl(masterMatch.videoUrl))
          ? masterMatch.videoUrl
          : getVerifiedVideoFallbackUrl(cleanTitle);
      }

      return {
        detailsUrl,
        applyUrl,
        videoUrl,
        portalLabel: detailsUrl ? inferPortalNameFromUrl(detailsUrl, portalName) : portalName,
        portalUnverified: !detailsUrl
      };
    }

    async function handleCardSmartLinkOpen(event, recordId, linkType) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      const rec = records.find(r => r.id === recordId);
      if (!rec) return;

      const links = getSafeCardLinks(rec);
      let targetUrl = links.detailsUrl;
      if (linkType === "apply") targetUrl = links.applyUrl;
      else if (linkType === "video") targetUrl = links.videoUrl;

      if (linkType === "portal" && (!targetUrl || isGenericPortalLandingUrl(targetUrl))) {
        const cleanTitle = normalizeRecruitmentTitle(rec.title || "");
        showToast("Checking portals by priority for verified recruitment page...");
        const directRes = await resolveDirectPortalArticleLive("", cleanTitle);
        if (directRes && isDirectPortalArticleUrl(directRes.url)) {
          rec.detailsUrl = directRes.url;
          rec.portal = directRes.portal || rec.portal;
          rec.linkVerified = true;
          if (directRes.officialUrl && !isDirectOfficialApplyUrl(rec.applyUrl)) {
            rec.applyUrl = directRes.officialUrl;
          }
          persistData();
          renderMonthPills();
          renderApp();
          const tmpA = document.createElement("a");
          tmpA.href = directRes.url;
          tmpA.target = "_blank";
          tmpA.rel = "noopener noreferrer";
          tmpA.style.display = "none";
          document.body.appendChild(tmpA);
          tmpA.click();
          tmpA.remove();
        } else {
          rec.detailsUrl = "";
          rec.linkVerified = false;
          persistData();
          renderApp();
          showToast("Exact recruitment page could not be verified on portals yet. Try Official Site or Video.");
        }
        return;
      }

      const tmpLink = document.createElement("a");
      tmpLink.href = targetUrl;
      tmpLink.target = "_blank";
      tmpLink.rel = "noopener noreferrer";
      tmpLink.style.display = "none";
      document.body.appendChild(tmpLink);
      tmpLink.click();
      tmpLink.remove();
    }

    function extractDeadlineFromContext(contextText = "") {
      if (!contextText) return "";
      const clean = normalizeRecruitmentTitle(contextText);
      const patterns = [
        /(?:last\s*date|closing\s*date|deadline|apply\s*(?:till|up\s*to|before)|ends?\s*(?:on)?)\s*[:\-–—]?\s*(\d{2}\/\d{2}\/\d{4})/i,
        /(\d{2}\/\d{2}\/\d{4})\s*(?:\(|at\s*\d{1,2}:\d{2}\s*(?:AM|PM))?/i
      ];
      for (const pat of patterns) {
        const m = clean.match(pat);
        if (m && m[1] && parseIndianDate(m[1])) {
          return m[1];
        }
      }
      return "";
    }

    function isDirectPortalArticleUrl(url) {
      return isValidHttpUrl(url) && !isGenericPortalLandingUrl(url);
    }

    function extractOfficialApplyUrlFromContext(contextText = "") {
      if (!contextText) return "";
      const matches = String(contextText).match(/https?:\/\/[^\s<>"')]+/gi) || [];
      const blockedRe = /(sarkarinetwork\.com|sarkariresult\.|sarkarirojgar\.|sarkarihub\.|adda247\.com|bankersadda\.com|madeeasy\.in|resultbharat\.com|testbook\.com|youtube\.com|youtu\.be|google\.com|t\.me|whatsapp\.com|facebook\.com|instagram\.com|twitter\.com|x\.com)/i;
      for (const raw of matches) {
        const cleaned = raw.replace(/[.,;!?]+$/, "");
        if (isValidHttpUrl(cleaned) && !blockedRe.test(cleaned)) {
          return cleaned;
        }
      }
      return "";
    }

    function isDirectOfficialApplyUrl(url) {
      return isValidHttpUrl(url) && !/google\.com\/search/i.test(url);
    }

    function formatPortalTimestampIst(rawIso = "") {
      if (!rawIso) return "";
      const ts = Date.parse(rawIso);
      if (!ts || Number.isNaN(ts)) return "";
      try {
        return new Date(ts).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        });
      } catch (_err) {
        return new Date(ts).toLocaleString("en-IN");
      }
    }

    function isStrictAdmissionTitle(title = "", contextText = "") {
      const combined = `${title} ${contextText}`.toLowerCase();
      if (/\b(recruitment|vacanc|apprentice|constable|manager|officer|scientist|engineer|clerk|stenographer|technician|lecturer|ldce|non-teaching|sco|trainee\s*engineer|executive\s*recruitment)\b/i.test(title) && !/\b(admission|cadet\s*entry)\b/i.test(title)) {
        return false;
      }
      return /\b(admission|admissions|entrance|cmat|jeecup|deled|d\.el\.ed|ncet|b\.?ed\s*admission|pgee|m\.?tech.*admission|gate\s+examination|teacher\s+eligibility\s+test|uptet|date\s*sheet|datesheet|time\s*table|timetable|board\s*exam|cadet\s*entry)\b/i.test(combined);
    }

    function buildRecordFromPortalLink(cleanTitle, fullUrl, portal, viaLabel = "", contextText = "", officialUrlOverride = "", publishedAtIso = "") {
      const todayStr = new Date().toLocaleDateString("en-IN");
      const rawIncomingTitle = normalizeRecruitmentTitle(cleanTitle) || cleanTitle;
      const milestoneType = detectLifecycleMilestoneType(`${rawIncomingTitle} ${contextText}`);
      const formattedTitle = normalizeBaseRecruitmentTitle(rawIncomingTitle) || rawIncomingTitle;
      const isCsIt = /\b(computer\s*science|cse|cs\s*\/\s*it|cs\/it|information\s*technology|it\s*officer|it\s*\/|systems|programmer|data\s*scien|software|artificial\s*intelligence|\bai\b|\bda\b|gate\s*(?:cs|da))\b/i.test(formattedTitle);
      const isEngg = isCsIt || /(b\.?tech|engineer|gate|scientist|technical)/i.test(formattedTitle);
      const isAdmission = isStrictAdmissionTitle(formattedTitle, contextText);
      const videoSearchUrl = getVerifiedVideoFallbackUrl(formattedTitle);
      const mappedOrg = resolveAuthenticOrgUrls(formattedTitle);
      const extractedOfficialUrl = isDirectOfficialApplyUrl(officialUrlOverride)
        ? officialUrlOverride
        : extractOfficialApplyUrlFromContext(contextText);
      const officialApplySearchUrl = (mappedOrg && mappedOrg.apply)
        ? mappedOrg.apply
        : (extractedOfficialUrl || getOfficialApplyFallbackUrl(formattedTitle));
      const structuredDates = extractStructuredDatesFromContext(`${rawIncomingTitle} ${contextText}`);
      const extractedDeadline = structuredDates.deadline || extractDeadlineFromContext(`${rawIncomingTitle} ${contextText}`);
      const isDateSheetOrSchedule = /\b(date\s*sheet|datesheet|time\s*table|timetable|board\s*exam)\b/i.test(`${rawIncomingTitle} ${contextText}`);
      const isVacancyOrFollowupNotice = /\b(updated\s*final\s*vacanc|final\s*vacanc|revised\s*vacanc|tentative\s*vacanc|shortlist|document\s*verification|dv\s*schedule|skill\s*test)\b/i.test(`${rawIncomingTitle} ${contextText}`);

      const isMilestonePost = (Boolean(milestoneType) || isVacancyOrFollowupNotice) && !isDateSheetOrSchedule;
      let resolvedDeadline = (extractedDeadline && extractedDeadline !== structuredDates.startDate && !isHistoricalYearMismatchDeadline(rawIncomingTitle, extractedDeadline))
        ? extractedDeadline
        : "-";

      const resolvedExam = structuredDates.exam || "-";

      const resolvedResultDate = structuredDates.resultDate || "-";
      const feeSnippetMatch = String(contextText || "").match(/(?:₹|rs\.?)\s*\d[\d,]*(?:\s*\/\s*(?:₹|rs\.?)\s*\d[\d,]*)?/i);
      const resolvedFees = isDateSheetOrSchedule ? "-" : (feeSnippetMatch ? feeSnippetMatch[0].replace(/rs\.?\s*/gi, "₹") : "-");

      const tempRec = {
        id: createStableHashId(fullUrl),
        title: formattedTitle,
        rawAnnouncementTitle: rawIncomingTitle,
        incomingMilestoneType: milestoneType,
        month: getCurrentMonthCode(),
        category: isAdmission ? "ADMISSION" : "JOB",
        stream: isEngg ? "ENGG" : (portal.stream || "NON-TECH"),
        start: structuredDates.startDate || "-",
        deadline: resolvedDeadline,
        deadlineTime: resolvedDeadline === "-" ? "-" : "11:59 PM",
        exam: resolvedExam,
        resultDate: resolvedResultDate,
        fees: resolvedFees,
        vacancy: "-",
        selection: isDateSheetOrSchedule ? "BOARD EXAM" : "VIA CBT",
        experience: /\bexperienced?\b/i.test(`${rawIncomingTitle} ${contextText}`) ? "Experienced" : "Fresher",
        status: isMilestonePost ? "Skipped" : "Pending",
        portal: inferPortalNameFromUrl(fullUrl, portal.name.toUpperCase()),
        videoUrl: videoSearchUrl,
        detailsUrl: fullUrl,
        applyUrl: officialApplySearchUrl,
        admitCardFlag: milestoneType === "ADMIT_CARD",
        answerKeyFlag: milestoneType === "ANSWER_KEY",
        resultFlag: milestoneType === "RESULT",
        publishedAt: publishedAtIso || "",
        publishedAtLabel: formatPortalTimestampIst(publishedAtIso),
        remarks: `Live Fetched from ${portal.name}${viaLabel ? ` (${viaLabel})` : ""} on ${todayStr}`
      };
      if (tempRec.status === "Pending" && (isDeadlineExpiredExact(tempRec) || /\b202[0-5]\b/.test(formattedTitle) && resolvedDeadline === "-")) {
        tempRec.status = "Skipped";
      }
      return tempRec;
    }

    async function tryFetchViaWordPressApi(portal) {
      let apiUrl = portal.wpApi || "";
      if (!apiUrl) {
        try {
          const origin = new URL(portal.url).origin;
          apiUrl = `${origin}/wp-json/wp/v2/posts?per_page=15`;
        } catch (_err) {
          return null;
        }
      }

      const keywords = /(recruitment|vacancy|exam|admit card|result|gate|ssc|rrb|ibps|drdo|isro|bhel|bel|nic|assistant|engineer|officer|apprentice|admission|notification|online form|date\s*sheet|datesheet|time\s*table|timetable|intermediate|12th|10th|matric|board\s*exam|cbse|bseb|up\s*board)/i;
      const attemptUrls = [
        apiUrl,
        `https://api.allorigins.win/raw?url=${encodeURIComponent(apiUrl)}`,
        `https://corsproxy.io/?${encodeURIComponent(apiUrl)}`
      ];

      for (const candidateUrl of attemptUrls) {
        if (stopFetchingRequested || isPortalSyncPaused(portal.url) || stoppedPortalUrls.has(portal.url)) {
          return null;
        }
        const controller = new AbortController();
        activePortalControllers.set(portal.url, controller);
        const timer = setTimeout(() => controller.abort(), 7500);
        try {
          const res = await fetch(candidateUrl, { signal: controller.signal, cache: "no-store" });
          clearTimeout(timer);
          activePortalControllers.delete(portal.url);
          if (!res.ok) continue;
          const posts = await res.json();
          if (!Array.isArray(posts) || posts.length === 0) continue;

          const items = [];
          const tmpDiv = document.createElement("div");
          for (const post of posts) {
            const rawTitle = (post && post.title && post.title.rendered) || "";
            const rawExcerpt = (post && post.excerpt && post.excerpt.rendered) || "";
            const link = ((post && post.link) || "").trim();
            if (!rawTitle || !link) continue;
            tmpDiv.innerHTML = rawTitle;
            const cleanTitle = (tmpDiv.textContent || "").replace(/\s+/g, " ").trim();
            tmpDiv.innerHTML = rawExcerpt;
            const cleanExcerpt = (tmpDiv.textContent || "").replace(/\s+/g, " ").trim();
            if (!isAuthenticNotificationHeadline(cleanTitle)) continue;
            const candidateRec = buildRecordFromPortalLink(cleanTitle, link, portal, "API", cleanExcerpt);
            if (isComputerScienceEligibleRecord(candidateRec)) {
              items.push(candidateRec);
            }
          }
          return items;
        } catch (_err) {
          clearTimeout(timer);
          activePortalControllers.delete(portal.url);
        }
      }
      return null;
    }

    async function fetchHtmlThroughBrowserProxies(targetUrl, portalUrl = targetUrl) {
      const proxyBuilders = [
        (u) => `https://api.allorigins.win/get?url=${encodeURIComponent(u)}`,
        (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`,
        (u) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(u)}`,
        (u) => `https://thingproxy.freeboard.io/fetch/${u}`,
        (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`
      ];

      for (const buildProxy of proxyBuilders) {
        if (stopFetchingRequested || isPortalSyncPaused(portalUrl) || stoppedPortalUrls.has(portalUrl)) {
          return null;
        }
        const controller = new AbortController();
        activePortalControllers.set(portalUrl, controller);
        const timer = setTimeout(() => controller.abort(), 8500);
        try {
          const proxyUrl = buildProxy(targetUrl);
          const res = await fetch(proxyUrl, { signal: controller.signal, cache: "no-store" });
          clearTimeout(timer);
          activePortalControllers.delete(portalUrl);
          if (!res.ok) continue;

          if (proxyUrl.includes("allorigins.win/get")) {
            const json = await res.json();
            if (json && json.contents && json.contents.length > 300) return json.contents;
          } else {
            const text = await res.text();
            if (text && text.length > 300) return text;
          }
        } catch (_err) {
          clearTimeout(timer);
          activePortalControllers.delete(portalUrl);
        }
      }
      return null;
    }

    function parsePortalHtmlInBrowser(html, portal) {
      const discovered = [];
      const seenUrls = new Set();
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");
        const anchors = Array.from(doc.querySelectorAll("a[href]"));
        let portalHost = "";
        try {
          portalHost = new URL(portal.url).hostname.replace(/^www\./i, "").toLowerCase();
        } catch (_err) {}

        for (const a of anchors) {
          const rawHref = (a.getAttribute("href") || "").trim();
          const cleanTitle = (a.textContent || "").replace(/\s+/g, " ").trim();
          if (!isAuthenticNotificationHeadline(cleanTitle)) continue;
          if (/^(javascript:|mailto:|tel:|#)/i.test(rawHref)) continue;

          let fullUrl = rawHref;
          try {
            fullUrl = new URL(rawHref, portal.url).toString();
          } catch (_err) {
            continue;
          }
          if (portalHost) {
            try {
              const linkHost = new URL(fullUrl).hostname.replace(/^www\./i, "").toLowerCase();
              if (linkHost !== portalHost && !linkHost.endsWith("." + portalHost)) continue;
            } catch (_err) {
              continue;
            }
          }
          if (seenUrls.has(fullUrl) || !isDirectPortalArticleUrl(fullUrl)) continue;
          seenUrls.add(fullUrl);

          const parentText = (((a.closest && a.closest("li, tr, article, div")) ? a.closest("li, tr, article, div").textContent : "") || "").replace(/\s+/g, " ").trim();
          const candidateRec = buildRecordFromPortalLink(cleanTitle, fullUrl, portal, "", parentText);
          if (isComputerScienceEligibleRecord(candidateRec)) {
            discovered.push(candidateRec);
          }
          if (discovered.length >= 18) break;
        }
      } catch (e) {
        console.warn("DOM parse safe skip:", e);
      }
      return discovered;
    }

    async function fallbackToCloudSyncedJson() {
      try {
        const res = await fetch(`./data/live-records.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return { ok: false, added: 0 };
        const payload = await res.json();
        const incoming = Array.isArray(payload) ? payload : (Array.isArray(payload.records) ? payload.records : []);
        if (incoming.length === 0) return { ok: true, added: 0, updatedAt: payload.updatedAt };

        const existingMap = new Map(records.map(r => [r.id, r]));
        const titleSet = new Set(records.map(r => getCoreApplicationFingerprint(r.title || "")));
        let added = 0;

        for (const item of incoming) {
          if (!item || !item.id || !item.title) continue;
          if (!isComputerScienceEligibleRecord(item)) continue;
          if (isRecordTrashedOrDeleted(item)) continue;
          const incomingMilestone = item.incomingMilestoneType || detectLifecycleMilestoneType(item.rawAnnouncementTitle || item.title);
          item.title = normalizeBaseRecruitmentTitle(item.title) || item.title;
          const matchedExisting = existingMap.get(item.id) || findMatchingExistingApplication(item.title, records);
          if (matchedExisting) {
            const didNotify = notifyOrUpdateExistingApplication(matchedExisting, item, item.portal || "CLOUD FEED");
            if (didNotify) added++;
          } else if (incomingMilestone) {
            const fp = getCoreApplicationFingerprint(item.title);
            if (fp && titleSet.has(fp)) continue;
            const cleanCard = { ...item };
            records.unshift(cleanCard);
            existingMap.set(cleanCard.id, cleanCard);
            if (fp) titleSet.add(fp);
            notifyOrUpdateExistingApplication(cleanCard, { ...item, title: item.rawAnnouncementTitle || `${cleanCard.title} ${incomingMilestone.replace("_", " ")}` }, item.portal || "CLOUD FEED");
            added++;
          } else {
            if (!hasDecidedDeadline(item)) continue;
            const fp = getCoreApplicationFingerprint(item.title);
            if (fp && titleSet.has(fp)) continue;
            records.unshift({ ...item });
            existingMap.set(item.id, item);
            if (fp) titleSet.add(fp);
            added++;
          }
        }
        return { ok: true, added, updatedAt: payload.updatedAt };
      } catch (_err) {
        return { ok: false, added: 0 };
      }
    }

    // ==================== SMART NOTIFICATION & EXISTING-APPLICATION MATCHING ====================
    const READ_NOTIFS_STORAGE_KEY = "rd_read_notif_ids_v1";

    function loadReadNotifIdSet() {
      try {
        const raw = localStorage.getItem(READ_NOTIFS_STORAGE_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr : []);
      } catch (_e) {
        return new Set();
      }
    }

    function saveReadNotifIdSet(readSet) {
      try {
        localStorage.setItem(READ_NOTIFS_STORAGE_KEY, JSON.stringify(Array.from(readSet).slice(-500)));
      } catch (_e) {}
    }

    function loadNotificationsState() {
      try {
        const rawActive = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
        const parsedActive = rawActive ? JSON.parse(rawActive) : null;
        if (Array.isArray(parsedActive)) appNotifications = parsedActive;

        const rawArch = localStorage.getItem(ARCHIVED_NOTIFS_STORAGE_KEY);
        const parsedArch = rawArch ? JSON.parse(rawArch) : null;
        if (Array.isArray(parsedArch)) archivedNotifications = parsedArch;

        const rawDismissed = localStorage.getItem(DISMISSED_NOTIFS_STORAGE_KEY);
        const parsedDismissed = rawDismissed ? JSON.parse(rawDismissed) : null;
        if (Array.isArray(parsedDismissed)) dismissedNotificationIds = parsedDismissed;
      } catch (_e) {}

      if (!Array.isArray(appNotifications)) appNotifications = [];
      if (!Array.isArray(archivedNotifications)) archivedNotifications = [];
      if (!Array.isArray(dismissedNotificationIds)) dismissedNotificationIds = [];

      const readSet = loadReadNotifIdSet();
      const bootTodayKey = typeof getTodayIsoKey === "function" ? getTodayIsoKey() : "";
      if (bootTodayKey) {
        appNotifications = appNotifications.filter(n => {
          if (!n) return false;
          const isCountdown = n.type === "deadline" || /^(CLOSES?\s*TODAY|TODAY|\d+\s*DAYS?\s*LEFT)$/i.test(String(n.tag || "").trim());
          if (isCountdown && n.dayKey !== bootTodayKey) return false;
          return true;
        });
      }
      appNotifications.forEach(n => {
        if (n && readSet.has(n.id)) n.read = true;
      });
    }

    function trimNotificationStorage() {
      if (appNotifications.length > MAX_NOTIF_HISTORY) {
        const starredActive = appNotifications.filter(n => Boolean(n.starred));
        const unstarredActive = appNotifications.filter(n => !n.starred).slice(0, Math.max(0, MAX_NOTIF_HISTORY - starredActive.length));
        appNotifications = [...starredActive, ...unstarredActive].slice(0, MAX_NOTIF_HISTORY);
      }
      if (archivedNotifications.length > MAX_NOTIF_HISTORY) {
        const starredArch = archivedNotifications.filter(n => Boolean(n.starred));
        const unstarredArch = archivedNotifications.filter(n => !n.starred).slice(0, Math.max(0, MAX_NOTIF_HISTORY - starredArch.length));
        archivedNotifications = [...starredArch, ...unstarredArch].slice(0, MAX_NOTIF_HISTORY);
      }
    }

    function persistNotificationsState() {
      trimNotificationStorage();
      try {
        const readSet = loadReadNotifIdSet();
        appNotifications.forEach(n => {
          if (n && n.read && n.id) readSet.add(n.id);
        });
        saveReadNotifIdSet(readSet);
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(appNotifications));
        localStorage.setItem(ARCHIVED_NOTIFS_STORAGE_KEY, JSON.stringify(archivedNotifications));
        localStorage.setItem(DISMISSED_NOTIFS_STORAGE_KEY, JSON.stringify(dismissedNotificationIds));
      } catch (_e) {}
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function getCoreApplicationFingerprint(title) {
      return normalizeRecruitmentTitle(title || "")
        .toLowerCase()
        .replace(/\bd\.?\s*el\.?\s*ed\.?\b/gi, "deled")
        .replace(/\bb\.?\s*ed\.?\b/gi, "bed")
        .replace(/\bm\.?\s*tech\.?\b/gi, "mtech")
        .replace(/\bb\.?\s*tech\.?\b/gi, "btech")
        .replace(/\bofficers\b/gi, "officer")
        .replace(/\bindian\s+air\s+force\s+(?=afcat)/gi, "")
        .replace(/\bbank\s+of\s+maharashtra\b/gi, "bom")
        .replace(/\b(?:bseb|bihar\s*board|batch|bank|general)\b/gi, " ")
        .replace(/\b(i|ii|iii)\b/gi, (m) => ({ i: "1", ii: "2", iii: "3" }[m.toLowerCase()] || m))
        .replace(/\b(202[4-9]|recruitment|vacancy|vacancies|notification|online\s*form|online|form|apply|last\s*date|direct\s*link|pdf|short\s*notice|final\s*notice|notice|post|posts|various|bharti|jobs?|openings?|seats?|total|expected|admission|exam|examination|admit\s*card|hall\s*ticket|call\s*letter|result|merit\s*list|scorecard|declared|out|answer\s*key|cut\s*off|date\s*sheet|datesheet|time\s*table|schedule|date|extended|reopen|correction|registration|latest\s*update|update|for|of|the|and|in|to)\b/gi, " ")
        .replace(/\b\d+\+?\b/g, " ")
        .replace(/[^a-z0-9]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function findMatchingExistingApplication(incomingTitle, list = records) {
      const cleanIncoming = normalizeRecruitmentTitle(incomingTitle || "").toLowerCase().trim();
      if (!cleanIncoming) return null;

      const exact = list.find(r => normalizeRecruitmentTitle(r.title || "").toLowerCase().trim() === cleanIncoming);
      if (exact) return exact;

      const incomingCore = getCoreApplicationFingerprint(incomingTitle);
      if (!incomingCore || incomingCore.length < 6) return null;
      const incomingTokens = new Set(incomingCore.split(/\s+/).filter(w => w.length >= 2));
      if (incomingTokens.size < 2) return null;

      let bestMatch = null;
      let bestScore = 0;

      for (const rec of list) {
        const recCore = getCoreApplicationFingerprint(rec.title);
        if (!recCore) continue;
        if (recCore === incomingCore) return rec;
        const recTokens = recCore.split(/\s+/).filter(w => w.length >= 2);
        if (recTokens.length === 0) continue;

        let overlap = 0;
        for (const tok of recTokens) {
          if (incomingTokens.has(tok)) overlap++;
        }
        const ratio = overlap / Math.max(recTokens.length, incomingTokens.size);
        if (overlap >= 2 && ratio >= 0.72 && ratio > bestScore) {
          bestScore = ratio;
          bestMatch = rec;
        }
      }
      return bestMatch;
    }

    function upsertLatestApplicationNotification(recordId, newNotifObj) {
      if (!recordId || !newNotifObj) return false;
      if (dismissedNotificationIds.includes(newNotifObj.id)) {
        return false;
      }
      const existingForApp = appNotifications.filter(n => n.recordId === recordId);
      const wasStarred = existingForApp.some(n => Boolean(n.starred));
      const existingSameNotif = existingForApp.find(n => n.id === newNotifObj.id);

      const newMsgSignature = `${newNotifObj.tag || ""}||${newNotifObj.message || ""}`.trim();
      const prevSignature = existingSameNotif
        ? `${existingSameNotif.tag || ""}||${existingSameNotif.message || ""}`.trim()
        : "";

      if (existingSameNotif && prevSignature === newMsgSignature) {
        return false;
      }

      if (existingForApp.length === 1 && !existingSameNotif && existingForApp[0].message === newNotifObj.message) {
        return false;
      }

      const preserveTs = existingSameNotif && existingSameNotif.updatedTs ? existingSameNotif.updatedTs : (newNotifObj.updatedTs || Date.now());
      const preserveRead = existingSameNotif ? Boolean(existingSameNotif.read) : Boolean(newNotifObj.read);
      const linkedRec = records.find(r => r.id === recordId);
      const resolvedPortal = (newNotifObj.portal || (linkedRec && linkedRec.portal) || (existingSameNotif && existingSameNotif.portal) || "SARKARI NETWORK").toUpperCase();

      appNotifications = appNotifications.filter(n => n.recordId !== recordId);
      appNotifications.unshift({
        ...newNotifObj,
        portal: resolvedPortal,
        read: preserveRead,
        starred: wasStarred || Boolean(newNotifObj.starred),
        updatedTs: preserveTs
      });
      return true;
    }

    function formatNotificationTopCornerStamp(notif) {
      const linkedRec = notif && notif.recordId ? records.find(r => r && r.id === notif.recordId) : null;
      if (linkedRec && linkedRec.publishedAtLabel) return linkedRec.publishedAtLabel;
      if (notif && notif.createdAt && !/^(?:today|latest\s*update|result\s*out|answer\s*key|admit\s*card|exam\s*date|updated|\d+\s*days?\s*left|closes?\s*today|1\s*day\s*left|date\s*on\s*portal)$/i.test(String(notif.createdAt).trim())) {
        return String(notif.createdAt);
      }
      const rawMs = (notif && (notif.timestampMs || notif.updatedTs)) ? Number(notif.timestampMs || notif.updatedTs) : Date.now();
      const ts = new Date(rawMs);
      const validDate = Number.isNaN(ts.getTime()) ? new Date() : ts;
      return validDate.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    }

    function notifyOrUpdateExistingApplication(existingRec, incomingItem, sourcePortalName) {
      if (!existingRec || !incomingItem) return false;
      const incomingTitle = normalizeRecruitmentTitle(incomingItem.rawAnnouncementTitle || incomingItem.title || "").trim();
      if (!incomingTitle) return false;

      const cleanExistingTitle = normalizeBaseRecruitmentTitle(existingRec.title);
      if (cleanExistingTitle && cleanExistingTitle !== existingRec.title) {
        existingRec.title = cleanExistingTitle;
      }

      const incomingPortalUpper = String(sourcePortalName || incomingItem.portal || "").toUpperCase().trim();
      const existingPortalUpper = String(existingRec.portal || "").toUpperCase().trim();
      const incomingRank = getPortalPriorityRank(incomingPortalUpper);
      const existingRank = getPortalPriorityRank(existingPortalUpper);
      let promotedPortal = false;

      if (incomingPortalUpper && incomingRank < existingRank) {
        existingRec.portal = incomingPortalUpper;
        if (isDirectPortalArticleUrl(incomingItem.detailsUrl)) {
          existingRec.detailsUrl = incomingItem.detailsUrl;
        } else if (!isDirectPortalArticleUrl(existingRec.detailsUrl)) {
          existingRec.detailsUrl = isValidHttpUrl(incomingItem.detailsUrl)
            ? incomingItem.detailsUrl
            : getPortalFallbackSearchUrl(incomingPortalUpper, existingRec.title);
        }
        promotedPortal = true;
      } else if (incomingPortalUpper === existingPortalUpper && isGenericPortalLandingUrl(existingRec.detailsUrl) && isDirectPortalArticleUrl(incomingItem.detailsUrl)) {
        existingRec.detailsUrl = incomingItem.detailsUrl;
        promotedPortal = true;
      } else if (!isDirectPortalArticleUrl(existingRec.detailsUrl) && isDirectPortalArticleUrl(incomingItem.detailsUrl) && incomingRank <= existingRank) {
        existingRec.portal = incomingPortalUpper || existingRec.portal;
        existingRec.detailsUrl = incomingItem.detailsUrl;
        promotedPortal = true;
      }

      if (!isDirectOfficialApplyUrl(existingRec.applyUrl) && isDirectOfficialApplyUrl(incomingItem.applyUrl)) {
        existingRec.applyUrl = incomingItem.applyUrl;
        promotedPortal = true;
      }

      const notifKey = `upd-${existingRec.id}-${createStableHashId(incomingTitle.toLowerCase())}`;
      if (appNotifications.some(n => n.id === notifKey)) {
        if (promotedPortal) persistData();
        return promotedPortal;
      }

      const lower = incomingTitle.toLowerCase();
      const milestoneType = incomingItem.incomingMilestoneType || detectLifecycleMilestoneType(incomingTitle);
      let updateTag = "NEW UPDATE";
      const closeInfo = formatDeadlineWithTime(existingRec);
      const hasValidClose = closeInfo && !/^(?:-|–|—|n\/?a|tba|soon|closed\s*\(past\))$/i.test(String(closeInfo).trim());
      let lines = [
        `Latest Change: ${incomingTitle} has been updated${hasValidClose ? ` with closing date ${closeInfo}` : ""}. Please check the latest recruitment notice.`,
        ...(hasValidClose ? [`Closing Date: ${closeInfo}`] : [])
      ];

      if (milestoneType === "ADMIT_CARD" || /admit\s*card|hall\s*ticket|call\s*letter/i.test(lower)) {
        updateTag = "ADMIT CARD OUT";
        existingRec.admitCardFlag = true;
        if (incomingItem.exam && !/^(soon|tba|-)$/i.test(String(incomingItem.exam).trim())) {
          existingRec.exam = incomingItem.exam;
        }
        const examInfo = existingRec.exam && !/^(soon|tba|-|admit card out)$/i.test(existingRec.exam.trim()) ? existingRec.exam : "";
        lines = [
          `Latest Change: Exam Admit Card has been released for ${existingRec.title}${examInfo ? ` (Exam Date: ${examInfo})` : ""}. Please download your admit card and check details.`,
          ...(examInfo ? [`Exam Date: ${examInfo}`] : [])
        ];
      } else if (milestoneType === "RESULT" || /result|scorecard|merit\s*list|cut\s*off/i.test(lower)) {
        updateTag = "RESULT DECLARED";
        existingRec.resultFlag = true;
        if (incomingItem.resultDate && !/^(soon|tba|-)$/i.test(String(incomingItem.resultDate).trim())) {
          existingRec.resultDate = incomingItem.resultDate;
        }
        const resInfo = existingRec.resultDate && !/^(soon|tba|-|declared)$/i.test(existingRec.resultDate.trim()) ? existingRec.resultDate : "";
        lines = [
          `Latest Change: Exam / Final Result has been declared for ${existingRec.title}${resInfo ? ` on ${resInfo}` : ""}. Please check your result status now.`,
          ...(resInfo ? [`Result Date: ${resInfo}`] : [])
        ];
      } else if (milestoneType === "ANSWER_KEY" || /answer\s*key|response\s*sheet/i.test(lower)) {
        updateTag = "ANSWER KEY OUT";
        existingRec.answerKeyFlag = true;
        const examInfo = existingRec.exam && !/^(soon|tba|-|completed)$/i.test(existingRec.exam.trim()) ? existingRec.exam : "";
        lines = [
          `Latest Change: Official Answer Key & Response Sheet released for ${existingRec.title}${examInfo ? ` (Exam Held: ${examInfo})` : ""}. Review your answers carefully.`,
          ...(examInfo ? [`Exam Date: ${examInfo}`] : [])
        ];
      } else if (/extended|last\s*date|deadline/i.test(lower)) {
        updateTag = "DEADLINE EXTENDED";
        const newClose = formatDeadlineWithTime(existingRec);
        const hasNewClose = newClose && !/^(soon|tba|-|closed\s*\(past\))$/i.test(String(newClose).trim());
        lines = [
          `Latest Change: The application submission deadline has been officially extended${hasNewClose ? ` up to ${newClose}` : ""}. Complete your form before the revised date.`,
          ...(hasNewClose ? [`New Closing Date: ${newClose}`] : [])
        ];
      } else if (milestoneType === "EXAM_DATE" || /exam\s*date|schedule|postponed/i.test(lower)) {
        updateTag = "EXAM DATE OUT";
        const examDateMatch = incomingTitle.match(/\b(\d{2}\/\d{2}\/\d{4})\b/);
        if (examDateMatch && (!existingRec.exam || /^soon$/i.test(existingRec.exam.trim()))) {
          existingRec.exam = examDateMatch[1];
        }
        const examInfo = existingRec.exam && !/^(soon|tba|-)$/i.test(existingRec.exam.trim()) ? existingRec.exam : "";
        lines = [
          `Latest Change: The examination schedule has been officially announced${examInfo ? ` for ${examInfo}` : ""}. Please note your exam date and prepare accordingly.`,
          ...(examInfo ? [`Exam Date: ${examInfo}`] : [])
        ];
      }

      const portalTs = incomingItem.publishedAt ? Date.parse(incomingItem.publishedAt) : NaN;
      const validPortalTs = portalTs && !Number.isNaN(portalTs) ? portalTs : Date.now();
      const displayTime = formatPortalTimestampIst(incomingItem.publishedAt) || existingRec.publishedAtLabel || new Date(validPortalTs).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
      if (incomingItem.publishedAt && (!existingRec.publishedAt || portalTs > (Date.parse(existingRec.publishedAt) || 0))) {
        existingRec.publishedAt = incomingItem.publishedAt;
        existingRec.publishedAtLabel = displayTime;
      }

      const changed = upsertLatestApplicationNotification(existingRec.id, {
        id: notifKey,
        recordId: existingRec.id,
        type: "portal_update",
        tag: updateTag,
        portal: (existingRec.portal || sourcePortalName || "SARKARI NETWORK").toUpperCase(),
        title: incomingTitle || existingRec.title,
        lines: lines,
        message: lines.join("\n"),
        url: existingRec.detailsUrl || incomingItem.detailsUrl,
        timestampMs: validPortalTs,
        createdAt: displayTime,
        read: false,
        starred: false
      });

      if (changed || promotedPortal) {
        persistData();
        persistNotificationsState();
      }
      return changed || promotedPortal;
    }

    function consolidateDuplicateRecordsByPriority() {
      if (!Array.isArray(records) || records.length < 2) return false;
      let mutated = false;
      const kept = [];

      for (const rec of records) {
        if (!rec || !rec.title) continue;
        const match = findMatchingExistingApplication(rec.title, kept);
        if (!match) {
          kept.push(rec);
          continue;
        }
        mutated = true;
        const matchRank = getPortalPriorityRank(match.portal);
        const recRank = getPortalPriorityRank(rec.portal);
        if (recRank < matchRank) {
          match.portal = String(rec.portal || "").toUpperCase().trim();
          if (isDirectPortalArticleUrl(rec.detailsUrl)) {
            match.detailsUrl = rec.detailsUrl;
          } else if (!isDirectPortalArticleUrl(match.detailsUrl) && isValidHttpUrl(rec.detailsUrl)) {
            match.detailsUrl = rec.detailsUrl;
          }
        } else if (recRank === matchRank && !isDirectPortalArticleUrl(match.detailsUrl) && isDirectPortalArticleUrl(rec.detailsUrl)) {
          match.detailsUrl = rec.detailsUrl;
        }
        if (!isDirectOfficialApplyUrl(match.applyUrl) && isDirectOfficialApplyUrl(rec.applyUrl)) {
          match.applyUrl = rec.applyUrl;
        }
        if (rec.pinned) match.pinned = true;
        if (rec.userEdited && (!match.userEdited || (Number(rec.statusUpdatedAt) || 0) > (Number(match.statusUpdatedAt) || 0))) {
          match.status = rec.status;
          match.statusUpdatedAt = rec.statusUpdatedAt;
          match.userEdited = true;
        } else if (!match.userEdited && rec.status !== "Pending" && match.status === "Pending" && (rec.status === "Submitted" || rec.status === "Qualified")) {
          match.status = rec.status;
        }
      }

      if (mutated) {
        records = kept;
      }
      return mutated;
    }

    function formatRelativeOrExactDatePhrase(rawDateStr) {
      if (!rawDateStr) return "";
      const cleanRaw = String(rawDateStr).trim();
      if (!cleanRaw || /^(soon|tba|-|awaited|declared|out)$/i.test(cleanRaw)) return "";

      const dateMatch = cleanRaw.match(/(\d{2}\/\d{2}\/\d{4})/);
      if (dateMatch) {
        const dStr = dateMatch[1];
        const daysDiff = getDaysRemaining(dStr);
        if (daysDiff === 0) return `today — ${dStr}`;
        if (daysDiff === -1) return `yesterday — ${dStr}`;
        return `on ${dStr}`;
      }

      const cleanedLabel = cleanRaw
        .replace(/\(\s*(?:declared|out|official|tentative|expected|prelims out)\s*\)/gi, "")
        .replace(/^(?:declared|out)\s*/i, "")
        .trim();

      if (!cleanedLabel || /^(declared|out)$/i.test(cleanedLabel)) return "";
      return `for ${cleanedLabel}`;
    }

    function formatDisplayDateWithoutBrackets(rawVal) {
      if (!rawVal) return "";
      return String(rawVal)
        .replace(/\bSOON\b/g, "Soon")
        .replace(/\s*\(\s*([^)]+)\s*\)/g, " - $1")
        .replace(/\s{2,}/g, " ")
        .trim();
    }

    function resolvePortalNotificationDateLabel(rec, rawLabel = "") {
      const monthCodeRe = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\d{2}$/i;
      const genericLabelRe = /^(?:latest\s*update|result\s*out|answer\s*key|admit\s*card|exam\s*date|updated|new|soon|-|\d+\s*days?\s*left|closes?\s*today|1\s*day\s*left)$/i;
      if (rec && rec.publishedAtLabel && !monthCodeRe.test(rec.publishedAtLabel.trim())) {
        return rec.publishedAtLabel;
      }
      if (rec && rec.publishedAt) {
        const tsFormatted = formatPortalTimestampIst(rec.publishedAt);
        if (tsFormatted) return tsFormatted;
      }
      const cleanRaw = String(rawLabel || "").trim();
      if (cleanRaw && !monthCodeRe.test(cleanRaw) && !genericLabelRe.test(cleanRaw)) {
        return cleanRaw;
      }
      const candidateDates = rec
        ? (rec.resultFlag
            ? [rec.resultDate, rec.exam, rec.start, rec.deadline]
            : (rec.admitCardFlag || rec.answerKeyFlag
                ? [rec.exam, rec.start, rec.deadline]
                : [rec.start, rec.deadline, rec.exam, rec.resultDate]))
        : [];
      for (const dStr of candidateDates) {
        const parsed = parseIndianDate(dStr);
        if (parsed && !Number.isNaN(parsed.getTime())) {
          return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
        }
      }
      if (rec && rec.addedDate) return String(rec.addedDate);
      if (rec && rec.remarks) {
        const rmMatch = String(rec.remarks).match(/(\d{2}\/\d{2}\/\d{4})/);
        if (rmMatch) {
          const parsedRm = parseIndianDate(rmMatch[1]);
          if (parsedRm && !Number.isNaN(parsedRm.getTime())) {
            return parsedRm.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
          }
        }
      }
      if (rec && rec.month && !monthCodeRe.test(String(rec.month).trim())) {
        return String(rec.month);
      }
      return "Date on Portal";
    }

    function isRecordSkippedSuppressed(recordId) {
      if (!recordId || !Array.isArray(records)) return false;
      const rec = records.find(r => r && r.id === recordId);
      return Boolean(rec && rec.status === "Skipped");
    }

    function hasClearedCardField(val) {
      const s = String(val || "").trim();
      return Boolean(s && !/^(?:-|–|—|n\/?a|na|tba|soon|unknown|none|null|not\s*(?:disclosed|available|specified)|0+)$/i.test(s));
    }

    function resolvePortalNotificationTimestamp(rec, fallbackTs = 0) {
      if (rec) {
        const pubTs = rec.publishedAt ? Date.parse(rec.publishedAt) : NaN;
        if (pubTs && !Number.isNaN(pubTs)) return Math.min(pubTs, Date.now());
        const dCandidates = rec.resultFlag
          ? [rec.resultDate, rec.exam, rec.start, rec.deadline]
          : (rec.admitCardFlag || rec.answerKeyFlag
              ? [rec.exam, rec.start, rec.deadline]
              : [rec.start, rec.deadline, rec.exam, rec.resultDate]);
        for (const dStr of dCandidates) {
          const parsed = parseIndianDate(dStr);
          if (parsed && !Number.isNaN(parsed.getTime())) {
            return Math.min(parsed.getTime(), Date.now());
          }
        }
        const addedTs = Number(rec.addedAt || rec.discoveredAt) || 0;
        if (addedTs > 0) return Math.min(addedTs, Date.now());
      }
      return Number(fallbackTs) || Date.parse("2026-10-01T10:00:00+05:30");
    }

    function syncMilestoneNotifications() {
      let changed = false;
      records.forEach(rec => {
        if (!isComputerScienceEligibleRecord(rec) || rec.status === "Skipped") return;
        const portalTs = resolvePortalNotificationTimestamp(rec);
        const remarksLower = `${rec.remarks || ""}`.toLowerCase();

        if (hasResultReleased(rec)) {
          const whenPhrase = formatRelativeOrExactDatePhrase(rec.resultDate);
          const resLines = [
            `Latest Change: The result and scorecard have been released${whenPhrase ? ` ${whenPhrase}` : ""}. Please check your qualifying status now.`,
            `Result Date: ${rec.resultDate || "Released"}`
          ];
          if (upsertLatestApplicationNotification(rec.id, {
            id: `ms-res-${rec.id}`,
            recordId: rec.id,
            type: "portal_update",
            tag: "RESULT DECLARED",
            portal: (rec.portal || "SARKARI NETWORK").toUpperCase(),
            title: rec.title,
            lines: resLines,
            message: resLines.join("\n"),
            url: rec.detailsUrl,
            timestampMs: portalTs,
            createdAt: resolvePortalNotificationDateLabel(rec),
            read: false,
            starred: false
          })) changed = true;
          return;
        }

        if (hasAnswerKeyReleased(rec)) {
          const examPhrase = formatRelativeOrExactDatePhrase(rec.exam);
          const akLines = [
            `Latest Change: The official answer key and response sheet have been released${examPhrase ? ` for the exam held ${examPhrase}` : ""}. Review your recorded responses now.`,
            `Exam Date: ${rec.exam || "Completed"}`
          ];
          if (upsertLatestApplicationNotification(rec.id, {
            id: `ms-ak-${rec.id}`,
            recordId: rec.id,
            type: "portal_update",
            tag: "ANSWER KEY OUT",
            portal: (rec.portal || "SARKARI NETWORK").toUpperCase(),
            title: rec.title,
            lines: akLines,
            message: akLines.join("\n"),
            url: rec.detailsUrl,
            timestampMs: portalTs,
            createdAt: resolvePortalNotificationDateLabel(rec),
            read: false,
            starred: false
          })) changed = true;
          return;
        }

        if (hasAdmitCardReleased(rec)) {
          const examPhrase = formatRelativeOrExactDatePhrase(rec.exam);
          const admLines = [
            `Latest Change: The admit card is now available for download${examPhrase ? ` for the examination scheduled ${examPhrase}` : ""}. Download and verify your exam center details.`,
            `Exam Date: ${rec.exam || "Check Schedule"}`
          ];
          if (upsertLatestApplicationNotification(rec.id, {
            id: `ms-adm-${rec.id}`,
            recordId: rec.id,
            type: "portal_update",
            tag: "ADMIT CARD OUT",
            portal: (rec.portal || "SARKARI NETWORK").toUpperCase(),
            title: rec.title,
            lines: admLines,
            message: admLines.join("\n"),
            url: rec.detailsUrl,
            timestampMs: portalTs,
            createdAt: resolvePortalNotificationDateLabel(rec),
            read: false,
            starred: false
          })) changed = true;
          return;
        }

        if (remarksLower.includes("extended")) {
          const closeInfo = formatDeadlineWithTime(rec);
          const extLines = [
            `Latest Change: The last date to submit the online application has been extended${closeInfo && !/^soon$/i.test(closeInfo) ? ` up to ${closeInfo}` : ""}. Complete your registration before the revised deadline.`,
            `New Closing Date: ${closeInfo}`
          ];
          if (upsertLatestApplicationNotification(rec.id, {
            id: `ms-ext-${rec.id}`,
            recordId: rec.id,
            type: "portal_update",
            tag: "DEADLINE EXTENDED",
            portal: (rec.portal || "SARKARI NETWORK").toUpperCase(),
            title: rec.title,
            lines: extLines,
            message: extLines.join("\n"),
            url: rec.detailsUrl,
            timestampMs: portalTs,
            createdAt: resolvePortalNotificationDateLabel(rec),
            read: false,
            starred: false
          })) changed = true;
          return;
        }

        if (isSubmittedLike(rec.status) && rec.exam && !/^(soon|tba|-)$/i.test(rec.exam.trim())) {
          const examPhrase = formatRelativeOrExactDatePhrase(rec.exam);
          const examLines = [
            `Latest Change: The examination schedule has been announced${examPhrase ? ` ${examPhrase}` : ` for ${rec.exam}`}. Keep track of your upcoming exam date.`,
            `Exam Date: ${rec.exam}`
          ];
          if (upsertLatestApplicationNotification(rec.id, {
            id: `ms-exm-${rec.id}`,
            recordId: rec.id,
            type: "portal_update",
            tag: "EXAM DATE OUT",
            portal: (rec.portal || "SARKARI NETWORK").toUpperCase(),
            title: rec.title,
            lines: examLines,
            message: examLines.join("\n"),
            url: rec.detailsUrl,
            timestampMs: portalTs,
            createdAt: resolvePortalNotificationDateLabel(rec),
            read: false,
            starred: false
          })) changed = true;
        }
      });

      const readSet = loadReadNotifIdSet();
      appNotifications.forEach(n => {
        if (n && n.id && readSet.has(n.id) && !n.read) {
          n.read = true;
          changed = true;
        }
      });

      if (changed) {
        persistNotificationsState();
      }
    }

    function syncDeadlineNotifications() {
      let changed = purgeOrphanAndTrashedNotifications();
      syncMilestoneNotifications();
      const todayKey = getTodayIsoKey();

      // Keep ONLY today's countdown notifications; auto-remove any previous day's countdown alerts (even if dayKey is missing)
      const beforeDlCount = appNotifications.length;
      appNotifications = appNotifications.filter(n => {
        if (!n) return false;
        const isCountdown = n.type === "deadline" || /^(CLOSES?\s*TODAY|TODAY|\d+\s*DAYS?\s*LEFT)$/i.test(String(n.tag || "").trim());
        if (isCountdown && n.dayKey !== todayKey) return false;
        return true;
      });
      if (appNotifications.length !== beforeDlCount) changed = true;

      const validWithinWeekPendingIds = new Set();
      records.forEach(rec => {
        if (!isComputerScienceEligibleRecord(rec)) return;
        if (rec.status !== "Pending") return;
        const days = getDaysRemaining(rec.deadline);
        if (days !== null && days >= 0 && days <= 7) {
          validWithinWeekPendingIds.add(rec.id);
        }
      });

      records.forEach(rec => {
        if (!isComputerScienceEligibleRecord(rec)) return;
        if (rec.status !== "Pending") return;
        const days = getDaysRemaining(rec.deadline);
        if (days === null || days < 0 || days > 7) return;

        const hasNewerUpdate = appNotifications.some(n => n.recordId === rec.id && n.type === "portal_update");
        if (hasNewerUpdate) return;

        const remId = `dl-${rec.id}-${todayKey}`;
        const label = days === 0 ? "CLOSES TODAY" : (days === 1 ? "1 DAY LEFT" : `${days} DAYS LEFT`);
        const closeInfo = formatDeadlineWithTime(rec);
        const sentenceText = days === 0
          ? `The application form is closing today on ${closeInfo}. Please complete and submit your application immediately before the portal closes.`
          : (days === 1
              ? `The application form is closing tomorrow on ${closeInfo} with only 1 day left. Please submit your form at the earliest.`
              : `The application form is closing soon on ${closeInfo} with only ${days} days left. Please fill out and submit your form at the earliest.`);

        const dlLines = [
          `Latest Change: ${sentenceText}`,
          `Closing Date: ${closeInfo}`,
          ...(rec.exam && !/^(soon|tba|-)$/i.test(rec.exam.trim()) ? [`Exam Date: ${rec.exam}`] : [])
        ];
        const msg = dlLines.join("\n");

        if (upsertLatestApplicationNotification(rec.id, {
          id: remId,
          recordId: rec.id,
          dayKey: todayKey,
          type: "deadline",
          tag: label,
          portal: (rec.portal || "SARKARI NETWORK").toUpperCase(),
          title: rec.title,
          lines: dlLines,
          message: msg,
          url: rec.detailsUrl,
          timestampMs: Date.now(),
          createdAt: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
          read: false,
          starred: false
        })) {
          changed = true;
        }
      });

      const readSet = loadReadNotifIdSet();
      appNotifications.forEach(n => {
        if (n && n.id && readSet.has(n.id) && !n.read) {
          n.read = true;
          changed = true;
        }
      });

      if (changed) {
        persistNotificationsState();
      }
    }

    // ==================== TIME-VERSION CONTROL & AUTOMATIC BACKUP ENGINE ====================
    function deepCloneStateValue(val) {
      try {
        return JSON.parse(JSON.stringify(val));
      } catch (_err) {
        return val;
      }
    }

    function computeStateMutationSignature(stateObj) {
      if (!stateObj) return "";
      const recsSig = (stateObj.records || [])
        .map(r => `${r.id}:${r.title}:${r.status}:${r.deadline}:${r.deadlineTime}:${r.exam}:${r.resultDate}:${r.pinned ? 1 : 0}`)
        .join("|");
      const trashSig = (stateObj.trashedRecords || []).map(t => t.id).join("|");
      const permSig = (stateObj.permanentlyDeletedKeys || []).join("|");
      const notifSig = (stateObj.appNotifications || [])
        .map(n => `${n.id}:${n.read ? 1 : 0}:${n.starred ? 1 : 0}`)
        .join("|");
      const archSig = (stateObj.archivedNotifications || []).map(a => a.id).join("|");
      return `${recsSig}::T[${trashSig}]::P[${permSig}]::N[${notifSig}]::A[${archSig}]`;
    }

    function captureFullAppSnapshot(label = "Change Update") {
      const now = new Date();
      return {
        id: "ver-" + now.getTime() + "-" + Math.random().toString(36).slice(2, 6),
        label: String(label || "Change Update"),
        timestamp: now.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        createdAtMs: now.getTime(),
        state: {
          records: deepCloneStateValue(records),
          trashedRecords: deepCloneStateValue(trashedRecords),
          permanentlyDeletedKeys: deepCloneStateValue(permanentlyDeletedKeys),
          appNotifications: deepCloneStateValue(appNotifications),
          archivedNotifications: deepCloneStateValue(archivedNotifications),
          dismissedNotificationIds: deepCloneStateValue(dismissedNotificationIds),
          customPortalSources: deepCloneStateValue(customPortalSources),
          pausedPortalUrls: Array.from(pausedPortalUrls),
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light"
        }
      };
    }

    function serializeVersionsForCloud() {
      try {
        const masterMap = new Map((typeof MASTER_RECORDS !== "undefined" && Array.isArray(MASTER_RECORDS)) ? MASTER_RECORDS.map(m => [m.id, m]) : []);
        const sliceStart = Math.max(0, timeVersionHistory.length - 12);
        const recent = timeVersionHistory.slice(sliceStart);
        const adjustedIdx = Math.max(0, currentTimeVersionIndex - sliceStart);
        const items = recent.map(ver => {
          const st = (ver && ver.state) || {};
          const recs = Array.isArray(st.records) ? st.records : [];
          const edits = {};
          const customRecs = [];
          recs.forEach(r => {
            if (!r || !r.id) return;
            const base = masterMap.get(r.id);
            if (!base) {
              customRecs.push(r);
            } else if (r.status !== base.status || Boolean(r.pinned) !== Boolean(base.pinned) || r.userEdited) {
              edits[r.id] = { s: r.status, p: Boolean(r.pinned), u: Boolean(r.userEdited) };
            }
          });
          return {
            id: ver.id,
            label: ver.label,
            timestamp: ver.timestamp,
            createdAtMs: ver.createdAtMs || Date.now(),
            edits,
            customRecs,
            activeIds: recs.map(r => r.id),
            trashedRecords: Array.isArray(st.trashedRecords) ? st.trashedRecords : [],
            permanentlyDeletedKeys: Array.isArray(st.permanentlyDeletedKeys) ? st.permanentlyDeletedKeys.slice(-200) : [],
            archivedNotifications: Array.isArray(st.archivedNotifications) ? st.archivedNotifications.slice(-40) : [],
            dismissedNotificationIds: Array.isArray(st.dismissedNotificationIds) ? st.dismissedNotificationIds.slice(-100) : [],
            theme: st.theme || "light"
          };
        });
        return { index: adjustedIdx, items };
      } catch (_err) {
        return null;
      }
    }

    function hydrateVersionsFromCloud(cloudVersions) {
      if (!cloudVersions || !Array.isArray(cloudVersions.items) || cloudVersions.items.length === 0) return false;
      try {
        const masterMap = new Map((typeof MASTER_RECORDS !== "undefined" && Array.isArray(MASTER_RECORDS)) ? MASTER_RECORDS.map(m => [m.id, m]) : []);
        timeVersionHistory = cloudVersions.items.map(cv => {
          const edits = cv.edits || {};
          const customMap = new Map(Array.isArray(cv.customRecs) ? cv.customRecs.map(c => [c.id, c]) : []);
          const ids = Array.isArray(cv.activeIds) && cv.activeIds.length > 0 ? cv.activeIds : Array.from(masterMap.keys());
          const rebuiltRecs = [];
          ids.forEach(id => {
            const c = customMap.get(id);
            if (c) {
              rebuiltRecs.push(deepCloneStateValue(c));
              return;
            }
            const base = masterMap.get(id);
            if (base) {
              const copy = deepCloneStateValue(base);
              const ed = edits[id];
              if (ed) {
                copy.status = ed.s || copy.status;
                copy.pinned = Boolean(ed.p);
                copy.userEdited = Boolean(ed.u);
              }
              rebuiltRecs.push(copy);
            }
          });
          return {
            id: cv.id || ("ver-" + Date.now()),
            label: cv.label || "Cloud Synced Version",
            timestamp: cv.timestamp || "",
            createdAtMs: cv.createdAtMs || Date.now(),
            state: {
              records: rebuiltRecs,
              trashedRecords: Array.isArray(cv.trashedRecords) ? cv.trashedRecords : [],
              permanentlyDeletedKeys: Array.isArray(cv.permanentlyDeletedKeys) ? cv.permanentlyDeletedKeys : [],
              appNotifications: deepCloneStateValue(appNotifications),
              archivedNotifications: Array.isArray(cv.archivedNotifications) ? cv.archivedNotifications : [],
              dismissedNotificationIds: Array.isArray(cv.dismissedNotificationIds) ? cv.dismissedNotificationIds : [],
              customPortalSources: deepCloneStateValue(customPortalSources),
              pausedPortalUrls: Array.from(pausedPortalUrls),
              theme: cv.theme || "light"
            }
          };
        });
        currentTimeVersionIndex = typeof cloudVersions.index === "number"
          ? Math.max(0, Math.min(timeVersionHistory.length - 1, cloudVersions.index))
          : timeVersionHistory.length - 1;
        renderTimeVersionsList();
        return true;
      } catch (_err) {
        return false;
      }
    }

    function loadAutoBackupSettings() {
      renderAutoBackupUi();
    }

    function persistAutoBackupSettings() {
      renderAutoBackupUi();
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function renderAutoBackupUi() {
      const statusEl = document.getElementById("hub-autobackup-status-text");
      const toggleBtn = document.getElementById("hub-autobackup-toggle-btn");
      if (toggleBtn) {
        toggleBtn.textContent = autoBackupEnabled ? "ON" : "OFF";
        toggleBtn.className = autoBackupEnabled
          ? "px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-extrabold uppercase tracking-wide shadow-2xs transition shrink-0"
          : "px-2 py-1 rounded-lg bg-slate-400 hover:bg-slate-500 text-white text-[9px] font-extrabold uppercase tracking-wide shadow-2xs transition shrink-0";
      }
      if (statusEl) {
        if (!autoBackupEnabled) {
          statusEl.textContent = "Paused • Manual only";
        } else {
          statusEl.textContent = autoBackupLastSavedAt
            ? `Saved • ${autoBackupLastSavedAt}`
            : "Active • Auto-saves on every change";
        }
      }
    }

    function toggleAutoBackupSetting() {
      autoBackupEnabled = !autoBackupEnabled;
      persistAutoBackupSettings();
      if (autoBackupEnabled) {
        runAutoBackupNow(false);
        showToast("⚡ Automatic Backup enabled! Every change will auto-save.");
      } else {
        showToast("Automatic Backup paused.");
      }
    }

    function buildFullStateBackupEnvelope(triggerReason = "auto") {
      return {
        app: "Recruitment Diary",
        schemaVersion: 3,
        backupType: triggerReason,
        exportedAt: new Date().toISOString(),
        records: deepCloneStateValue(records),
        trashedRecords: deepCloneStateValue(trashedRecords),
        permanentlyDeletedKeys: deepCloneStateValue(permanentlyDeletedKeys),
        appNotifications: deepCloneStateValue(appNotifications),
        archivedNotifications: deepCloneStateValue(archivedNotifications),
        dismissedNotificationIds: deepCloneStateValue(dismissedNotificationIds),
        customPortalSources: deepCloneStateValue(customPortalSources),
        pausedPortalUrls: Array.from(pausedPortalUrls),
        theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
        timeVersionHistory: deepCloneStateValue(timeVersionHistory),
        currentTimeVersionIndex
      };
    }

    function runAutoBackupNow(isManualTrigger = false) {
      if (!autoBackupEnabled && !isManualTrigger) return;
      try {
        inMemoryAutoBackupVault = buildFullStateBackupEnvelope(isManualTrigger ? "manual-auto-vault" : "auto-change");
        autoBackupLastSavedAt = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        persistAutoBackupSettings();
        if (isManualTrigger) {
          showToast(`⚡ Cloud Auto-Backup updated (${records.length} cards, ${trashedRecords.length} trash).`);
        }
      } catch (e) {
        console.warn("Auto-backup vault save warning:", e);
      }
    }

    function restoreFromAutoBackupVault() {
      try {
        let parsed = inMemoryAutoBackupVault;
        if ((!parsed || !Array.isArray(parsed.records)) && Array.isArray(timeVersionHistory) && timeVersionHistory.length > 0) {
          const latestVer = timeVersionHistory[currentTimeVersionIndex >= 0 ? currentTimeVersionIndex : (timeVersionHistory.length - 1)];
          if (latestVer && latestVer.state && Array.isArray(latestVer.state.records)) {
            parsed = latestVer.state;
          }
        }
        if (!parsed || !Array.isArray(parsed.records)) {
          showToast("No Cloud Auto-Backup snapshot found yet.");
          return;
        }

        isRestoringTimeVersion = true;
        try {
          records = parsed.records;
          trashedRecords = Array.isArray(parsed.trashedRecords) ? parsed.trashedRecords : [];
          permanentlyDeletedKeys = Array.isArray(parsed.permanentlyDeletedKeys) ? parsed.permanentlyDeletedKeys : [];
          appNotifications = Array.isArray(parsed.appNotifications) ? parsed.appNotifications : [];
          archivedNotifications = Array.isArray(parsed.archivedNotifications) ? parsed.archivedNotifications : [];
          dismissedNotificationIds = Array.isArray(parsed.dismissedNotificationIds) ? parsed.dismissedNotificationIds : [];
          if (Array.isArray(parsed.customPortalSources)) {
            customPortalSources = parsed.customPortalSources;
            persistPortalSources();
            renderCustomPortalList();
          }
          if (Array.isArray(parsed.pausedPortalUrls)) {
            pausedPortalUrls = new Set(parsed.pausedPortalUrls);
            persistPausedPortals();
          }
          persistData();
          persistTrashState();
          persistNotificationsState();
          renderTrashBinList();
          renderMonthPills();
          renderPortalFetchDiagnostics();
          renderApp();
        } finally {
          isRestoringTimeVersion = false;
        }

        recordTimeVersionSnapshot("Restored Auto-Backup Vault");
        showToast(`Restored from Auto-Backup Vault (${records.length} cards, ${trashedRecords.length} trash)!`);
      } catch (e) {
        showToast("Failed to restore from Auto-Backup Vault.");
      }
    }

    function loadTimeVersionHistory() {
      timeVersionHistory = [];
      currentTimeVersionIndex = -1;
    }

    function persistTimeVersionHistory() {
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function recordTimeVersionSnapshot() {
      if (isRestoringTimeVersion) return;
      runAutoBackupNow(false);
    }

    function toggleNotificationStar(notifId) {
      const item = appNotifications.find(n => n.id === notifId);
      if (!item) return;
      item.starred = !item.starred;
      persistNotificationsState();
      recordTimeVersionSnapshot(`${item.starred ? "Starred" : "Unstarred"} Alert`);
      updateKpiCounts();
      renderNotificationsDrawerList();
      showToast(item.starred ? "★ Starred!" : "☆ Unstarred.");
    }

    function archiveNotificationItem(notifId) {
      const idx = appNotifications.findIndex(n => n.id === notifId);
      if (idx === -1) return;
      if (appNotifications[idx].starred) {
        showToast("★ Starred notification is protected! Unstar first to archive.");
        return;
      }
      const [moved] = appNotifications.splice(idx, 1);
      archivedNotifications = [
        { ...moved, archivedAt: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) },
        ...archivedNotifications.filter(a => a.id !== moved.id)
      ];
      if (!dismissedNotificationIds.includes(notifId)) {
        dismissedNotificationIds.push(notifId);
      }
      persistNotificationsState();
      recordTimeVersionSnapshot("Archived Notification");
      updateKpiCounts();
      renderNotificationsDrawerList();
      showToast("Moved to Archived Messages.");
    }

    function restoreNotificationFromArchive(notifId) {
      const idx = archivedNotifications.findIndex(n => n.id === notifId);
      if (idx === -1) return;
      const [restored] = archivedNotifications.splice(idx, 1);
      dismissedNotificationIds = dismissedNotificationIds.filter(id => id !== notifId);
      appNotifications = appNotifications.filter(n => n.id !== notifId);
      appNotifications.unshift({ ...restored, read: false, updatedTs: Date.now() });
      persistNotificationsState();
      recordTimeVersionSnapshot("Restored Archived Notification");
      updateKpiCounts();
      renderNotificationsDrawerList();
      showToast("Restored notification to active list.");
    }

    function deleteNotificationFromArchive(notifId) {
      const idx = archivedNotifications.findIndex(n => n.id === notifId);
      if (idx === -1) return;
      if (archivedNotifications[idx].starred) {
        showToast("★ Starred notification is protected! Unstar first to delete.");
        return;
      }
      archivedNotifications.splice(idx, 1);
      if (!dismissedNotificationIds.includes(notifId)) {
        dismissedNotificationIds.push(notifId);
      }
      persistNotificationsState();
      recordTimeVersionSnapshot("Deleted Archived Notification");
      updateKpiCounts();
      renderNotificationsDrawerList();
      showToast("Permanently deleted from Archived Messages.");
    }

    function toggleArchivedNotificationsView() {
      drawerViewMode = drawerViewMode === "archive" ? "all" : "archive";
      renderNotificationsDrawerList();
    }

    function toggleUnreadNotificationsView() {
      drawerViewMode = drawerViewMode === "unread" ? "all" : "unread";
      renderNotificationsDrawerList();
    }

    function toggleStarredNotificationsView() {
      drawerViewMode = drawerViewMode === "starred" ? "all" : "starred";
      renderNotificationsDrawerList();
    }

    function getUnreadNotificationsCount() {
      return appNotifications.filter(n => n && !n.read && !isRecordSkippedSuppressed(n.recordId) && !/SYLLABUS|STUDY\s*NOTES|\bNOTES\b/i.test(`${n.tag || ""} ${n.title || ""}`)).length;
    }

    function toggleNotificationReadStatus(notifId, shouldReRender = true) {
      const item = appNotifications.find(n => n.id === notifId);
      if (!item) return;
      item.read = !item.read;
      persistNotificationsState();
      recordTimeVersionSnapshot(`Marked Alert ${item.read ? "Read" : "Unread"}`);
      updateKpiCounts();
      if (shouldReRender) renderNotificationsDrawerList();
      showToast(item.read ? "Marked as Read." : "Marked as Unread.");
    }

    function markNotificationAsRead(notifId, shouldReRender = true) {
      const item = appNotifications.find(n => n.id === notifId);
      if (item && !item.read) {
        item.read = true;
        persistNotificationsState();
        recordTimeVersionSnapshot("Read Notification");
        updateKpiCounts();
        if (shouldReRender) renderNotificationsDrawerList();
      }
    }

    function openNotificationApplication(notifId) {
      try {
        const item = appNotifications.find(n => n.id === notifId) || archivedNotifications.find(n => n.id === notifId);
        if (!item) return;
        markNotificationAsRead(notifId, false);
        drawerViewMode = "all";
        const drawerEl = document.getElementById("reminders-drawer");
        if (drawerEl) drawerEl.classList.add("hidden");
        syncBackgroundScrollLock();

        const targetRec = records.find(r => r.id === item.recordId) || findMatchingExistingApplication(item.title, records);
        if (!targetRec) {
          if (item.url) {
            const tmpA = document.createElement("a");
            tmpA.href = item.url;
            tmpA.target = "_blank";
            tmpA.rel = "noopener noreferrer";
            document.body.appendChild(tmpA);
            tmpA.click();
            tmpA.remove();
          }
          return;
        }

        jumpToTargetRecord(targetRec);
      } catch (err) {
        console.error("Notification open safe recovery:", err);
        renderApp();
      }
    }

    let isAutoSingleSearchActive = false;

    function jumpToTargetRecord(targetRec) {
      if (!targetRec) return;
      isAutoSingleSearchActive = true;
      currentTab = "dashboard";
      currentMonth = "ALL";
      urgentOnlyFilter = false;
      const cat = String(targetRec.category || "").toUpperCase();
      quickChipFilter = cat === "ADMISSION" ? "ADMISSION" : (cat === "JOB" ? "JOB" : "ALL");
      const stream = String(targetRec.stream || "").toUpperCase();
      if (/CS|DA|DATA\s*SCIENCE|AI|COMPUTER/.test(stream)) {
        quickTrackFilter = "CSDA";
      } else if (/TECH|ENGG|ENGINEER/.test(stream) && !/NON[\s-]*TECH/.test(stream)) {
        quickTrackFilter = "TECH";
      } else if (/NON[\s-]*TECH|TEACHING|BANK|SSC|RAILWAY|DEFENCE/.test(stream)) {
        quickTrackFilter = "NONTECH";
      } else {
        quickTrackFilter = "ALL";
      }
      const searchEl = document.getElementById("global-search");
      if (searchEl) searchEl.value = String(targetRec.title || "").trim();
      const portalEl = document.getElementById("filter-portal");
      if (portalEl) portalEl.value = "ALL";
      const streamEl = document.getElementById("filter-stream");
      if (streamEl) streamEl.value = "ALL";
      const statusEl = document.getElementById("filter-status");
      if (statusEl) statusEl.value = "ALL";

      renderMonthPills();
      if (typeof window !== "undefined" && window.history && typeof window.history.pushState === "function") {
        try {
          window.history.pushState({ rdSingleSearch: true }, "");
        } catch (_e) {}
      }
      navigateTo("dashboard", true);

      setTimeout(() => {
        let cardEl = document.getElementById(`rec-card-${targetRec.id}`);
        if (!cardEl && (quickChipFilter !== "ALL" || quickTrackFilter !== "ALL")) {
          quickTrackFilter = "ALL";
          renderApp();
          cardEl = document.getElementById(`rec-card-${targetRec.id}`);
        }
        window.scrollTo({ top: 0, behavior: "auto" });
        if (cardEl) {
          cardEl.classList.add("ring-4", "ring-indigo-500", "scale-[1.01]", "shadow-[0_0_28px_rgba(99,102,241,0.7)]");
          setTimeout(() => {
            cardEl.classList.remove("ring-4", "ring-indigo-500", "scale-[1.01]", "shadow-[0_0_28px_rgba(99,102,241,0.7)]");
          }, 3200);
        }
      }, 60);
    }

    // ==================== DATE & HELPER FUNCTIONS ====================
    function parseIndianDate(dateStr) {
      if (!dateStr || typeof dateStr !== "string") return null;
      const clean = dateStr.trim().split(" ")[0];
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(clean)) return null;
      const parts = clean.split("/");
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      const d = new Date(year, month, day);
      if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) return null;
      return d;
    }

    function parseDeadlineDateTime(dateStr, timeStr) {
      const baseDate = parseIndianDate(dateStr);
      if (!baseDate) return null;
      let hours = 23;
      let minutes = 59;
      if (timeStr && typeof timeStr === "string") {
        const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if (match) {
          let h = parseInt(match[1], 10);
          const m = parseInt(match[2], 10);
          const meridiem = match[3].toUpperCase();
          if (meridiem === "PM" && h < 12) h += 12;
          if (meridiem === "AM" && h === 12) h = 0;
          hours = h;
          minutes = m;
        }
      }
      return new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), hours, minutes, 59);
    }

    function isDeadlineExpiredExact(rec) {
      if (!rec || !rec.deadline) return false;
      const exactEnd = parseDeadlineDateTime(rec.deadline, rec.deadlineTime);
      if (!exactEnd) return false;
      return Date.now() > exactEnd.getTime();
    }

    function formatDeadlineWithTime(rec) {
      if (!rec || !rec.deadline || /^(tba|soon)$/i.test(rec.deadline.trim())) return "-";
      const t = rec.deadlineTime && !/^(tba|soon)$/i.test(rec.deadlineTime.trim()) ? ` at ${rec.deadlineTime}` : "";
      return `${rec.deadline}${t}`;
    }

    function getDaysRemaining(dateStr) {
      const target = parseIndianDate(dateStr);
      if (!target) return null;
      const today = getLiveTodayDate();
      const diffMs = target.getTime() - today.getTime();
      return Math.round(diffMs / (1000 * 60 * 60 * 24));
    }

    function isSubmittedLike(status) {
      return status === "Submitted" || status === "Qualified" || status === "Not Qualified";
    }

    function hasAdmitCardReleased(rec) {
      if (rec.admitCardFlag) return true;
      if (!isSubmittedLike(rec.status)) return false;
      const text = `${rec.remarks || ""} ${rec.title || ""}`.toLowerCase();
      if (text.includes("admit card") || text.includes("hall ticket") || text.includes("call letter")) return true;
      const days = getDaysRemaining(rec.exam);
      return days !== null && days >= -3 && days <= 25;
    }

    function hasAnswerKeyReleased(rec) {
      if (rec.answerKeyFlag) return true;
      if (!isSubmittedLike(rec.status)) return false;
      const text = `${rec.remarks || ""} ${rec.title || ""}`.toLowerCase();
      return text.includes("answer key") || text.includes("response sheet");
    }

    function hasResultReleased(rec) {
      if (rec.resultFlag) return true;
      if (!isSubmittedLike(rec.status)) return false;
      if (rec.status === "Qualified" || rec.status === "Not Qualified") return true;
      const rDate = `${rec.resultDate || ""}`.toLowerCase();
      if (rDate.includes("declared") || rDate.includes("out")) return true;
      const text = `${rec.remarks || ""}`.toLowerCase();
      return text.includes("result issued") || text.includes("result declared") || text.includes("scorecard issued");
    }

    function getCountdownLightHighlightStyle(matchStr) {
      const s = String(matchStr || "").toLowerCase();
      if (/closes?\s+today|closing\s+today|\b0\s*days?\s*left|\b(?:hr|hrs|hour|hours)\s*left/.test(s)) {
        return "background:rgba(225,29,72,0.12);color:#be123c;";
      }
      if (/closing\s+tomorrow|\b1\s*day\s*left/.test(s)) {
        return "background:rgba(245,158,11,0.15);color:#b45309;";
      }
      if (/\b2\s*days?\s*left/.test(s)) {
        return "background:rgba(147,51,234,0.12);color:#7e22ce;";
      }
      if (/\b3\s*days?\s*left/.test(s)) {
        return "background:rgba(13,148,136,0.12);color:#0f766e;";
      }
      if (/\b\d+\s*days?\s*left/.test(s)) {
        return "background:rgba(2,132,199,0.12);color:#0369a1;";
      }
      return "";
    }

    function highlightCardSentenceKeywords(rawStr) {
      const safe = escapeHtml(rawStr || "");
      const highlightCls = "px-1 py-0.5 rounded bg-amber-100/75 dark:bg-amber-400/15 text-amber-900 dark:text-amber-200 font-bold";
      return safe.replace(
        /\b(\d+\s*(?:day|days|hr|hrs|hour|hours)\s*left|closes?\s+today|closing\s+today|closing\s+tomorrow|\d{2}\/\d{2}\/\d{4}(?:\s+(?:at|•|-|—)\s+\d{1,2}:\d{2}\s*(?:AM|PM))?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|today|yesterday|closing\s+soon|closing|extended|released|available|announced|qualified|not\s+qualified|closed)\b/gi,
        (match) => {
          const inlineStyle = getCountdownLightHighlightStyle(match);
          if (inlineStyle) {
            return `<mark class="px-1.5 py-0.5 rounded font-bold" style="${inlineStyle}">${match}</mark>`;
          }
          return `<mark class="${highlightCls}">${match}</mark>`;
        }
      );
    }

    function getUnifiedUpdateMessageBox(rec) {
      let statusLabel = "LIVE NOTIFICATION";
      let dotColor = "bg-amber-500";
      let textColor = "text-amber-800 dark:text-amber-300";
      let borderAccent = "border-amber-200/80 dark:border-amber-800/60";
      const remarksLower = `${rec.remarks || ""}`.toLowerCase();
      const days = getDaysRemaining(rec.deadline);
      const closeInfo = formatDeadlineWithTime(rec);
      let shortSummaryMessage = "";

      if (rec.status === "Qualified") {
        statusLabel = "SUBMITTED • QUALIFIED";
        dotColor = "bg-teal-500";
        textColor = "text-teal-700 dark:text-teal-300";
        borderAccent = "border-teal-200/80 dark:border-teal-800/60";
        shortSummaryMessage = `Congratulations! You have qualified in this recruitment${rec.resultDate && !/^(soon|declared|-|tba)$/i.test(rec.resultDate.trim()) ? ` (${formatDisplayDateWithoutBrackets(rec.resultDate)})` : ""}.`;
      } else if (rec.status === "Not Qualified") {
        statusLabel = "SUBMITTED • NOT QUALIFIED";
        dotColor = "bg-rose-500";
        textColor = "text-rose-700 dark:text-rose-300";
        borderAccent = "border-rose-200/80 dark:border-rose-800/60";
        shortSummaryMessage = `Final result declared${rec.resultDate && !/^(soon|declared|-|tba)$/i.test(rec.resultDate.trim()) ? ` - ${formatDisplayDateWithoutBrackets(rec.resultDate)}` : ""}. Not selected in this cycle.`;
      } else if (hasResultReleased(rec)) {
        statusLabel = "RESULT RELEASED";
        dotColor = "bg-purple-500";
        textColor = "text-purple-700 dark:text-purple-300";
        borderAccent = "border-purple-200/80 dark:border-purple-800/60";
        shortSummaryMessage = `The result has been officially declared${rec.resultDate && !/^(soon|declared|-|tba)$/i.test(rec.resultDate.trim()) ? ` - ${formatDisplayDateWithoutBrackets(rec.resultDate)}` : ""}. Check your qualifying status now.`;
      } else if (hasAnswerKeyReleased(rec)) {
        statusLabel = "ANSWER KEY OUT";
        dotColor = "bg-indigo-500";
        textColor = "text-indigo-700 dark:text-indigo-300";
        borderAccent = "border-indigo-200/80 dark:border-indigo-800/60";
        shortSummaryMessage = `The official answer key is now available${rec.exam && !/^(soon|completed|-|tba)$/i.test(rec.exam.trim()) ? ` for the exam held on ${formatDisplayDateWithoutBrackets(rec.exam)}` : ""}.`;
      } else if (hasAdmitCardReleased(rec)) {
        statusLabel = "ADMIT CARD OUT";
        dotColor = "bg-sky-500";
        textColor = "text-sky-700 dark:text-sky-300";
        borderAccent = "border-sky-200/80 dark:border-sky-800/60";
        shortSummaryMessage = `The admit card is available for download${rec.exam && !/^(soon|admit card out|-|tba)$/i.test(rec.exam.trim()) ? ` for the exam scheduled on ${formatDisplayDateWithoutBrackets(rec.exam)}` : ""}.`;
      } else if (rec.status === "Submitted") {
        statusLabel = "SUBMITTED • APPLICATION ACTIVE";
        dotColor = "bg-emerald-500";
        textColor = "text-emerald-700 dark:text-emerald-300";
        borderAccent = "border-emerald-200/80 dark:border-emerald-800/60";
        shortSummaryMessage = rec.exam && !/^(soon|-|tba)$/i.test(rec.exam.trim())
          ? `Application submitted successfully. Upcoming exam schedule: ${formatDisplayDateWithoutBrackets(rec.exam)}.`
          : `Application submitted successfully. Exam date and admit card updates will appear here.`;
      } else if (rec.status === "Skipped") {
        statusLabel = "WINDOW CLOSED • ARCHIVED";
        dotColor = "bg-slate-400";
        textColor = "text-slate-600 dark:text-slate-300";
        borderAccent = "border-slate-200/80 dark:border-slate-700/70";
        shortSummaryMessage = !/^(soon|closed\s*\(past\))$/i.test(closeInfo)
          ? `The application window closed on ${closeInfo}.`
          : `Application deadline has already passed; see exam/result updates above.`;
      } else if (days === null) {
        shortSummaryMessage = `Upcoming recruitment notification. Official application dates will be announced soon.`;
      } else if (days >= 0) {
        if (remarksLower.includes("extended")) {
          shortSummaryMessage = `The last date to apply has been extended up to ${closeInfo}. Submit your form soon.`;
        } else if (days === 0) {
          shortSummaryMessage = `The application form is closing today — ${closeInfo}. Please submit immediately.`;
        } else if (days === 1) {
          shortSummaryMessage = `The application form is closing tomorrow — ${closeInfo} with 1 day left. Submit at the earliest.`;
        } else {
          shortSummaryMessage = `The application form is closing soon on ${closeInfo} with ${days} days left. Fill out your form at the earliest.`;
        }
      } else {
        shortSummaryMessage = `The application window closed on ${closeInfo}.`;
      }

      return `
        <div class="mb-3 px-3 py-2 rounded-lg bg-slate-50/90 dark:bg-slate-800/45 border ${borderAccent} space-y-1">
          <div class="flex items-center justify-between gap-1.5">
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="w-1.5 h-1.5 rounded-full ${dotColor} shrink-0"></span>
              <span class="text-[10px] font-bold uppercase tracking-wider ${textColor} truncate">${statusLabel}</span>
            </div>
            <span class="text-[9.5px] font-semibold uppercase text-slate-400 shrink-0">${escapeHtml(rec.month)}</span>
          </div>
          <div class="text-[11.5px] font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
            ${highlightCardSentenceKeywords(shortSummaryMessage)}
          </div>
        </div>
      `;
    }

    function getEligibilityLabel(rec) {
      if (rec && rec.eligibility && rec.eligibility.trim().length > 0) {
        const cleaned = rec.eligibility
          .trim()
          .replace(/\b(?:ITI|Diploma|Eligible)\b/gi, "")
          .replace(/\bB\.?E\.(?=\s|$|[\/,+&)])|\bB\.?E\b/gi, "")
          .replace(/\(\s*any\s+board\s*\)|\bany\s+board\b/gi, "")
          .replace(/\bany\s+bachelor(?:'?s)?(?:\s+degree)?\b/gi, "GRADUATE")
          .replace(/\bany\s+(graduat(?:e|ion))\b/gi, "$1")
          .replace(/\bCS\s*(?:[\/,&+]|\band\b|\s)\s*IT\b/gi, "CS")
          .replace(/\bB\.?Tech\s+IT\b/gi, "B.TECH CS")
          .replace(/\bB\.?Tech\s*\(\s*CS\s*\)/gi, "B.TECH CS")
          .replace(/\bB\.?Tech\s*\(\s*DA\s*\)/gi, "B.TECH DA")
          .replace(/\b(?:Data\s+Science(?:\s*(?:&|and)\s*Artificial\s+Intelligence)?|Artificial\s+Intelligence|M\.?Sc\.?\s*Data\s*Science)\b/gi, "B.Tech DA")
          .replace(/\bB\.?Tech\s+B\.?Tech\b/gi, "B.TECH")
          .replace(/\bB\.?Tech\b/gi, "B.TECH")
          .replace(/\bM\.?Tech\b/gi, "M.TECH")
          .replace(/\s*([\/,])\s*(?:[\/,]\s*)+/g, " $1 ")
          .replace(/\s*,\s*/g, ", ")
          .replace(/^[\s/,+&]+|[\s/,+&]+$/g, "")
          .replace(/\s{2,}/g, " ")
          .trim();
        let finalClean = cleaned;
        if (/\bB\.TECH\b/i.test(finalClean)) {
          finalClean = finalClean
            .replace(/\s*(?:[\/,&+]|\band\b)?\s*\bGraduat(?:e|ion)\b\s*(?:[\/,&+]|\band\b)?/gi, " ")
            .replace(/\s*([\/,])\s*(?:[\/,]\s*)+/g, " $1 ")
            .replace(/^[\s/,+&]+|[\s/,+&]+$/g, "")
            .replace(/\s{2,}/g, " ")
            .trim();
        }
        const getEduRank = (tok) => {
          const s = String(tok || "").toLowerCase();
          if (/\b10th\b|matric/.test(s)) return 1;
          if (/\b12th\b|\b10\+2\b|inter/.test(s)) return 2;
          if (/graduat|bachelor|\bb\.?a\b|\bb\.?sc\b|\bbca\b|\bllb\b|\bb\.?ed\b|\bb\.?com\b/.test(s)) return 3;
          if (/\bb\.?tech\b|\bb\.?e\.?\b|\bcs\b|\bda\b/.test(s)) return 4;
          if (/\bm\.?a\b|\bm\.?sc\b|\bmba\b|\bmca\b|\bpg\b/.test(s)) return 5;
          if (/\bm\.?tech\b|\bm\.?e\.?\b/.test(s)) return 6;
          if (/ph\.?d/.test(s)) return 7;
          return 4;
        };
        if (finalClean) {
          if (finalClean.includes("/")) {
            const parts = finalClean.split(/\s*\/\s*/).map(p => p.trim()).filter(Boolean);
            if (parts.length > 1) {
              parts.sort((a, b) => getEduRank(a) - getEduRank(b));
              return parts.join(" / ").toUpperCase();
            }
          }
          return finalClean.toUpperCase();
        }
      }
      const text = `${(rec && rec.title) || ""} ${(rec && rec.remarks) || ""}`.toLowerCase();
      const sel = `${(rec && rec.selection) || ""}`.toUpperCase();

      if (/\b(m\.?tech|pgee|iisc|iit|isi\s*kolkata)\b/i.test(text)) {
        return "B.Tech CS / IT + GATE / Entrance";
      }
      if (/\b(ugc\s*net|pgt|lecturer)\b/i.test(text)) {
        return "M.Tech / M.Sc CS (PG)";
      }
      if (/\b(tgt\s*computer|tre\s*4\.0)\b/i.test(text)) {
        return "B.Tech CS / IT / BCA / B.Ed";
      }
      if (/\b(b\.?ed|tet\b|ncet|itep)\b/i.test(text)) {
        return "Graduate / 10+2 (Teaching)";
      }
      if (/\b(civil\s*judge|pcs\s*j)\b/i.test(text)) {
        return "LLB (Law Graduate)";
      }
      if (/\b(cmat)\b/i.test(text)) {
        return "GRADUATE (MBA)";
      }
      if (/\b(10\+2|chsl|inter\s*level|undergraduate|constable)\b/i.test(text)) {
        return "10+2 (Intermediate Pass)";
      }
      if (/\b(group\s*d|10th|matric)\b/i.test(text)) {
        return "10th Pass";
      }
      if ((rec && rec.stream === "ENGG")) {
        if (sel.includes("GATE") || /\bgate\b/i.test(text)) {
          return "B.Tech CS / IT + GATE Score";
        }
        return "B.TECH CS";
      }
      if (/\b(b\.?sc)\b/i.test(text)) {
        return "B.Sc / Graduate";
      }
      return "GRADUATE";
    }

    function showToast(msg) {
      const box = document.getElementById("toast-box");
      if (!box) return;
      box.textContent = msg;
      box.classList.remove("hidden");
      clearTimeout(box._hideTimer);
      box._hideTimer = setTimeout(() => {
        box.classList.add("hidden");
      }, 3600);
    }

    function escapeHtml(str) {
      if (str === null || str === undefined) return "";
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    const OWNER_ACCOUNT_EMAIL = "pawanofficial2020@gmail.com";
    const OWNER_SEED_STATUSES = {
      "nov26-01": "Submitted",
      "nov26-04": "Submitted",
      "sep26-08": "Submitted",
      "sep26-13": "Submitted",
      "jul26-01": "Submitted",
      "jul26-02": "Submitted",
      "apr26-01": "Submitted",
      "mar26-02": "Submitted",
      "feb26-01": "Submitted",
      "jan26-01": "Qualified",
      "jan26-02": "Submitted",
      "jan26-03": "Submitted",
      "jan26-04": "Not Qualified"
    };

    function getStoredSessionUserEmail() {
      try {
        const raw = localStorage.getItem("rd_pro_supabase_auth_v1");
        if (!raw) return "";
        const parsed = JSON.parse(raw);
        return String((parsed && parsed.user && parsed.user.email) || "").trim().toLowerCase();
      } catch (_err) {
        return "";
      }
    }

    function purgeLegacyAppLocalStorageData() {
      // Disabled: rd_pro_* keys now store persistent local notifications, read state, and trash bin state.
      return;
    }

    function autoExpireClosedPendingRecords() {
      let changed = false;
      records.forEach(rec => {
        if (rec.deadline && isHistoricalYearMismatchDeadline(rec.title, rec.deadline)) {
          rec.deadline = "-";
          rec.deadlineTime = "-";
          if (rec.status === "Pending" && !rec.userEdited) rec.status = "Skipped";
          changed = true;
        }
        if (rec.status === "Pending" && !rec.userEdited && isDeadlineExpiredExact(rec)) {
          rec.status = "Skipped";
          changed = true;
        }
      });
      if (changed) {
        persistData();
      }
      return changed;
    }

    const dirtyRecordIds = new Set();
    let forceFullCloudUpsert = false;
    const LOCAL_EDITS_KEY = "rd_local_edits_v1";

    function saveLocalEditsSnapshot() {
      try {
        let existingEdits = {};
        try {
          const prevRaw = localStorage.getItem(LOCAL_EDITS_KEY);
          const prevParsed = prevRaw ? JSON.parse(prevRaw) : null;
          if (prevParsed && prevParsed.edits && typeof prevParsed.edits === "object") {
            existingEdits = prevParsed.edits;
          }
        } catch (_e) {}
        const edits = { ...existingEdits };
        records.forEach(r => {
          if (r && r.userEdited && r.id) {
            edits[r.id] = {
              ...r,
              pinned: Boolean(r.pinned),
              statusUpdatedAt: Number(r.statusUpdatedAt) || 0,
              userEdited: true
            };
          }
        });
        localStorage.setItem(LOCAL_EDITS_KEY, JSON.stringify({
          edits,
          trashedIds: Array.isArray(trashedRecords) ? trashedRecords.map(t => t && t.id).filter(Boolean) : [],
          deletedKeys: Array.isArray(permanentlyDeletedKeys) ? permanentlyDeletedKeys.slice(-500) : []
        }));
      } catch (_err) {
        console.error("[RD] saveLocalEditsSnapshot failed:", _err);
      }
    }

    function applyLocalEditsSnapshot() {
      try {
        const raw = localStorage.getItem(LOCAL_EDITS_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return;
        if (Array.isArray(parsed.deletedKeys)) {
          permanentlyDeletedKeys = [...new Set([...permanentlyDeletedKeys, ...parsed.deletedKeys])].slice(-500);
        }
        const edits = parsed.edits && typeof parsed.edits === "object" ? parsed.edits : {};
        const seenIds = new Set();
        records.forEach((r, i) => {
          seenIds.add(r.id);
          const e = edits[r.id];
          if (e && e.userEdited) {
            records[i] = { ...r, ...e, pinned: Boolean(e.pinned), userEdited: true };
          }
        });
        Object.keys(edits).forEach((editId) => {
          if (seenIds.has(editId)) return;
          const e = edits[editId];
          if (!e || !e.userEdited || !e.title) return;
          if (isRecordTrashedOrDeleted(e)) return;
          records.unshift({ ...e, pinned: Boolean(e.pinned), userEdited: true });
        });
      } catch (_err) {}
    }

    function hasAnnouncedDateOrMilestone(rec) {
      if (!rec) return false;
      if (rec.resultFlag || rec.admitCardFlag || rec.answerKeyFlag) return true;
      return hasClearedCardField(rec.deadline) || hasClearedCardField(rec.exam) || hasClearedCardField(rec.resultDate);
    }

    function loadInitialData() {
      records = MASTER_RECORDS.filter(r => isComputerScienceEligibleRecord(r) && !isRecordTrashedOrDeleted(r) && hasAnnouncedDateOrMilestone(r)).map(r => ({ ...r }));
      sanitizeLegacyMilestoneRecords(records);
      consolidateDuplicateRecordsByPriority();
      autoExpireClosedPendingRecords();
      applyLocalEditsSnapshot();
      renderStorageCapacityIndicator();
    }

    function renderStorageCapacityIndicator() {
      const usedEl = document.getElementById("hub-storage-used-text");
      const remEl = document.getElementById("hub-storage-remaining-text");
      const segCards = document.getElementById("hub-seg-cards");
      const segNotifs = document.getElementById("hub-seg-notifs");
      const segTrash = document.getElementById("hub-seg-trash");
      const segLogs = document.getElementById("hub-seg-logs");
      if (!usedEl && !remEl) return;

      const MAX_BYTES = 500 * 1024 * 1024;
      const calcBytes = (obj) => {
        try {
          return new Blob([JSON.stringify(obj)]).size;
        } catch (_err) {
          return 0;
        }
      };

      const cardsBytes = calcBytes(records);
      const notifsBytes = calcBytes({ appNotifications, archivedNotifications });
      const trashBytes = calcBytes({ trashedRecords, trashedNews });
      const logsBytes = calcBytes({ timeVersionHistory, customPortalSources, activityLog });
      const totalBytes = cardsBytes + notifsBytes + trashBytes + logsBytes;

      const usedMb = totalBytes / (1024 * 1024);
      const remMb = Math.max(0, (MAX_BYTES - totalBytes) / (1024 * 1024));

      if (usedEl) {
        usedEl.textContent = usedMb < 0.1
          ? `${(totalBytes / 1024).toFixed(1)} KB synced`
          : `${usedMb.toFixed(2)} MB synced`;
      }
      if (remEl) {
        remEl.textContent = `${Math.round(MAX_BYTES / (1024 * 1024))} MB`;
      }
      if (totalBytes > 0 && segCards && segNotifs && segTrash && segLogs) {
        const displayTotalPct = Math.min(100, Math.max(8, (totalBytes / MAX_BYTES) * 100));
        segCards.style.width = `${((cardsBytes / totalBytes) * displayTotalPct).toFixed(2)}%`;
        segNotifs.style.width = `${((notifsBytes / totalBytes) * displayTotalPct).toFixed(2)}%`;
        segTrash.style.width = `${((trashBytes / totalBytes) * displayTotalPct).toFixed(2)}%`;
        segLogs.style.width = `${((logsBytes / totalBytes) * displayTotalPct).toFixed(2)}%`;
      }
    }

    function persistData() {
      saveLocalEditsSnapshot();
      renderStorageCapacityIndicator();
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    function loadPortalSources() {
      if (!Array.isArray(customPortalSources)) customPortalSources = [];
      renderCustomPortalList();
    }

    function persistPortalSources() {
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
    }

    let modalHistoryPushed = false;
    let suppressNextHistoryBack = false;
    let historySyncQueued = false;

    function isAppModalOpenById(id) {
      const el = document.getElementById(id);
      return Boolean(el && !el.classList.contains("hidden"));
    }

    function hasAnyAppBackCloseableOverlay() {
      const ids = ["entry-modal", "cloud-auth-modal", "reminders-drawer", "logo-portal-popup", "layout-dropdown-menu"];
      if (ids.some(isAppModalOpenById)) return true;
      return Boolean(document && document.querySelector && document.querySelector(".card-quick-menu:not(.hidden)"));
    }

    function closeTopMostAppOverlay() {
      if (isAppModalOpenById("entry-modal")) { closeAddModal(); return true; }
      if (isAppModalOpenById("cloud-auth-modal")) { closeCloudAuthModal(); return true; }
      if (isAppModalOpenById("reminders-drawer")) {
        drawerViewMode = "all";
        closeRemindersDrawer();
        return true;
      }
      if (isAppModalOpenById("logo-portal-popup")) { closeLogoPortalPopup(); return true; }
      if (isAppModalOpenById("layout-dropdown-menu")) { closeLayoutDropdown(); return true; }
      if (document && document.querySelector && document.querySelector(".card-quick-menu:not(.hidden)")) {
        closeAllCardQuickMenus();
        return true;
      }
      return false;
    }

    function syncOverlayHistoryState() {
      if (typeof window === "undefined" || !window.history || typeof window.history.pushState !== "function") return;
      if (historySyncQueued) return;
      historySyncQueued = true;
      const runSync = () => {
        historySyncQueued = false;
        const openNow = hasAnyAppBackCloseableOverlay();
        if (openNow && !modalHistoryPushed) {
          try {
            window.history.pushState({ rdOverlay: true }, "");
            modalHistoryPushed = true;
          } catch (_e) {}
        } else if (!openNow && modalHistoryPushed) {
          modalHistoryPushed = false;
          suppressNextHistoryBack = true;
          try {
            window.history.back();
          } catch (_e) {
            suppressNextHistoryBack = false;
          }
        }
      };
      if (typeof Promise !== "undefined") Promise.resolve().then(runSync);
      else setTimeout(runSync, 0);
    }

    function syncBackgroundScrollLock() {
      const overlayIds = ["logo-portal-popup", "reminders-drawer", "entry-modal", "cloud-auth-modal"];
      const hasOpenOverlay = overlayIds.some(id => {
        const el = document.getElementById(id);
        return Boolean(el && !el.classList.contains("hidden"));
      });
      if (document && document.documentElement && document.documentElement.classList) {
        document.documentElement.classList.toggle("rd-scroll-lock", hasOpenOverlay);
      }
      if (document && document.body && document.body.classList) {
        document.body.classList.toggle("overflow-hidden", hasOpenOverlay);
      }
      syncOverlayHistoryState();
    }

    function toggleLogoPortalPopup(event) {
      if (event) event.stopPropagation();
      closeLayoutDropdown();
      closeAllCardQuickMenus();
      const popup = document.getElementById("logo-portal-popup");
      if (!popup) return;
      const willOpen = popup.classList.contains("hidden");
      if (willOpen) {
        const drawer = document.getElementById("reminders-drawer");
        if (drawer && !drawer.classList.contains("hidden")) drawer.classList.add("hidden");
      }
      renderCustomPortalList();
      renderTrashBinList();
      renderMonthPills();
      renderStorageCapacityIndicator();
      applyUserPrefsToUi();
      renderActivityLogUi();
      renderSystemHealthUi();
      if (typeof updateCloudAuthUi === "function") updateCloudAuthUi();
      popup.classList.toggle("hidden");
      syncBackgroundScrollLock();
    }

    function closeLogoPortalPopup() {
      const popup = document.getElementById("logo-portal-popup");
      if (popup) popup.classList.add("hidden");
      syncBackgroundScrollLock();
    }

    function toggleCalendarFetchDropdown() {}
    function closeCalendarFetchDropdown() {}

    function toggleHubSection(sectionId) {
      const allSections = ["hub-sec-cloud", "hub-sec-trash", "hub-sec-portals", "hub-sec-backup", "hub-sec-health", "hub-sec-activity"];
      allSections.forEach(id => {
        const el = document.getElementById(id);
        const chev = document.getElementById(`chev-${id}`);
        if (!el) return;
        if (id === sectionId) {
          const isOpening = el.classList.contains("hidden");
          el.classList.toggle("hidden");
          if (chev) chev.style.transform = isOpening ? "rotate(90deg)" : "rotate(0deg)";
          if (isOpening && id === "hub-sec-trash") renderTrashBinList();
          if (isOpening && id === "hub-sec-backup") renderStorageCapacityIndicator();
          if (isOpening && id === "hub-sec-health") renderSystemHealthUi();
          if (isOpening && id === "hub-sec-activity") renderActivityLogUi();
        } else {
          el.classList.add("hidden");
          if (chev) chev.style.transform = "rotate(0deg)";
        }
      });
    }

    function togglePopupAddForm() {
      const form = document.getElementById("logo-popup-add-form");
      if (form) form.classList.toggle("hidden");
    }

    async function publishGlobalPortalSource(url, name) {
      if (!url || !/^https?:\/\//i.test(url) || !name) return;
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/global_portal_sources`, {
          method: "POST",
          headers: {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json",
            Prefer: "resolution=ignore-duplicates,return=minimal"
          },
          body: JSON.stringify({ url: String(url), name: String(name) })
        });
      } catch (_err) {}
    }

    async function deleteGlobalPortalSource(url) {
      if (!url) return;
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/global_portal_sources?url=eq.${encodeURIComponent(url)}`, {
          method: "DELETE",
          headers: { apikey: SUPABASE_KEY }
        });
      } catch (_err) {}
    }

    async function loadGlobalPortalSources() {
      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/global_portal_sources?select=url,name`, {
          headers: { apikey: SUPABASE_KEY }
        });
        if (!res.ok) return;
        const rows = await res.json();
        if (!Array.isArray(rows)) return;
        const defaultUrls = new Set(DEFAULT_PORTAL_SOURCES.map(p => p.url));
        const merged = [];
        const seen = new Set();
        for (const r of rows) {
          if (!r || !r.url || !r.name || defaultUrls.has(r.url) || seen.has(r.url)) continue;
          seen.add(r.url);
          merged.push({ name: String(r.name).toUpperCase().trim(), url: String(r.url).trim(), stream: "ENGG", locked: false });
        }
        customPortalSources = merged;
        renderCustomPortalList();
      } catch (_err) {}
    }

    function addCustomPortalSource() {
      const nameEl = document.getElementById("custom-portal-name");
      const urlEl = document.getElementById("custom-portal-url");
      const name = ((nameEl && nameEl.value) || "").trim().toUpperCase();
      const url = ((urlEl && urlEl.value) || "").trim();
      if (!name || !url || !/^https?:\/\//i.test(url)) {
        showToast("Please enter a valid Website Name and URL (https://...)");
        return;
      }
      if (customPortalSources.some(p => p.url === url) || DEFAULT_PORTAL_SOURCES.some(p => p.url === url)) {
        showToast("Website already added globally.");
        return;
      }
      customPortalSources.push({ name, url, stream: "ENGG", locked: false });
      publishGlobalPortalSource(url, name);
      persistPortalSources();
      renderCustomPortalList();
      if (nameEl) nameEl.value = "";
      if (urlEl) urlEl.value = "";
      const form = document.getElementById("logo-popup-add-form");
      if (form) form.classList.add("hidden");
      showToast(`${name} added globally across all users!`);
    }

    function removeCustomPortalSource(idx) {
      const target = customPortalSources[idx];
      customPortalSources.splice(idx, 1);
      if (target && target.url) deleteGlobalPortalSource(target.url);
      persistPortalSources();
      renderCustomPortalList();
      showToast("Portal removed globally.");
    }

    function renderCustomPortalList() {
      const container = document.getElementById("logo-popup-portals-list");
      if (!container) return;
      const syncMap = new Map();
      const portalLogs = getPortalSyncActivityEntries();
      for (const entry of portalLogs) {
        const key = String(entry.portal || "").toUpperCase().trim();
        if (key && !syncMap.has(key)) syncMap.set(key, entry);
      }
      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      container.innerHTML = allSources.map((src, i) => {
        const customIdx = i - DEFAULT_PORTAL_SOURCES.length;
        const syncEntry = syncMap.get(String(src.name || "").toUpperCase().trim());
        const isPaused = isPortalSyncPaused(src.url);
        const safeUrl = String(src.url || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const safeName = String(src.name || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
        const syncPill = isPaused
          ? `<span class="px-1.5 py-0.5 rounded text-[8.5px] font-bold shrink-0 bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300">PAUSED</span>`
          : (syncEntry
            ? `<span class="px-1.5 py-0.5 rounded text-[8.5px] font-bold shrink-0 tabular-nums ${syncEntry.status === "skipped" ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"}">${syncEntry.status === "skipped" ? "RETRY" : "SYNCED"} • ${escapeHtml(syncEntry.date)} ${escapeHtml(syncEntry.time)}</span>`
            : "");
        const toggleBtn = `<button type="button" onclick="event.preventDefault(); event.stopPropagation(); togglePortalSyncPause('${safeUrl}', '${safeName}')" aria-label="${isPaused ? "Start" : "Stop"} ${escapeHtml(src.name)} sync" class="px-2 py-0.5 rounded-md text-[9px] font-extrabold tracking-wide shrink-0 transition ${isPaused ? "bg-emerald-100 hover:bg-emerald-200 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300" : "bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"}">${isPaused ? "START" : "STOP"}</button>`;
        return `
          <div class="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50/80 hover:bg-indigo-50/90 dark:bg-slate-800/75 dark:hover:bg-indigo-950/50 border border-slate-200/80 hover:border-indigo-300 dark:border-slate-700/80 dark:hover:border-indigo-600 shadow-2xs transition-all duration-150 ${isPaused ? "opacity-75" : ""}">
            <a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="flex-1 text-[11px] font-bold uppercase text-slate-800 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 truncate flex items-center justify-between gap-2">
              <span class="flex items-center gap-2 min-w-0">
                <span class="w-1.5 h-1.5 rounded-full ${isPaused ? "bg-slate-400" : "bg-indigo-500"} shrink-0"></span>
                <span class="truncate">${escapeHtml(src.name)}</span>
              </span>
              <span class="flex items-center gap-1.5 shrink-0">${syncPill}<span class="text-[11px] text-indigo-500 dark:text-indigo-400 shrink-0">↗</span></span>
            </a>
            ${toggleBtn}
            ${src.locked ? "" : `<button type="button" onclick="removeCustomPortalSource(${customIdx})" aria-label="Remove" class="px-1.5 py-0.5 rounded-md bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-[10px] font-extrabold transition">✕</button>`}
          </div>
        `;
      }).join("");
    }

    function updateFilterActiveIndicators() {
      const portalVal = (document.getElementById("filter-portal") ? document.getElementById("filter-portal").value : "") || "ALL";
      const streamVal = (document.getElementById("filter-stream") ? document.getElementById("filter-stream").value : "") || "ALL";
      const statusVal = (document.getElementById("filter-status") ? document.getElementById("filter-status").value : "") || "ALL";
      const isAnyActive = currentMonth !== "ALL" || portalVal !== "ALL" || streamVal !== "ALL" || statusVal !== "ALL" || urgentOnlyFilter;

      const dot = document.getElementById("logo-active-filter-dot");
      const badge = document.getElementById("hub-active-filter-badge");
      if (dot) dot.classList.toggle("hidden", !isAnyActive);
      if (badge) badge.classList.toggle("hidden", !isAnyActive);
    }

    function sortRecordsSmart(list) {
      const sortMode = (userPrefs && userPrefs.sortBy) || "default";
      const getGroupRank = (status) => {
        if (status === "Pending") return 0;
        if (isSubmittedLike(status)) return 1;
        return 2;
      };

      return [...list].sort((a, b) => {
        const rankA = getGroupRank(a.status);
        const rankB = getGroupRank(b.status);
        const pinA = (a.pinned && rankA < 2) ? 0 : 1;
        const pinB = (b.pinned && rankB < 2) ? 0 : 1;
        if (pinA !== pinB) return pinA - pinB;

        if (rankA !== rankB) return rankA - rankB;

        if (sortMode === "title") {
          return normalizeRecruitmentTitle(a.title).localeCompare(normalizeRecruitmentTitle(b.title));
        }

        if (sortMode === "newest") {
          const sA = parseIndianDate(a.start) || parseIndianDate(a.deadline) || new Date(1970, 0, 1);
          const sB = parseIndianDate(b.start) || parseIndianDate(b.deadline) || new Date(1970, 0, 1);
          if (sB.getTime() !== sA.getTime()) return sB.getTime() - sA.getTime();
        }

        if (sortMode === "deadline") {
          const dA = getDaysRemaining(a.deadline);
          const dB = getDaysRemaining(b.deadline);
          const vA = dA === null ? 99999 : (dA < 0 ? 50000 - dA : dA);
          const vB = dB === null ? 99999 : (dB < 0 ? 50000 - dB : dB);
          if (vA !== vB) return vA - vB;
        }

        if (rankA === 0) {
          const dA = getDaysRemaining(a.deadline);
          const dB = getDaysRemaining(b.deadline);
          const vA = dA === null ? 99999 : (dA < 0 ? 50000 - dA : dA);
          const vB = dB === null ? 99999 : (dB < 0 ? 50000 - dB : dB);
          if (vA !== vB) return vA - vB;
        } else {
          const suA = Number(a.statusUpdatedAt) || 0;
          const suB = Number(b.statusUpdatedAt) || 0;
          if (suB !== suA) return suB - suA;
        }

        const getSortTs = (rec) => {
          const dt = parseIndianDate(rec.deadline) || parseIndianDate(rec.start);
          if (dt) return dt.getTime();
          return Number(rec.addedAt || rec.discoveredAt) || 0;
        };
        const tsA = getSortTs(a);
        const tsB = getSortTs(b);
        if (tsB !== tsA) return tsB - tsA;

        return getPortalPriorityRank(a.portal) - getPortalPriorityRank(b.portal);
      });
    }

    function openRecordGoogleCalendar(event, id) {
      if (event) event.stopPropagation();
      const rec = records.find(r => r.id === id);
      if (!rec) return;
      const isUpcomingPending = rec.status === "Pending" && getDaysRemaining(rec.deadline) !== null && getDaysRemaining(rec.deadline) >= 0;
      const dateStr = isUpcomingPending ? rec.deadline : (hasClearedCardField(rec.exam) ? rec.exam : rec.deadline);
      const parsed = parseIndianDate(dateStr);
      if (!parsed || Number.isNaN(parsed.getTime())) {
        showToast("No valid date available to add to Calendar.");
        return;
      }
      const pad = n => String(n).padStart(2, "0");
      const startIso = `${parsed.getFullYear()}${pad(parsed.getMonth() + 1)}${pad(parsed.getDate())}`;
      const nextDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + 1);
      const endIso = `${nextDay.getFullYear()}${pad(nextDay.getMonth() + 1)}${pad(nextDay.getDate())}`;
      const cleanTitle = formatCleanDisplayTitle(rec.title, rec);
      const label = isUpcomingPending ? "Last Date" : (hasClearedCardField(rec.exam) ? "Exam Date" : "Important Date");
      const eventTitle = `${cleanTitle} (${label})`;
      const link = rec.applyUrl || rec.detailsUrl || "";
      const details = `${label}: ${dateStr}${link ? `\nLink: ${link}` : ""}\nAdded via Recruitment Diary`;
      const calUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventTitle)}&dates=${startIso}/${endIso}&details=${encodeURIComponent(details)}`;
      const tmpA = document.createElement("a");
      tmpA.href = calUrl;
      tmpA.target = "_blank";
      tmpA.rel = "noopener noreferrer";
      document.body.appendChild(tmpA);
      tmpA.click();
      tmpA.remove();
    }

    function togglePinRecord(id) {
      const idx = records.findIndex(r => r.id === id);
      if (idx === -1) return;
      records[idx].pinned = !records[idx].pinned;
      records[idx].userEdited = true;
      dirtyRecordIds.add(id);
      persistData();
      recordTimeVersionSnapshot(`${records[idx].pinned ? "Pinned" : "Unpinned"}: ${normalizeRecruitmentTitle(records[idx].title).slice(0, 26)}`);
      renderApp();
      showToast(records[idx].pinned ? "📌 Application pinned to top!" : "Application unpinned.");
    }

    function filterByStatusShortcut(statusValue) {
      currentTab = "dashboard";
      const statusSelect = document.getElementById("filter-status");
      if (statusSelect) statusSelect.value = statusValue;
      navigateTo(currentTab || "dashboard", false, true);
    }

    function getDynamicSectionHeading(tabKey) {
      const statusVal = (document.getElementById("filter-status") ? document.getElementById("filter-status").value : "") || "ALL";
      if (tabKey === "dashboard") {
        if (statusVal === "Pending") return "PENDING APPLICATIONS";
        if (statusVal === "Submitted") return "RESULT PENDING";
        if (statusVal === "Qualified") return "RESULT QUALIFIED APPLICATIONS";
        if (statusVal === "Not Qualified") return "RESULT NOT QUALIFIED APPLICATIONS";
        if (statusVal === "Skipped") return "SKIPPED APPLICATIONS";
        return urgentOnlyFilter ? "URGENT PENDING APPLICATIONS" : "ALL APPLICATIONS";
      }
      const titles = {
        jobs: "JOB APPLICATIONS",
        admissions: "ADMISSION APPLICATIONS",
        submitted: "SUBMITTED APPLICATIONS",
        results: "NEWS & UPDATES"
      };
      return titles[tabKey] || "ALL APPLICATIONS";
    }

    function matchesSelectedStream(rec, streamVal) {
      if (!streamVal || streamVal === "ALL") return true;
      const qual = `${getEligibilityLabel(rec)} ${rec.eligibility || ""}`.toLowerCase();
      const hay = `${rec.stream || ""} ${rec.title || ""} ${rec.remarks || ""} ${qual}`.toLowerCase();

      if (streamVal === "TECH_PG") {
        return rec.stream === "TECH_PG" || /\b(m\.?tech|m\.?e\.?|mca|m\.?sc\s*(?:it|cs|computer)|pgee|tech\s*post\s*grad)\b/i.test(qual);
      }
      if (streamVal === "TECH_UG") {
        return rec.stream === "TECH_UG" || /\b(b\.?tech|b\.?e\.?|bca|b\.?sc\s*(?:it|cs|computer)|tech\s*graduation)\b/i.test(qual);
      }
      if (streamVal === "ENGG_CS" || streamVal === "ENGG_DA") {
        return rec.stream === "ENGG_CS" || rec.stream === "ENGG_DA" || rec.stream === "ENGG" || /\b(b\.?tech|b\.?e\.?|computer\s*science|cse|cs\s*\/\s*it|cs\/it|information\s*technology|data\s*scien|artificial\s*intelligence|\bai\b|machine\s*learning|\bml\b|\bda\b|gate\s*(?:da|cs)|m\.?tech.*ai|pgee|iisc|iit)\b/i.test(hay);
      }
      if (streamVal === "NONTECH_PG") {
        return rec.stream === "NONTECH_PG" || /\b(post\s*graduate|master\s*of\s*(?:arts|science|commerce)|m\.?a\.|m\.?com|mba|ugc.*(?:tet|net))\b/i.test(qual);
      }
      if (streamVal === "NONTECH_UG") {
        return rec.stream === "NONTECH_UG" || (rec.stream === "TEACHING" && !isTechRecord(rec)) || (
          /\b(any\s*bachelor|bachelor|graduate|llb|law\s*graduate|mba|b\.?ed|tet|uptet|ctet|stet|d\.?el\.?ed)\b/i.test(qual) &&
          !/\b(10\+2|12th|intermediate|10th|matric|m\.?tech|mca)\b/i.test(qual)
        );
      }
      if (streamVal === "INTER_12TH") {
        return rec.stream === "INTER_12TH" || /\b(10\+2|12th|intermediate|inter\s*level|higher\s*secondary|chsl)\b/i.test(qual);
      }
      if (streamVal === "MATRIC_10TH") {
        return rec.stream === "MATRIC_10TH" || /\b(10th|matric|iti|group\s*d)\b/i.test(qual);
      }
      return rec.stream === streamVal;
    }

    function getFilteredRecords() {
      const searchVal = ((document.getElementById("global-search") ? document.getElementById("global-search").value : "") || "").trim().toLowerCase();
      const portalVal = (document.getElementById("filter-portal") ? document.getElementById("filter-portal").value : "") || "ALL";
      const streamVal = (document.getElementById("filter-stream") ? document.getElementById("filter-stream").value : "") || "ALL";
      const statusVal = (document.getElementById("filter-status") ? document.getElementById("filter-status").value : "") || "ALL";

      const filtered = records.filter(rec => {
        if (!isComputerScienceEligibleRecord(rec)) return false;
        if (currentTab === "jobs" && rec.category !== "JOB") return false;
        if (currentTab === "admissions" && rec.category !== "ADMISSION") return false;
        if (currentTab === "submitted" && !isSubmittedLike(rec.status)) return false;
        if (currentTab === "results" && !hasResultReleased(rec)) return false;

        if (currentMonth !== "ALL" && rec.month !== currentMonth) return false;

        if (urgentOnlyFilter) {
          if (rec.status !== "Pending") return false;
          const d = getDaysRemaining(rec.deadline);
          if (d === null || d < 0 || d > 10) return false;
        }

        if (portalVal !== "ALL" && rec.portal !== portalVal) return false;
        if (!matchesSelectedStream(rec, streamVal)) return false;
        if (statusVal !== "ALL" && rec.status !== statusVal) return false;
        if (userPrefs && userPrefs.hideSkipped && statusVal === "ALL" && currentTab === "dashboard" && rec.status === "Skipped") return false;

        if (quickChipFilter === "JOB" && rec.category !== "JOB") return false;
        if (quickChipFilter === "ADMISSION" && rec.category !== "ADMISSION") return false;
        if (quickTrackFilter === "CSDA" && !isCsDaEligibleRecord(rec)) return false;
        if (quickTrackFilter === "TECH" && !isTechRecord(rec)) return false;
        if (quickTrackFilter === "NONTECH" && isTechRecord(rec)) return false;

        if (searchVal) {
          const hay = `${rec.title} ${rec.remarks} ${rec.portal} ${rec.month} ${rec.selection} ${rec.stream}`.toLowerCase();
          if (!hay.includes(searchVal)) return false;
        }
        return true;
      });

      return sortRecordsSmart(filtered);
    }

    function navigateTo(tabKey, preserveFilters = false, fromPopState = false) {
      const prevTab = currentTab;
      currentTab = tabKey;
      try {
        sessionStorage.setItem("rd_active_tab", tabKey);
      } catch (_e) {}

      if (!preserveFilters && isAutoSingleSearchActive) {
        const searchEl = document.getElementById("global-search");
        if (searchEl && searchEl.value) searchEl.value = "";
        isAutoSingleSearchActive = false;
      }

      if (tabKey === "dashboard" && !preserveFilters) {
        quickChipFilter = "ALL";
        quickTrackFilter = "ALL";
      } else if (tabKey === "jobs" && quickChipFilter === "ADMISSION") {
        quickChipFilter = "ALL";
      } else if (tabKey === "admissions" && quickChipFilter === "JOB") {
        quickChipFilter = "ALL";
      }

      if (tabKey === "submitted" || tabKey === "results" || tabKey === "jobs" || tabKey === "admissions") {
        const statusSelect = document.getElementById("filter-status");
        if (statusSelect && statusSelect.value !== "ALL") {
          statusSelect.value = "ALL";
        }
        if (urgentOnlyFilter) {
          urgentOnlyFilter = false;
          const urgentBtn = document.getElementById("urgent-toggle-btn");
          if (urgentBtn) {
            urgentBtn.className = "px-2 py-1 rounded-lg text-[9.5px] font-extrabold uppercase tracking-tight bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition whitespace-nowrap";
          }
        }
      }

      const sectionTitleEl = document.getElementById("section-title");
      if (sectionTitleEl) {
        sectionTitleEl.textContent = getDynamicSectionHeading(tabKey);
      }

      syncActiveTabHighlight(tabKey);
      if (!fromPopState && typeof window !== "undefined" && window.__RD_BOOTED__ && window.history && typeof window.history.pushState === "function" && prevTab !== tabKey) {
        try {
          window.history.pushState({ rdTab: tabKey }, "");
        } catch (_e) {}
      }

      renderApp();
    }

    function selectMonth(monthCode) {
      currentMonth = monthCode || "ALL";
      renderMonthPills();
      renderApp();
    }

    function toggleUrgentOnlyFilter() {
      urgentOnlyFilter = !urgentOnlyFilter;
      const btn = document.getElementById("urgent-toggle-btn");
      if (btn) {
        btn.className = urgentOnlyFilter
          ? "flex-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-amber-500 text-white border border-amber-600 transition whitespace-nowrap shadow-2xs"
          : "flex-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition whitespace-nowrap";
      }
      renderApp();
    }

    function resetAllFilters() {
      currentMonth = "ALL";
      urgentOnlyFilter = false;
      quickChipFilter = "ALL";
      quickTrackFilter = "ALL";
      newsChipFilter = "ALL";
      const searchEl = document.getElementById("global-search");
      if (searchEl) searchEl.value = "";
      const portalEl = document.getElementById("filter-portal");
      if (portalEl) portalEl.value = "ALL";
      const streamEl = document.getElementById("filter-stream");
      if (streamEl) streamEl.value = "ALL";
      const statusEl = document.getElementById("filter-status");
      if (statusEl) statusEl.value = "ALL";
      const urgentBtn = document.getElementById("urgent-toggle-btn");
      if (urgentBtn) {
        urgentBtn.className = "px-2 py-1 rounded-lg text-[9.5px] font-extrabold uppercase tracking-tight bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 transition whitespace-nowrap";
      }
      renderMonthPills();
      renderApp();
    }

    function syncSearchInputs(val) {
      const searchEl = document.getElementById("global-search");
      if (searchEl && searchEl.value !== val) {
        searchEl.value = val;
      }
      renderApp();
    }

    function renderMonthPills() {
      const monthSelect = document.getElementById("filter-month");
      if (monthSelect) {
        monthSelect.innerHTML = ALL_MONTHS.map(m => {
          const count = m === "ALL" ? records.length : records.filter(r => r.month === m).length;
          const label = m === "ALL" ? `MONTH: ALL (${count})` : `MONTH: ${m} (${count})`;
          return `<option value="${m}" ${currentMonth === m ? "selected" : ""}>${label}</option>`;
        }).join("");
        monthSelect.value = currentMonth;
      }

      const portalSelect = document.getElementById("filter-portal");
      if (portalSelect) {
        const currentPortal = portalSelect.value || "ALL";
        const portalKeys = [
          "SARKARI NETWORK",
          "SARKARI RESULT CM",
          "SARKARI ROJGAR",
          "CAREERPOWER",
          "SARKARI HUB",
          "ADDA247",
          "MADE EASY"
        ];
        const allPortalCount = records.length;
        portalSelect.innerHTML = [
          `<option value="ALL" ${currentPortal === "ALL" ? "selected" : ""}>PORTAL: ALL (${allPortalCount})</option>`,
          ...portalKeys.map(p => {
            const c = records.filter(r => (r.portal || "").toUpperCase() === p).length;
            return `<option value="${p}" ${currentPortal === p ? "selected" : ""}>${p} (${c})</option>`;
          })
        ].join("");
        portalSelect.value = portalKeys.includes(currentPortal) || currentPortal === "ALL" ? currentPortal : "ALL";
      }

      const streamSelect = document.getElementById("filter-stream");
      if (streamSelect) {
        const currentStream = streamSelect.value || "ALL";
        const streamOptions = [
          { val: "ALL", label: "STREAM: ALL" },
          { val: "TECH_PG", label: "TECH POST GRADUATION" },
          { val: "TECH_UG", label: "TECH GRADUATION" },
          { val: "ENGG_CS", label: "ENGINEERING CS & DA" },
          { val: "NONTECH_PG", label: "NON-TECH POST GRADUATE" },
          { val: "NONTECH_UG", label: "NON-TECH GRADUATION" },
          { val: "INTER_12TH", label: "INTERMEDIATE" },
          { val: "MATRIC_10TH", label: "MATRIC" }
        ];
        streamSelect.innerHTML = streamOptions.map(opt => {
          const c = opt.val === "ALL" ? records.length : records.filter(r => matchesSelectedStream(r, opt.val)).length;
          return `<option value="${opt.val}" ${currentStream === opt.val ? "selected" : ""}>${opt.label} (${c})</option>`;
        }).join("");
        streamSelect.value = currentStream;
      }

      const statusSelect = document.getElementById("filter-status");
      if (statusSelect) {
        const currentStatus = statusSelect.value || "ALL";
        const statusOptions = [
          { val: "ALL", label: "STATUS: ALL", count: records.length },
          { val: "Pending", label: "PENDING APPLICATION", count: records.filter(r => r.status === "Pending").length },
          { val: "Skipped", label: "SKIPPED APPLICATION", count: records.filter(r => r.status === "Skipped").length },
          { val: "Submitted", label: "SUBMITTED APPLICATION", count: records.filter(r => r.status === "Submitted").length },
          { val: "Qualified", label: "QUALIFIED APPLICATION", count: records.filter(r => r.status === "Qualified").length }
        ];
        statusSelect.innerHTML = statusOptions.map(opt => {
          return `<option value="${opt.val}" ${currentStatus === opt.val ? "selected" : ""}>${opt.label} (${opt.count})</option>`;
        }).join("");
        statusSelect.value = currentStatus === "Not Qualified" ? "ALL" : currentStatus;
      }
    }

    function toggleLayoutDropdown(event) {
      if (event) event.stopPropagation();
      closeLogoPortalPopup();
      closeAllCardQuickMenus();
      const menu = document.getElementById("layout-dropdown-menu");
      if (!menu) return;
      renderMonthPills();
      menu.classList.toggle("hidden");
      syncOverlayHistoryState();
    }

    function closeLayoutDropdown() {
      const menu = document.getElementById("layout-dropdown-menu");
      if (menu && !menu.classList.contains("hidden")) {
        menu.classList.add("hidden");
        syncOverlayHistoryState();
      }
    }

    function getStatusTheme(status) {
      switch (status) {
        case "Submitted":
          return {
            cardBg: "bg-gradient-to-br from-emerald-50/55 via-white/85 to-teal-50/40 dark:from-emerald-950/35 dark:via-slate-900/85 dark:to-teal-950/25",
            cardBorder: "border-emerald-200/75 dark:border-emerald-700/55 border-l-4 border-l-emerald-400 shadow-[0_8px_28px_-6px_rgba(16,185,129,0.18)] hover:shadow-[0_12px_34px_-6px_rgba(16,185,129,0.28)]",
            badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-300/50",
            badgeText: "SUBMITTED • RESULT PENDING"
          };
        case "Qualified":
          return {
            cardBg: "bg-gradient-to-br from-teal-50/60 via-white/85 to-cyan-50/45 dark:from-teal-950/40 dark:via-slate-900/85 dark:to-cyan-950/25",
            cardBorder: "border-teal-200/75 dark:border-teal-700/55 border-l-4 border-l-teal-400 shadow-[0_8px_28px_-6px_rgba(20,184,166,0.2)] hover:shadow-[0_12px_34px_-6px_rgba(20,184,166,0.3)]",
            badgeClass: "bg-teal-500/12 text-teal-700 dark:text-teal-300 border border-teal-300/50",
            badgeText: "RESULT QUALIFIED"
          };
        case "Not Qualified":
          return {
            cardBg: "bg-gradient-to-br from-rose-50/50 via-white/85 to-pink-50/35 dark:from-rose-950/30 dark:via-slate-900/85 dark:to-pink-950/20",
            cardBorder: "border-rose-200/70 dark:border-rose-800/55 border-l-4 border-l-rose-300 shadow-[0_8px_24px_-6px_rgba(244,63,94,0.14)] hover:shadow-[0_12px_30px_-6px_rgba(244,63,94,0.22)]",
            badgeClass: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-300/50",
            badgeText: "RESULT NOT QUALIFIED"
          };
        case "Skipped":
          return {
            cardBg: "bg-gradient-to-br from-slate-50/75 via-white/85 to-indigo-50/25 dark:from-slate-900/75 dark:via-slate-900/85 dark:to-slate-800/60",
            cardBorder: "border-slate-200/75 dark:border-slate-700/60 border-l-4 border-l-slate-300 shadow-[0_6px_22px_-6px_rgba(100,116,139,0.12)] hover:shadow-[0_10px_28px_-6px_rgba(100,116,139,0.2)]",
            badgeClass: "bg-slate-500/12 text-slate-600 dark:text-slate-300 border border-slate-300/50",
            badgeText: "SKIPPED APPLICATION"
          };
        default:
          return {
            cardBg: "bg-gradient-to-br from-amber-50/50 via-white/85 to-indigo-50/35 dark:from-amber-950/25 dark:via-slate-900/85 dark:to-indigo-950/25",
            cardBorder: "border-amber-200/75 dark:border-amber-700/55 border-l-4 border-l-amber-300 shadow-[0_8px_28px_-6px_rgba(245,158,11,0.16)] hover:shadow-[0_14px_34px_-6px_rgba(99,102,241,0.24)]",
            badgeClass: "bg-amber-500/12 text-amber-800 dark:text-amber-300 border border-amber-300/50",
            badgeText: "PENDING APPLICATION"
          };
      }
    }

    function renderPortalFetchDiagnostics() {
      const listEl = document.getElementById("portal-fetch-status-list");
      const summaryEl = document.getElementById("portal-health-summary");
      const retryBtn = document.getElementById("retry-failed-portals-btn");
      const retryLabel = document.getElementById("retry-failed-portals-label");
      const calBtn = document.getElementById("top-live-fetch-btn");
      if (!listEl) return;

      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      const failedSources = [];
      let okCount = 0;
      const dailySuccessMap = getDailyPortalSuccessMap();
      const nowMs = Date.now();

      listEl.innerHTML = allSources.map(src => {
        const key = src.url;
        const diag = portalFetchDiagnostics[key] || { state: "idle", added: 0, via: "", retryCount: 0, nextRetryAt: 0 };
        const succeededTodayTime = dailySuccessMap[key] || "";
        const isPaused = isPortalSyncPaused(key);
        const isFetchingThis = diag.state === "fetching";

        if (!isPaused) {
          if (diag.state === "failed") {
            failedSources.push(src);
          } else if (diag.state === "ok" || succeededTodayTime) {
            okCount++;
          }
        }

        let badgeHtml = succeededTodayTime
          ? `<span class="text-emerald-600 dark:text-emerald-300 font-extrabold">Successful</span>`
          : `<span class="text-slate-400">• Ready</span>`;
        let rowStyle = succeededTodayTime
          ? "bg-emerald-50/50 dark:bg-emerald-950/25 border-emerald-200/70 dark:border-emerald-800/50 text-slate-800 dark:text-slate-100"
          : "bg-white/80 dark:bg-slate-900/80 border-slate-200/70 dark:border-slate-700/70 text-slate-700 dark:text-slate-200";

        if (isPaused) {
          badgeHtml = `<span class="text-amber-700 dark:text-amber-300">⏸ Paused</span>`;
          rowStyle = "bg-amber-50/60 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/60 text-slate-600 dark:text-slate-300";
        } else if (isFetchingThis) {
          badgeHtml = `<span class="text-amber-600 dark:text-amber-300 animate-pulse">⏳ Syncing</span>`;
          rowStyle = "bg-amber-50/80 dark:bg-amber-950/40 border-amber-300/70 dark:border-amber-700/60 text-amber-900 dark:text-amber-200";
        } else if (diag.state === "stopped") {
          badgeHtml = `<span class="text-slate-500 dark:text-slate-400">⏹ Stopped</span>`;
          rowStyle = "bg-slate-100/80 dark:bg-slate-800/75 border-slate-300/80 dark:border-slate-700 text-slate-600 dark:text-slate-300";
        } else if (diag.state === "ok") {
          badgeHtml = `<span class="text-emerald-600 dark:text-emerald-300 font-extrabold">Successful</span>`;
          rowStyle = "bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/80 dark:border-emerald-800/60 text-slate-800 dark:text-slate-100";
        } else if (diag.state === "failed") {
          const secsLeft = diag.nextRetryAt ? Math.max(0, Math.ceil((diag.nextRetryAt - nowMs) / 1000)) : 0;
          const timerTag = secsLeft > 0 ? ` • ${formatCountdownSeconds(secsLeft)}` : "";
          badgeHtml = `<span class="text-rose-600 dark:text-rose-300 font-extrabold">✗ BLOCKED${timerTag}</span>`;
          rowStyle = "bg-rose-50/85 dark:bg-rose-950/45 border-rose-300/80 dark:border-rose-800/70 text-rose-900 dark:text-rose-200";
        }

        const toggleActionFn = isFetchingThis
          ? `stopSinglePortalFetch('${escapeHtml(src.url)}')`
          : `fetchSinglePortalNow('${escapeHtml(src.url)}')`;
        const toggleTip = isFetchingThis ? "Stop Sync" : "Sync Portal";
        const toggleBtnClass = isFetchingThis
          ? "w-5 h-5 rounded-full bg-rose-500 hover:bg-rose-600 text-white border border-rose-600 flex items-center justify-center text-[8px] font-extrabold shadow-2xs transition"
          : "w-5 h-5 rounded-full bg-white/90 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-900/70 border border-slate-300/80 dark:border-slate-600 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-[9.5px] font-extrabold transition";
        const toggleIcon = isFetchingThis ? "■" : "↻";

        return `
          <div class="px-1.5 py-1 rounded-lg border ${rowStyle} flex items-center justify-between gap-1">
            <a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer" class="min-w-0 flex-1 truncate hover:underline">
              ${escapeHtml(src.name)}
            </a>
            <div class="flex items-center gap-1.5 shrink-0">
              <span class="whitespace-nowrap text-[9.5px]">${badgeHtml}</span>
              <button
                type="button"
                onclick="${toggleActionFn}"
                data-tip="${toggleTip}"
                aria-label="${toggleTip}"
                class="${toggleBtnClass}"
              >
                ${toggleIcon}
              </button>
            </div>
          </div>
        `;
      }).join("");

      if (summaryEl) {
        if (okCount > 0) {
          summaryEl.textContent = `${okCount}/${allSources.length} OK`;
          summaryEl.className = "text-emerald-600 dark:text-emerald-400 font-extrabold whitespace-nowrap";
        } else {
          summaryEl.textContent = `0/${allSources.length} OK`;
          summaryEl.className = "text-slate-500 dark:text-slate-400 font-extrabold whitespace-nowrap";
        }
      }

      if (retryBtn && retryLabel) {
        if (failedSources.length > 0) {
          retryBtn.classList.remove("hidden");
          retryLabel.textContent = `RETRY ${failedSources.length} BLOCKED PORTAL${failedSources.length > 1 ? "S" : ""}`;
        } else {
          retryBtn.classList.add("hidden");
        }
      }

      const statusDot = calBtn ? calBtn.querySelector("span.rounded-full") : null;
      if (statusDot) {
        statusDot.className = failedSources.length > 0
          ? "absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900 animate-pulse"
          : "absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900";
      }
    }

    async function fetchSinglePortalNow(portalUrl) {
      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      const target = allSources.find(s => s.url === portalUrl);
      if (!target) return;
      if (pausedPortalUrls.has(portalUrl)) {
        pausedPortalUrls.delete(portalUrl);
        persistPausedPortals();
      }
      stoppedPortalUrls.delete(portalUrl);
      await fetchAllPortalsDirectlyInBrowser(true, "", [target]);
    }

    const DELTA_SYNC_TS_KEY = "rd_pro_last_delta_sync_ts_v1";
    const DELTA_SYNC_INTERVAL_MS = 15 * 60 * 1000;

    function checkAndTriggerDeltaSync() {
      // Automated portal synchronization runs via GitHub Actions every 3h; no browser scheduler needed.
    }

    function checkAndTriggerBlockedOrUnfetchedPortals() {
      if (isFetchingLivePortals || document.hidden) return;
      const nowMs = Date.now();
      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];

      const dueRetryPortals = allSources.filter(src => {
        if (isPortalSyncPaused(src.url)) return false;
        const diag = portalFetchDiagnostics[src.url];
        return diag && diag.state === "failed" && diag.nextRetryAt && nowMs >= diag.nextRetryAt;
      });

      if (dueRetryPortals.length > 0) {
        fetchAllPortalsDirectlyInBrowser(false, "Auto-Retry", dueRetryPortals, true);
      }
    }

    async function retryFailedPortalsOnly() {
      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      const failedList = allSources.filter(src => (portalFetchDiagnostics[src.url] && portalFetchDiagnostics[src.url].state === "failed"));
      if (failedList.length === 0) {
        showToast("No blocked portals to retry.");
        return;
      }
      await fetchAllPortalsDirectlyInBrowser(true, "", failedList);
    }

    async function fetchAllPortalsDirectlyInBrowser(isManualClick = false, slotLabel = "", targetPortalsOverride = null, isDeltaMode = false) {
      if (isFetchingLivePortals) {
        if (isManualClick) showToast("Already syncing live portals, please wait...");
        return;
      }
      stopFetchingRequested = false;
      isFetchingLivePortals = true;

      const btn = document.getElementById("top-live-fetch-btn");
      const spinner = document.getElementById("top-fetch-spinner");

      if (btn) btn.classList.add("opacity-85");
      if (spinner) spinner.classList.add("animate-spin");

      const allSources = [...DEFAULT_PORTAL_SOURCES, ...customPortalSources];
      const basePortals = Array.isArray(targetPortalsOverride) && targetPortalsOverride.length > 0
        ? targetPortalsOverride
        : allSources;
      const portalsToFetch = basePortals
        .filter(p => !isPortalSyncPaused(p.url))
        .sort((a, b) => getPortalPriorityRank(a.name) - getPortalPriorityRank(b.name));

      if (portalsToFetch.length === 0) {
        isFetchingLivePortals = false;
        if (btn) btn.classList.remove("opacity-85");
        if (spinner) spinner.classList.remove("animate-spin");
        if (isManualClick) showToast("Selected portals are paused. Tap ▶ to resume.");
        return;
      }

      portalsToFetch.forEach(p => {
        stoppedPortalUrls.delete(p.url);
        const prevRetryCount = (portalFetchDiagnostics[p.url] && portalFetchDiagnostics[p.url].retryCount) || 0;
        portalFetchDiagnostics[p.url] = { state: "fetching", added: 0, via: "", retryCount: prevRetryCount, nextRetryAt: 0 };
      });
      renderPortalFetchDiagnostics();

      if (isManualClick) {
        showToast(targetPortalsOverride
          ? `Fetching ${portalsToFetch.map(p => p.name).join(", ")}...`
          : "Syncing live recruitments...");
      }

      try {
        const existingMap = new Map(records.map(r => [r.id, r]));
        const fingerprintSet = new Set(records.map(r => getCoreApplicationFingerprint(r.title || "")));
        let addedCount = 0;

        // 1. Try Vercel Serverless API (/api/fetch-portals) first when hosted on Vercel (both batch & single portal)
        let serverApiHandledUrls = new Set();
        if (/^https?:$/i.test(window.location.protocol)) {
          try {
            const qsParts = [];
            if (Array.isArray(targetPortalsOverride) && targetPortalsOverride.length === 1) {
              qsParts.push(`portal=${encodeURIComponent(targetPortalsOverride[0].name)}`);
            }
            if (isDeltaMode && !isManualClick) {
              qsParts.push("mode=delta");
            }
            const queryStr = qsParts.length ? `?${qsParts.join("&")}` : "";
            const srvCtrl = new AbortController();
            const srvTimer = setTimeout(() => srvCtrl.abort(), 9500);
            const srvRes = await fetch(`/api/fetch-portals${queryStr}`, { signal: srvCtrl.signal });
            clearTimeout(srvTimer);
            if (srvRes.ok) {
              const srvData = await srvRes.json();
              if (srvData && srvData.ok && Array.isArray(srvData.portals)) {
                const checkTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
                const sortedServerPortals = [...srvData.portals].sort(
                  (a, b) => getPortalPriorityRank(a.name) - getPortalPriorityRank(b.name)
                );
                let verifyBudgetRemaining = isManualClick ? 12 : 4;
                for (const pResult of sortedServerPortals) {
                  const matchedSrc = portalsToFetch.find(s => s.name === pResult.name || s.url === pResult.url);
                  if (!matchedSrc) continue;
                  if (pResult.ok && Array.isArray(pResult.posts)) {
                    let pNew = 0;
                    for (const rawPost of pResult.posts) {
                      if (!isAuthenticNotificationHeadline(rawPost.title)) continue;
                      const bestOfficial = rawPost.officialUrl || rawPost.notificationUrl || "";
                      const rawCtx = [
                        rawPost.excerpt || "",
                        rawPost.startDate ? `Start Date: ${rawPost.startDate}` : "",
                        rawPost.deadline ? `Last Date: ${rawPost.deadline}` : "",
                        rawPost.examDate ? `Exam Date: ${rawPost.examDate}` : "",
                        rawPost.resultDate ? `Result Date: ${rawPost.resultDate}` : "",
                        rawPost.fees ? `Application Fee: ${rawPost.fees}` : "",
                        rawPost.vacancy ? `Total Post: ${rawPost.vacancy}` : ""
                      ].filter(Boolean).join(" ");
                      const candidateRec = buildRecordFromPortalLink(rawPost.title, rawPost.link, matchedSrc, "Vercel-API", rawCtx, bestOfficial, rawPost.publishedAt || "");
                      applyVerifiedMetaToRecord(candidateRec, rawPost);
                      if (!isDirectPortalArticleUrl(candidateRec.detailsUrl)) continue;
                      if (!isComputerScienceEligibleRecord(candidateRec) || isRecordTrashedOrDeleted(candidateRec)) continue;
                      const incomingMilestone = candidateRec.incomingMilestoneType || detectLifecycleMilestoneType(candidateRec.rawAnnouncementTitle || candidateRec.title);
                      candidateRec.title = normalizeBaseRecruitmentTitle(candidateRec.title) || candidateRec.title;
                      const matchedExisting = existingMap.get(candidateRec.id) || findMatchingExistingApplication(candidateRec.title, records);
                      if (matchedExisting) {
                        if (applyVerifiedMetaToRecord(matchedExisting, rawPost)) pNew++;
                        if (notifyOrUpdateExistingApplication(matchedExisting, candidateRec, matchedSrc.name)) pNew++;
                      } else {
                        if (verifyBudgetRemaining <= 0) continue;
                        const fp = getCoreApplicationFingerprint(candidateRec.title);
                        if (fp && fingerprintSet.has(fp)) continue;
                        verifyBudgetRemaining--;
                        const verifiedOk = await verifyUrlLive(candidateRec.detailsUrl, extractVerificationKeywords(candidateRec.title));
                        if (!verifiedOk) continue;
                        const meta = verifiedUrlMetaCache.get(candidateRec.detailsUrl);
                        if (meta) applyVerifiedMetaToRecord(candidateRec, meta);
                        candidateRec.portal = inferPortalNameFromUrl(candidateRec.detailsUrl, matchedSrc.name);
                        if (!incomingMilestone && !hasDecidedDeadline(candidateRec)) continue;
                        candidateRec.addedAt = Date.now();
                        candidateRec.linkVerified = true;
                        records.unshift(candidateRec);
                        existingMap.set(candidateRec.id, candidateRec);
                        if (fp) fingerprintSet.add(fp);
                        publishGlobalDiscoveredRecord(candidateRec);
                        logRecruitmentAddedActivity(candidateRec, candidateRec.portal || matchedSrc.name, candidateRec.addedAt);
                        if (incomingMilestone) {
                          notifyOrUpdateExistingApplication(candidateRec, { ...candidateRec, title: candidateRec.rawAnnouncementTitle || candidateRec.title }, matchedSrc.name);
                        }
                        addedCount++;
                        pNew++;
                      }
                    }
                    markPortalSucceededToday(matchedSrc.url);
                    portalFetchDiagnostics[matchedSrc.url] = { state: "ok", added: pNew, via: "Server", time: checkTime, retryCount: 0, nextRetryAt: 0 };
                    logActivity(`Sync • ${matchedSrc.name}`, `${pResult.posts.length} checked, +${pNew} new (Fallback)`);
                    serverApiHandledUrls.add(matchedSrc.url);
                  }
                }
                renderPortalFetchDiagnostics();
              }
            }
          } catch (_err) {}
        }

        for (const portal of portalsToFetch) {
          if (isDeltaMode && !isManualClick && serverApiHandledUrls.size > 0) break;
          if (serverApiHandledUrls.has(portal.url)) continue;
          if (stopFetchingRequested || isPortalSyncPaused(portal.url) || stoppedPortalUrls.has(portal.url)) {
            const stopTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
            portalFetchDiagnostics[portal.url] = {
              ...(portalFetchDiagnostics[portal.url] || {}),
              state: isPortalSyncPaused(portal.url) ? "paused" : "stopped",
              time: stopTime,
              nextRetryAt: 0
            };
            renderPortalFetchDiagnostics();
            continue;
          }

          const checkTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
          let fetchedItems = null;
          let viaMethod = "";

          const apiItems = await tryFetchViaWordPressApi(portal);
          if (stopFetchingRequested || isPortalSyncPaused(portal.url) || stoppedPortalUrls.has(portal.url)) {
            portalFetchDiagnostics[portal.url] = { ...(portalFetchDiagnostics[portal.url] || {}), state: "stopped", time: checkTime, nextRetryAt: 0 };
            renderPortalFetchDiagnostics();
            continue;
          }

          if (apiItems !== null) {
            fetchedItems = apiItems;
            viaMethod = "API";
          } else {
            const html = await fetchHtmlThroughBrowserProxies(portal.url, portal.url);
            if (stopFetchingRequested || isPortalSyncPaused(portal.url) || stoppedPortalUrls.has(portal.url)) {
              portalFetchDiagnostics[portal.url] = { ...(portalFetchDiagnostics[portal.url] || {}), state: "stopped", time: checkTime, nextRetryAt: 0 };
              renderPortalFetchDiagnostics();
              continue;
            }
            if (html) {
              fetchedItems = parsePortalHtmlInBrowser(html, portal);
              viaMethod = "Web";
            }
          }

          if (fetchedItems !== null) {
            let portalNew = 0;
            let portalNotifUpdates = 0;
            for (const item of fetchedItems) {
              if (isRecordTrashedOrDeleted(item)) continue;
              const incomingMilestone = item.incomingMilestoneType || detectLifecycleMilestoneType(item.rawAnnouncementTitle || item.title);
              item.title = normalizeBaseRecruitmentTitle(item.title) || item.title;
              const matchedExisting = existingMap.get(item.id) || findMatchingExistingApplication(item.title, records);
              if (matchedExisting) {
                const notified = notifyOrUpdateExistingApplication(matchedExisting, item, portal.name);
                if (notified) portalNotifUpdates++;
              } else if (incomingMilestone) {
                const fp = getCoreApplicationFingerprint(item.title);
                if (fp && fingerprintSet.has(fp)) continue;
                await verifyAndRepairRecordLinks(item);
                if (item.linkVerified !== true || !isDirectPortalArticleUrl(item.detailsUrl)) continue;
                item.addedAt = Date.now();
                records.unshift(item);
                existingMap.set(item.id, item);
                if (fp) fingerprintSet.add(fp);
                publishGlobalDiscoveredRecord(item);
                logRecruitmentAddedActivity(item, item.portal || portal.name, item.addedAt);
                notifyOrUpdateExistingApplication(item, { ...item, title: item.rawAnnouncementTitle || `${item.title} ${incomingMilestone.replace("_", " ")}` }, portal.name);
                addedCount++;
                portalNew++;
              } else {
                if (!hasDecidedDeadline(item)) continue;
                const fp = getCoreApplicationFingerprint(item.title);
                if (fp && fingerprintSet.has(fp)) continue;
                await verifyAndRepairRecordLinks(item);
                if (item.linkVerified !== true || !isDirectPortalArticleUrl(item.detailsUrl)) continue;
                item.addedAt = Date.now();
                records.unshift(item);
                existingMap.set(item.id, item);
                if (fp) fingerprintSet.add(fp);
                publishGlobalDiscoveredRecord(item);
                logRecruitmentAddedActivity(item, item.portal || portal.name, item.addedAt);
                addedCount++;
                portalNew++;
              }
            }
            markPortalSucceededToday(portal.url);
            portalFetchDiagnostics[portal.url] = { state: "ok", added: portalNew + portalNotifUpdates, via: viaMethod, time: checkTime, retryCount: 0, nextRetryAt: 0 };
            logActivity(`Sync • ${portal.name}`, `${fetchedItems.length} checked, +${portalNew + portalNotifUpdates} new (${viaMethod || "Fallback"})`);
          } else {
            const nextAttempt = ((portalFetchDiagnostics[portal.url] && portalFetchDiagnostics[portal.url].retryCount) || 0) + 1;
            const delayMinutes = nextAttempt === 1 ? 5 : (nextAttempt === 2 ? 15 : 30);
            const nextRetryAt = Date.now() + delayMinutes * 60 * 1000;
            portalFetchDiagnostics[portal.url] = { state: "failed", added: 0, via: "", time: checkTime, retryCount: nextAttempt, nextRetryAt };
            logActivity(`Sync • ${portal.name}`, "Skipped during fallback");
          }
          renderPortalFetchDiagnostics();
        }

        if (stopFetchingRequested) {
          return;
        }

        const activeSlot = getActiveCalendarSlot(new Date());
        const dailySuccessAfterRun = getDailyPortalSuccessMap();
        const allPortalsSucceededToday = allSources.every(p => Boolean(dailySuccessAfterRun[p.url]));
        if (activeSlot && allPortalsSucceededToday) {
          markSlotCompletedForToday(activeSlot.id);
        }
        renderLiveCalendarClockAndSlots();

        if (addedCount > 0) {
          consolidateDuplicateRecordsByPriority();
          autoExpireClosedPendingRecords();
          syncDeadlineNotifications();
          persistData();
          recordTimeVersionSnapshot(`Live Sync (+${addedCount} updates)`);
          renderMonthPills();
          renderApp();
        } else {
          syncDeadlineNotifications();
          updateKpiCounts();
        }

        if (isManualClick && addedCount > 0) {
          showToast(`${slotLabel ? slotLabel + " Auto-Sync" : "Live Fetch"}: +${addedCount} new updates added.`);
        }
      } finally {
        isFetchingLivePortals = false;
        if (btn) btn.classList.remove("opacity-85");
        if (spinner) spinner.classList.remove("animate-spin");
        renderPortalFetchDiagnostics();
      }
    }

    let liveCountdownTimerId = null;

    function formatLiveCountdownHhMmSs(diffMs) {
      const totalSec = Math.max(0, Math.floor((Number(diffMs) || 0) / 1000));
      const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
      const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
      const ss = String(totalSec % 60).padStart(2, "0");
      return `${hh}:${mm}:${ss}`;
    }

    function ensureLiveDeadlineCountdownLoop() {
      if (liveCountdownTimerId || typeof document === "undefined") return;
      liveCountdownTimerId = setInterval(() => {
        if (document.hidden) return;
        const els = document.querySelectorAll(".rd-live-countdown[data-deadline-ts]");
        if (!els || els.length === 0) {
          clearInterval(liveCountdownTimerId);
          liveCountdownTimerId = null;
          return;
        }
        const nowMs = Date.now();
        els.forEach(el => {
          const endMs = Number(el.getAttribute("data-deadline-ts")) || 0;
          if (!endMs) return;
          const diff = endMs - nowMs;
          if (diff <= 0) {
            el.textContent = "CLOSED";
            el.classList.remove("animate-pulse", "bg-rose-600", "text-white", "rd-live-countdown");
            el.classList.add("bg-rose-100", "text-rose-800");
          } else {
            el.textContent = `TODAY ${formatLiveCountdownHhMmSs(diff)}`;
          }
        });
      }, 1000);
    }

    function renderDeadlinePill(rec) {
      if (rec.status !== "Pending") {
        const examDays = getDaysRemaining(rec.exam);
        if (isSubmittedLike(rec.status) && examDays !== null && examDays >= 0) {
          return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-sky-100 text-sky-800 dark:bg-sky-900/70 dark:text-sky-200">EXAM IN ${examDays}D</span>`;
        }
        return "";
      }

      const days = getDaysRemaining(rec.deadline);
      if (days === null) {
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">DATES SOON</span>`;
      }
      if (isDeadlineExpiredExact(rec) || days < 0) {
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800 dark:bg-rose-900/70 dark:text-rose-200">CLOSED</span>`;
      }
      if (days === 0) {
        const exactEnd = parseDeadlineDateTime(rec.deadline, rec.deadlineTime);
        const endMs = exactEnd ? exactEnd.getTime() : 0;
        const formatted = endMs ? formatLiveCountdownHhMmSs(endMs - Date.now()) : "00:00:00";
        ensureLiveDeadlineCountdownLoop();
        return `<span data-deadline-ts="${endMs}" class="rd-live-countdown px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tabular-nums bg-rose-600 text-white animate-pulse">TODAY ${formatted}</span>`;
      }
      if (days === 1) {
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-500 text-slate-950">1 DAY LEFT</span>`;
      }
      if (days === 2) {
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-purple-600 text-white">2 DAYS LEFT</span>`;
      }
      if (days === 3) {
        return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-teal-600 text-white">3 DAYS LEFT</span>`;
      }
      return `<span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-sky-600 text-white">${days} DAYS LEFT</span>`;
    }

    let activeQuickMenuRecordId = null;

    function toggleCardQuickMenu(event, id) {
      if (event) event.stopPropagation();
      const targetMenu = document.getElementById(`card-quick-menu-${id}`);
      const isCurrentlyHidden = targetMenu ? targetMenu.classList.contains("hidden") : true;
      closeAllCardQuickMenus();
      if (targetMenu && isCurrentlyHidden) {
        activeQuickMenuRecordId = id;
        targetMenu.classList.remove("hidden");
        const parentCard = targetMenu.closest("article");
        if (parentCard) parentCard.classList.add("quick-menu-open");
        syncOverlayHistoryState();
      }
    }

    function closeAllCardQuickMenus(event) {
      if (event) event.stopPropagation();
      const hadOpen = Boolean(activeQuickMenuRecordId) || Boolean(document && document.querySelectorAll && document.querySelectorAll(".card-quick-menu:not(.hidden)").length);
      activeQuickMenuRecordId = null;
      document.querySelectorAll(".card-quick-menu").forEach(el => el.classList.add("hidden"));
      document.querySelectorAll(".soft-glow-card.quick-menu-open").forEach(el => el.classList.remove("quick-menu-open"));
      if (hadOpen) syncOverlayHistoryState();
    }

    function buildNewsFeedEntries(includeTrashed = false) {
      const seedUpdates = [
        {
          id: "news-seed-navy27-form",
          recordId: "dec26-34",
          tag: "NEW NOTIFICATION",
          title: "Indian Navy 10+2 B.Tech Cadet Entry Admission 2027 Form Out",
          summary: "60 Vacancies for 10+2 PCM candidates (Free ₹0 fee); application window opens 18/12/2026 to 11/01/2027.",
          portal: "SARKARI RESULT CM",
          url: "https://sarkariresult.com.cm/indian-navy-102-b-tech-july-2027/",
          applyUrl: "https://www.joinindiannavy.gov.in/",
          createdAt: "15 Dec 2026, 10:22 AM",
          ts: Date.parse("2026-12-15T10:22:53+05:30")
        },
        {
          id: "news-seed-bseb27-last",
          recordId: "dec26-46",
          tag: "DEADLINE ALERT",
          title: "Bihar BSEB D.El.Ed Admission 2027 Closing Tomorrow (16/12/2026)",
          summary: "Bihar School Examination Board D.El.Ed Admission 2027 online application & fee payment ends 16/12/2026.",
          portal: "SARKARI RESULT CM",
          url: "https://sarkariresult.com.cm/bseb-deled-2027/",
          applyUrl: "http://biharboardonline.bihar.gov.in/",
          createdAt: "15 Dec 2026, 10:21 AM",
          ts: Date.parse("2026-12-15T10:21:14+05:30")
        },
        {
          id: "news-seed-gds26-merit2",
          recordId: "gds26-01",
          tag: "MERIT LIST OUT",
          title: "India Post GDS 2nd Merit List PDF Download (23,757 Posts)",
          summary: "Schedule-II Gramin Dak Sevak (BPM / ABPM) supplementary merit list PDF update & download links available.",
          portal: "SARKARI ROJGAR",
          url: "https://sarkarirojgar.com.in/india-post-gds-result-2026/",
          applyUrl: "https://www.indiapost.gov.in/gdsonlineengagement",
          createdAt: "15 Dec 2026, 11:20 AM",
          ts: Date.parse("2026-12-15T11:20:51+05:30")
        },
        {
          id: "news-seed-jmi26-ext",
          recordId: "dec26-24",
          tag: "DEADLINE EXTENDED",
          title: "Delhi JMI Non-Teaching Recruitment 2026 Extended to 17/12/2026",
          summary: "Jamia Millia Islamia extended online form closing date up to 17/12/2026 (hard copy by 21/12/2026) for 85 permanent posts.",
          portal: "SARKARI NETWORK",
          url: "https://sarkarinetwork.com/delhi-jmi-non-teaching-recruitment-2026/",
          applyUrl: "https://jobs.jmi.ac.in/",
          createdAt: "14 Dec 2026, 08:35 PM",
          ts: Date.parse("2026-12-14T20:35:11+05:30")
        },
        {
          id: "news-seed-gate27-sched",
          recordId: "sep26-08",
          tag: "EXAM DATE OUT",
          title: "GATE Admission 2027",
          summary: "IIT Madras released the subject-wise GATE 2027 schedule — CS (CS1/CS2: 06 Feb, CS3: 07 Feb 2027) and DA (DA1/DA2: 14 Feb 2027).",
          portal: "SARKARI NETWORK",
          url: "https://sarkarinetwork.com/gate-2027/",
          applyUrl: "https://gate2027.iitm.ac.in/examination_schedule",
          createdAt: "14 Dec 2026, 07:05 PM",
          ts: Date.parse("2026-12-14T19:05:33+05:30")
        },
        {
          id: "news-seed-exim26-ext",
          recordId: "dec26-53",
          tag: "DEADLINE EXTENDED",
          title: "Exim Bank 120 MT & Manager Form Last Date Extended to 20/12/2026",
          summary: "India Exim Bank extended Management Trainee & Manager (120 Posts) online registration deadline to 20/12/2026.",
          portal: "SARKARI RESULT CM",
          url: "https://sarkariresult.com.cm/exim-bank-mt-manager-2026/",
          applyUrl: "https://ibpsreg.ibps.in/iebmtmnov26/",
          createdAt: "12 Dec 2026, 01:32 PM",
          ts: Date.parse("2026-12-12T13:32:38+05:30")
        },
        {
          id: "news-seed-bel26-admit",
          recordId: "jan26-03",
          tag: "ADMIT CARD OUT",
          title: "BEL Probationary Engineer Recruitment 2026 Admit Card Out",
          summary: "Admit card released for Bharat Electronics Limited (350 Posts); CBT Exam scheduled on 22/12/2026.",
          portal: "SARKARI NETWORK",
          url: "https://sarkarinetwork.com/bel-probationary-engineer-recruitment-2026/",
          applyUrl: "https://g06.tcsion.com/EForms/configuredHtml/33192/103061/uPVtXzjwivanf3RWlN/Index.html",
          createdAt: "08 Dec 2026, 01:21 PM",
          ts: Date.parse("2026-12-08T13:21:02+05:30")
        },
        {
          id: "news-seed-drdo26-res",
          recordId: "jan26-02",
          tag: "RESULT DECLARED",
          title: "DRDO CEPTAM-11 STA-B Result 2026 Declared",
          summary: "DRDO CEPTAM-11 STA-B Computer Science final selection & Tier-2 scorecard published on 16/11/2026.",
          portal: "SARKARI RESULT CM",
          url: "https://sarkariresult.com.cm/drdo-ceptam-11-2026/",
          applyUrl: "https://www.drdo.gov.in/drdo/en/offerings/vacancies",
          createdAt: "16 Nov 2026, 06:00 PM",
          ts: Date.parse("2026-11-16T18:00:25+05:30")
        },
        {
          id: "news-seed-gate26-res",
          recordId: "jan26-01",
          tag: "RESULT DECLARED",
          title: "GATE Examination 2026 Scorecard Released",
          summary: "IIT Guwahati GATE 2026 result declared 19/03/2026; check scorecard and COAP/CCMT counselling card.",
          portal: "SARKARI NETWORK",
          url: "https://sarkarinetwork.com/guwahati-iit-gate-2026/",
          applyUrl: "https://goaps.iitg.ac.in/login",
          createdAt: "27 Mar 2026, 07:57 PM",
          ts: Date.parse("2026-03-27T19:57:00+05:30")
        }
      ];

      const activeRecordIds = new Set(records.map(r => r.id));
      const trashedNewsIds = new Set(trashedNews.map(n => n.id));
      const combined = [];
      const byRecordIdx = new Map();
      const byFpIdx = new Map();

      const getNewsMilestonePriority = (entry) => {
        const tg = String((entry && entry.tag) || "").toUpperCase();
        if (/RESULT|MERIT/.test(tg)) return 6;
        if (/ANSWER/.test(tg)) return 5;
        if (/ADMIT/.test(tg)) return 4;
        if (/EXAM|SCHEDULE/.test(tg)) return 3;
        if (/EXTEND/.test(tg)) return 2;
        return 1;
      };

      const isDeadlineReminderNoise = (entry) => {
        if (!entry) return false;
        const tg = String(entry.tag || "").toUpperCase();
        const tt = String(entry.title || "");
        if (/SYLLABUS|STUDY\s*NOTES|\bNOTES\b/i.test(tg + " " + tt)) return true;
        const isKeepMilestone = /ADMIT|RESULT|MERIT|SCORE|ANSWER|EXAM\s*SCHEDULE|EXAM\s*DATE|NEW\s*NOTIFICATION|NEW\s*FORM|NEW\s*UPDATE|ADMISSION|EXTEND/.test(tg);
        if (isKeepMilestone) return false;
        return /DEADLINE\s*ALERT|CLOSING|CLOSES?\s*TODAY|CLOSE\s*TO\s*DATE|CLOSE\s*DATE|LAST\s*DATE\s*ALERT|\b\d+\s*DAYS?\s*LEFT\b|REMINDER|EXPIRED|EXPIRING/.test(tg);
      };

      const getNewsEventGroupKey = (entry) => {
        const tg = String((entry && entry.tag) || "").toUpperCase();
        if (/RESULT|MERIT|SCORE/.test(tg)) return "RESULT";
        if (/ANSWER/.test(tg)) return "ANSWER";
        if (/SYLLABUS/.test(tg)) return "SYLLABUS";
        if (/ADMIT|HALL\s*TICKET/.test(tg)) return "ADMIT";
        if (/EXAM|SCHEDULE|CBT/.test(tg)) return "EXAM";
        if (/EXTEND/.test(tg)) return "EXTEND";
        return "FORM";
      };

      const isPublicMilestoneEntry = (entry) => {
        const g = getNewsEventGroupKey(entry);
        return g === "RESULT" || g === "ANSWER" || g === "SYLLABUS" || g === "ADMIT" || g === "EXAM";
      };

      const pushEntry = (e, isCuratedSeed = false) => {
        if (!e || !e.id) return;
        if (isDeadlineReminderNoise(e)) return;
        // Cascade rule: never display News for a deleted/trashed Recruitment card.
        // Public milestones (Admit Card, Result, Answer Key, Syllabus, Exam Schedule) stay visible in News even if the application form deadline expired ("Skipped").
        if (e.recordId && !activeRecordIds.has(e.recordId)) return;
        if (!includeTrashed && e.recordId && !isPublicMilestoneEntry(e) && isRecordSkippedSuppressed(e.recordId)) return;
        const newsTok = `news:${e.id}`;
        if (typeof globalRemovedKeySet !== "undefined" && (globalRemovedKeySet.has(newsTok) || (e.recordId && globalRemovedKeySet.has(`id:${e.recordId}`)))) return;
        if (!includeTrashed) {
          if (trashedNewsIds.has(e.id) || permanentlyDeletedKeys.includes(newsTok)) return;
        }
        const grp = getNewsEventGroupKey(e);
        const fp = getCoreApplicationFingerprint(e.title || "");
        const recKey = e.recordId ? `${e.recordId}::${grp}` : "";
        const fpKey = fp && fp.length >= 6 ? `${fp}::${grp}` : "";
        const recMatchIdx = recKey && byRecordIdx.has(recKey) ? byRecordIdx.get(recKey) : -1;
        const fpMatchIdx = fpKey && byFpIdx.has(fpKey) ? byFpIdx.get(fpKey) : -1;
        const existingIdx = recMatchIdx >= 0 ? recMatchIdx : fpMatchIdx;

        if (existingIdx >= 0) {
          const prev = combined[existingIdx];
          const newPrio = getNewsMilestonePriority(e);
          const prevPrio = getNewsMilestonePriority(prev);
          const prevIsSeed = String((prev && prev.id) || "").indexOf("news-seed-") === 0;
          const prevRank = getPortalPriorityRank(prev && prev.portal);
          const newRank = getPortalPriorityRank(e && e.portal);
          const shouldReplace =
            newPrio > prevPrio ||
            (newPrio === prevPrio && (newRank < prevRank || (newRank === prevRank && ((isCuratedSeed && !prevIsSeed) || ((Number(e.ts) || 0) > (Number(prev.ts) || 0) && isCuratedSeed === prevIsSeed)))));
          if (!shouldReplace) return;
          combined[existingIdx] = e;
          if (recKey) byRecordIdx.set(recKey, existingIdx);
          if (fpKey) byFpIdx.set(fpKey, existingIdx);
          return;
        }

        const nextIdx = combined.length;
        combined.push(e);
        if (recKey) byRecordIdx.set(recKey, nextIdx);
        if (fpKey) byFpIdx.set(fpKey, nextIdx);
      };

      (appNotifications || []).forEach((n, idx) => {
        if (!n) return;
        const linked = records.find(r => r.id === n.recordId);
        const url = n.url || (linked && linked.detailsUrl) || "";
        pushEntry({
          id: n.id || `notif-news-${idx}`,
          recordId: n.recordId || "",
          tag: String(n.tag || "UPDATE").toUpperCase(),
          title: n.title || (linked && linked.title) || "Recruitment Update",
          summary: Array.isArray(n.lines) ? n.lines.join(" • ") : (n.message || ""),
          portal: url ? inferPortalNameFromUrl(url, n.portal) : (n.portal || "SARKARI NETWORK"),
          url,
          applyUrl: (linked && linked.applyUrl) || "",
          createdAt: resolvePortalNotificationDateLabel(linked, n.createdAt),
          ts: Number(n.timestampMs) || resolvePortalNotificationTimestamp(linked, Date.now() - idx * 60000)
        }, false);
      });

      seedUpdates.forEach(s => pushEntry(s, true));

      records.forEach((r) => {
        const isAdmissionNews = r.category === "ADMISSION" && /(dec26|jan27)/i.test(r.month || "");
        const isScheduleNews = /schedule|time\s*table|exam\s*date|cbt[\s-]*1|cbt[\s-]*2|application\s*status/i.test(`${r.remarks || ""} ${r.title || ""}`) && !/syllabus|notes/i.test(r.title || "");
        const isExtendedNews = /extended/i.test(`${r.remarks || ""} ${r.title || ""}`);
        const basePortal = r.detailsUrl ? inferPortalNameFromUrl(r.detailsUrl, r.portal) : (r.portal || "SARKARI NETWORK");
        const baseUrl = r.detailsUrl || r.applyUrl || "";
        const origDateLabel = resolvePortalNotificationDateLabel(r, r.publishedAtLabel || "");
        const pubParsed = (r.publishedAt && Date.parse(r.publishedAt)) ? new Date(Date.parse(r.publishedAt)) : null;
        const makeTs = (preferredDates) => {
          if (pubParsed && !Number.isNaN(pubParsed.getTime())) return Math.min(pubParsed.getTime(), Date.now());
          for (let i = 0; i < preferredDates.length; i++) {
            const p = parseIndianDate(preferredDates[i]);
            if (p && !Number.isNaN(p.getTime())) return Math.min(p.getTime(), Date.now());
          }
          return Date.parse("2026-10-01T10:00:00+05:30");
        };

        if (r.resultFlag) {
          const rTag = /merit/i.test(`${r.title} ${r.remarks}`) ? "MERIT LIST OUT" : "RESULT DECLARED";
          const rd = r.resultDate && r.resultDate !== "-" ? ` on ${r.resultDate}` : "";
          pushEntry({
            id: `rec-news-res-${r.id}`,
            recordId: r.id,
            tag: rTag,
            title: r.title,
            summary: `Result / Scorecard has been released for ${r.title}${rd}.`,
            portal: basePortal,
            url: baseUrl,
            applyUrl: r.applyUrl || "",
            createdAt: origDateLabel,
            ts: makeTs([r.resultDate, r.exam, r.deadline])
          });
        }
        if (r.admitCardFlag) {
          const ex = r.exam && r.exam !== "-" ? ` (Exam Date: ${r.exam})` : "";
          pushEntry({
            id: `rec-news-adm-${r.id}`,
            recordId: r.id,
            tag: "ADMIT CARD OUT",
            title: r.title,
            summary: `Admit Card / Hall Ticket released for ${r.title}${ex}.`,
            portal: basePortal,
            url: baseUrl,
            applyUrl: r.applyUrl || "",
            createdAt: origDateLabel,
            ts: makeTs([r.exam, r.start, r.deadline])
          });
        }
        if (r.answerKeyFlag) {
          const ex = r.exam && r.exam !== "-" ? ` (Exam Held: ${r.exam})` : "";
          pushEntry({
            id: `rec-news-ans-${r.id}`,
            recordId: r.id,
            tag: "ANSWER KEY OUT",
            title: r.title,
            summary: `Official Answer Key & Response Sheet released for ${r.title}${ex}.`,
            portal: basePortal,
            url: baseUrl,
            applyUrl: r.applyUrl || "",
            createdAt: origDateLabel,
            ts: makeTs([r.exam, r.resultDate, r.deadline])
          });
        }
        if (isExtendedNews) {
          const dl = r.deadline && r.deadline !== "-" ? `New Last Date: ${r.deadline}` : "Deadline extended";
          pushEntry({
            id: `rec-news-ext-${r.id}`,
            recordId: r.id,
            tag: "EXTENDED",
            title: r.title,
            summary: `Application deadline extended for ${r.title} (${dl}).`,
            portal: basePortal,
            url: baseUrl,
            applyUrl: r.applyUrl || "",
            createdAt: origDateLabel,
            ts: makeTs([r.deadline, r.start])
          });
        }
        if (isScheduleNews) {
          const ex = r.exam && r.exam !== "-" ? `Exam Date: ${r.exam}` : (r.remarks || "Schedule updated");
          pushEntry({
            id: `rec-news-sch-${r.id}`,
            recordId: r.id,
            tag: "EXAM DATE",
            title: r.title,
            summary: `Exam / schedule update for ${r.title} (${ex}).`,
            portal: basePortal,
            url: baseUrl,
            applyUrl: r.applyUrl || "",
            createdAt: origDateLabel,
            ts: makeTs([r.exam, r.start, r.deadline])
          });
        }
        if (isAdmissionNews) {
          const dl = r.deadline && r.deadline !== "-" ? `Last Date: ${r.deadline}` : "Check dates on card";
          pushEntry({
            id: `rec-news-new-${r.id}`,
            recordId: r.id,
            tag: "NEW UPDATE",
            title: r.title,
            summary: `New notification & online form open for ${r.title} (${dl}).`,
            portal: basePortal,
            url: baseUrl,
            applyUrl: r.applyUrl || "",
            createdAt: origDateLabel,
            ts: makeTs([r.start, r.deadline])
          });
        }
      });

      return combined.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    }

    function openRecordFromNews(recordId) {
      const targetRec = records.find(r => r.id === recordId);
      if (!targetRec) {
        showToast("Linked recruitment card not found.");
        return;
      }
      jumpToTargetRecord(targetRec);
    }

    function renderNewsFeedView() {
      renderQuickFilterChipsBar();
      const entries = buildNewsFeedEntries();
      const searchVal = ((document.getElementById("global-search") ? document.getElementById("global-search").value : "") || "").trim().toLowerCase();
      const portalVal = (document.getElementById("filter-portal") ? document.getElementById("filter-portal").value : "") || "ALL";
      const filtered = entries.filter(e => {
        if (portalVal !== "ALL" && e.portal !== portalVal) return false;
        if (newsChipFilter === "RESULT" && !/RESULT|MERIT|SCORE/i.test(e.tag)) return false;
        if (newsChipFilter === "ADMIT" && !/ADMIT|HALL\s*TICKET|CALL\s*LETTER/i.test(e.tag)) return false;
        if (newsChipFilter === "EXTENDED" && !/EXTEND/i.test(e.tag)) return false;
        if (newsChipFilter === "ANSWER" && !/ANSWER/i.test(e.tag)) return false;
        if (newsChipFilter === "EXAM" && (!/EXAM|SCHEDULE|DATE\s*SHEET/i.test(e.tag) || /SYLLABUS|NOTES/i.test(e.title))) return false;
        if (searchVal) {
          const hay = `${e.title} ${e.summary} ${e.tag} ${e.portal}`.toLowerCase();
          if (!hay.includes(searchVal)) return false;
        }
        return true;
      });
      const counter = document.getElementById("visible-counter");
      if (counter) counter.textContent = `${filtered.length} UPDATES`;
      const output = document.getElementById("records-output");
      if (!output) return;
      if (filtered.length === 0) {
        output.innerHTML = `<div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center"><p class="text-sm font-bold">No matching news updates</p></div>`;
        return;
      }
      const formatShortNewsTag = (rawTag) => {
        const up = String(rawTag || "UPDATE").toUpperCase().trim();
        if (/MERIT/.test(up)) return "MERIT LIST";
        if (/RESULT/.test(up)) return "RESULT";
        if (/ADMIT/.test(up)) return "ADMIT CARD";
        if (/ANSWER/.test(up)) return "ANSWER KEY";
        if (/SYLLABUS/.test(up)) return "SYLLABUS";
        if (/EXTEND/.test(up)) return "EXTENDED";
        if (/CLOSING|DEADLINE\s*ALERT/.test(up)) return "CLOSING";
        if (/EXAM|SCHEDULE/.test(up)) return "EXAM DATE";
        if (/ADMISSION/.test(up)) return "ADMISSION";
        if (/NEW\s*NOTIFICATION|NEW\s*FORM/.test(up)) return "NEW FORM";
        if (/URGENT/.test(up)) return "URGENT";
        return up.slice(0, 14);
      };

      output.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          ${filtered.map((item) => {
            const linked = records.find(r => r.id === item.recordId) || findMatchingExistingApplication(item.title, records);
            const shortTag = formatShortNewsTag(item.tag);
            const tagCls = /MERIT|RESULT/i.test(item.tag)
              ? "bg-purple-600 text-white"
              : /ANSWER/i.test(item.tag)
              ? "bg-rose-600 text-white"
              : /SYLLABUS/i.test(item.tag)
              ? "bg-indigo-600 text-white"
              : /ADMIT/i.test(item.tag)
              ? "bg-sky-600 text-white"
              : /ADMISSION/i.test(item.tag)
              ? "bg-indigo-600 text-white"
              : /SCHEDULE|EXAM\s*DATE/i.test(item.tag)
              ? "bg-teal-600 text-white"
              : /EXTEND/i.test(item.tag)
              ? "bg-amber-600 text-white"
              : "bg-emerald-600 text-white";
            const portalLink = (item.url || (linked && linked.detailsUrl) || "").trim();
            const officialLink = (item.applyUrl || (linked && linked.applyUrl) || "").trim();
            const notifLink = (item.notificationUrl || (linked && linked.notificationUrl) || "").trim();
            const videoLink = (linked && isValidHttpUrl(linked.videoUrl)) ? linked.videoUrl : "";
            const showDistinctOfficial = isDirectOfficialApplyUrl(officialLink) && officialLink !== portalLink;
            const showDistinctNotif = isValidHttpUrl(notifLink) && notifLink !== portalLink && notifLink !== officialLink;

            let officialBtnLabel = "OFFICIAL LINK";
            if (/ADMIT/i.test(item.tag)) officialBtnLabel = "ADMIT CARD";
            else if (/SCORECARD|SCORE\s*CARD/i.test(`${item.title} ${item.summary}`) && /RESULT|MERIT/i.test(item.tag)) officialBtnLabel = "SCORECARD";
            else if (/MERIT/i.test(item.tag)) officialBtnLabel = "MERIT LIST";
            else if (/RESULT/i.test(item.tag)) officialBtnLabel = "OFFICIAL RESULT";
            else if (/ANSWER/i.test(item.tag)) officialBtnLabel = "ANSWER KEY";
            else if (/SCHEDULE|EXAM\s*DATE/i.test(item.tag)) officialBtnLabel = "EXAM SCHEDULE";
            else if (/NEW|ADMISSION|EXTENDED|ALERT/i.test(item.tag)) officialBtnLabel = "APPLY";

            const rawPortalDateLabel = resolvePortalNotificationDateLabel(linked, item.createdAt);
            const portalDateTimeLabel = String(rawPortalDateLabel || "").replace(/\s*(?:,|•|-|at)?\s*\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?\s*(?:IST|GMT[+\-]\d{1,2}:?\d{0,2})?\s*$/i, "").trim() || rawPortalDateLabel;
            const bottomLinks = [];
            if (portalLink) {
              bottomLinks.push(`<a href="${escapeHtml(portalLink)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${escapeHtml(item.portal)}" class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[9px] font-semibold uppercase bg-sky-50/75 hover:bg-sky-100/85 dark:bg-sky-950/35 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/50 transition whitespace-nowrap"><span>${escapeHtml(item.portal)}</span><span class="text-[8px] opacity-75">↗</span></a>`);
            } else {
              bottomLinks.push(`<span class="px-2 py-0.5 rounded-md text-[9px] font-semibold uppercase bg-sky-50/75 dark:bg-sky-950/35 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/50 whitespace-nowrap">${escapeHtml(item.portal)}</span>`);
            }
            if (showDistinctOfficial) {
              bottomLinks.push(`<a href="${escapeHtml(officialLink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-indigo-50/85 hover:bg-indigo-100/85 dark:bg-indigo-950/45 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200 border border-indigo-200/75 dark:border-indigo-700/60 text-[9px] font-semibold uppercase transition whitespace-nowrap"><span>${escapeHtml(officialBtnLabel)}</span><span class="text-[8px] opacity-75">↗</span></a>`);
            }
            if (showDistinctNotif) {
              bottomLinks.push(`<a href="${escapeHtml(notifLink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-emerald-50/80 hover:bg-emerald-100/85 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/55 text-emerald-700 dark:text-emerald-300 border border-emerald-200/75 dark:border-emerald-800/55 text-[9px] font-semibold uppercase transition whitespace-nowrap"><span>NOTIFICATION</span><span class="text-[8px] opacity-75">↗</span></a>`);
            }
            if (videoLink) {
              bottomLinks.push(`<a href="${escapeHtml(videoLink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-rose-50/60 hover:bg-rose-100/75 dark:bg-rose-950/30 dark:hover:bg-rose-900/45 text-rose-600 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/45 text-[9px] font-semibold uppercase transition whitespace-nowrap"><span>▶ VIDEO</span><span class="text-[8px] opacity-75">↗</span></a>`);
            }

            return `
              <article
                ${linked ? `onclick="openRecordFromNews('${linked.id}')"` : ""}
                class="group rounded-2xl bg-white/95 dark:bg-slate-900/95 glass-surface border border-indigo-200/75 dark:border-indigo-500/25 p-3.5 sm:p-4 shadow-[0_8px_24px_-8px_rgba(99,102,241,0.16)] transition-all ${linked ? "cursor-pointer hover:border-indigo-400/80 hover:-translate-y-0.5" : ""} space-y-2"
              >
                <div class="flex items-center justify-between gap-2 flex-nowrap">
                  <div class="flex items-center gap-1.5 min-w-0">
                    <span class="px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap truncate ${tagCls}">${escapeHtml(shortTag)}</span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0 ml-auto">
                    <span class="text-[10.5px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">🕒 ${escapeHtml(portalDateTimeLabel)}</span>
                    <button
                      type="button"
                      onclick="event.stopPropagation(); moveNewsItemToTrash('${escapeHtml(item.id)}')"
                      data-tip="Move to Trash"
                      aria-label="Move News to Trash"
                      class="w-7 h-7 rounded-lg bg-rose-50/85 hover:bg-rose-100 dark:bg-rose-950/45 dark:hover:bg-rose-900/65 text-rose-600 dark:text-rose-300 border border-rose-200/75 dark:border-rose-800/60 flex items-center justify-center transition shrink-0"
                    >
                      <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14M10 11v6M14 11v6"></path>
                      </svg>
                    </button>
                  </div>
                </div>

                <h3 class="text-[14px] sm:text-[14.5px] font-bold text-slate-900 dark:text-slate-50 ${linked ? "group-hover:text-indigo-600 dark:group-hover:text-indigo-300" : ""} leading-snug tracking-tight transition-colors">${escapeHtml(formatCleanDisplayTitle(item.title, linked))}</h3>

                <div class="px-3 py-2 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-indigo-200/70 dark:border-slate-700/80 space-y-1.5">
                  <p class="text-[11.5px] sm:text-[12px] font-medium text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2">
                    <span class="text-indigo-600 dark:text-indigo-300 shrink-0 mt-0.5">▸</span>
                    <span>${highlightCardSentenceKeywords(item.summary)}</span>
                  </p>
                  ${linked ? `
                    <div class="flex items-end justify-between gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
                      <ul class="space-y-1 min-w-0">
                        ${hasClearedCardField(linked.deadline) ? `<li class="flex items-baseline gap-1.5 text-[10.5px] font-medium leading-relaxed text-slate-700 dark:text-slate-200"><span class="text-indigo-500 dark:text-indigo-300 font-semibold shrink-0">•</span><span><span class="font-semibold text-slate-600 dark:text-slate-300">Closing Date:</span> ${highlightCardSentenceKeywords(linked.deadline)}</span></li>` : ""}
                        ${hasClearedCardField(linked.exam) ? `<li class="flex items-baseline gap-1.5 text-[10.5px] font-medium leading-relaxed text-slate-700 dark:text-slate-200"><span class="text-indigo-500 dark:text-indigo-300 font-semibold shrink-0">•</span><span><span class="font-semibold text-slate-600 dark:text-slate-300">Exam Date:</span> ${highlightCardSentenceKeywords(linked.exam)}</span></li>` : ""}
                        ${hasClearedCardField(linked.resultDate) ? `<li class="flex items-baseline gap-1.5 text-[10.5px] font-medium leading-relaxed text-slate-700 dark:text-slate-200"><span class="text-indigo-500 dark:text-indigo-300 font-semibold shrink-0">•</span><span><span class="font-semibold text-slate-600 dark:text-slate-300">Result Date:</span> ${highlightCardSentenceKeywords(linked.resultDate)}</span></li>` : ""}
                      </ul>
                      <span class="ml-auto shrink-0 text-[10px] font-medium text-slate-600 dark:text-slate-300">Status: <strong class="font-semibold text-slate-800 dark:text-slate-100">${escapeHtml(linked.status)}</strong></span>
                    </div>
                  ` : ""}
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5" onclick="event.stopPropagation()">
                  <div class="flex flex-wrap items-center gap-1.5">${bottomLinks.join("")}</div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;
    }

    function renderRecordCard(rec) {
      const theme = getStatusTheme(rec.status);
      const { detailsUrl, applyUrl, videoUrl, portalLabel, portalUnverified } = getSafeCardLinks(rec);
      const topRightTimer = renderDeadlinePill(rec);
      const expTag = getExperienceTag(rec);

      const quickStatusChoices = [
        { val: "Pending", label: "Pending Application", dot: "bg-amber-500" },
        { val: "Skipped", label: "Skipped Application", dot: "bg-slate-400" },
        { val: "Submitted", label: "Submitted Application", dot: "bg-emerald-500" },
        { val: "Qualified", label: "Qualified Application", dot: "bg-teal-500" }
      ];

      const isCompact = Boolean(userPrefs && userPrefs.compact);
      return `
        <article id="rec-card-${rec.id}" class="soft-glow-card rounded-2xl border ${theme.cardBorder} ${theme.cardBg} ${rec.pinned ? "ring-2 ring-indigo-400/80 dark:ring-indigo-400/70" : ""} glass-surface ${isCompact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"} flex flex-col justify-between transition-all duration-300">
          <div>
            <div class="flex items-center justify-between gap-1.5 mb-2 min-h-[22px]">
              <div class="flex items-center gap-1 min-w-0 flex-1 overflow-hidden">
                ${rec.pinned ? `<span class="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-tight bg-indigo-600 text-white shadow-2xs">PIN</span>` : ""}
                <span class="min-w-0 truncate px-1.5 py-0.5 rounded-md text-[9px] font-medium uppercase tracking-tight bg-white/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border border-slate-200/65 dark:border-slate-700/60">${escapeHtml(rec.selection)}</span>
                <span class="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-tight border ${expTag.cls}">${escapeHtml(expTag.label)}</span>
              </div>
              <div class="flex items-center gap-1 shrink-0 whitespace-nowrap">
                ${topRightTimer}
                <button
                  type="button"
                  onclick="openRecordGoogleCalendar(event, '${rec.id}')"
                  data-tip="Add to Calendar"
                  aria-label="Add ${escapeHtml(rec.title)} to Google Calendar"
                  class="w-6 h-6 rounded-lg border flex items-center justify-center transition bg-white/85 hover:bg-indigo-50 dark:bg-slate-800/85 dark:hover:bg-slate-700 text-slate-500 hover:text-indigo-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
                >
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <path stroke-linecap="round" stroke-linejoin="round" d="M16 2v4M8 2v4M3 10h18"></path>
                  </svg>
                </button>
                <button
                  type="button"
                  onclick="togglePinRecord('${rec.id}')"
                  data-tip="${rec.pinned ? "Unpin" : "Pin Top"}"
                  aria-label="${rec.pinned ? "Unpin" : "Pin"} ${escapeHtml(rec.title)}"
                  class="w-6 h-6 rounded-lg border flex items-center justify-center transition ${
                    rec.pinned
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                      : "bg-white/85 hover:bg-indigo-50 dark:bg-slate-800/85 dark:hover:bg-slate-700 text-slate-400 hover:text-indigo-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700"
                  }"
                >
                  <svg class="w-3 h-3" fill="${rec.pinned ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"></path>
                  </svg>
                </button>
              </div>
            </div>

            <div class="mb-2.5">
              <h3 class="w-full text-[14.5px] font-bold text-slate-900 dark:text-slate-50 leading-snug tracking-tight">
                ${escapeHtml(formatCleanDisplayTitle(rec.title, rec))}
              </h3>
            </div>

            <div class="grid grid-cols-2 gap-1.5 text-[11px] mb-2.5 uppercase">
              <div class="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-800/70">
                <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Deadline</span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-snug block truncate">${escapeHtml(formatDeadlineWithTime(rec))}</span>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-800/70">
                <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Vacancy</span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-snug block truncate">${escapeHtml(rec.vacancy && rec.vacancy !== "-" ? (/\bposts?\b/i.test(rec.vacancy) ? rec.vacancy : `${rec.vacancy} Posts`) : "N/A")}</span>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-800/70">
                <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Exam Date</span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-snug block truncate">${escapeHtml(formatDisplayDateWithoutBrackets(rec.exam || "-"))}</span>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-800/70">
                <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Result Date</span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-snug block truncate">${escapeHtml(formatDisplayDateWithoutBrackets(rec.resultDate || "-"))}</span>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-800/70">
                <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Fees</span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-snug block truncate">${escapeHtml(rec.fees || "-")}</span>
              </div>
              <div class="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-indigo-100/60 dark:border-slate-800/70">
                <span class="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 block mb-0.5">Eligibility</span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-snug block truncate" title="${escapeHtml(getEligibilityLabel(rec))}">${escapeHtml(getEligibilityLabel(rec))}</span>
              </div>
            </div>

            ${getUnifiedUpdateMessageBox(rec)}
          </div>

          <div class="pt-2.5 border-t border-indigo-100/50 dark:border-slate-800/60">
            <div class="flex items-center gap-1.5">
              <div class="flex items-center gap-1.5 flex-1 min-w-0">
                <a href="${escapeHtml(videoUrl)}" onclick="handleCardSmartLinkOpen(event, '${rec.id}', 'video')" target="_blank" rel="noopener noreferrer" class="shrink-0 py-1.5 px-2.5 rounded-xl bg-rose-50/55 hover:bg-rose-100/65 dark:bg-rose-950/30 dark:hover:bg-rose-900/45 text-rose-600 dark:text-rose-300 border border-rose-200/55 dark:border-rose-800/45 text-[10.5px] font-semibold uppercase tracking-wide flex items-center justify-center gap-1 transition-all whitespace-nowrap">
                  <span class="text-rose-400 text-[9px]">▶</span>
                  <span>VIDEO</span>
                </a>
                ${portalUnverified
                  ? `<button type="button" onclick="handleCardSmartLinkOpen(event, '${rec.id}', 'portal')" class="flex-1 min-w-0 py-1.5 px-2 rounded-xl bg-slate-100/80 hover:bg-amber-50 dark:bg-slate-800/80 dark:hover:bg-amber-950/40 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700/70 text-[10.5px] font-semibold uppercase tracking-wide flex items-center justify-center gap-1 transition-all">
                      <span class="truncate">UNVERIFIED</span>
                      <span class="opacity-70 shrink-0">↻</span>
                    </button>`
                  : `<a href="${escapeHtml(detailsUrl)}" onclick="handleCardSmartLinkOpen(event, '${rec.id}', 'portal')" target="_blank" rel="noopener noreferrer" class="flex-1 min-w-0 py-1.5 px-2 rounded-xl bg-sky-50/60 hover:bg-sky-100/70 dark:bg-sky-950/35 dark:hover:bg-sky-900/50 text-sky-600 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/50 text-[10.5px] font-semibold uppercase tracking-wide flex items-center justify-center gap-1 transition-all">
                      ${rec.linkVerified === true ? `<span class="text-emerald-500 text-[10px] shrink-0">✓</span>` : ""}
                      <span class="uppercase whitespace-nowrap">${escapeHtml(portalLabel)}</span>
                      <span class="opacity-70 shrink-0">↗</span>
                    </a>`
                }
                <a href="${escapeHtml(applyUrl)}" onclick="handleCardSmartLinkOpen(event, '${rec.id}', 'apply')" target="_blank" rel="noopener noreferrer" class="shrink-0 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-indigo-50/90 via-violet-50/85 to-purple-50/80 hover:from-indigo-100/90 hover:via-violet-100/85 hover:to-purple-100/80 dark:from-indigo-950/55 dark:via-violet-950/50 dark:to-purple-950/45 dark:hover:from-indigo-900/65 dark:hover:to-violet-900/60 text-indigo-700 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-700/65 text-[10.5px] font-bold uppercase tracking-wide flex items-center justify-center gap-1 transition-all whitespace-nowrap shadow-[0_3px_12px_-3px_rgba(99,102,241,0.22)] hover:shadow-[0_5px_16px_-3px_rgba(99,102,241,0.32)]">
                  <span>APPLY</span>
                  <span class="text-indigo-400 dark:text-indigo-300 shrink-0">↗</span>
                </a>
              </div>

              <div class="relative shrink-0" onclick="event.stopPropagation()">
                <button
                  type="button"
                  onclick="toggleCardQuickMenu(event, '${rec.id}')"
                  data-tip="Options"
                  aria-label="Quick actions for ${escapeHtml(rec.title)}"
                  class="card-quick-menu-btn w-7 h-7 rounded-xl bg-white/80 hover:bg-indigo-50/70 dark:bg-slate-800/80 dark:hover:bg-slate-700 border border-indigo-100/80 dark:border-slate-700 text-slate-400 hover:text-indigo-500 dark:text-slate-300 flex items-center justify-center transition shadow-2xs"
                >
                  <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <circle cx="10" cy="4" r="1.5"></circle>
                    <circle cx="10" cy="10" r="1.5"></circle>
                    <circle cx="10" cy="16" r="1.5"></circle>
                  </svg>
                </button>

                <div
                  id="card-quick-menu-${rec.id}"
                  onclick="event.stopPropagation()"
                  class="card-quick-menu hidden absolute right-0 bottom-9 z-40 w-44 rounded-2xl bg-white/[0.98] dark:bg-slate-900/[0.98] backdrop-blur-xl border border-indigo-200 dark:border-slate-700 shadow-[0_14px_34px_-8px_rgba(99,102,241,0.28)] p-1.5 space-y-0.5"
                >
                  <div class="px-2 py-1 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800">
                    <span class="text-[9.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</span>
                    <button
                      type="button"
                      onclick="closeAllCardQuickMenus(event)"
                      data-tip="Close"
                      aria-label="Close"
                      class="w-5 h-5 rounded-full bg-slate-100 hover:bg-rose-100 dark:bg-slate-800 dark:hover:bg-rose-950/60 text-slate-500 hover:text-rose-600 dark:text-slate-300 flex items-center justify-center text-[10px] font-bold transition shrink-0"
                    >✕</button>
                  </div>
                  ${quickStatusChoices.map(opt => {
                    const active = rec.status === opt.val;
                    return `
                      <button
                        type="button"
                        onclick="changeRecordStatus('${rec.id}', '${opt.val}'); closeAllCardQuickMenus(event);"
                        class="w-full px-2 py-1.5 rounded-lg text-left text-[10.5px] font-semibold flex items-center justify-between transition ${
                          active
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                            : "text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800"
                        }"
                      >
                        <span class="flex items-center gap-1.5 min-w-0">
                          <span class="w-1.5 h-1.5 rounded-full ${opt.dot} shrink-0"></span>
                          <span class="truncate">${opt.label}</span>
                        </span>
                        ${active ? `<span class="shrink-0 font-bold">✓</span>` : ""}
                      </button>
                    `;
                  }).join("")}
                  <div class="pt-1.5 mt-1 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onclick="closeAllCardQuickMenus(event); openEditModal('${rec.id}');"
                      class="px-2 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/70 border border-indigo-200/80 dark:border-indigo-800/60 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center justify-center gap-1 transition shadow-2xs"
                    >
                      <svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onclick="closeAllCardQuickMenus(event); moveRecordToTrash('${rec.id}');"
                      class="px-2 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 border border-rose-200/80 dark:border-rose-800/60 text-[10px] font-bold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-1 transition shadow-2xs"
                    >
                      <svg class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4h8v2m-1 0v14H9V6"/></svg>
                      <span>Trash</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    }

    let isInitialNotifSyncPending = false;
    function finishInitialNotifSync() {
      if (!isInitialNotifSyncPending) return;
      isInitialNotifSyncPending = false;
      updateKpiCounts();
    }

    function updateKpiCounts() {
      const total = records.length;
      const pending = records.filter(r => r.status === "Pending").length;
      const submitted = records.filter(r => isSubmittedLike(r.status)).length;
      const skipped = records.filter(r => r.status === "Skipped").length;
      const newsCount = buildNewsFeedEntries().length;

      const kpiTotalEl = document.getElementById("kpi-total");
      if (kpiTotalEl) kpiTotalEl.textContent = total;
      const kpiPendingEl = document.getElementById("kpi-pending");
      if (kpiPendingEl) kpiPendingEl.textContent = pending;
      const kpiSubmittedEl = document.getElementById("kpi-submitted");
      if (kpiSubmittedEl) kpiSubmittedEl.textContent = submitted;
      const skippedEl = document.getElementById("kpi-skipped");
      if (skippedEl) skippedEl.textContent = skipped;
      const kpiResultsEl = document.getElementById("kpi-results");
      if (kpiResultsEl) kpiResultsEl.textContent = newsCount;

      syncDeadlineNotifications();
      const unreadCount = getUnreadNotificationsCount();
      const starredCount = appNotifications.filter(n => Boolean(n && n.starred && !isRecordSkippedSuppressed(n.recordId))).length;

      const badgeEl = document.getElementById("reminder-badge");
      if (badgeEl) {
        badgeEl.textContent = unreadCount;
        badgeEl.classList.toggle("hidden", unreadCount === 0 || isInitialNotifSyncPending);
      }
      const archCountEl = document.getElementById("notif-archive-count");
      if (archCountEl) {
        archCountEl.textContent = archivedNotifications.length;
        archCountEl.classList.toggle("hidden", archivedNotifications.length === 0);
      }
      const readBadgeEl = document.getElementById("notif-read-count-badge");
      if (readBadgeEl) {
        readBadgeEl.textContent = unreadCount;
        readBadgeEl.classList.toggle("hidden", unreadCount === 0);
      }
      const starredBadgeEl = document.getElementById("notif-starred-count-badge");
      if (starredBadgeEl) {
        starredBadgeEl.textContent = starredCount;
        starredBadgeEl.classList.toggle("hidden", starredCount === 0);
      }
    }

    function renderApp() {
      try {
        updateKpiCounts();
        updateFilterActiveIndicators();
        renderQuickFilterChipsBar();
        const sectionTitleEl = document.getElementById("section-title");
        if (sectionTitleEl) {
          sectionTitleEl.textContent = getDynamicSectionHeading(currentTab);
        }

        if (currentTab === "results") {
          renderNewsFeedView();
          return;
        }

        const filtered = getFilteredRecords();
        const counter = document.getElementById("visible-counter");
        if (counter) counter.textContent = `${filtered.length} ITEMS`;

        const output = document.getElementById("records-output");
        if (!output) return;

        if (filtered.length === 0) {
          output.innerHTML = `
            <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center shadow-2xs">
              <p class="font-display text-sm font-bold text-slate-800 dark:text-slate-100">No matching applications found</p>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Try clearing one or more active filters or switching tabs.</p>
              <button type="button" onclick="resetAllFilters()" class="mt-4 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition">Reset All Filters</button>
            </div>
          `;
          return;
        }

        output.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">${filtered.map(renderRecordCard).join("")}</div>`;
        if (activeQuickMenuRecordId) {
          const openMenu = document.getElementById(`card-quick-menu-${activeQuickMenuRecordId}`);
          if (openMenu) {
            openMenu.classList.remove("hidden");
            const parentCard = openMenu.closest("article");
            if (parentCard) parentCard.classList.add("quick-menu-open");
          } else {
            activeQuickMenuRecordId = null;
          }
        }
      } catch (err) {
        console.error("Render safe recovery:", err);
      }
    }

    function changeRecordStatus(id, newStatus) {
      const idx = records.findIndex(r => r.id === id);
      if (idx === -1) return;
      records[idx].status = newStatus;
      records[idx].statusUpdatedAt = Date.now();
      if (newStatus === "Skipped" || newStatus === "Not Qualified") {
        records[idx].pinned = false;
      }
      records[idx].userEdited = true;
      dirtyRecordIds.add(id);
      persistData();
      logActivity(`Status → ${newStatus}`, normalizeRecruitmentTitle(records[idx].title).slice(0, 48));
      recordTimeVersionSnapshot(`Status → ${newStatus}: ${normalizeRecruitmentTitle(records[idx].title).slice(0, 24)}`);
      syncDeadlineNotifications();
      renderApp();
      const drawer = document.getElementById("reminders-drawer");
      if (drawer && !drawer.classList.contains("hidden")) renderNotificationsDrawerList();
      showToast(`Status updated to ${newStatus.toUpperCase()}`);
    }

    function getRealtimeStateFingerprint() {
      const todayKey = getLiveTodayDate().getTime();
      const nowHour = new Date().getHours();
      const statusSignature = records.map(r => `${r.id}:${r.status}:${r.deadline}:${r.deadlineTime}`).join("|");
      return `${todayKey}::${nowHour}::${statusSignature}`;
    }

    function startSilentRealtimeSync() {
      if (silentSyncTimerId) clearInterval(silentSyncTimerId);
      let lastFingerprint = getRealtimeStateFingerprint();

      silentSyncTimerId = setInterval(() => {
        if (document.hidden) return;
        if (document.querySelector(".card-quick-menu:not(.hidden)")) return;

        const expiredChanged = autoExpireClosedPendingRecords();
        const currentFingerprint = getRealtimeStateFingerprint();
        if (expiredChanged || currentFingerprint !== lastFingerprint) {
          lastFingerprint = currentFingerprint;
          renderMonthPills();
          renderApp();
        }
      }, 15000);

      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
          const expiredChanged = autoExpireClosedPendingRecords();
          const currentFingerprint = getRealtimeStateFingerprint();
          if (expiredChanged || currentFingerprint !== lastFingerprint) {
            lastFingerprint = currentFingerprint;
            renderMonthPills();
            renderApp();
          }
        }
      });
    }

    function getNotificationPriority(n) {
      const tag = String((n && n.tag) || "").toUpperCase();
      const msg = String((n && n.message) || (Array.isArray(n && n.lines) ? n.lines.join(" ") : "")).toLowerCase();
      if (/RESULT\s*DECLARED|ADMIT\s*CARD/.test(tag) || /\b(closing\s*today|1\s*day\s*left|0\s*days?\s*left)\b/.test(msg)) {
        return "URGENT";
      }
      if (/DEADLINE\s*EXTENDED|ANSWER\s*KEY|CLOSING/.test(tag) || /\b([2-7]\s*days?\s*left|closing\s*tomorrow|closing\s*soon)\b/.test(msg)) {
        return "HIGH";
      }
      return "NORMAL";
    }

    function setNotificationPriorityFilter(prio) {
      notifPriorityFilter = prio || "ALL";
      renderNotificationsDrawerList();
    }

    function updateNotifDevicePermBadge() {
      const b = document.getElementById("notif-device-perm-badge");
      if (!b) return;
      if (typeof Notification === "undefined") {
        b.textContent = "Alerts: Unsupported";
        return;
      }
      if (Notification.permission === "granted") {
        b.textContent = "Alerts: Allowed ✓";
        b.className = "text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0";
      } else if (Notification.permission === "denied") {
        b.textContent = "Alerts: Blocked";
        b.className = "text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 shrink-0";
      } else {
        b.textContent = "Alerts: Off";
        b.className = "text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0";
      }
    }

    function renderNotificationsDrawerList() {
      const listEl = document.getElementById("reminders-list");
      if (!listEl) return;

      updateKpiCounts();
      updateNotifDevicePermBadge();
      ["ALL", "URGENT", "HIGH"].forEach(pk => {
        const pBtn = document.getElementById(`notif-prio-${pk.toLowerCase()}`);
        if (!pBtn) return;
        const active = notifPriorityFilter === pk;
        pBtn.className = active
          ? "px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white border border-indigo-600 transition whitespace-nowrap"
          : "px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition whitespace-nowrap";
      });
      const isArchiveMode = drawerViewMode === "archive";
      const isUnreadMode = drawerViewMode === "unread";
      const isStarredMode = drawerViewMode === "starred";

      const drawerTitleEl = document.getElementById("notifications-drawer-title");
      if (drawerTitleEl) {
        if (isArchiveMode) {
          drawerTitleEl.textContent = "ARCHIVED MESSAGES";
          drawerTitleEl.className = "text-xs sm:text-sm font-extrabold uppercase tracking-wide text-indigo-700 dark:text-indigo-300 leading-none truncate";
        } else if (isUnreadMode) {
          drawerTitleEl.textContent = "UNREAD MESSAGES";
          drawerTitleEl.className = "text-xs sm:text-sm font-extrabold uppercase tracking-wide text-emerald-700 dark:text-emerald-300 leading-none truncate";
        } else if (isStarredMode) {
          drawerTitleEl.textContent = "STARRED MESSAGES";
          drawerTitleEl.className = "text-xs sm:text-sm font-extrabold uppercase tracking-wide text-amber-700 dark:text-amber-300 leading-none truncate";
        } else {
          drawerTitleEl.textContent = "NOTIFICATIONS";
          drawerTitleEl.className = "text-xs sm:text-sm font-extrabold uppercase tracking-wide text-slate-800 dark:text-white leading-none truncate";
        }
      }

      const viewToggleBtn = document.getElementById("notif-view-toggle-btn");
      if (viewToggleBtn) {
        viewToggleBtn.setAttribute("data-tip", isArchiveMode ? "Notifications" : "Archived");
        viewToggleBtn.className = isArchiveMode
          ? "relative w-7 h-7 rounded-lg bg-indigo-600 text-white border border-indigo-600 flex items-center justify-center transition shrink-0 shadow-2xs ring-2 ring-indigo-300/60 dark:ring-indigo-700/60"
          : "relative w-7 h-7 rounded-lg bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center transition shrink-0";
      }

      const unreadToggleBtn = document.getElementById("notif-mark-read-btn");
      if (unreadToggleBtn) {
        unreadToggleBtn.setAttribute("data-tip", isUnreadMode ? "Notifications" : "Unread");
        unreadToggleBtn.className = isUnreadMode
          ? "relative w-7 h-7 rounded-lg bg-emerald-600 text-white border border-emerald-600 flex items-center justify-center transition shrink-0 shadow-2xs ring-2 ring-emerald-300/60 dark:ring-emerald-700/60"
          : "relative w-7 h-7 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center transition shrink-0";
      }

      const starredToggleBtn = document.getElementById("notif-unstar-all-btn");
      if (starredToggleBtn) {
        starredToggleBtn.setAttribute("data-tip", isStarredMode ? "Notifications" : "Starred");
        starredToggleBtn.className = isStarredMode
          ? "relative w-7 h-7 rounded-lg bg-amber-500 text-slate-950 border border-amber-500 flex items-center justify-center transition shrink-0 shadow-2xs ring-2 ring-amber-300/60 dark:ring-amber-700/60"
          : "relative w-7 h-7 rounded-lg bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/70 dark:hover:bg-amber-900/80 text-amber-700 dark:text-amber-300 border border-amber-300/80 dark:border-amber-800/60 flex items-center justify-center transition shrink-0";
      }

      const activeNotifs = appNotifications.filter(n => n && !isRecordSkippedSuppressed(n.recordId) && !/SYLLABUS|STUDY\s*NOTES|\bNOTES\b/i.test(`${n.tag || ""} ${n.title || ""}`));
      let sourceList = activeNotifs;
      if (isArchiveMode) {
        sourceList = archivedNotifications;
      } else if (isUnreadMode) {
        sourceList = activeNotifs.filter(n => !n.read);
      } else if (isStarredMode) {
        sourceList = activeNotifs.filter(n => Boolean(n.starred));
      }
      if (!isArchiveMode && notifPriorityFilter !== "ALL") {
        sourceList = sourceList.filter(n => getNotificationPriority(n) === notifPriorityFilter);
      }

      if (sourceList.length === 0) {
        if (isArchiveMode) {
          listEl.innerHTML = `
            <div class="p-6 text-center rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <p class="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300">NO ARCHIVED MESSAGES</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Archived messages stay safely stored here so you can review past updates anytime.</p>
            </div>
          `;
        } else if (isUnreadMode) {
          listEl.innerHTML = `
            <div class="p-6 text-center rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <p class="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300">NO UNREAD MESSAGES</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">All active notifications have been read or archived.</p>
            </div>
          `;
        } else if (isStarredMode) {
          listEl.innerHTML = `
            <div class="p-6 text-center rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <p class="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300">NO STARRED MESSAGES</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Tap the star icon on any active notification to save it here.</p>
            </div>
          `;
        } else {
          listEl.innerHTML = `
            <div class="p-6 text-center rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
              <p class="text-xs font-extrabold uppercase text-slate-600 dark:text-slate-300">NO ACTIVE NOTIFICATIONS</p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Deadline reminders and new updates for your tracked applications will appear here.</p>
            </div>
          `;
        }
        return;
      }

      const sortedNotifs = [...sourceList].sort((a, b) => {
        const tsA = Number((a && (a.timestampMs || a.updatedTs)) || 0);
        const tsB = Number((b && (b.timestampMs || b.updatedTs)) || 0);
        return tsB - tsA;
      });

      const openBookIconSvg = (isRead) => `
        <svg class="w-3.5 h-3.5" fill="${isRead ? "currentColor" : "none"}" fill-opacity="${isRead ? "0.18" : "0"}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
        </svg>
      `;

      const archiveBoxIconSvg = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 8v13H3V8M1 3h22v5H1V3zm9 9h4"></path>
        </svg>
      `;

      const restoreIconSvg = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.1" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 3v5h5"></path>
        </svg>
      `;

      const trashDeleteIconSvg = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14M10 11v6M14 11v6"></path>
        </svg>
      `;

      listEl.innerHTML = sortedNotifs.map(n => {
        const isUnread = !n.read;
        const isStarred = Boolean(n.starred);
        const isUpdate = n.type === "portal_update";
        const cardStyle = isStarred && isStarredMode
          ? "bg-amber-50/95 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600 shadow-xs"
          : (isUnread
              ? (isUpdate
                  ? "bg-indigo-50/90 dark:bg-indigo-950/45 border-indigo-300 dark:border-indigo-700 shadow-xs"
                  : "bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 shadow-xs")
              : "bg-slate-50/75 dark:bg-slate-800/45 border-slate-200/80 dark:border-slate-800 opacity-85");

        let tagStyle = isUpdate ? "bg-indigo-600 text-white" : "bg-sky-600 text-white";
        const tagUp = String(n.tag || "").toUpperCase();
        const linkedForColor = n.recordId ? records.find(r => r.id === n.recordId) : null;
        const notifDaysLeft = linkedForColor ? getDaysRemaining(linkedForColor.deadline) : null;
        if (!isUpdate) {
          if (/CLOSES?\s*TODAY|0\s*DAY/i.test(tagUp) || notifDaysLeft === 0) {
            tagStyle = "bg-rose-600 text-white";
          } else if (/^1\s*DAY\s*LEFT/i.test(tagUp) || notifDaysLeft === 1) {
            tagStyle = "bg-amber-500 text-slate-950";
          } else if (/^2\s*DAYS?\s*LEFT/i.test(tagUp) || notifDaysLeft === 2) {
            tagStyle = "bg-purple-600 text-white";
          } else if (/^3\s*DAYS?\s*LEFT/i.test(tagUp) || notifDaysLeft === 3) {
            tagStyle = "bg-teal-600 text-white";
          } else {
            tagStyle = "bg-sky-600 text-white";
          }
        } else if (tagUp === "DEADLINE EXTENDED") tagStyle = "bg-amber-500 text-slate-950";
        else if (tagUp === "ADMIT CARD OUT") tagStyle = "bg-sky-600 text-white";
        else if (tagUp === "ANSWER KEY OUT") tagStyle = "bg-rose-600 text-white";
        else if (tagUp === "RESULT DECLARED") tagStyle = "bg-purple-600 text-white";

        const rawLines = Array.isArray(n.lines) && n.lines.length > 0
          ? n.lines
          : String(n.message || "").split("\n");

        const cleanedLines = rawLines
          .map(line => line
            .replace(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z]{2,})+(?:\/\S*)?/gi, "")
            .replace(/\s*•\s*(?:MADE EASY|TESTBOOK|ADDA247|BANKERSADDA|SARKARI NETWORK|SARKARI RESULT)\b/gi, "")
            .replace(/\b(?:via|on|from)\s+(?:made\s*easy|testbook|adda247|bankersadda|sarkari\s*network|sarkari\s*result)\b/gi, "")
            .replace(/\b(?:advt|advertisement|cen|post\s*code|notification\s*no\.?)\s*(?:no\.?|number)?\s*[:#-]?\s*[a-z0-9/().-]+/gi, "")
            .replace(/\(\s*(?:advt|cen|post\s*code)[^)]*\)/gi, "")
            .replace(/\s+with\s+closing\s+date\s+(?:-|–|—|n\/?a|tba|soon)\s*(?=[.,;]|$)/gi, "")
            .replace(/\s*[—-]\s*$/g, "")
            .trim()
          )
          .filter(l => Boolean(l) && !/:\s*(?:-|–|—|n\/?a|tba|soon|unknown|none|not\s*disclosed)\s*$/i.test(l));

        const primaryLines = cleanedLines.filter(l => /^latest\s*change\s*:/i.test(l));
        const dateOnlyLines = cleanedLines.filter(l => !/^latest\s*change\s*:/i.test(l) && /\bdate\b\s*:/i.test(l));
        const extraLegacyLines = cleanedLines.filter(l => !/^latest\s*change\s*:/i.test(l) && !/\bdate\b\s*:/i.test(l));

        const primaryMsgText = [
          ...primaryLines.map(l => l.replace(/^latest\s*change\s*:\s*/i, "").trim()),
          ...extraLegacyLines
        ].filter(Boolean).join(" • ");

        const highlightWordsAndDates = (rawStr) => {
          const formattedStr = formatDisplayDateWithoutBrackets(rawStr || "");
          const safe = escapeHtml(formattedStr);
          const unifiedHighlightClass = "px-1.5 py-0.5 mx-0.5 rounded bg-amber-100/75 dark:bg-amber-400/15 text-amber-900 dark:text-amber-200 font-semibold";
          return safe.replace(
            /\b(\d+\s*(?:day|days|hr|hrs|hour|hours)\s*left|closes?\s+today|closing\s+today|closing\s+tomorrow|\d{2}\/\d{2}\/\d{4}(?:\s+(?:at|•|-|—)\s+\d{1,2}:\d{2}\s*(?:AM|PM))?|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|today|yesterday|closing\s+soon|closing|extended|declared|released|available|announced|updated)\b/gi,
            (match) => {
              const inlineStyle = getCountdownLightHighlightStyle(match);
              if (inlineStyle) {
                return `<mark class="px-1.5 py-0.5 mx-0.5 rounded font-bold" style="${inlineStyle}">${match}</mark>`;
              }
              return `<mark class="${unifiedHighlightClass}">${match}</mark>`;
            }
          );
        };

        const dateBulletItems = dateOnlyLines
          .map(cleanLine => {
            const colonIdx = cleanLine.indexOf(":");
            const keyPart = cleanLine.slice(0, colonIdx).trim();
            const valPart = cleanLine.slice(colonIdx + 1).trim();
            return `
              <li class="flex items-baseline gap-1.5 text-[11px] font-medium leading-relaxed text-slate-700 dark:text-slate-200">
                <span class="text-indigo-500 dark:text-indigo-300 font-semibold shrink-0">•</span>
                <span>
                  <span class="font-semibold text-slate-600 dark:text-slate-300">${escapeHtml(keyPart)}:</span>
                  ${highlightWordsAndDates(valPart)}
                </span>
              </li>
            `;
          })
          .join("");

        const structuredLinesHtml = `
          <div class="px-3 py-2.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/70 border border-indigo-200/75 dark:border-slate-700/80 space-y-1.5">
            ${primaryMsgText ? `
              <div class="text-[11.5px] font-medium leading-relaxed text-slate-700 dark:text-slate-200 flex items-start gap-2">
                <span class="text-indigo-600 dark:text-indigo-300 font-semibold shrink-0 mt-0.5">▸</span>
                <span>${highlightWordsAndDates(primaryMsgText)}</span>
              </div>
            ` : ""}
            ${dateBulletItems ? `
              <ul class="space-y-1 ${primaryMsgText ? "pt-1 border-t border-slate-200/70 dark:border-slate-700/70" : ""}">
                ${dateBulletItems}
              </ul>
            ` : ""}
          </div>
        `;

        const linkedRec = records.find(r => r.id === n.recordId);
        const portalName = (n.portal || (linkedRec && linkedRec.portal) || "SARKARI NETWORK").toUpperCase();
        const prioTier = getNotificationPriority(n);
        const prioBadgeHtml = prioTier === "URGENT"
          ? `<span class="text-[8.5px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-rose-600 text-white shrink-0">URGENT</span>`
          : (prioTier === "HIGH"
              ? `<span class="text-[8.5px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 shrink-0">HIGH</span>`
              : "");

        return `
          <div
            id="notif-item-${n.id}"
            onclick="openNotificationApplication('${n.id}')"
            class="h-auto p-3 rounded-2xl border ${cardStyle} cursor-pointer transition-all duration-200 hover:scale-[1.01] select-none relative"
          >
            <div class="flex items-center justify-between gap-1.5 mb-1.5">
              <div class="flex items-center gap-1.5 min-w-0">
                ${isUnread ? `<span class="w-2 h-2 rounded-full bg-rose-500 shrink-0 animate-pulse"></span>` : `<span class="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600 shrink-0"></span>`}
                <span class="text-[9.5px] font-extrabold uppercase px-2 py-0.5 rounded-md ${tagStyle} truncate">${escapeHtml(n.tag)}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${!isArchiveMode ? `
                  <button
                    type="button"
                    onclick="event.stopPropagation(); toggleNotificationStar('${n.id}');"
                    data-tip="${isStarred ? "Unstar" : "Star"}"
                    aria-label="${isStarred ? "Unstar" : "Star"}"
                    class="w-5 h-5 rounded-md border flex items-center justify-center text-[11px] transition ${
                      isStarred
                        ? "bg-amber-400 text-slate-950 border-amber-500 font-extrabold shadow-2xs"
                        : "bg-white/90 hover:bg-amber-50 dark:bg-slate-800 text-slate-400 hover:text-amber-500 border-slate-200/80 dark:border-slate-700"
                    }"
                  >
                    ${isStarred ? "★" : "☆"}
                  </button>
                  <button
                    type="button"
                    onclick="event.stopPropagation(); toggleNotificationReadStatus('${n.id}', true);"
                    aria-label="${isUnread ? "Mark Read" : "Mark Unread"}"
                    data-tip="${isUnread ? "Mark Read" : "Mark Unread"}"
                    class="w-5 h-5 rounded-md border flex items-center justify-center transition ${
                      !isUnread
                        ? "bg-emerald-100/90 hover:bg-amber-50 dark:bg-emerald-950/70 dark:hover:bg-amber-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300/80 dark:border-emerald-700/70"
                        : "bg-white/90 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/60 text-slate-600 hover:text-emerald-700 dark:text-slate-300 dark:hover:text-emerald-300 border-slate-200/80 dark:border-slate-700"
                    }"
                  >
                    ${openBookIconSvg(!isUnread)}
                  </button>
                  ${!isStarred
                    ? `<button type="button" onclick="event.stopPropagation(); archiveNotificationItem('${n.id}');" aria-label="Archive" data-tip="Archive" class="w-5 h-5 rounded-md bg-slate-100 hover:bg-indigo-50 dark:bg-slate-800 dark:hover:bg-indigo-950/60 text-slate-600 hover:text-indigo-700 dark:text-slate-300 dark:hover:text-indigo-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center transition">${archiveBoxIconSvg}</button>`
                    : ""}
                ` : `
                  <button type="button" onclick="event.stopPropagation(); restoreNotificationFromArchive('${n.id}');" aria-label="Restore" data-tip="Restore" class="w-5 h-5 rounded-md bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/70 dark:hover:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-center transition">${restoreIconSvg}</button>
                  <button type="button" onclick="event.stopPropagation(); deleteNotificationFromArchive('${n.id}');" aria-label="Delete" data-tip="Delete" class="w-5 h-5 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/70 text-rose-600 hover:text-rose-700 dark:text-rose-300 dark:hover:text-rose-200 border border-rose-200/80 dark:border-rose-800/60 flex items-center justify-center transition">${trashDeleteIconSvg}</button>
                `}
              </div>
            </div>
            <div class="text-[13px] font-bold text-slate-900 dark:text-white leading-snug mb-1.5 tracking-tight">${escapeHtml(formatCleanDisplayTitle(n.title, linkedForColor))}</div>
            <div class="space-y-1.5 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
              ${structuredLinesHtml}
              <div class="flex items-center justify-between gap-2 pt-0.5 text-[9.5px] font-semibold uppercase tracking-wide">
                <span class="text-indigo-600 dark:text-indigo-300 truncate">${escapeHtml(portalName)}</span>
                <span class="font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                  ${escapeHtml(formatNotificationTopCornerStamp(n))}
                </span>
              </div>
            </div>
          </div>
        `;
      }).join("");
    }

    function openRemindersDrawer() {
      closeLogoPortalPopup();
      closeLayoutDropdown();
      closeAllCardQuickMenus();
      isInitialNotifSyncPending = false;
      syncDeadlineNotifications();
      updateKpiCounts();
      renderNotificationsDrawerList();
      document.getElementById("reminders-drawer").classList.remove("hidden");
      syncBackgroundScrollLock();
    }

    function closeRemindersDrawer() {
      if (drawerViewMode !== "all") {
        drawerViewMode = "all";
        renderNotificationsDrawerList();
        return;
      }
      document.getElementById("reminders-drawer").classList.add("hidden");
      syncBackgroundScrollLock();
    }

    function syncHubNotifToggleUi() {
      const btn = document.getElementById("hub-notif-toggle-btn");
      if (!btn) return;
      const isOn = userPrefs.notificationsEnabled !== false;
      btn.textContent = isOn ? "ON" : "OFF";
      btn.className = isOn
        ? "px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wide border transition bg-emerald-600 text-white border-emerald-600"
        : "px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wide border transition bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600";
    }

    function toggleDeviceNotifications() {
      const next = userPrefs.notificationsEnabled === false;
      userPrefs.notificationsEnabled = next;
      try { localStorage.setItem("rd_notif_enabled", next ? "1" : "0"); } catch (_err) {}
      syncHubNotifToggleUi();
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
      if (next) {
        if (typeof Notification !== "undefined" && Notification.permission === "default") {
          Notification.requestPermission().then(perm => {
            updateNotifDevicePermBadge();
            if (perm === "granted") {
              showSystemNotification("RECRUITMENT DIARY", "Notifications turned ON!", "./");
            }
          });
        }
        showToast("Notifications turned ON");
      } else {
        showToast("Notifications turned OFF");
      }
      logActivity("Notifications", next ? "ON" : "OFF");
    }

    function showSystemNotification(title, body, targetUrl = "./") {
      if (userPrefs && userPrefs.notificationsEnabled === false) return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const opts = {
        body: String(body || "New update available."),
        icon: "./icon-192.png",
        badge: "./icon-192.png",
        data: { url: targetUrl || "./" }
      };
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready
          .then(reg => reg.showNotification(String(title || "Recruitment Diary"), opts))
          .catch(() => {
            try { new Notification(String(title || "Recruitment Diary"), opts); } catch (_err) {}
          });
      } else {
        try { new Notification(String(title || "Recruitment Diary"), opts); } catch (_err) {}
      }
    }

    function enableBrowserNotifications() {
      if (!("Notification" in window)) {
        showToast("Browser notifications not supported here.");
        return;
      }
      Notification.requestPermission().then(perm => {
        updateNotifDevicePermBadge();
        if (perm === "granted") {
          showSystemNotification(
            "RECRUITMENT DIARY",
            "Device alerts activated! You'll receive system notifications here.",
            "./"
          );
          logActivity("Device Alerts", "Enabled");
          showToast("Device alerts enabled!");
        } else {
          showToast("Notification permission dismissed.");
        }
      });
    }

    function openAddModal() {
      document.getElementById("modal-title").textContent = "ADD RECRUITMENT / EXAM ENTRY";
      document.getElementById("edit-record-id").value = "";
      document.getElementById("entry-form").reset();
      document.getElementById("entry-modal").classList.remove("hidden");
      syncBackgroundScrollLock();
    }

    function openEditModal(id) {
      const rec = records.find(r => r.id === id);
      if (!rec) return;
      document.getElementById("modal-title").textContent = "EDIT ENTRY";
      document.getElementById("edit-record-id").value = rec.id;
      document.getElementById("f-title").value = rec.title;
      document.getElementById("f-month").value = rec.month;
      document.getElementById("f-category").value = rec.category;
      document.getElementById("f-stream").value = rec.stream === "ENGG_DA" ? "ENGG_CS" : rec.stream;
      document.getElementById("f-start").value = rec.start || "";
      document.getElementById("f-deadline").value = rec.deadlineTime && !/^(tba|soon)$/i.test(rec.deadlineTime.trim()) ? `${rec.deadline} (${rec.deadlineTime})` : (formatDisplayDateWithoutBrackets(rec.deadline) || "");
      document.getElementById("f-exam").value = formatDisplayDateWithoutBrackets(rec.exam) || "";
      document.getElementById("f-resultDate").value = formatDisplayDateWithoutBrackets(rec.resultDate) || "";
      document.getElementById("f-vacancy").value = rec.vacancy || "";
      document.getElementById("f-fees").value = rec.fees || "";
      document.getElementById("f-selection").value = rec.selection || "VIA CBT";
      document.getElementById("f-eligibility").value = getEligibilityLabel(rec);
      document.getElementById("f-portal").value = rec.portal || "SARKARI NETWORK";
      document.getElementById("f-status").value = rec.status || "Pending";
      document.getElementById("f-detailsUrl").value = rec.detailsUrl || "";
      document.getElementById("f-applyUrl").value = rec.applyUrl || rec.detailsUrl || "";
      document.getElementById("f-videoUrl").value = rec.videoUrl || "";
      document.getElementById("f-remarks").value = rec.remarks || "";
      document.getElementById("entry-modal").classList.remove("hidden");
      syncBackgroundScrollLock();
    }

    function closeAddModal() {
      document.getElementById("entry-modal").classList.add("hidden");
      syncBackgroundScrollLock();
    }

    function saveEntryForm(e) {
      e.preventDefault();
      const editId = document.getElementById("edit-record-id").value;
      const now = new Date();
      const todayFormatted = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
      const rawDeadline = document.getElementById("f-deadline").value.trim() || "-";
      const timeMatch = rawDeadline.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
      const cleanDate = rawDeadline.split("(")[0].trim().replace(/\bSOON\b/gi, "-") || "-";
      const extractedTime = timeMatch ? timeMatch[1].toUpperCase() : (/^(tba|soon|-)$/i.test(cleanDate) ? "-" : "11:59 PM");

      const rawDetailsUrl = document.getElementById("f-detailsUrl").value.trim();
      const rawApplyUrl = document.getElementById("f-applyUrl").value.trim();
      const safeDetailsUrl = isValidHttpUrl(rawDetailsUrl) ? rawDetailsUrl : (isValidHttpUrl(rawApplyUrl) ? rawApplyUrl : "https://recruitmentdiary.vercel.app/");
      const safeApplyUrl = isValidHttpUrl(rawApplyUrl) ? rawApplyUrl : safeDetailsUrl;

      const entryObj = {
        id: editId || "custom-" + Date.now(),
        userEdited: true,
        title: document.getElementById("f-title").value.trim(),
        month: document.getElementById("f-month").value,
        category: document.getElementById("f-category").value,
        stream: document.getElementById("f-stream").value,
        start: document.getElementById("f-start").value.trim().replace(/\bSOON\b/gi, "-") || todayFormatted,
        deadline: cleanDate,
        deadlineTime: extractedTime,
        exam: document.getElementById("f-exam").value.trim().replace(/\bSOON\b/gi, "-") || "-",
        resultDate: document.getElementById("f-resultDate").value.trim().replace(/\bSOON\b/gi, "-") || "-",
        vacancy: document.getElementById("f-vacancy").value.trim().replace(/\bSOON\b/gi, "-") || "-",
        fees: document.getElementById("f-fees").value.trim().replace(/\bSOON\b/gi, "-") || "-",
        selection: document.getElementById("f-selection").value,
        eligibility: document.getElementById("f-eligibility").value.trim(),
        portal: document.getElementById("f-portal").value,
        status: (() => {
          const picked = document.getElementById("f-status").value;
          const daysLeft = getDaysRemaining(cleanDate);
          if (editId && picked === "Skipped" && daysLeft !== null && daysLeft >= 0) {
            return "Pending";
          }
          return picked;
        })(),
        statusUpdatedAt: Date.now(),
        detailsUrl: safeDetailsUrl,
        applyUrl: safeApplyUrl,
        videoUrl: document.getElementById("f-videoUrl").value.trim(),
        remarks: document.getElementById("f-remarks").value.trim()
      };

      if (editId) {
        const idx = records.findIndex(r => r.id === editId);
        if (idx !== -1) records[idx] = { ...records[idx], ...entryObj };
        showToast("Recruitment entry updated & synced.");
      } else {
        entryObj.addedAt = Date.now();
        records.unshift(entryObj);
        publishGlobalDiscoveredRecord(entryObj);
        logRecruitmentAddedActivity(entryObj, entryObj.portal || "Manual Entry", entryObj.addedAt);
        showToast("New recruitment published globally for all users!");
      }

      autoExpireClosedPendingRecords();
      persistData();
      recordTimeVersionSnapshot(editId ? `Edited: ${entryObj.title.slice(0, 26)}` : `Added: ${entryObj.title.slice(0, 26)}`);
      renderMonthPills();
      renderApp();
      closeAddModal();
    }

    function applyTimeVersionAtIndex(targetIndex, recordRestoreEvent = false) {
      if (targetIndex < 0 || targetIndex >= timeVersionHistory.length) return;
      const targetSnap = timeVersionHistory[targetIndex];
      if (!targetSnap || !targetSnap.state) return;

      isRestoringTimeVersion = true;
      try {
        const s = deepCloneStateValue(targetSnap.state);
        records = Array.isArray(s.records) ? s.records : [];
        trashedRecords = Array.isArray(s.trashedRecords) ? s.trashedRecords : [];
        permanentlyDeletedKeys = Array.isArray(s.permanentlyDeletedKeys) ? s.permanentlyDeletedKeys : [];
        appNotifications = Array.isArray(s.appNotifications) ? s.appNotifications : [];
        archivedNotifications = Array.isArray(s.archivedNotifications) ? s.archivedNotifications : [];
        dismissedNotificationIds = Array.isArray(s.dismissedNotificationIds) ? s.dismissedNotificationIds : [];
        purgeOrphanAndTrashedNotifications();
        if (Array.isArray(s.customPortalSources)) {
          customPortalSources = s.customPortalSources;
          persistPortalSources();
          renderCustomPortalList();
        }
        if (Array.isArray(s.pausedPortalUrls)) {
          pausedPortalUrls = new Set(s.pausedPortalUrls);
          persistPausedPortals();
        }
        if (s.theme === "dark" || s.theme === "light") {
          document.documentElement.classList.toggle("dark", s.theme === "dark");
        }

        currentTimeVersionIndex = targetIndex;
        persistData();
        persistTrashState();
        persistNotificationsState();
        persistTimeVersionHistory();
        renderTrashBinList();
        renderMonthPills();
        renderPortalFetchDiagnostics();
        renderApp();

        const drawer = document.getElementById("reminders-drawer");
        if (drawer && !drawer.classList.contains("hidden")) {
          renderNotificationsDrawerList();
        }
      } finally {
        isRestoringTimeVersion = false;
      }

      if (recordRestoreEvent) {
        recordTimeVersionSnapshot(`Restored to v${targetIndex + 1} (${targetSnap.label})`);
      } else {
        renderTimeVersionsList();
      }
      showToast(`Loaded v${targetIndex + 1}: ${targetSnap.label} (${records.length} cards, ${trashedRecords.length} trash)`);
    }

    function stepTimeVersion(delta) {
      const nextIdx = currentTimeVersionIndex + delta;
      if (nextIdx < 0 || nextIdx >= timeVersionHistory.length) return;
      applyTimeVersionAtIndex(nextIdx, false);
    }

    function renderTimeVersionsList() {
      const listEl = document.getElementById("hub-time-versions-list");
      const pointerEl = document.getElementById("hub-version-pointer-label");
      const prevBtn = document.getElementById("hub-version-prev-btn");
      const nextBtn = document.getElementById("hub-version-next-btn");

      const total = timeVersionHistory.length;
      const activeNum = currentTimeVersionIndex >= 0 ? currentTimeVersionIndex + 1 : 0;
      if (pointerEl) pointerEl.textContent = `v${activeNum}/${total}`;
      if (prevBtn) prevBtn.disabled = currentTimeVersionIndex <= 0;
      if (nextBtn) nextBtn.disabled = currentTimeVersionIndex >= total - 1;
      if (!listEl) return;

      if (total === 0) {
        listEl.innerHTML = `<div class="py-2 text-center text-[10px] font-semibold text-slate-400">No versions saved yet.</div>`;
        return;
      }

      const itemsHtml = [];
      for (let i = total - 1; i >= 0; i--) {
        const ver = timeVersionHistory[i];
        const isCurrent = i === currentTimeVersionIndex;
        const cardCount = (ver && ver.state && Array.isArray(ver.state.records)) ? ver.state.records.length : 0;
        const trashCount = (ver && ver.state && Array.isArray(ver.state.trashedRecords)) ? ver.state.trashedRecords.length : 0;
        const notifCount = (ver && ver.state && Array.isArray(ver.state.appNotifications)) ? ver.state.appNotifications.length : 0;
        itemsHtml.push(`
          <div class="p-1.5 rounded-lg border ${isCurrent ? "bg-indigo-50/95 dark:bg-indigo-950/60 border-indigo-400 dark:border-indigo-600" : "bg-slate-50/90 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80"} flex items-center justify-between gap-1.5">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1">
                <span class="px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[8.5px] font-extrabold tabular-nums">v${i + 1}</span>
                <span class="text-[10px] font-extrabold text-slate-800 dark:text-slate-100 truncate">${escapeHtml(ver.label)}</span>
              </div>
              <div class="text-[8.5px] font-bold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                ${escapeHtml(ver.timestamp)} • ${cardCount}C / ${trashCount}T / ${notifCount}N
              </div>
            </div>
            <button
              type="button"
              onclick="applyTimeVersionAtIndex(${i}, true)"
              class="px-2 py-0.5 rounded-md ${isCurrent ? "bg-emerald-600 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"} text-[8.5px] font-extrabold uppercase shrink-0 transition"
            >
              ${isCurrent ? "ACTIVE" : "RESTORE"}
            </button>
          </div>
        `);
      }
      listEl.innerHTML = itemsHtml.join("");
    }

    function exportBackupJson() {
      try {
        const fullStatePayload = buildFullStateBackupEnvelope("manual-export");
        const payload = JSON.stringify(fullStatePayload, null, 2);
        const blob = new Blob([payload], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const stamp = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `recruitment-diary-full-backup-${stamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        logActivity("Export JSON", `${records.length} cards exported`);
        showToast("Full state & change-version backup JSON downloaded.");
      } catch (e) {
        captureRuntimeError("exportJson", e && e.message);
        showToast("Unable to export backup.");
      }
    }

    function exportApplicationsCsv() {
      try {
        const csvCell = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
        const headers = ["ID", "Title", "Category", "Stream", "Status", "Deadline", "ExamDate", "ResultDate", "Fees", "Vacancy", "Portal", "ApplyUrl", "Remarks"];
        const lines = [headers.map(csvCell).join(",")];
        records.forEach(r => {
          lines.push([
            r.id, r.title, r.category, r.stream, r.status, r.deadline,
            r.exam, r.resultDate, r.fees, r.vacancy, r.portal, r.applyUrl, r.remarks
          ].map(csvCell).join(","));
        });
        const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `recruitment-diary-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        logActivity("Export CSV", `${records.length} rows exported`);
        showToast(`CSV spreadsheet downloaded (${records.length} cards).`);
      } catch (e) {
        captureRuntimeError("exportCsv", e && e.message);
        showToast("Unable to export CSV.");
      }
    }

    function importBackupJson(event) {
      const file = (event.target && event.target.files && event.target.files[0]);
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          const isFullEnvelope = parsed && typeof parsed === "object" && !Array.isArray(parsed) && Array.isArray(parsed.records);
          const incomingRecords = isFullEnvelope ? parsed.records : (Array.isArray(parsed) ? parsed : null);

          if (!incomingRecords) {
            showToast("Invalid backup file.");
            return;
          }

          records = incomingRecords.map(item => ({ ...item, userEdited: true }));

          if (isFullEnvelope) {
            if (Array.isArray(parsed.trashedRecords)) trashedRecords = parsed.trashedRecords;
            if (Array.isArray(parsed.permanentlyDeletedKeys)) permanentlyDeletedKeys = parsed.permanentlyDeletedKeys;
            if (Array.isArray(parsed.appNotifications)) appNotifications = parsed.appNotifications;
            if (Array.isArray(parsed.archivedNotifications)) archivedNotifications = parsed.archivedNotifications;
            if (Array.isArray(parsed.dismissedNotificationIds)) dismissedNotificationIds = parsed.dismissedNotificationIds;
            if (Array.isArray(parsed.customPortalSources)) {
              customPortalSources = parsed.customPortalSources;
              persistPortalSources();
              renderCustomPortalList();
            }
            if (Array.isArray(parsed.pausedPortalUrls)) {
              pausedPortalUrls = new Set(parsed.pausedPortalUrls);
              persistPausedPortals();
            }
            if (parsed.theme === "dark" || parsed.theme === "light") {
              document.documentElement.classList.toggle("dark", parsed.theme === "dark");
            }
            if (Array.isArray(parsed.timeVersionHistory) && parsed.timeVersionHistory.length > 0) {
              timeVersionHistory = parsed.timeVersionHistory.slice(-MAX_TIME_VERSIONS);
              currentTimeVersionIndex = typeof parsed.currentTimeVersionIndex === "number"
                ? Math.max(0, Math.min(timeVersionHistory.length - 1, parsed.currentTimeVersionIndex))
                : timeVersionHistory.length - 1;
              persistTimeVersionHistory();
            }
          }

          autoExpireClosedPendingRecords();
          purgeOrphanAndTrashedNotifications();
          persistData();
          persistTrashState();
          persistNotificationsState();
          recordTimeVersionSnapshot("Imported JSON Backup");
          renderTrashBinList();
          renderMonthPills();
          renderPortalFetchDiagnostics();
          renderApp();
          showToast(`Restored full state (${records.length} cards, ${trashedRecords.length} trash, ${appNotifications.length} alerts).`);
        } catch (err) {
          showToast("Failed to parse JSON backup.");
        } finally {
          event.target.value = "";
        }
      };
      reader.readAsText(file);
    }

    function setupKeyboardShortcuts() {
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          const drawer = document.getElementById("reminders-drawer");
          const modal = document.getElementById("entry-modal");
          const logoPopup = document.getElementById("logo-portal-popup");
          if (drawer && !drawer.classList.contains("hidden")) closeRemindersDrawer();
          if (modal && !modal.classList.contains("hidden")) closeAddModal();
          if (typeof closeCloudAuthModal === "function") closeCloudAuthModal();
          if (logoPopup && !logoPopup.classList.contains("hidden")) closeLogoPortalPopup();
          closeLayoutDropdown();
          closeAllCardQuickMenus();
        }
      });

      document.addEventListener("click", (e) => {
        const popup = document.getElementById("logo-portal-popup");
        const logoBtn = document.getElementById("logo-portal-btn");
        if (popup && !popup.classList.contains("hidden") && !popup.contains(e.target) && (!logoBtn || !logoBtn.contains(e.target))) {
          closeLogoPortalPopup();
        }
        const layoutMenu = document.getElementById("layout-dropdown-menu");
        const layoutBtn = document.getElementById("layout-menu-btn");
        if (layoutMenu && !layoutMenu.classList.contains("hidden") && !layoutMenu.contains(e.target) && (!layoutBtn || !layoutBtn.contains(e.target))) {
          closeLayoutDropdown();
        }
      });

      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        let manualSearchHistoryPushed = false;
        const gsEl = document.getElementById("global-search");
        if (gsEl) {
          gsEl.addEventListener("input", () => {
            const hasText = Boolean(gsEl.value && gsEl.value.trim());
            if (hasText && !manualSearchHistoryPushed && !isAutoSingleSearchActive) {
              manualSearchHistoryPushed = true;
              try {
                window.history.pushState({ rdTab: currentTab, rdManualSearch: true }, "");
              } catch (_e) {}
            } else if (!hasText) {
              manualSearchHistoryPushed = false;
            }
          });
        }
        window.addEventListener("popstate", (event) => {
          if (suppressNextHistoryBack) {
            suppressNextHistoryBack = false;
            return;
          }
          modalHistoryPushed = false;
          if (hasAnyAppBackCloseableOverlay()) {
            closeTopMostAppOverlay();
            if (hasAnyAppBackCloseableOverlay()) syncOverlayHistoryState();
            return;
          }
          const searchEl = document.getElementById("global-search");
          if (isAutoSingleSearchActive || (searchEl && searchEl.value.trim()) || quickChipFilter !== "ALL" || quickTrackFilter !== "ALL") {
            if (searchEl) searchEl.value = "";
            isAutoSingleSearchActive = false;
            manualSearchHistoryPushed = false;
            quickChipFilter = "ALL";
            quickTrackFilter = "ALL";
            const targetTab = (event && event.state && event.state.rdTab) ? event.state.rdTab : currentTab;
            navigateTo(targetTab, false, true);
            return;
          }
          const prevTab = (event && event.state && event.state.rdTab) ? event.state.rdTab : "dashboard";
          if (typeof currentTab !== "undefined" && currentTab !== prevTab) {
            navigateTo(prevTab, false, true);
          }
        });
      }
    }

    function adjustAppFontSize(step) {
      const steps = [50, 60, 70, 80, 90, 95, 100, 105, 110, 120, 130, 140, 150];
      const curr = Number(userPrefs.fontScale) || 100;
      let idx = steps.indexOf(curr);
      if (idx === -1) idx = steps.indexOf(100);
      const nextIdx = Math.max(0, Math.min(steps.length - 1, idx + (step > 0 ? 1 : -1)));
      userPrefs.fontScale = steps[nextIdx];
      applyUserPrefsToUi();
      logActivity("Font Size", `${userPrefs.fontScale}%`);
      if (typeof scheduleCloudPush === "function") scheduleCloudPush();
      showToast(`Font size: ${userPrefs.fontScale}%`);
    }

    function toggleTheme() {
      const isCurrentlyDark = document.documentElement.classList.contains("dark");
      setThemeMode(isCurrentlyDark ? "light" : "dark");
    }

    function setupIconOnlyHoverTooltips() {
      let tooltipEl = document.getElementById("pro-icon-tooltip");
      if (!tooltipEl) {
        tooltipEl = document.createElement("div");
        tooltipEl.id = "pro-icon-tooltip";
        tooltipEl.setAttribute("role", "tooltip");
        document.body.appendChild(tooltipEl);
      }

      let activeTarget = null;

      function isIconOnlyElement(el) {
        if (!el) return false;
        const clone = el.cloneNode(true);
        clone.querySelectorAll("svg, img, .sr-only, span[id$='-badge'], span[id$='-count']").forEach(n => n.remove());
        const visibleText = (clone.textContent || "")
          .replace(/[\s✕✖★☆📌↻■▶⏸⚠↗▸•]+/g, "")
          .trim();
        return visibleText.length === 0;
      }

      function positionTooltip(target) {
        if (!target || !tooltipEl) return;
        const tipText = (target.getAttribute("data-tip") || "").trim();
        if (!tipText || !isIconOnlyElement(target)) {
          hideTooltip();
          return;
        }
        tooltipEl.textContent = tipText;
        tooltipEl.classList.add("visible");

        const rect = target.getBoundingClientRect();
        const tipRect = tooltipEl.getBoundingClientRect();
        const pad = 8;

        let left = rect.left + rect.width / 2 - tipRect.width / 2;
        left = Math.max(pad, Math.min(window.innerWidth - tipRect.width - pad, left));

        let top = rect.bottom + 7;
        if (top + tipRect.height + pad > window.innerHeight) {
          top = Math.max(pad, rect.top - tipRect.height - 7);
        }

        tooltipEl.style.left = `${Math.round(left)}px`;
        tooltipEl.style.top = `${Math.round(top)}px`;
      }

      function hideTooltip() {
        activeTarget = null;
        if (tooltipEl) tooltipEl.classList.remove("visible");
      }

      document.addEventListener("pointerover", (e) => {
        if (e.pointerType === "touch") return;
        const target = e.target.closest("[data-tip]");
        if (!target) {
          if (activeTarget) hideTooltip();
          return;
        }
        activeTarget = target;
        positionTooltip(target);
      });

      document.addEventListener("pointerout", (e) => {
        if (!activeTarget) return;
        const related = e.relatedTarget;
        if (!related || !activeTarget.contains(related)) {
          hideTooltip();
        }
      });

      document.addEventListener("click", hideTooltip, true);
      window.addEventListener("scroll", hideTooltip, true);
      window.addEventListener("resize", hideTooltip);
    }

    function safeInitStep(fn) {
      try {
        fn();
      } catch (stepErr) {
        console.warn("Non-fatal init step fallback:", stepErr);
      }
    }

    function init() {
      safeInitStep(() => purgeLegacyAppLocalStorageData());
      safeInitStep(() => setupDesktopPwaSupport());
      safeInitStep(() => setupKeyboardShortcuts());
      safeInitStep(() => setupIconOnlyHoverTooltips());
      safeInitStep(() => document.documentElement.classList.remove("dark"));

      safeInitStep(() => loadTrashState());
      loadInitialData();
      safeInitStep(() => loadPausedPortals());
      safeInitStep(() => loadNotificationsState());
      safeInitStep(() => syncDeadlineNotifications());
      safeInitStep(() => loadPortalSources());

      safeInitStep(() => {
        let portalMigrated = false;
        records.forEach(r => {
          const pUp = (r.portal || "").toUpperCase().trim();
          const preset = DIRECT_RECORD_VERIFIED_LINKS[r.id];
          if (pUp === "SARKARI RESULT") {
            r.portal = "SARKARI RESULT CM";
            portalMigrated = true;
          } else if (
            pUp === "RESULT BHARAT" ||
            pUp === "TESTBOOK" ||
            /(resultbharat\.com|testbook\.com)/i.test(r.detailsUrl || "")
          ) {
            const mapped = resolveAuthenticOrgUrls(r.title || "");
            r.portal = (preset && preset.portal) || (mapped && mapped.portal) || "SARKARI NETWORK";
            r.detailsUrl = (preset && preset.detailsUrl) || (mapped && mapped.portalFallback) || getPortalFallbackSearchUrl(r.portal, r.title || "");
            portalMigrated = true;
          }
        });
        appNotifications.forEach(n => {
          const pUp = (n.portal || "").toUpperCase().trim();
          const linkedRec = records.find(r => r.id === n.recordId);
          if (pUp === "SARKARI RESULT") {
            n.portal = "SARKARI RESULT CM";
            portalMigrated = true;
          } else if (pUp === "RESULT BHARAT" || pUp === "TESTBOOK") {
            n.portal = (linkedRec && linkedRec.portal && !["RESULT BHARAT", "TESTBOOK"].includes(linkedRec.portal)) ? linkedRec.portal : "SARKARI NETWORK";
            if (linkedRec && linkedRec.detailsUrl) n.url = linkedRec.detailsUrl;
            portalMigrated = true;
          }
        });
        if (portalMigrated) {
          persistData();
          persistNotificationsState();
        }
      });

      safeInitStep(() => loadAutoBackupSettings());
      safeInitStep(() => loadTimeVersionHistory());
      safeInitStep(() => runAutoBackupNow(false));
      safeInitStep(() => renderTrashBinList());
      safeInitStep(() => renderMonthPills());
      safeInitStep(() => syncMasterNewAdditionsToActivity());
      safeInitStep(() => applyUserPrefsToUi());
      safeInitStep(() => renderActivityLogUi());
      safeInitStep(() => renderSystemHealthUi());
      safeInitStep(() => startSilentRealtimeSync());
      const isOnlineHttp = typeof window !== "undefined" && /^https?:$/i.test((window.location && window.location.protocol) || "") && (typeof navigator === "undefined" || navigator.onLine !== false);
      if (isOnlineHttp) {
        isInitialNotifSyncPending = true;
      }
      navigateTo(currentTab || "dashboard", false, true);
      runtimeDiagnostics.bootMs = ((typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()) - runtimeDiagnostics.bootStartMs;
      renderSystemHealthUi();
      window.__RD_BOOTED__ = true;
      if (isOnlineHttp) {
        const initTasks = [];
        if (typeof initCloudAuthAndSync === "function") initTasks.push(Promise.resolve(initCloudAuthAndSync()));
        initTasks.push(Promise.resolve(safeInitStep(() => checkGitHubSyncGapFallback())));
        Promise.allSettled(initTasks).then(() => finishInitialNotifSync());
        setTimeout(() => finishInitialNotifSync(), 2200);
        setTimeout(() => {
          safeInitStep(() => verifyAndRepairAllRecordsBatch(false));
        }, 1800);
      }
    }

    // ==================== SUPABASE CLOUD DATABASE & AUTH (EMAIL + GOOGLE + GLOBAL REMOVALS) ====================
    const SUPABASE_URL = "https://lknhgnlgcqjqcjwxheut.supabase.co";
    const SUPABASE_KEY = "sb_publishable_u7yUtB36FCxar9GiAcUzbQ_8i_vymMS";
    let sbClient = null;
    let currentCloudUser = null;
    let cloudSyncDebounceId = null;
    let currentCloudAuthMode = "signin";
    let authProviderSettingsCache = null;
    let globalRemovedEntries = [];
    const globalRemovedKeySet = new Set();

    function getSafeAuthStorage() {
      try {
        const s = window.localStorage;
        s.setItem("__rd_probe", "1");
        s.removeItem("__rd_probe");
        return s;
      } catch (_e) {
        return undefined;
      }
    }

    function getSupabaseClient() {
      if (sbClient) return sbClient;
      if (window.supabase && typeof window.supabase.createClient === "function") {
        const safeStore = getSafeAuthStorage();
        const authCfg = {
          storageKey: "rd_pro_supabase_auth_v1",
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        };
        if (safeStore) authCfg.storage = safeStore;
        sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: authCfg });
      }
      return sbClient;
    }

    async function ensureSupabaseClient() {
      const existing = getSupabaseClient();
      if (existing) return existing;
      const cdnUrls = [
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js",
        "https://unpkg.com/@supabase/supabase-js@2/dist/umd/supabase.min.js"
      ];
      for (const srcUrl of cdnUrls) {
        if (getSupabaseClient()) return getSupabaseClient();
        await new Promise((resolve) => {
          const s = document.createElement("script");
          s.src = srcUrl;
          s.async = true;
          const timer = setTimeout(resolve, 4500);
          s.onload = () => { clearTimeout(timer); resolve(); };
          s.onerror = () => { clearTimeout(timer); resolve(); };
          document.head.appendChild(s);
        });
        if (getSupabaseClient()) return getSupabaseClient();
      }
      return null;
    }

    function setCloudAuthFeedback(msg, tone = "error") {
      const fb = document.getElementById("cloud-auth-feedback");
      if (!fb) return;
      if (!msg) {
        fb.classList.add("hidden");
        fb.textContent = "";
        return;
      }
      fb.textContent = msg;
      fb.className = tone === "success"
        ? "text-[11px] font-medium px-2.5 py-2 rounded-lg leading-snug bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800"
        : "text-[11px] font-medium px-2.5 py-2 rounded-lg leading-snug bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-800";
      fb.classList.remove("hidden");
    }

    function setCloudAuthMode(mode = "signin") {
      currentCloudAuthMode = ["signin", "signup", "reset"].includes(mode) ? mode : "signin";
      window._cloudAuthMode = currentCloudAuthMode;
      const pwWrap = document.getElementById("cloud-auth-password-wrap");
      const pwInput = document.getElementById("cloud-auth-password");
      const submitBtn = document.getElementById("cloud-auth-submit-btn");
      const resendBtn = document.getElementById("cloud-auth-resend-btn");
      if (resendBtn) resendBtn.classList.add("hidden");
      setCloudAuthFeedback("");

      ["signin", "signup", "reset"].forEach(m => {
        const tab = document.getElementById(`auth-tab-${m}`);
        if (!tab) return;
        tab.className = m === currentCloudAuthMode
          ? "py-1.5 rounded-lg text-[11px] font-bold bg-indigo-600 text-white shadow-2xs transition"
          : "py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition";
      });

      if (pwWrap) pwWrap.classList.toggle("hidden", currentCloudAuthMode === "reset");
      if (pwInput) {
        pwInput.required = currentCloudAuthMode !== "reset";
        pwInput.setAttribute("autocomplete", currentCloudAuthMode === "signup" ? "new-password" : "current-password");
      }
      if (submitBtn) {
        submitBtn.textContent = currentCloudAuthMode === "signup"
          ? "Create Personal Account"
          : (currentCloudAuthMode === "reset" ? "Send Password Reset Email" : "Sign In to Sync Account");
      }
    }

    function openCloudAuthModal() {
      const m = document.getElementById("cloud-auth-modal");
      if (m) m.classList.remove("hidden");
      setCloudAuthMode(currentCloudAuthMode);
      updateCloudAuthUi();
      syncBackgroundScrollLock();
    }

    function closeCloudAuthModal() {
      const m = document.getElementById("cloud-auth-modal");
      if (m) m.classList.add("hidden");
      syncBackgroundScrollLock();
    }

    function setCloudSyncBadge(label, isBusy = false, isError = false) {
      const b = document.getElementById("cloud-sync-state-badge");
      if (b) {
        b.textContent = label;
        b.className = isBusy
          ? "px-2 py-0.5 rounded-full bg-amber-500 text-white text-[9.5px] font-semibold animate-pulse"
          : (isError
            ? "px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] font-semibold"
            : "px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9.5px] font-semibold");
      }
    }

    function updateCloudAuthUi() {
      const inView = document.getElementById("cloud-auth-signed-in-view");
      const outView = document.getElementById("cloud-auth-signed-out-view");
      const idEl = document.getElementById("cloud-user-identity");
      const hubPill = document.getElementById("hub-cloud-status-pill");
      const hubIn = document.getElementById("hub-cloud-signed-in-summary");
      const hubOut = document.getElementById("hub-cloud-signed-out-actions");
      const hubEmail = document.getElementById("hub-cloud-email-text");
      if (currentCloudUser) {
        const displayId = currentCloudUser.email || (currentCloudUser.user_metadata && currentCloudUser.user_metadata.full_name) || currentCloudUser.id;
        if (inView) inView.classList.remove("hidden");
        if (outView) outView.classList.add("hidden");
        if (idEl) idEl.textContent = displayId;
        if (hubPill) {
          hubPill.textContent = "Synced";
          hubPill.className = "px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 text-[9px] font-bold";
        }
        if (hubIn) hubIn.classList.remove("hidden");
        if (hubOut) hubOut.classList.add("hidden");
        if (hubEmail) hubEmail.textContent = displayId;
      } else {
        if (inView) inView.classList.add("hidden");
        if (outView) outView.classList.remove("hidden");
        if (hubPill) {
          hubPill.textContent = "Sign In";
          hubPill.className = "px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 text-[9px] font-bold";
        }
        if (hubIn) hubIn.classList.add("hidden");
        if (hubOut) hubOut.classList.remove("hidden");
      }
      renderTrashBinList();
      updateRealtimeCloudIndicators();
    }

    function updateRealtimeCloudIndicators() {
      const rtPill = document.getElementById("hub-realtime-pill");
      const queueBanner = document.getElementById("hub-offline-queue-banner");
      const lastSyncEl = document.getElementById("hub-cloud-last-sync-text");
      const isOnline = (typeof navigator === "undefined") ? true : navigator.onLine !== false;
      if (rtPill) {
        if (!isOnline) {
          rtPill.textContent = "● Offline Mode";
          rtPill.className = "px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-700";
        } else if (realtimeStatus === "live") {
          rtPill.textContent = "● Realtime: Live";
          rtPill.className = "px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700";
        } else if (realtimeStatus === "connecting") {
          rtPill.textContent = "● Realtime: Connecting";
          rtPill.className = "px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border border-sky-300 dark:border-sky-700";
        } else {
          rtPill.textContent = currentCloudUser ? "● Realtime: Standby" : "● Guest Session";
          rtPill.className = "px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700";
        }
      }
      if (queueBanner) queueBanner.classList.toggle("hidden", !pendingCloudPush);
      if (lastSyncEl) {
        lastSyncEl.textContent = runtimeDiagnostics.lastCloudSyncTime
          ? `Last synced: ${runtimeDiagnostics.lastCloudSyncTime} (${Math.round(runtimeDiagnostics.lastCloudSyncMs || 0)} ms)`
          : "Connected • Ready to sync";
      }
      renderSystemHealthUi();
    }

    async function resendCloudConfirmation() {
      const client = await ensureSupabaseClient();
      const email = ((document.getElementById("cloud-auth-email") ? document.getElementById("cloud-auth-email").value : "") || "").trim();
      if (!client || !email) {
        setCloudAuthFeedback("Enter your email address first.", "error");
        return;
      }
      const { error } = await client.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: window.location.origin + "/" }
      });
      if (error) {
        setCloudAuthFeedback(error.message, "error");
      } else {
        setCloudAuthFeedback("Verification link sent! Check Inbox/Spam, then click Sign In.", "success");
      }
    }

    async function handleCloudEmailAuth(e) {
      e.preventDefault();
      const submitBtn = document.getElementById("cloud-auth-submit-btn");
      const resendBtn = document.getElementById("cloud-auth-resend-btn");
      if (resendBtn) resendBtn.classList.add("hidden");
      if (submitBtn) submitBtn.disabled = true;
      setCloudAuthFeedback("");

      try {
        const client = await ensureSupabaseClient();
        if (!client) {
          setCloudAuthFeedback("Cloud authentication library could not be loaded. Refresh and try again.", "error");
          return;
        }
        const email = ((document.getElementById("cloud-auth-email") ? document.getElementById("cloud-auth-email").value : "") || "").trim();
        const password = (document.getElementById("cloud-auth-password") ? document.getElementById("cloud-auth-password").value : "") || "";
        if (!email) {
          setCloudAuthFeedback("Please enter a valid email address.", "error");
          return;
        }

        if (currentCloudAuthMode === "reset") {
          const { error } = await client.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + "/"
          });
          if (error) {
            setCloudAuthFeedback(error.message, "error");
          } else {
            setCloudAuthFeedback("Password reset link emailed! Check your inbox/spam.", "success");
          }
          return;
        }

        const res = currentCloudAuthMode === "signup"
          ? await client.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/" } })
          : await client.auth.signInWithPassword({ email, password });

        if (res.error) {
          const msg = res.error.message || "Authentication failed.";
          if (/email\s*not\s*confirmed/i.test(msg)) {
            setCloudAuthFeedback("Please confirm your email address first (check Inbox/Spam) or resend confirmation below.", "error");
            if (resendBtn) resendBtn.classList.remove("hidden");
          } else if (/invalid\s*login\s*credentials/i.test(msg) && currentCloudAuthMode === "signin") {
            setCloudAuthFeedback("Invalid email or password. If you are new here, switch to the Sign Up tab or use Reset.", "error");
          } else {
            setCloudAuthFeedback(msg, "error");
          }
          return;
        }

        if (currentCloudAuthMode === "signup" && !(res.data && res.data.session)) {
          setCloudAuthFeedback("Account created! Confirm the email link sent to your inbox, then click Sign In.", "success");
          if (resendBtn) resendBtn.classList.remove("hidden");
          return;
        }

        currentCloudUser = (res.data && res.data.user) || null;
        resetWorkspaceToNeutralForUserSwitch();
        updateCloudAuthUi();
        await pullOrPushCloudState(true);
        closeCloudAuthModal();
        showToast("Signed in & personal data synced with Supabase Cloud!");
      } catch (err) {
        setCloudAuthFeedback((err && err.message) || "Unexpected authentication error.", "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    }

    function resetWorkspaceToNeutralForUserSwitch() {
      trashedRecords = [];
      trashedNews = [];
      permanentlyDeletedKeys = [];
      appNotifications = [];
      archivedNotifications = [];
      dismissedNotificationIds = [];
      activityLog = [];
      pausedPortalUrls = new Set();
      autoBackupEnabled = true;
      autoBackupLastSavedAt = "";
      inMemoryAutoBackupVault = null;
      timeVersionHistory = [];
      currentTimeVersionIndex = -1;
      userPrefs = {
        themeMode: "light",
        fontScale: 100,
        showKpis: true,
        compact: false,
        hideSkipped: false,
        sortBy: "default"
      };
      applyUserPrefsToUi();
      purgeLegacyAppLocalStorageData();
      records = MASTER_RECORDS.filter(r => isComputerScienceEligibleRecord(r) && !isRecordTrashedOrDeleted(r)).map(r => ({ ...r }));
      mergeGlobalDiscoveredIntoRecords();
      sanitizeLegacyMilestoneRecords(records);
      consolidateDuplicateRecordsByPriority();
      autoExpireClosedPendingRecords();
      renderCustomPortalList();
      renderTrashBinList();
      renderActivityLogUi();
      renderAutoBackupUi();
      renderSystemHealthUi();
      renderMonthPills();
      renderStorageCapacityIndicator();
      renderApp();
    }

    async function signOutCloudAccount() {
      const client = await ensureSupabaseClient();
      if (client) await client.auth.signOut();
      currentCloudUser = null;
      resetWorkspaceToNeutralForUserSwitch();
      updateCloudAuthUi();
      showToast("Signed out. Switched to neutral guest view (0 submissions).");
    }

    let guestSyncHintShown = true;
    function scheduleCloudPush() {
      if (!currentCloudUser) {
        guestSyncHintShown = true;
        return;
      }
      if (cloudSyncDebounceId) clearTimeout(cloudSyncDebounceId);
      cloudSyncDebounceId = setTimeout(() => { pushAllToSupabaseCloud(); }, 2500);
    }

    let globalDiscoveredRecordsCache = [];
    let globalPublicRealtimeChannel = null;
    let hasCheckedGitHubGapFallback = false;

    function mergeGlobalDiscoveredIntoRecords() {
      if (!Array.isArray(globalDiscoveredRecordsCache) || globalDiscoveredRecordsCache.length === 0) return 0;
      const existingIds = new Set(records.map(r => r && r.id));
      const existingFps = new Set(records.map(r => getCoreApplicationFingerprint((r && r.title) || "")).filter(Boolean));
      let mergedCount = 0;

      for (const item of globalDiscoveredRecordsCache) {
        if (!item || !item.id || !item.title || !isValidHttpUrl(item.detailsUrl)) continue;
        if (isRecordTrashedOrDeleted(item) || !isComputerScienceEligibleRecord(item) || !hasAnnouncedDateOrMilestone(item)) continue;
        const fp = getCoreApplicationFingerprint(item.title);
        if (existingIds.has(item.id) || (fp && existingFps.has(fp))) continue;
        const fuzzyMatch = findMatchingExistingApplication(item.title, records);
        if (fuzzyMatch) {
          const existingRank = getPortalPriorityRank(fuzzyMatch.portal);
          const incomingRank = getPortalPriorityRank(item.portal);
          if (incomingRank < existingRank && isDirectPortalArticleUrl(item.detailsUrl)) {
            fuzzyMatch.portal = String(item.portal || "").toUpperCase().trim();
            fuzzyMatch.detailsUrl = item.detailsUrl;
            fuzzyMatch.linkVerified = true;
            if (!isDirectOfficialApplyUrl(fuzzyMatch.applyUrl) && isDirectOfficialApplyUrl(item.applyUrl)) {
              fuzzyMatch.applyUrl = item.applyUrl;
            }
            mergedCount++;
          }
          continue;
        }
        records.unshift({ ...item, linkVerified: true });
        existingIds.add(item.id);
        if (fp) existingFps.add(fp);
        logRecruitmentAddedActivity(item, item.portal, item.addedAt || item.discoveredAt);
        mergedCount++;
      }
      return mergedCount;
    }

    async function loadGlobalDiscoveredRecords(reRender = false) {
      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/global_discovered_records?select=record_id,data,portal,discovered_at&order=discovered_at.desc&limit=200`, {
          headers: { apikey: SUPABASE_KEY }
        });
        if (!res.ok) return;
        const rows = await res.json();
        if (!Array.isArray(rows)) return;
        globalDiscoveredRecordsCache = rows
          .map(row => {
            if (!row || !row.data || typeof row.data !== "object") return null;
            const dTs = row.discovered_at ? Date.parse(row.discovered_at) : 0;
            return {
              ...row.data,
              portal: row.data.portal || row.portal || "PORTAL",
              discoveredAt: Number.isFinite(dTs) && dTs > 0 ? dTs : (Number(row.data.addedAt) || 0)
            };
          })
          .filter(Boolean);
        const added = mergeGlobalDiscoveredIntoRecords();
        if (added > 0) {
          consolidateDuplicateRecordsByPriority();
          autoExpireClosedPendingRecords();
          syncDeadlineNotifications();
          persistData();
        }
        if (reRender || added > 0) {
          renderMonthPills();
          renderApp();
        }
      } catch (_err) {}
    }

    async function publishGlobalDiscoveredRecord(rec) {
      if (!rec || !rec.id || !rec.title || !isValidHttpUrl(rec.detailsUrl)) return;
      if (typeof MASTER_RECORDS !== "undefined" && Array.isArray(MASTER_RECORDS) && MASTER_RECORDS.some(m => m.id === rec.id)) return;
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/global_discovered_records`, {
          method: "POST",
          headers: {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json",
            Prefer: "resolution=ignore-duplicates,return=minimal"
          },
          body: JSON.stringify({
            record_id: String(rec.id),
            data: rec,
            portal: String(rec.portal || "")
          })
        });
      } catch (_err) {}
    }

    function checkGitHubSyncGapFallback() {
      if (hasCheckedGitHubGapFallback) return;
      hasCheckedGitHubGapFallback = true;
      if (isFetchingLivePortals || (typeof navigator !== "undefined" && navigator.onLine === false)) return;

      const history = (typeof PORTAL_SYNC_HISTORY !== "undefined" && Array.isArray(PORTAL_SYNC_HISTORY))
        ? PORTAL_SYNC_HISTORY
        : [];
      let latestTs = 0;
      const latestByPortal = new Map();
      for (const entry of history) {
        if (!entry || !entry.portal) continue;
        const t = Number(entry.ts) || 0;
        if (t > latestTs) latestTs = t;
        const key = String(entry.portal).toUpperCase().trim();
        if (!latestByPortal.has(key)) latestByPortal.set(key, entry);
      }

      const staleMs = 3.5 * 60 * 60 * 1000;
      if (!latestTs || (Date.now() - latestTs) > staleMs) {
        fetchAllPortalsDirectlyInBrowser(false, "Gap-Fallback", null, true);
        return;
      }

      const skippedPortals = DEFAULT_PORTAL_SOURCES.filter(src => {
        const latest = latestByPortal.get(String(src.name || "").toUpperCase().trim());
        return !latest || latest.status === "skipped";
      });
      if (skippedPortals.length > 0) {
        fetchAllPortalsDirectlyInBrowser(false, "Gap-Recovery", skippedPortals, true);
      }
    }

    async function loadGlobalRemovedItems(reRender = false) {
      try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/global_removed_items?select=item_key,item_type,record_id,title,details_url`, {
          headers: { apikey: SUPABASE_KEY }
        });
        if (!res.ok) return;
        const rows = await res.json();
        if (!Array.isArray(rows)) return;
        globalRemovedEntries = rows;
        globalRemovedKeySet.clear();
        rows.forEach(r => {
          if (r && r.item_key) globalRemovedKeySet.add(r.item_key);
        });
        const beforeCount = records.length;
        records = records.filter(r => !isRecordTrashedOrDeleted(r));
        if (records.length !== beforeCount) {
          persistData();
        }
        if (reRender || records.length !== beforeCount) {
          renderTrashBinList();
          renderMonthPills();
          renderApp();
        }
      } catch (_err) {}
    }

    async function permanentlyDeleteGloballyFromTrash(kind, itemId) {
      if (!isCurrentUserOwnerAccount()) {
        showToast("Delete Globally is restricted to the Admin account only.");
        if (!currentCloudUser && typeof openCloudAuthModal === "function") openCloudAuthModal();
        return;
      }
      const client = await ensureSupabaseClient();
      if (!client || !currentCloudUser) return;
      const isNews = kind === "news";
      const target = isNews
        ? trashedNews.find(t => t.id === itemId)
        : trashedRecords.find(t => t.id === itemId);
      if (!target) return;

      const tokens = isNews ? [`news:${target.id}`] : getDeletedRecordTokens(target);
      const rows = tokens.map(tok => ({
        item_key: tok,
        item_type: isNews ? "news" : "record",
        record_id: String(target.id || ""),
        title: String(target.title || ""),
        details_url: String(target.detailsUrl || target.url || ""),
        removed_by: currentCloudUser.id
      }));

      const { error } = await client.from("global_removed_items").upsert(rows, { onConflict: "item_key" });
      if (error) {
        showToast("Global delete failed: " + error.message);
        return;
      }
      if (isNews) {
        permanentlyDeleteNewsFromTrash(itemId);
      } else {
        permanentlyDeleteFromTrash(itemId);
      }
      await loadGlobalRemovedItems(true);
      showToast("Deleted globally across the live website!");
    }

    async function restoreGlobalRemovedItem(itemKey) {
      if (!isCurrentUserOwnerAccount()) return;
      const client = await ensureSupabaseClient();
      if (!client) return;
      const entry = globalRemovedEntries.find(e => e.item_key === itemKey);
      const recordId = (entry && entry.record_id) || "";
      const q = recordId
        ? client.from("global_removed_items").delete().eq("record_id", recordId)
        : client.from("global_removed_items").delete().eq("item_key", itemKey);
      const { error } = await q;
      if (error) {
        showToast("Failed to unhide live item: " + error.message);
        return;
      }
      await loadGlobalRemovedItems(true);
      loadInitialData();
      renderMonthPills();
      renderApp();
      showToast("Unhidden globally on the live site.");
    }

    async function pushAllToSupabaseCloud() {
      const client = await ensureSupabaseClient();
      if (!client || !currentCloudUser) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        pendingCloudPush = true;
        setCloudSyncBadge("Queued (Offline)", false, false);
        updateRealtimeCloudIndicators();
        return;
      }
      const syncStart = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
      try {
        setCloudSyncBadge("Syncing...", true);
        const uid = currentCloudUser.id;
        const targetRecords = (forceFullCloudUpsert || dirtyRecordIds.size === 0)
          ? (forceFullCloudUpsert ? records : [])
          : records.filter(r => dirtyRecordIds.has(r.id));
        const sentIds = targetRecords.map(r => r.id);
        const rows = targetRecords.map(r => ({
          user_id: uid,
          record_id: String(r.id),
          title: String(r.title || ""),
          month: String(r.month || ""),
          category: String(r.category || "JOB"),
          stream: String(r.stream || ""),
          status: String(r.status || "Pending"),
          pinned: Boolean(r.pinned),
          deadline: String(r.deadline || "-"),
          exam: String(r.exam || "-"),
          result_date: String(r.resultDate || "-"),
          fees: String(r.fees || "-"),
          vacancy: String(r.vacancy || "-"),
          portal: String(r.portal || ""),
          details_url: String(r.detailsUrl || ""),
          apply_url: String(r.applyUrl || ""),
          remarks: String(r.remarks || ""),
          experience: String(r.experience || "Fresher"),
          user_edited: Boolean(r.userEdited),
          data: r,
          updated_at: new Date().toISOString()
        }));
        if (rows.length > 0) {
          const { error: appsErr } = await client.from("user_applications").upsert(rows, { onConflict: "user_id,record_id" });
          if (appsErr) throw appsErr;
          sentIds.forEach(rid => dirtyRecordIds.delete(rid));
          forceFullCloudUpsert = false;
        }
        const { error: stateErr } = await client.from("user_diary_state").upsert({
          user_id: uid,
          trashed_records: trashedRecords,
          permanently_deleted_keys: permanentlyDeletedKeys.slice(-500),
          app_notifications: appNotifications,
          archived_notifications: archivedNotifications,
          dismissed_notification_ids: dismissedNotificationIds.slice(-250),
          custom_portal_sources: {
            trashedNews,
            theme: userPrefs.themeMode || (document.documentElement.classList.contains("dark") ? "dark" : "light"),
            userPrefs,
            activityLog: activityLog.slice(0, 50),
            pausedPortals: Array.from(pausedPortalUrls),
            autoBackupEnabled,
            autoBackupLastSavedAt,
            autoBackupVault: inMemoryAutoBackupVault ? {
              exportedAt: inMemoryAutoBackupVault.exportedAt || new Date().toISOString(),
              trashedRecords: Array.isArray(inMemoryAutoBackupVault.trashedRecords) ? inMemoryAutoBackupVault.trashedRecords : [],
              permanentlyDeletedKeys: Array.isArray(inMemoryAutoBackupVault.permanentlyDeletedKeys) ? inMemoryAutoBackupVault.permanentlyDeletedKeys : [],
              appNotifications: Array.isArray(inMemoryAutoBackupVault.appNotifications) ? inMemoryAutoBackupVault.appNotifications : [],
              archivedNotifications: Array.isArray(inMemoryAutoBackupVault.archivedNotifications) ? inMemoryAutoBackupVault.archivedNotifications : [],
              dismissedNotificationIds: Array.isArray(inMemoryAutoBackupVault.dismissedNotificationIds) ? inMemoryAutoBackupVault.dismissedNotificationIds : [],
              statusByRecordId: Array.isArray(inMemoryAutoBackupVault.records)
                ? inMemoryAutoBackupVault.records.map(r => ({ id: r.id, status: r.status, pinned: Boolean(r.pinned) }))
                : []
            } : null
          },
          client_updated_at: Date.now(),
          updated_at: new Date().toISOString()
        }, { onConflict: "user_id" });
        if (stateErr) throw stateErr;
        pendingCloudPush = false;
        runtimeDiagnostics.lastCloudSyncMs = ((typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now()) - syncStart;
        runtimeDiagnostics.lastCloudSyncTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        setCloudSyncBadge("Synced", false, false);
        const lbl = document.getElementById("cloud-last-sync-label");
        if (lbl) lbl.textContent = `Last synced: ${runtimeDiagnostics.lastCloudSyncTime} (${records.length} personal cards saved in Supabase)`;
        updateRealtimeCloudIndicators();
      } catch (err) {
        pendingCloudPush = true;
        console.warn("Cloud push deferred:", err);
        captureRuntimeError("cloudPush", err && err.message ? err.message : "Sync failed");
        setCloudSyncBadge("Sync Error", false, true);
        updateRealtimeCloudIndicators();
      }
    }

    let isPullingOrPushingCloud = false;
    let lastCloudFocusRefreshAt = 0;

    async function pullOrPushCloudState(showToastMsg = false) {
      const client = await ensureSupabaseClient();
      if (!client || !currentCloudUser || isPullingOrPushingCloud) return;
      isPullingOrPushingCloud = true;
      try {
        setCloudSyncBadge("Syncing...", true);
        const uid = currentCloudUser.id;
        const userEmail = String(currentCloudUser.email || "").trim().toLowerCase();
        const isOwner = userEmail === OWNER_ACCOUNT_EMAIL;
        const [appsRes, stateRes] = await Promise.all([
          client.from("user_applications").select("record_id, status, pinned, user_edited, data").eq("user_id", uid),
          client.from("user_diary_state").select("*").eq("user_id", uid).maybeSingle()
        ]);
        if (appsRes && appsRes.error) throw appsRes.error;
        if (stateRes && stateRes.error) throw stateRes.error;

        const cloudRows = (appsRes && Array.isArray(appsRes.data)) ? appsRes.data : [];
        const cloudState = (stateRes && stateRes.data) || null;

        // First login seed for Owner: restore all personal Submitted/Qualified/Not Qualified + expired Skipped
        if (cloudRows.length === 0 && !cloudState) {
          if (isOwner) {
            records.forEach(r => {
              if (OWNER_SEED_STATUSES[r.id]) {
                r.status = OWNER_SEED_STATUSES[r.id];
                r.userEdited = true;
              }
            });
            persistData();
            renderMonthPills();
            renderApp();
          }
          await pushAllToSupabaseCloud();
          return;
        }

        if (cloudState) {
          if (Array.isArray(cloudState.permanently_deleted_keys)) {
            permanentlyDeletedKeys = [...new Set([...permanentlyDeletedKeys, ...cloudState.permanently_deleted_keys])].slice(-500);
          }
          if (Array.isArray(cloudState.trashed_records)) {
            trashedRecords = cloudState.trashed_records;
          }
          if (Array.isArray(cloudState.app_notifications) && cloudState.app_notifications.length > 0) {
            appNotifications = cloudState.app_notifications;
          }
          if (Array.isArray(cloudState.archived_notifications)) {
            archivedNotifications = cloudState.archived_notifications;
          }
          if (Array.isArray(cloudState.dismissed_notification_ids)) {
            dismissedNotificationIds = cloudState.dismissed_notification_ids;
          }
          if (cloudState.custom_portal_sources) {
            const cps = cloudState.custom_portal_sources;
            if (Array.isArray(cps.trashedNews)) trashedNews = cps.trashedNews;
            if (Array.isArray(cps.pausedPortals)) pausedPortalUrls = new Set(cps.pausedPortals);
            if (typeof cps.autoBackupEnabled === "boolean") autoBackupEnabled = cps.autoBackupEnabled;
            if (cps.autoBackupLastSavedAt) autoBackupLastSavedAt = cps.autoBackupLastSavedAt;
            if (cps.autoBackupVault && typeof cps.autoBackupVault === "object") {
              const v = cps.autoBackupVault;
              const statusMap = new Map(Array.isArray(v.statusByRecordId) ? v.statusByRecordId.map(x => [x.id, x]) : []);
              inMemoryAutoBackupVault = {
                app: "Recruitment Diary",
                schemaVersion: 3,
                backupType: "private-cloud-vault",
                exportedAt: v.exportedAt || new Date().toISOString(),
                records: MASTER_RECORDS.filter(m => isComputerScienceEligibleRecord(m)).map(m => {
                  const sEntry = statusMap.get(m.id);
                  return sEntry ? { ...m, status: sEntry.status, pinned: Boolean(sEntry.pinned) } : { ...m };
                }),
                trashedRecords: Array.isArray(v.trashedRecords) ? v.trashedRecords : [],
                permanentlyDeletedKeys: Array.isArray(v.permanentlyDeletedKeys) ? v.permanentlyDeletedKeys : [],
                appNotifications: Array.isArray(v.appNotifications) ? v.appNotifications : [],
                archivedNotifications: Array.isArray(v.archivedNotifications) ? v.archivedNotifications : [],
                dismissedNotificationIds: Array.isArray(v.dismissedNotificationIds) ? v.dismissedNotificationIds : []
              };
            }
            if (cps.userPrefs && typeof cps.userPrefs === "object") {
              userPrefs = Object.assign({}, userPrefs, cps.userPrefs);
            } else if (cps.theme === "dark" || cps.theme === "light" || cps.theme === "system") {
              userPrefs.themeMode = cps.theme;
            }
            if (Array.isArray(cps.activityLog)) {
              activityLog = cps.activityLog.slice(0, 50);
              renderActivityLogUi();
            }
            if (cps.cloudVersions && typeof cps.cloudVersions === "object") {
              hydrateVersionsFromCloud(cps.cloudVersions);
            }
            applyUserPrefsToUi();
            renderAutoBackupUi();
          }
        }

        if (cloudRows.length > 0) {
          const cloudMap = new Map(cloudRows.map(cr => [cr.record_id, cr]));
          const baseList = MASTER_RECORDS.filter(r => isComputerScienceEligibleRecord(r) && !isRecordTrashedOrDeleted(r)).map(r => {
            const cr = cloudMap.get(r.id);
            const copy = { ...r };
            if (cr) {
              copy.status = cr.status || copy.status;
              copy.pinned = Boolean(cr.pinned);
              copy.userEdited = Boolean(cr.user_edited);
            } else if (isOwner && OWNER_SEED_STATUSES[copy.id]) {
              copy.status = OWNER_SEED_STATUSES[copy.id];
              copy.userEdited = true;
            }
            return copy;
          });
          cloudRows.forEach(cr => {
            const payload = cr.data && cr.data.id ? cr.data : null;
            if (payload && !baseList.some(b => b.id === cr.record_id) && !isRecordTrashedOrDeleted(payload) && isComputerScienceEligibleRecord(payload)) {
              baseList.push(payload);
            }
          });
          records = baseList.filter(r => !isRecordTrashedOrDeleted(r));
          mergeGlobalDiscoveredIntoRecords();
          sanitizeLegacyMilestoneRecords(records);
          autoExpireClosedPendingRecords();
          renderAutoBackupUi();
          renderCustomPortalList();
          renderTrashBinList();
          renderMonthPills();
          renderStorageCapacityIndicator();
          renderApp();
        }
        await pushAllToSupabaseCloud();
        if (showToastMsg) showToast("Cloud sync complete across devices!");
      } catch (err) {
        console.warn("Cloud pull deferred:", err);
        setCloudSyncBadge("Sync Error", false, true);
      } finally {
        isPullingOrPushingCloud = false;
      }
    }

    async function syncCloudFullNow(isManual = false) {
      await pullOrPushCloudState(isManual);
    }

    let cloudRealtimeTimerId = null;

    function setupSupabaseRealtimeSubscription(client, uid) {
      try {
        if (!client || typeof client.channel !== "function") return;
        if (realtimeChannel && typeof client.removeChannel === "function") {
          client.removeChannel(realtimeChannel);
          realtimeChannel = null;
        }
        if (!uid) {
          realtimeStatus = "standby";
          updateRealtimeCloudIndicators();
          return;
        }
        // Realtime postgres_changes subscriptions intentionally disabled to prevent
        // feedback loops and keep Supabase Free Tier usage near zero (sync runs on load, login, save, and focus).
        realtimeStatus = "standby";
        updateRealtimeCloudIndicators();
      } catch (rtErr) {
        captureRuntimeError("realtime", rtErr && rtErr.message);
      }
    }

    function setupPublicGlobalRealtimeChannel(_client) {
      // Disabled to keep Supabase Realtime message count at 0/month on Free Tier.
    }

    async function initCloudAuthAndSync() {
      const preCloudTasks = Promise.allSettled([
        loadGlobalRemovedItems(true),
        loadGlobalDiscoveredRecords(true),
        loadGlobalPortalSources()
      ]);
      const client = await ensureSupabaseClient();
      if (!client) {
        await preCloudTasks;
        return;
      }
      setupPublicGlobalRealtimeChannel(client);
      try {
        const { data } = await client.auth.getSession();
        const nextUser = (data && data.session && data.session.user) || null;
        currentCloudUser = nextUser;
        updateCloudAuthUi();
        if (currentCloudUser) {
          await Promise.allSettled([preCloudTasks, pullOrPushCloudState(false)]);
          setupSupabaseRealtimeSubscription(client, currentCloudUser.id);
        } else {
          await preCloudTasks;
        }
        client.auth.onAuthStateChange(async (_event, session) => {
          const incomingUser = (session && session.user) || null;
          const switchedUser = ((incomingUser && incomingUser.id) || "") !== ((currentCloudUser && currentCloudUser.id) || "");
          currentCloudUser = incomingUser;
          if (switchedUser) resetWorkspaceToNeutralForUserSwitch();
          updateCloudAuthUi();
          if (currentCloudUser && switchedUser) {
            await pullOrPushCloudState(false);
            setupSupabaseRealtimeSubscription(client, currentCloudUser.id);
          } else if (!currentCloudUser) {
            setupSupabaseRealtimeSubscription(client, null);
          }
        });

        const refreshOnDeviceResume = () => {
          if (!document.hidden && Date.now() - lastCloudFocusRefreshAt > 15000) {
            lastCloudFocusRefreshAt = Date.now();
            loadGlobalDiscoveredRecords(true);
            if (currentCloudUser) pullOrPushCloudState(false);
          }
        };
        document.addEventListener("visibilitychange", refreshOnDeviceResume);
        window.addEventListener("focus", refreshOnDeviceResume);
        window.addEventListener("online", () => {
          updateRealtimeCloudIndicators();
          loadGlobalDiscoveredRecords(true);
          if (pendingCloudPush && currentCloudUser) {
            pushAllToSupabaseCloud();
          } else if (currentCloudUser) {
            pullOrPushCloudState(false);
          }
        });
        window.addEventListener("offline", () => {
          updateRealtimeCloudIndicators();
        });
        window.addEventListener("pagehide", () => {
          if (cloudSyncDebounceId && currentCloudUser) {
            clearTimeout(cloudSyncDebounceId);
            cloudSyncDebounceId = null;
            pushAllToSupabaseCloud();
          }
        });
      } catch (err) {
        console.warn("Supabase init skipped:", err);
        captureRuntimeError("cloudInit", err && err.message);
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  
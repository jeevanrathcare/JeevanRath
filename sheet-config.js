/**
 * ============================================================================
 * JEEVAN RATH — GOOGLE SHEETS LIVE-SYNC & TELEMETRY ENGINE (sheet-config.js)
 * ============================================================================
 * Connects the Jeevan Rath web application to a Google Sheet backend via:
 *   1) Google Apps Script Web App (/exec) — Full Two-Way Read & Write Sync
 *   2) Direct Google Sheet ID / URL (GViz JSON or CSV Export) — Zero-Code Live Read
 *   3) Built-in Selective Nagpur Hospital Seed — Offline / First-Run Preview
 *
 * IMPORTANT ARCHITECTURE GUARANTEE:
 *   When the user searches hospitals or clicks "Find Near Me" on the OpenStreetMap,
 *   ONLY the selective hospitals defined in the connected Google Sheet (or fallback
 *   selective seed when unconfigured) are displayed, filtered, and routed.
 *   No public Overpass/Photon dump of unverified hospitals is ever injected.
 * ============================================================================
 */

(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    SCRIPT_URL: "jr_google_script_url",
    SHEET_INPUT: "jr_google_sheet_id_or_url",
    SHEET_TAB: "jr_google_sheet_tab",
    SYNC_MODE: "jr_google_sync_mode", // "auto" | "apps_script" | "sheet_public"
    POLL_INTERVAL_MS: "jr_poll_interval_ms",
    CACHED_HOSPITALS: "jr_cached_sheet_hospitals",
    LAST_SYNC_META: "jr_last_sync_meta"
  };

  /**
   * Default configuration — update SCRIPT_URL or SHEET_INPUT here for deployment,
   * or configure live inside the website's Settings -> Google Sheet Backend modal.
   */
  const DEFAULT_CONFIG = {
    SCRIPT_URL: "",
    SHEET_INPUT: "",
    SHEET_TAB: "Hospitals",
    SYNC_MODE: "auto",
    POLL_INTERVAL_MS: 15000,
    NAGPUR_DEFAULT_CENTER: {
      name: "Sitabuldi / Zero Mile, Nagpur",
      lat: 21.1458,
      lon: 79.0882
    }
  };

  /**
   * Preset Nagpur localities so users without GPS (or on desktop) can calculate
   * accurate distances to selective Google Sheet hospitals immediately.
   */
  const NAGPUR_LOCALITIES = [
    { id: "center", name: "Zero Mile / Sitabuldi", lat: 21.1458, lon: 79.0882 },
    { id: "dharampeth", name: "Dharampeth", lat: 21.1422, lon: 79.0626 },
    { id: "dhantoli", name: "Dhantoli / Ramdaspeth", lat: 21.1328, lon: 79.0789 },
    { id: "sadar", name: "Sadar / Civil Lines", lat: 21.1591, lon: 79.0797 },
    { id: "mihan", name: "MIHAN / Wardha Road", lat: 21.0585, lon: 79.0486 },
    { id: "manish_nagar", name: "Manish Nagar / Somalwada", lat: 21.0897, lon: 79.0725 },
    { id: "wardhaman_nagar", name: "Wardhaman Nagar / CA Road", lat: 21.1494, lon: 79.1243 },
    { id: "hingna", name: "Hingna / Lokmanya Nagar", lat: 21.1066, lon: 78.9998 },
    { id: "trimurti_nagar", name: "Trimurti Nagar / Pratap Nagar", lat: 21.1162, lon: 79.0472 },
    { id: "jaripatka", name: "Jaripatka / Kamptee Road", lat: 21.1869, lon: 79.1045 }
  ];

  /**
   * Selective Demo Hospitals (used ONLY when no Google Sheet / Apps Script URL
   * is configured yet, matching the exact Google Sheet schema so everything works
   * out-of-the-box and previews the exact selective-hospital behavior).
   */
  const SELECTIVE_DEMO_HOSPITALS = [
    {
      id: "JR-NAG-01",
      name: "AIIMS Nagpur (All India Institute of Medical Sciences)",
      area: "MIHAN, Nagpur",
      address: "Plot No. 2, Sector 20, MIHAN SEZ, Nagpur, Maharashtra 441108",
      lat: 21.0563,
      lon: 79.0508,
      active: true,
      specialty: "General, Heart/Cardiology, Children/Pediatrics, Eye, Dental",
      doctorAvailable: true,
      doctorStatus: "Available",
      availableDoctorsCount: 18,
      dutyDoctors: "Dr. A. Deshmukh (Cardio), Dr. S. Kulkarni (Gen), Dr. R. Verma (Peds)",
      bedStatus: "Available",
      totalBeds: 120,
      availableBeds: 26,
      icuBeds: 6,
      generalBeds: 14,
      oxygenBeds: 6,
      ambulanceAvailable: true,
      ambulanceCount: 4,
      ambulancePhone: "+91 712 299 0108",
      bloodAvailable: true,
      bloodGroups: "O+: 14, O-: 4, A+: 11, B+: 16, AB+: 5",
      consultationFee: 50,
      emergencyPhone: "+91 712 299 0100",
      whatsappNumber: "917122990100",
      open24x7: true,
      rating: 4.8,
      notes: "24/7 Trauma & Multi-Specialty Government Referral Center"
    },
    {
      id: "JR-NAG-02",
      name: "KIMS-Kingsway Hospitals",
      area: "Kingsway, Near Kasturchand Park",
      address: "44, Parwana Bhavan, Kingsway Road, Nagpur 440001",
      lat: 21.1536,
      lon: 79.0864,
      active: true,
      specialty: "Heart/Cardiology, General, Children/Pediatrics",
      doctorAvailable: true,
      doctorStatus: "Available",
      availableDoctorsCount: 14,
      dutyDoctors: "Dr. N. Joshi (Cardiology), Dr. M. Patwardhan (Critical Care)",
      bedStatus: "Available",
      totalBeds: 95,
      availableBeds: 15,
      icuBeds: 4,
      generalBeds: 8,
      oxygenBeds: 3,
      ambulanceAvailable: true,
      ambulanceCount: 3,
      ambulancePhone: "+91 712 678 9108",
      bloodAvailable: true,
      bloodGroups: "A+: 8, B+: 10, O+: 9, AB-: 2",
      consultationFee: 700,
      emergencyPhone: "+91 712 678 9100",
      whatsappNumber: "917126789100",
      open24x7: true,
      rating: 4.7,
      notes: "Cardiac ICU & Rapid Stroke Unit Active"
    },
    {
      id: "JR-NAG-03",
      name: "Wockhardt Super Speciality Hospital",
      area: "Shankar Nagar / North Ambazari Rd",
      address: "1643, North Ambazari Road, Shankar Nagar, Nagpur 440033",
      lat: 21.1355,
      lon: 79.0604,
      active: true,
      specialty: "Heart/Cardiology, General, Eye",
      doctorAvailable: true,
      doctorStatus: "Available",
      availableDoctorsCount: 11,
      dutyDoctors: "Dr. V. Mahajan (Heart), Dr. P. Tiwari (Medicine)",
      bedStatus: "Limited",
      totalBeds: 80,
      availableBeds: 7,
      icuBeds: 2,
      generalBeds: 3,
      oxygenBeds: 2,
      ambulanceAvailable: true,
      ambulanceCount: 2,
      ambulancePhone: "+91 712 662 4108",
      bloodAvailable: true,
      bloodGroups: "O+: 6, A+: 4, B-: 2",
      consultationFee: 800,
      emergencyPhone: "+91 712 662 4100",
      whatsappNumber: "917126624100",
      open24x7: true,
      rating: 4.6,
      notes: "24/7 Cath Lab & Cardiac Emergency"
    },
    {
      id: "JR-NAG-04",
      name: "Alexis Multispecialty Hospital",
      area: "Mankapur / Koradi Road",
      address: "Survey No. 232, Mankapur Square, Koradi Road, Nagpur 440030",
      lat: 21.1904,
      lon: 79.0762,
      active: true,
      specialty: "General, Heart/Cardiology, Children/Pediatrics, Dental",
      doctorAvailable: true,
      doctorStatus: "Available",
      availableDoctorsCount: 12,
      dutyDoctors: "Dr. R. Agrawal (General), Dr. K. Nair (Pediatrics)",
      bedStatus: "Available",
      totalBeds: 100,
      availableBeds: 22,
      icuBeds: 5,
      generalBeds: 12,
      oxygenBeds: 5,
      ambulanceAvailable: true,
      ambulanceCount: 3,
      ambulancePhone: "+91 712 712 0108",
      bloodAvailable: true,
      bloodGroups: "O+: 10, O-: 3, A+: 7, B+: 9, AB+: 4",
      consultationFee: 650,
      emergencyPhone: "+91 712 712 0000",
      whatsappNumber: "917127120000",
      open24x7: true,
      rating: 4.7,
      notes: "North Nagpur Multi-Specialty & NICU Center"
    },
    {
      id: "JR-NAG-05",
      name: "Getwell Hospital & Research Institute",
      area: "Dhantoli",
      address: "20, Dr. Khare Marg, Dhantoli, Nagpur 440012",
      lat: 21.1322,
      lon: 79.0811,
      active: true,
      specialty: "General, Eye, Dental",
      doctorAvailable: true,
      doctorStatus: "On Call",
      availableDoctorsCount: 6,
      dutyDoctors: "Dr. S. Chhabra (General), Dr. D. Muley (Dental)",
      bedStatus: "Limited",
      totalBeds: 55,
      availableBeds: 5,
      icuBeds: 1,
      generalBeds: 3,
      oxygenBeds: 1,
      ambulanceAvailable: false,
      ambulanceCount: 0,
      ambulancePhone: "",
      bloodAvailable: false,
      bloodGroups: "Request via partner bank",
      consultationFee: 500,
      emergencyPhone: "+91 712 242 2999",
      whatsappNumber: "917122422999",
      open24x7: true,
      rating: 4.4,
      notes: "Daycare Surgery & Specialist OPD"
    },
    {
      id: "JR-NAG-06",
      name: "New Era Hospital & Research Institute",
      area: "Central Avenue, Lakadganj",
      address: "Queta Colony, Near Telephone Exchange Sq., CA Road, Nagpur 440008",
      lat: 21.1502,
      lon: 79.1155,
      active: true,
      specialty: "Heart/Cardiology, General, Children/Pediatrics",
      doctorAvailable: true,
      doctorStatus: "Available",
      availableDoctorsCount: 9,
      dutyDoctors: "Dr. A. Siddiqui (Cardio), Dr. T. Bawankule (Emergency)",
      bedStatus: "Available",
      totalBeds: 75,
      availableBeds: 14,
      icuBeds: 3,
      generalBeds: 8,
      oxygenBeds: 3,
      ambulanceAvailable: true,
      ambulanceCount: 2,
      ambulancePhone: "+91 712 277 8108",
      bloodAvailable: true,
      bloodGroups: "A+: 5, B+: 8, O+: 7",
      consultationFee: 550,
      emergencyPhone: "+91 712 277 8100",
      whatsappNumber: "917122778100",
      open24x7: true,
      rating: 4.5,
      notes: "East Nagpur Emergency & Cardiac Hub"
    },
    {
      id: "JR-NAG-07",
      name: "Contacare Eye & Dental Superspecialty",
      area: "Dharampeth",
      address: "West High Court Road, Dharampeth, Nagpur 440010",
      lat: 21.1407,
      lon: 79.0642,
      active: true,
      specialty: "Eye, Dental",
      doctorAvailable: true,
      doctorStatus: "Available",
      availableDoctorsCount: 5,
      dutyDoctors: "Dr. R. Gadkari (Ophthalmology), Dr. N. Bhave (Dental)",
      bedStatus: "Available",
      totalBeds: 24,
      availableBeds: 10,
      icuBeds: 0,
      generalBeds: 10,
      oxygenBeds: 0,
      ambulanceAvailable: false,
      ambulanceCount: 0,
      ambulancePhone: "",
      bloodAvailable: false,
      bloodGroups: "Not Applicable",
      consultationFee: 400,
      emergencyPhone: "+91 712 254 1122",
      whatsappNumber: "917122541122",
      open24x7: false,
      rating: 4.6,
      notes: "LASIK, Retina & Oral Maxillofacial Clinic (8 AM - 10 PM)"
    },
    {
      id: "JR-NAG-08",
      name: "Nelson Mother & Child Care Hospital",
      area: "Dhantoli / Panchsheel Square",
      address: "Behind Yashwant Stadium, Dhantoli, Nagpur 440012",
      lat: 21.1376,
      lon: 79.0801,
      active: true,
      specialty: "Children/Pediatrics, General",
      doctorAvailable: false,
      doctorStatus: "On Call",
      availableDoctorsCount: 2,
      dutyDoctors: "Dr. P. Deshpande (NICU On-Call)",
      bedStatus: "Full",
      totalBeds: 45,
      availableBeds: 0,
      icuBeds: 0,
      generalBeds: 0,
      oxygenBeds: 0,
      ambulanceAvailable: true,
      ambulanceCount: 1,
      ambulancePhone: "+91 712 245 0108",
      bloodAvailable: true,
      bloodGroups: "O+: 3, B+: 2",
      consultationFee: 600,
      emergencyPhone: "+91 712 245 0100",
      whatsappNumber: "917122450100",
      open24x7: true,
      rating: 4.5,
      notes: "Dedicated Pediatric & Neonatal ICU"
    }
  ];

  // --------------------------------------------------------------------------
  // Configuration Getters / Setters
  // --------------------------------------------------------------------------

  function getBackendConfig() {
    const scriptUrl = (localStorage.getItem(STORAGE_KEYS.SCRIPT_URL) || DEFAULT_CONFIG.SCRIPT_URL || "").trim();
    const sheetInput = (localStorage.getItem(STORAGE_KEYS.SHEET_INPUT) || DEFAULT_CONFIG.SHEET_INPUT || "").trim();
    const sheetTab = (localStorage.getItem(STORAGE_KEYS.SHEET_TAB) || DEFAULT_CONFIG.SHEET_TAB || "Hospitals").trim();
    const syncMode = (localStorage.getItem(STORAGE_KEYS.SYNC_MODE) || DEFAULT_CONFIG.SYNC_MODE || "auto").trim();
    const pollMsRaw = parseInt(localStorage.getItem(STORAGE_KEYS.POLL_INTERVAL_MS) || String(DEFAULT_CONFIG.POLL_INTERVAL_MS), 10);
    const pollIntervalMs = Number.isFinite(pollMsRaw) && pollMsRaw >= 5000 ? pollMsRaw : DEFAULT_CONFIG.POLL_INTERVAL_MS;

    return {
      scriptUrl,
      sheetInput,
      sheetTab,
      syncMode,
      pollIntervalMs,
      hasScriptUrl: isValidScriptUrl(scriptUrl),
      hasSheetInput: Boolean(extractGoogleSheetId(sheetInput) || isDirectCsvUrl(sheetInput))
    };
  }

  function saveBackendConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    setOrRemove(STORAGE_KEYS.SCRIPT_URL, cfg.scriptUrl);
    setOrRemove(STORAGE_KEYS.SHEET_INPUT, cfg.sheetInput);
    setOrRemove(STORAGE_KEYS.SHEET_TAB, cfg.sheetTab || "Hospitals");
    setOrRemove(STORAGE_KEYS.SYNC_MODE, cfg.syncMode || "auto");
    if (cfg.pollIntervalMs) {
      localStorage.setItem(STORAGE_KEYS.POLL_INTERVAL_MS, String(cfg.pollIntervalMs));
    }
  }

  function setOrRemove(key, val) {
    const cleaned = (val || "").trim();
    if (cleaned) {
      localStorage.setItem(key, cleaned);
    } else {
      localStorage.removeItem(key);
    }
  }

  function isValidScriptUrl(url) {
    const target = (url || "").trim();
    return (
      target.startsWith("https://script.google.com/macros/s/") &&
      target.endsWith("/exec") &&
      !target.includes("YOUR_DEPLOYMENT_ID")
    );
  }

  function isDirectCsvUrl(input) {
    const str = (input || "").trim();
    return /^https?:\/\/.+(output=csv|format=csv|gviz\/tq)/i.test(str);
  }

  function extractGoogleSheetId(input) {
    const str = (input || "").trim();
    if (!str) return "";
    // Match full Google Sheets URL: https://docs.google.com/spreadsheets/d/<ID>/...
    const urlMatch = str.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]{15,})/);
    if (urlMatch && urlMatch[1]) return urlMatch[1];
    // Match bare Sheet ID
    if (/^[a-zA-Z0-9-_]{20,}$/.test(str) && !str.startsWith("http")) {
      return str;
    }
    return "";
  }

  function buildSheetGvizUrl(sheetInput, sheetTab) {
    const trimmed = (sheetInput || "").trim();
    const tab = encodeURIComponent((sheetTab || "Hospitals").trim());
    const cacheBust = Date.now();

    if (/gviz\/tq/i.test(trimmed)) {
      const sep = trimmed.includes("?") ? "&" : "?";
      return `${trimmed}${sep}_ts=${cacheBust}`;
    }
    if (isDirectCsvUrl(trimmed)) {
      const sep = trimmed.includes("?") ? "&" : "?";
      return `${trimmed}${sep}_ts=${cacheBust}`;
    }

    const sheetId = extractGoogleSheetId(trimmed);
    if (!sheetId) return "";
    return `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json&sheet=${tab}&_ts=${cacheBust}`;
  }

  function buildSheetCsvUrl(sheetInput, sheetTab) {
    const trimmed = (sheetInput || "").trim();
    if (isDirectCsvUrl(trimmed) && !/gviz\/tq/i.test(trimmed)) {
      const sep = trimmed.includes("?") ? "&" : "?";
      return `${trimmed}${sep}_ts=${Date.now()}`;
    }
    const sheetId = extractGoogleSheetId(trimmed);
    if (!sheetId) return "";
    const tab = encodeURIComponent((sheetTab || "Hospitals").trim());
    return `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${tab}&_ts=${Date.now()}`;
  }

  // --------------------------------------------------------------------------
  // Flexible Header Normalization & Row Mapping
  // --------------------------------------------------------------------------

  function normalizeHeaderKey(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  }

  function parseBooleanFlag(val, defaultVal = false) {
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val > 0;
    const str = String(val ?? "").trim().toLowerCase();
    if (!str) return defaultVal;
    if (["true", "yes", "y", "1", "available", "active", "online", "open", "ready", "on"].includes(str)) {
      return true;
    }
    if (["false", "no", "n", "0", "unavailable", "inactive", "offline", "closed", "none", "off"].includes(str)) {
      return false;
    }
    return defaultVal;
  }

  function parseNum(val, fallback = 0) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    const cleaned = String(val ?? "").replace(/[^\d.-]/g, "");
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : fallback;
  }

  function pickField(normObj, aliases, fallback = "") {
    for (let i = 0; i < aliases.length; i++) {
      const key = normalizeHeaderKey(aliases[i]);
      if (normObj[key] !== undefined && normObj[key] !== null && String(normObj[key]).trim() !== "") {
        return normObj[key];
      }
    }
    return fallback;
  }

  function normalizeHospitalRow(rawRow, idx) {
    const norm = {};
    Object.keys(rawRow || {}).forEach((k) => {
      norm[normalizeHeaderKey(k)] = rawRow[k];
    });

    const name = String(pickField(norm, ["name", "hospitalname", "hospital", "title"], "")).trim();
    if (!name) return null;

    const activeRaw = pickField(norm, ["active", "enabled", "show", "visible", "status_active"], "TRUE");
    const active = parseBooleanFlag(activeRaw, true);

    const lat = parseNum(pickField(norm, ["lat", "latitude", "maplat"], NaN), NaN);
    const lon = parseNum(pickField(norm, ["lon", "lng", "long", "longitude", "maplon"], NaN), NaN);

    // Skip rows with invalid map coordinates so selective map stays accurate
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) {
      return null;
    }

    const totalBeds = parseNum(pickField(norm, ["totalbeds", "bedtotal", "capacity"], 0), 0);
    const icuBeds = parseNum(pickField(norm, ["icubeds", "icuavailable", "icu"], 0), 0);
    const generalBeds = parseNum(pickField(norm, ["generalbeds", "wardbeds", "normalbeds"], 0), 0);
    const oxygenBeds = parseNum(pickField(norm, ["oxygenbeds", "o2beds", "oxygen"], 0), 0);

    let availableBedsRaw = pickField(norm, ["availablebeds", "bedsavailable", "freebeds", "beds"], "");
    let availableBeds = availableBedsRaw !== "" ? parseNum(availableBedsRaw, 0) : icuBeds + generalBeds + oxygenBeds;

    const bedStatusRaw = String(pickField(norm, ["bedavailability", "bedstatus", "bedsstatus"], "")).trim();
    let bedStatus = bedStatusRaw;
    if (!bedStatus) {
      if (availableBeds <= 0) bedStatus = "Full";
      else if (availableBeds <= 5) bedStatus = "Limited";
      else bedStatus = "Available";
    }

    const doctorStatusRaw = String(
      pickField(norm, ["doctoravailability", "doctorstatus", "doctorsavailable", "doctor"], "Available")
    ).trim();
    const availableDoctorsCount = parseNum(
      pickField(norm, ["availabledoctorscount", "doctorcount", "doctorsonduty", "ondutydoctors"], doctorStatusRaw.toLowerCase().includes("unavail") ? 0 : 1),
      0
    );
    const doctorAvailable =
      !["no", "false", "0", "unavailable", "offline", "none", "absent"].includes(doctorStatusRaw.toLowerCase()) &&
      (parseBooleanFlag(doctorStatusRaw, true) || availableDoctorsCount > 0);

    const ambulanceRaw = pickField(norm, ["ambulanceavailable", "ambulance", "ambulanceready", "ambulancestatus"], "No");
    const ambulanceCount = parseNum(pickField(norm, ["ambulancecount", "ambulancenumber", "noofambulance", "ambulances"], 0), 0);
    const ambulancePhone = String(
      pickField(norm, ["ambulancephone", "ambulancecontact", "ambulanceno", "ambulancemobile", "ambulancehelpline"], "")
    ).trim();
    const ambulanceAvailable =
      parseBooleanFlag(ambulanceRaw, false) || (ambulanceCount > 0 && String(ambulanceRaw).toLowerCase() !== "no");

    const bloodRaw = pickField(norm, ["bloodavailable", "bloodbank", "bloodstatus", "blood"], "No");
    const bloodGroups = String(
      pickField(norm, ["bloodgroups", "bloodstock", "availableblood", "bloodtypes", "bloodunits"], "")
    ).trim();
    const bloodAvailable =
      parseBooleanFlag(bloodRaw, false) ||
      (bloodGroups !== "" && !["none", "na", "n/a", "no", "not available", "not applicable"].includes(bloodGroups.toLowerCase()));

    const emergencyPhone = String(
      pickField(norm, ["emergencyphone", "phone", "contact", "helpline", "mobile"], "")
    ).trim();

    const whatsappRaw = String(
      pickField(norm, ["whatsappnumber", "whatsapp", "waphone"], emergencyPhone)
    ).replace(/[^\d]/g, "");

    const open24x7 = parseBooleanFlag(pickField(norm, ["open24x7", "24x7", "is24hours", "emergency24x7"], "TRUE"), true);

    return {
      id: String(pickField(norm, ["hospitalid", "id", "code"], `JR-SHEET-${idx + 1}`)).trim(),
      name,
      area: String(pickField(norm, ["area", "locality", "suburb", "zone"], "Nagpur")).trim(),
      address: String(pickField(norm, ["address", "fulladdress", "location"], "Nagpur, Maharashtra")).trim(),
      lat,
      lon,
      active,
      specialty: String(pickField(norm, ["specialties", "specialty", "department", "departments"], "General")).trim(),
      doctorAvailable,
      doctorStatus: doctorStatusRaw || (doctorAvailable ? "Available" : "Unavailable"),
      availableDoctorsCount: doctorAvailable ? Math.max(availableDoctorsCount, 1) : 0,
      dutyDoctors: String(pickField(norm, ["dutydoctors", "doctors", "doctorname", "specialistnames"], "On-Duty Medical Officer")).trim(),
      bedStatus,
      totalBeds: Math.max(totalBeds, availableBeds),
      availableBeds: Math.max(0, availableBeds),
      icuBeds: Math.max(0, icuBeds),
      generalBeds: Math.max(0, generalBeds),
      oxygenBeds: Math.max(0, oxygenBeds),
      ambulanceAvailable,
      ambulanceCount: ambulanceAvailable ? Math.max(ambulanceCount, 1) : 0,
      ambulancePhone: ambulanceAvailable ? (ambulancePhone || emergencyPhone) : "",
      bloodAvailable,
      bloodGroups: bloodGroups || (bloodAvailable ? "O+, A+, B+" : "Unavailable"),
      consultationFee: parseNum(pickField(norm, ["consultationfee", "fee", "opdfee", "charges"], 300), 300),
      emergencyPhone,
      whatsappNumber: whatsappRaw,
      open24x7,
      rating: Math.min(5, Math.max(1, parseNum(pickField(norm, ["rating", "score"], 4.5), 4.5))),
      notes: String(pickField(norm, ["notes", "remarks", "statusnote", "alert"], "")).trim(),
      lastUpdated: String(pickField(norm, ["lastupdated", "updatedat", "timestamp"], new Date().toLocaleTimeString())).trim()
    };
  }

  // --------------------------------------------------------------------------
  // Parsers: Google GViz JSON & RFC-4180 CSV
  // --------------------------------------------------------------------------

  function parseGvizResponse(text) {
    // Google GViz wraps JSON in: /*O_o*/\ngoogle.visualization.Query.setResponse({...});
    const startIdx = text.indexOf("{");
    const endIdx = text.lastIndexOf("}");
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      throw new Error("Invalid Google Sheet GViz response. Ensure the Google Sheet is shared as 'Anyone with the link -> Viewer'.");
    }
    const json = JSON.parse(text.slice(startIdx, endIdx + 1));
    if (json.status === "error") {
      const msg = (json.errors && json.errors[0] && json.errors[0].detailed_message) || "Google Sheet query failed.";
      throw new Error(msg);
    }

    const table = json.table || {};
    const cols = (table.cols || []).map((c, idx) => (c.label || c.id || `col_${idx}`).trim());
    const rows = table.rows || [];

    // Some sheets don't flag row 1 as headers if mixed types; handle fallback if cols are generic A,B,C
    let startRowIndex = 0;
    const looksGeneric = cols.every((c) => /^[A-Z]{1,2}$/.test(c) || /^col_\d+$/.test(c));
    let effectiveHeaders = cols;

    if (looksGeneric && rows.length > 0 && rows[0].c) {
      effectiveHeaders = rows[0].c.map((cell, i) => (cell && cell.v !== null && cell.v !== undefined ? String(cell.v).trim() : `col_${i}`));
      startRowIndex = 1;
    }

    const objects = [];
    for (let r = startRowIndex; r < rows.length; r++) {
      const cells = (rows[r] && rows[r].c) || [];
      const rowObj = {};
      let hasAnyValue = false;
      effectiveHeaders.forEach((header, cIdx) => {
        if (!header) return;
        const cell = cells[cIdx];
        let val = "";
        if (cell) {
          val = cell.f !== undefined && cell.v === undefined ? cell.f : cell.v;
          if (val === null || val === undefined) val = "";
        }
        if (String(val).trim() !== "") hasAnyValue = true;
        rowObj[header] = val;
      });
      if (hasAnyValue) objects.push(rowObj);
    }
    return objects;
  }

  function parseCsvText(csvText) {
    const rows = [];
    let currentRow = [];
    let currentCell = "";
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const ch = csvText[i];
      const next = csvText[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentCell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentCell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          currentRow.push(currentCell.trim());
          currentCell = "";
        } else if (ch === "\r" && next === "\n") {
          currentRow.push(currentCell.trim());
          rows.push(currentRow);
          currentRow = [];
          currentCell = "";
          i++;
        } else if (ch === "\n" || ch === "\r") {
          currentRow.push(currentCell.trim());
          rows.push(currentRow);
          currentRow = [];
          currentCell = "";
        } else {
          currentCell += ch;
        }
      }
    }
    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
    }

    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.trim());
    const result = [];
    for (let r = 1; r < rows.length; r++) {
      const vals = rows[r];
      if (!vals.some((v) => v !== "")) continue;
      const obj = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = vals[idx] !== undefined ? vals[idx] : "";
      });
      result.push(obj);
    }
    return result;
  }

  // --------------------------------------------------------------------------
  // Fetch Selective Hospitals from Google Sheets + Diff Detection
  // --------------------------------------------------------------------------

  let lastKnownSignatureMap = new Map();

  function computeHospitalSignature(h) {
    return [
      h.name,
      h.active,
      h.doctorAvailable,
      h.doctorStatus,
      h.availableDoctorsCount,
      h.bedStatus,
      h.availableBeds,
      h.icuBeds,
      h.generalBeds,
      h.oxygenBeds,
      h.ambulanceAvailable,
      h.ambulanceCount,
      h.ambulancePhone,
      h.bloodAvailable,
      h.bloodGroups,
      h.consultationFee,
      h.notes
    ].join("|");
  }

  function detectHospitalChanges(newList) {
    const changes = [];
    const updatedIds = [];

    if (lastKnownSignatureMap.size === 0) {
      newList.forEach((h) => lastKnownSignatureMap.set(h.id, computeHospitalSignature(h)));
      return { changed: false, changes: [], updatedIds: [] };
    }

    const nextMap = new Map();
    newList.forEach((h) => {
      const sig = computeHospitalSignature(h);
      nextMap.set(h.id, sig);
      const prevSig = lastKnownSignatureMap.get(h.id);
      if (!prevSig) {
        changes.push(`Added ${h.name}`);
        updatedIds.push(h.id);
      } else if (prevSig !== sig) {
        changes.push(`Updated ${h.name}`);
        updatedIds.push(h.id);
      }
    });

    lastKnownSignatureMap.forEach((_, oldId) => {
      if (!nextMap.has(oldId)) {
        changes.push(`Removed hospital (${oldId})`);
      }
    });

    lastKnownSignatureMap = nextMap;
    return {
      changed: changes.length > 0,
      changes,
      updatedIds
    };
  }

  async function fetchFromAppsScript(scriptUrl) {
    const sep = scriptUrl.includes("?") ? "&" : "?";
    const url = `${scriptUrl}${sep}action=hospitals&_ts=${Date.now()}`;
    const res = await fetch(url, { method: "GET", redirect: "follow", cache: "no-store" });
    if (!res.ok) throw new Error(`Apps Script HTTP ${res.status}`);
    const text = await res.text();
    const json = JSON.parse(text);
    const rows = Array.isArray(json) ? json : json.hospitals || json.data || json.rows || [];
    if (!Array.isArray(rows)) {
      throw new Error("Apps Script did not return a hospitals array.");
    }
    return rows.map(normalizeHospitalRow).filter((h) => h && h.active);
  }

  async function fetchFromPublicGoogleSheet(sheetInput, sheetTab) {
    const gvizUrl = buildSheetGvizUrl(sheetInput, sheetTab);
    if (!gvizUrl) throw new Error("Invalid Google Sheet ID or URL.");

    try {
      const res = await fetch(gvizUrl, { method: "GET", cache: "no-store" });
      if (!res.ok) throw new Error(`Sheet HTTP ${res.status}`);
      const text = await res.text();
      if (/google\.visualization\.Query\.setResponse/i.test(text)) {
        const rawObjects = parseGvizResponse(text);
        return rawObjects.map(normalizeHospitalRow).filter((h) => h && h.active);
      }
      // Fallback if user provided a direct CSV link
      const csvObjects = parseCsvText(text);
      return csvObjects.map(normalizeHospitalRow).filter((h) => h && h.active);
    } catch (gvizErr) {
      // Try CSV export endpoint as secondary fallback
      const csvUrl = buildSheetCsvUrl(sheetInput, sheetTab);
      if (!csvUrl || csvUrl === gvizUrl) throw gvizErr;
      const csvRes = await fetch(csvUrl, { method: "GET", cache: "no-store" });
      if (!csvRes.ok) throw gvizErr;
      const csvText = await csvRes.text();
      const csvObjects = parseCsvText(csvText);
      return csvObjects.map(normalizeHospitalRow).filter((h) => h && h.active);
    }
  }

  /**
   * Main loader: fetches selective hospitals from Google Sheet backend
   * (Apps Script -> Public Sheet GViz/CSV -> Cached Sheet -> Demo Seed).
   * @returns {Promise<{hospitals: Array, source: string, live: boolean, changed: boolean, changes: Array, updatedIds: Array, syncedAt: string, error?: string}>}
   */
  async function loadSelectiveHospitals() {
    const cfg = getBackendConfig();
    const syncedAt = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    // 1. Try Apps Script if configured & allowed by mode
    if (cfg.hasScriptUrl && (cfg.syncMode === "auto" || cfg.syncMode === "apps_script")) {
      try {
        const hospitals = await fetchFromAppsScript(cfg.scriptUrl);
        if (hospitals.length > 0) {
          localStorage.setItem(STORAGE_KEYS.CACHED_HOSPITALS, JSON.stringify(hospitals));
          const diff = detectHospitalChanges(hospitals);
          const meta = { source: "Google Apps Script (Live)", live: true, syncedAt, count: hospitals.length };
          localStorage.setItem(STORAGE_KEYS.LAST_SYNC_META, JSON.stringify(meta));
          return { hospitals, ...meta, ...diff };
        }
      } catch (err) {
        if (!cfg.hasSheetInput) {
          return buildFallbackResult(`Apps Script sync failed: ${err.message}`, syncedAt);
        }
      }
    }

    // 2. Try Direct Public Google Sheet (GViz JSON / CSV)
    if (cfg.hasSheetInput && (cfg.syncMode === "auto" || cfg.syncMode === "sheet_public")) {
      try {
        const hospitals = await fetchFromPublicGoogleSheet(cfg.sheetInput, cfg.sheetTab);
        if (hospitals.length > 0) {
          localStorage.setItem(STORAGE_KEYS.CACHED_HOSPITALS, JSON.stringify(hospitals));
          const diff = detectHospitalChanges(hospitals);
          const meta = { source: "Google Sheet Live Feed", live: true, syncedAt, count: hospitals.length };
          localStorage.setItem(STORAGE_KEYS.LAST_SYNC_META, JSON.stringify(meta));
          return { hospitals, ...meta, ...diff };
        }
        return buildFallbackResult("Google Sheet connected, but 0 active hospital rows with valid Latitude/Longitude were found.", syncedAt);
      } catch (err) {
        return buildFallbackResult(`Google Sheet fetch failed: ${err.message}`, syncedAt);
      }
    }

    // 3. No Google Sheet configured yet — use Selective Demo Seed
    const demoHospitals = SELECTIVE_DEMO_HOSPITALS.map((h) => ({ ...h }));
    const diff = detectHospitalChanges(demoHospitals);
    const meta = { source: "Demo Selective Hospitals (Sheet Not Connected)", live: false, syncedAt, count: demoHospitals.length };
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC_META, JSON.stringify(meta));
    return { hospitals: demoHospitals, ...meta, ...diff };
  }

  function buildFallbackResult(errorMessage, syncedAt) {
    try {
      const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.CACHED_HOSPITALS) || "[]");
      if (Array.isArray(cached) && cached.length > 0) {
        const diff = detectHospitalChanges(cached);
        return {
          hospitals: cached,
          source: "Cached Google Sheet (Offline Fallback)",
          live: false,
          syncedAt,
          error: errorMessage,
          ...diff
        };
      }
    } catch (_) {}

    const demoHospitals = SELECTIVE_DEMO_HOSPITALS.map((h) => ({ ...h }));
    const diff = detectHospitalChanges(demoHospitals);
    return {
      hospitals: demoHospitals,
      source: "Demo Selective Hospitals (Fallback)",
      live: false,
      syncedAt,
      error: errorMessage,
      ...diff
    };
  }

  /**
   * Sends a POST payload (Bookings / JeevanRecords / Users) to Google Apps Script.
   */
  async function postToGoogleSheet(action, sheetName, data) {
    const cfg = getBackendConfig();
    if (!cfg.hasScriptUrl) {
      return {
        ok: false,
        configured: false,
        message: "Apps Script /exec URL not configured. Saved locally on device."
      };
    }

    try {
      const res = await fetch(cfg.scriptUrl, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action,
          sheetName,
          timestamp: new Date().toISOString(),
          data
        })
      });
      const text = await res.text();
      let parsed = {};
      try {
        parsed = JSON.parse(text);
      } catch (_) {}
      if (!res.ok || parsed.ok === false) {
        return {
          ok: false,
          configured: true,
          message: parsed.error || `Apps Script returned HTTP ${res.status}`
        };
      }
      return {
        ok: true,
        configured: true,
        message: parsed.message || `Synced to Google Sheet (${sheetName})`,
        response: parsed
      };
    } catch (err) {
      return {
        ok: false,
        configured: true,
        message: `Sync error: ${err.message}`
      };
    }
  }

  /**
   * Tests either an Apps Script URL or a Google Sheet URL/ID from Settings UI.
   */
  async function testBackendConnection(scriptUrl, sheetInput, sheetTab) {
    const results = [];

    if (scriptUrl && scriptUrl.trim()) {
      if (!isValidScriptUrl(scriptUrl)) {
        results.push({ ok: false, message: "Apps Script URL must start with https://script.google.com/macros/s/ and end with /exec." });
      } else {
        try {
          const hospitals = await fetchFromAppsScript(scriptUrl.trim());
          results.push({ ok: true, message: `Apps Script connected! Loaded ${hospitals.length} selective hospitals.` });
        } catch (err) {
          results.push({ ok: false, message: `Apps Script error: ${err.message}` });
        }
      }
    }

    if (sheetInput && sheetInput.trim()) {
      const id = extractGoogleSheetId(sheetInput);
      if (!id && !isDirectCsvUrl(sheetInput)) {
        results.push({ ok: false, message: "Could not detect a valid Google Sheet ID or CSV URL." });
      } else {
        try {
          const hospitals = await fetchFromPublicGoogleSheet(sheetInput.trim(), sheetTab || "Hospitals");
          results.push({ ok: true, message: `Google Sheet connected! Found ${hospitals.length} active hospitals in tab "${sheetTab || "Hospitals"}".` });
        } catch (err) {
          results.push({ ok: false, message: `Google Sheet error: ${err.message}` });
        }
      }
    }

    if (results.length === 0) {
      return { ok: false, message: "Enter a Google Sheet URL/ID or an Apps Script /exec URL first." };
    }

    const allOk = results.every((r) => r.ok);
    const anyOk = results.some((r) => r.ok);
    return {
      ok: anyOk,
      allOk,
      message: results.map((r) => r.message).join(" | ")
    };
  }

  // --------------------------------------------------------------------------
  // Distance & Open-Source OSRM Road Routing Helpers
  // --------------------------------------------------------------------------

  function calculateHaversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Uses OSRM open-source Table API to compute true driving distance (km) and ETA (mins)
   * ONLY for the selective hospitals already loaded from Google Sheets.
   */
  async function enrichWithRoadDistances(userLat, userLon, hospitals) {
    if (!Array.isArray(hospitals) || hospitals.length === 0) return hospitals;

    // First ensure Haversine fallback is always populated immediately
    hospitals.forEach((h) => {
      const airKm = calculateHaversineKm(userLat, userLon, h.lat, h.lon);
      h.airDistanceKm = parseFloat(airKm.toFixed(2));
      // Typical urban road factor ~1.28x straight line
      h.distance = parseFloat((airKm * 1.25).toFixed(1));
      h.etaMinutes = Math.max(3, Math.round((h.distance / 28) * 60));
      h.distanceType = "Estimated";
    });

    // Query OSRM Table API for up to 25 selective Sheet hospitals in one lightweight request
    try {
      const subset = hospitals.slice(0, 25);
      const coords = [`${userLon},${userLat}`, ...subset.map((h) => `${h.lon},${h.lat}`)].join(";");
      const destIndices = subset.map((_, idx) => idx + 1).join(";");
      const osrmUrl = `https://router.project-osrm.org/table/v1/driving/${coords}?sources=0&destinations=${destIndices}&annotations=distance,duration`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(osrmUrl, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const distances = data.distances && data.distances[0];
        const durations = data.durations && data.durations[0];
        if (Array.isArray(distances)) {
          subset.forEach((h, idx) => {
            const meters = distances[idx];
            const secs = durations && durations[idx];
            if (typeof meters === "number" && Number.isFinite(meters) && meters > 0) {
              h.distance = parseFloat((meters / 1000).toFixed(1));
              h.etaMinutes = typeof secs === "number" ? Math.max(2, Math.round(secs / 60)) : h.etaMinutes;
              h.distanceType = "Road (OSRM)";
            }
          });
        }
      }
    } catch (_) {
      // Keep graceful Haversine-adjusted distance if OSRM times out or offline
    }

    hospitals.sort((a, b) => a.distance - b.distance);
    return hospitals;
  }

  /**
   * Generates a downloadable CSV template matching the exact Google Sheet columns.
   */
  function generateCsvTemplate() {
    const headers = [
      "Hospital_ID",
      "Name",
      "Area",
      "Address",
      "Latitude",
      "Longitude",
      "Active",
      "Specialties",
      "Doctor_Availability",
      "Available_Doctors_Count",
      "Duty_Doctors",
      "Bed_Availability",
      "Total_Beds",
      "Available_Beds",
      "ICU_Beds",
      "General_Beds",
      "Oxygen_Beds",
      "Ambulance_Available",
      "Ambulance_Count",
      "Ambulance_Phone",
      "Blood_Available",
      "Blood_Groups",
      "Consultation_Fee",
      "Emergency_Phone",
      "WhatsApp_Number",
      "Open_24x7",
      "Rating",
      "Notes"
    ];
    const rows = SELECTIVE_DEMO_HOSPITALS.map((h) => [
      h.id,
      h.name,
      h.area,
      h.address,
      h.lat,
      h.lon,
      h.active ? "TRUE" : "FALSE",
      h.specialty,
      h.doctorStatus,
      h.availableDoctorsCount,
      h.dutyDoctors,
      h.bedStatus,
      h.totalBeds,
      h.availableBeds,
      h.icuBeds,
      h.generalBeds,
      h.oxygenBeds,
      h.ambulanceAvailable ? "Yes" : "No",
      h.ambulanceCount,
      h.ambulancePhone,
      h.bloodAvailable ? "Yes" : "No",
      h.bloodGroups,
      h.consultationFee,
      h.emergencyPhone,
      h.whatsappNumber,
      h.open24x7 ? "TRUE" : "FALSE",
      h.rating,
      h.notes
    ]);

    const escapeCsv = (v) => {
      const s = String(v ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");
  }

  global.JeevanSheetBackend = {
    STORAGE_KEYS,
    DEFAULT_CONFIG,
    NAGPUR_LOCALITIES,
    SELECTIVE_DEMO_HOSPITALS,
    getBackendConfig,
    saveBackendConfig,
    extractGoogleSheetId,
    isValidScriptUrl,
    loadSelectiveHospitals,
    postToGoogleSheet,
    testBackendConnection,
    calculateHaversineKm,
    enrichWithRoadDistances,
    generateCsvTemplate
  };
})(window);

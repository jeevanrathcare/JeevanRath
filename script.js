/**
 * ============================================================================
 * JEEVAN RATH — COMPLETE APPLICATION CONTROLLER (script.js)
 * ============================================================================
 * Preserves all original Jeevan Rath user flows (OTP Login, Jeevan ID,
 * Home Hero, Menu Hub, Jeevan File Medical Vault with Back-Cam Capture,
 * Nagpur OpenStreetMap Booking & WhatsApp Slips) while upgrading them with:
 *   - Real-time Google Sheets Selective Hospital Live-Sync & Diff Detection
 *   - Doctor, Bed (ICU/O2/General), Ambulance (+Count/Phone), Blood Availability
 *   - Proper Haversine + OSRM Open-Source Road Distance & ETA
 *   - Digital Appointment Slip Generator & Bookings History
 *   - Patient Profile & Holographic Jeevan Health ID Card
 *   - Universal Google Sheet Backend Settings & CSV Template Downloader
 * ============================================================================
 */

"use strict";

// ============================================================================
// 0. UTILITIES, TOASTS & ROUTE GUARD
// ============================================================================

const STORAGE_KEYS = {
  USER: "jeevanUser",
  RECORDS: "jeevanRecords",
  BOOKINGS: "jeevanBookings"
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCurrentPageName() {
  const path = window.location.pathname.replace(/\\/g, "/");
  const last = path.split("/").pop() || "index.html";
  return last.toLowerCase();
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || "null");
  } catch (_) {
    return null;
  }
}

function showToast(message, type = "info", durationMs = 3800) {
  let container = document.getElementById("jrToastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "jrToastContainer";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `jr-toast ${type === "error" || type === true ? "error" : type === "warning" ? "warning" : ""}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    toast.style.transition = "all 0.25s ease";
    setTimeout(() => toast.remove(), 260);
  }, durationMs);
}

function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {
      showToast("Fullscreen is blocked by your browser settings.", "warning");
    });
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

// Auth Guard: protect all pages except index.html
(function enforceAuthGuard() {
  const page = getCurrentPageName();
  const isLoginPage = page === "" || page === "index.html";
  const user = getCurrentUser();

  if (!isLoginPage && !user) {
    window.location.href = "index.html";
  }
})();

// ============================================================================
// 1. AUTHENTICATION (LOGIN / OTP VERIFICATION)
// ============================================================================

let generatedOTP = null;

function sendOTP() {
  const name = (document.getElementById("name")?.value || "").trim();
  const email = (document.getElementById("email")?.value || "").trim();
  const mobile = (document.getElementById("mobile")?.value || "").replace(/\D/g, "");
  const year = (document.getElementById("year")?.value || "").trim();

  if (!name || !email || !mobile) {
    showToast("Please fill Full Name, Email ID, and Mobile Number!", "error");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast("Please enter a valid Email ID.", "error");
    return;
  }

  if (mobile.length !== 10) {
    showToast("Mobile Number must be 10 digits.", "error");
    return;
  }

  generatedOTP = Math.floor(100000 + Math.random() * 900000);
  console.log("Mock OTP for testing: ", generatedOTP);

  const loginForm = document.getElementById("loginForm");
  const otpForm = document.getElementById("otpForm");
  const displayEmail = document.getElementById("displayEmail");
  const demoOtpBox = document.getElementById("demoOtpCode");

  if (loginForm) loginForm.style.display = "none";
  if (otpForm) otpForm.style.display = "block";
  if (displayEmail) displayEmail.textContent = email;
  if (demoOtpBox) demoOtpBox.textContent = String(generatedOTP);

  showToast(`OTP generated for ${email}. Check verification box or console (F12).`);
}

function autofillDemoOTP() {
  const otpInput = document.getElementById("otpInput");
  if (otpInput && generatedOTP) {
    otpInput.value = String(generatedOTP);
    otpInput.focus();
  }
}

function backToLoginForm() {
  const loginForm = document.getElementById("loginForm");
  const otpForm = document.getElementById("otpForm");
  if (otpForm) otpForm.style.display = "none";
  if (loginForm) loginForm.style.display = "block";
}

async function verifyOTP() {
  const inputOTP = (document.getElementById("otpInput")?.value || "").trim();
  if (!generatedOTP || inputOTP !== String(generatedOTP)) {
    showToast("Invalid OTP! Please enter the 6-digit code and try again.", "error");
    return;
  }

  const mobile = (document.getElementById("mobile")?.value || "").replace(/\D/g, "");
  const jeevanID = "JEEVAN-" + mobile.slice(-4);

  const existing = getCurrentUser() || {};
  const user = {
    name: (document.getElementById("name")?.value || "").trim(),
    accountType: document.getElementById("accountType")?.value || "patient",
    year: (document.getElementById("year")?.value || "2026").trim(),
    email: (document.getElementById("email")?.value || "").trim(),
    mobile: mobile,
    jeevanID: jeevanID,
    bloodGroup: existing.bloodGroup || "O+",
    emergencyContact: existing.emergencyContact || "",
    allergies: existing.allergies || "None reported",
    loginAt: new Date().toISOString()
  };

  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));

  // Optional sync of user sign-in to Google Sheets Users tab if Apps Script is configured
  if (window.JeevanSheetBackend && window.JeevanSheetBackend.getBackendConfig().hasScriptUrl) {
    window.JeevanSheetBackend.postToGoogleSheet("saveUser", "Users", user).catch(() => {});
  }

  showToast(`Welcome ${user.name}! Jeevan ID ${user.jeevanID} activated.`);
  setTimeout(() => {
    window.location.href = "home.html";
  }, 450);
}

function logoutUser() {
  if (confirm("Sign out of Jeevan Rath on this device?")) {
    localStorage.removeItem(STORAGE_KEYS.USER);
    window.location.href = "index.html";
  }
}

// Pre-fill login form if already logged in on index.html
(function initLoginPageEnhancements() {
  if (getCurrentPageName() !== "index.html") return;
  const user = getCurrentUser();
  if (user && document.getElementById("alreadyLoggedInBanner")) {
    const banner = document.getElementById("alreadyLoggedInBanner");
    banner.style.display = "flex";
    const nameSpan = document.getElementById("loggedInUserLabel");
    if (nameSpan) nameSpan.textContent = `${user.name} (${user.jeevanID})`;
  }
})();

// ============================================================================
// 2. JEEVAN FILE — MEDICAL RECORDS VAULT (jeevanfile.html)
// ============================================================================

let records = [];
try {
  records = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS) || "[]");
} catch (_) {
  records = [];
}

let currentImageData = null;
let webcamStream = null;

function updateVaultKPIs(filteredList) {
  const totalEl = document.getElementById("kpiTotalRecords");
  const feesEl = document.getElementById("kpiTotalSpend");
  const rxEl = document.getElementById("kpiPrescriptionCount");
  const latestEl = document.getElementById("kpiLastVisit");

  if (!totalEl) return;

  const list = filteredList || records;
  const totalSpend = list.reduce((sum, r) => sum + (parseFloat(r.fees) || 0), 0);
  const rxCount = list.filter((r) => Boolean(r.image)).length;
  const sortedDates = list
    .map((r) => r.date)
    .filter(Boolean)
    .sort()
    .reverse();

  totalEl.textContent = String(list.length);
  if (feesEl) feesEl.textContent = `₹${totalSpend.toLocaleString("en-IN")}`;
  if (rxEl) rxEl.textContent = String(rxCount);
  if (latestEl) latestEl.textContent = sortedDates[0] || "No visits yet";
}

function renderTable() {
  const tbody = document.getElementById("tableBody");
  if (!tbody) return;

  const searchQ = (document.getElementById("vaultSearchInput")?.value || "").trim().toLowerCase();
  const payFilter = document.getElementById("vaultPaymentFilter")?.value || "all";

  const indexed = records.map((rec, originalIndex) => ({ rec, originalIndex }));
  const filtered = indexed.filter(({ rec }) => {
    const matchesSearch =
      !searchQ ||
      [rec.date, rec.hospital, rec.doctor, rec.disease, rec.paymentMode]
        .join(" ")
        .toLowerCase()
        .includes(searchQ);
    const matchesPay = payFilter === "all" || (rec.paymentMode || "").toLowerCase() === payFilter.toLowerCase();
    return matchesSearch && matchesPay;
  });

  updateVaultKPIs(filtered.map((x) => x.rec));
  tbody.innerHTML = "";

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding: 34px; color: #64748b;">
          ${records.length === 0 ? "No medical records yet. Click <strong>+ Add New Record</strong> to store your first prescription or hospital visit." : "No records match your search/filter."}
        </td>
      </tr>
    `;
    return;
  }

  filtered.forEach(({ rec, originalIndex }) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="mono">${escapeHtml(rec.date || "-")}</td>
      <td><strong>${escapeHtml(rec.hospital || "-")}</strong></td>
      <td>
        ${
          rec.image
            ? `<button class="view-btn" onclick="viewImageByIndex(${originalIndex})">View File</button>`
            : `<span class="badge badge-neutral">No File</span>`
        }
      </td>
      <td>${escapeHtml(rec.doctor || "-")}</td>
      <td>${escapeHtml(rec.disease || "-")}</td>
      <td class="mono">${rec.fees ? "₹" + escapeHtml(rec.fees) : "-"}</td>
      <td>
        <span class="badge ${rec.paymentMode === "Online" ? "badge-success" : "badge-warning"}">
          ${escapeHtml(rec.paymentMode || "Online")}
        </span>
      </td>
      <td class="action-btns">
        <button class="edit-btn" onclick="editRecord(${originalIndex})">Edit</button>
        <button class="delete-btn" onclick="deleteRecord(${originalIndex})">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function openAddModal() {
  document.getElementById("modalTitle").innerText = "Add New Record";
  document.getElementById("editIndex").value = "-1";
  document.getElementById("inputDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("inputHospital").value = "";
  document.getElementById("inputDoctor").value = "";
  document.getElementById("inputDisease").value = "";
  document.getElementById("inputFees").value = "";
  document.getElementById("inputPayment").value = "Online";
  currentImageData = null;
  document.getElementById("imagePreview").style.display = "none";
  document.getElementById("webcamContainer").style.display = "none";
  document.getElementById("recordModal").style.display = "flex";
}

function closeModal() {
  const modal = document.getElementById("recordModal");
  if (modal) modal.style.display = "none";
  stopWebcam();
}

function startWebcam() {
  document.getElementById("imagePreview").style.display = "none";
  document.getElementById("webcamContainer").style.display = "block";

  const constraints = { video: { facingMode: "environment" } };

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia(constraints)
      .then((stream) => {
        webcamStream = stream;
        document.getElementById("webcamVideo").srcObject = stream;
      })
      .catch(() => {
        navigator.mediaDevices
          .getUserMedia({ video: true })
          .then((stream) => {
            webcamStream = stream;
            document.getElementById("webcamVideo").srcObject = stream;
          })
          .catch(() => {
            showToast("Camera access denied or not found on this device.", "error");
            document.getElementById("webcamContainer").style.display = "none";
          });
      });
  } else {
    showToast("Camera API is unavailable in this browser.", "error");
  }
}

function stopWebcam() {
  if (webcamStream) {
    webcamStream.getTracks().forEach((track) => track.stop());
    webcamStream = null;
  }
}

function compressCanvasImage(sourceEl, maxDim = 1100, quality = 0.78) {
  const canvas = document.createElement("canvas");
  let w = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
  let h = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
  if (w > maxDim || h > maxDim) {
    const ratio = Math.min(maxDim / w, maxDim / h);
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(sourceEl, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}

function capturePhoto() {
  const video = document.getElementById("webcamVideo");
  if (!video || !video.videoWidth) {
    showToast("Camera is still initializing, please wait a second.", "warning");
    return;
  }

  currentImageData = compressCanvasImage(video);
  const preview = document.getElementById("imagePreview");
  preview.src = currentImageData;
  preview.style.display = "block";

  document.getElementById("webcamContainer").style.display = "none";
  stopWebcam();
}

function handleFileSelect(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    const img = new Image();
    img.onload = function () {
      currentImageData = compressCanvasImage(img);
      const preview = document.getElementById("imagePreview");
      preview.src = currentImageData;
      preview.style.display = "block";
      document.getElementById("webcamContainer").style.display = "none";
      stopWebcam();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

async function saveRecord() {
  const index = document.getElementById("editIndex").value;
  const date = document.getElementById("inputDate").value;
  const hospital = document.getElementById("inputHospital").value.trim();
  const doctor = document.getElementById("inputDoctor").value.trim();
  const disease = document.getElementById("inputDisease").value.trim();
  const fees = document.getElementById("inputFees").value;
  const paymentMode = document.getElementById("inputPayment").value;

  if (!date || !hospital) {
    showToast("Please fill Date and Hospital Name at least.", "error");
    return;
  }

  const user = getCurrentUser() || {};
  const newRecord = {
    id: index === "-1" ? `REC-${Date.now().toString(36).toUpperCase()}` : records[index]?.id || `REC-${Date.now()}`,
    jeevanID: user.jeevanID || "",
    date,
    hospital,
    doctor,
    disease,
    fees,
    paymentMode,
    image: currentImageData
  };

  if (index === "-1") {
    records.unshift(newRecord);
  } else {
    records[parseInt(index, 10)] = newRecord;
  }

  try {
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
  } catch (err) {
    showToast("Storage full! Try removing older prescription images.", "error");
    return;
  }

  closeModal();
  renderTable();
  showToast(index === "-1" ? "Medical record saved to Jeevan File!" : "Medical record updated!");

  // Optional sync metadata (excluding heavy base64 image) to Google Sheet JeevanRecords tab
  if (window.JeevanSheetBackend && window.JeevanSheetBackend.getBackendConfig().hasScriptUrl) {
    const syncCopy = { ...newRecord, image: newRecord.image ? "Attached (Local Vault)" : "None" };
    window.JeevanSheetBackend.postToGoogleSheet("saveRecord", "JeevanRecords", syncCopy).catch(() => {});
  }
}

function editRecord(index) {
  const record = records[index];
  if (!record) return;
  document.getElementById("modalTitle").innerText = "Edit Record";
  document.getElementById("editIndex").value = String(index);

  document.getElementById("inputDate").value = record.date || "";
  document.getElementById("inputHospital").value = record.hospital || "";
  document.getElementById("inputDoctor").value = record.doctor || "";
  document.getElementById("inputDisease").value = record.disease || "";
  document.getElementById("inputFees").value = record.fees || "";
  document.getElementById("inputPayment").value = record.paymentMode || "Online";

  currentImageData = record.image || null;
  const preview = document.getElementById("imagePreview");
  if (currentImageData) {
    preview.src = currentImageData;
    preview.style.display = "block";
  } else {
    preview.style.display = "none";
  }

  document.getElementById("webcamContainer").style.display = "none";
  document.getElementById("recordModal").style.display = "flex";
}

function deleteRecord(index) {
  if (confirm("Kya aap is record ko delete karna chahte hain? (Delete this medical record?)")) {
    records.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    renderTable();
    showToast("Record deleted.");
  }
}

function viewImage(imageSrc) {
  document.getElementById("fullScreenImage").src = imageSrc;
  document.getElementById("imageViewerModal").style.display = "flex";
}

function viewImageByIndex(index) {
  const record = records[index];
  if (record && record.image) {
    viewImage(record.image);
  }
}

function closeImageViewer() {
  document.getElementById("imageViewerModal").style.display = "none";
}

function exportRecordsCsv() {
  if (records.length === 0) {
    showToast("No records to export.", "warning");
    return;
  }
  const headers = ["Date", "Hospital", "Doctor", "Disease", "Fees", "PaymentMode", "PrescriptionAttached"];
  const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    headers.join(","),
    ...records.map((r) =>
      [r.date, r.hospital, r.doctor, r.disease, r.fees, r.paymentMode, r.image ? "Yes" : "No"].map(escapeCsv).join(",")
    )
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `jeevan-file-records-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Exported medical records CSV.");
}

if (document.getElementById("tableBody")) {
  renderTable();
}

// ============================================================================
// 3. LIVE GOOGLE SHEETS SELECTIVE HOSPITAL ENGINE (home.html & booking.html)
// ============================================================================

let allHospitals = [];
let filteredHospitals = [];
let myMap = null;
let hospitalMarkersLayer = null;
let userMarker = null;
let routeLine = null;
let hospitalMarkerMap = new Map();
let recentlyUpdatedHospitalIds = new Set();
let livePollTimer = null;

let userLat = 21.1458;
let userLon = 79.0882;
let activeLocationLabel = "Zero Mile / Sitabuldi, Nagpur";

const quickFiltersState = {
  doctorOnly: false,
  bedsOnly: false,
  ambulanceOnly: false,
  bloodOnly: false
};

function updateNavbarSheetBadge(syncResult) {
  const pills = document.querySelectorAll("[data-sheet-status-pill]");
  pills.forEach((pill) => {
    pill.classList.remove("demo", "error");
    if (syncResult.live) {
      pill.innerHTML = `<span class="pulse-dot"></span> Google Sheet Live (${syncResult.hospitals.length})`;
    } else if (syncResult.error) {
      pill.classList.add("error");
      pill.innerHTML = `<span class="pulse-dot"></span> Sheet Sync Error (Fallback)`;
    } else {
      pill.classList.add("demo");
      pill.innerHTML = `<span class="pulse-dot"></span> Demo Hospitals (${syncResult.hospitals.length}) · Connect Sheet`;
    }
  });
}

function renderHomeLiveTelemetry(syncResult) {
  const hospitals = syncResult.hospitals || [];
  const hosCountEl = document.getElementById("homeStatHospitals");
  if (!hosCountEl) return;

  const totalBeds = hospitals.reduce((s, h) => s + (h.availableBeds || 0), 0);
  const totalDocs = hospitals.reduce((s, h) => s + (h.doctorAvailable ? h.availableDoctorsCount || 1 : 0), 0);
  const totalAmb = hospitals.reduce((s, h) => s + (h.ambulanceAvailable ? h.ambulanceCount || 1 : 0), 0);
  const bloodHospitals = hospitals.filter((h) => h.bloodAvailable).length;

  hosCountEl.textContent = String(hospitals.length);
  const bedsEl = document.getElementById("homeStatBeds");
  const docsEl = document.getElementById("homeStatDoctors");
  const ambEl = document.getElementById("homeStatAmbulances");
  const syncSourceEl = document.getElementById("homeTelemetrySource");

  if (bedsEl) bedsEl.textContent = String(totalBeds);
  if (docsEl) docsEl.textContent = String(totalDocs);
  if (ambEl) ambEl.textContent = `${totalAmb} (${bloodHospitals} Blood Banks)`;
  if (syncSourceEl) {
    syncSourceEl.textContent = `${syncResult.source} · Updated ${syncResult.syncedAt}`;
  }

  const miniList = document.getElementById("homeMiniHospitalList");
  if (miniList) {
    miniList.innerHTML = hospitals
      .slice(0, 4)
      .map(
        (h) => `
        <div class="mini-hos-row">
          <div>
            <strong>${escapeHtml(h.name)}</strong>
            <div style="font-size:0.75rem; color:#94a3b8;">${escapeHtml(h.area)} · Dr: ${escapeHtml(h.doctorStatus)}</div>
          </div>
          <div style="text-align:right;">
            <span class="badge ${h.availableBeds > 5 ? "badge-success" : h.availableBeds > 0 ? "badge-warning" : "badge-danger"}">
              ${h.availableBeds} Beds
            </span>
          </div>
        </div>
      `
      )
      .join("");
  }
}

function initBookingMapIfPresent() {
  const mapEl = document.getElementById("map");
  if (!mapEl || typeof L === "undefined") return;

  myMap = L.map("map", { zoomControl: true }).setView([userLat, userLon], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors | Jeevan Rath Selective Network",
    maxZoom: 19
  }).addTo(myMap);

  hospitalMarkersLayer = L.layerGroup().addTo(myMap);
  placeUserLocationMarker();

  // Populate Nagpur Locality Quick Selector
  const locSelect = document.getElementById("localitySelect");
  if (locSelect && window.JeevanSheetBackend) {
    locSelect.innerHTML = `<option value="custom">📍 Reference: ${escapeHtml(activeLocationLabel)}</option>`;
    window.JeevanSheetBackend.NAGPUR_LOCALITIES.forEach((loc) => {
      const opt = document.createElement("option");
      opt.value = loc.id;
      opt.textContent = `Area: ${loc.name}`;
      locSelect.appendChild(opt);
    });
  }
}

function placeUserLocationMarker() {
  if (!myMap || typeof L === "undefined") return;
  if (userMarker) {
    myMap.removeLayer(userMarker);
  }
  const userIcon = L.divIcon({
    className: "",
    html: `<div class="user-location-marker" title="Your Location"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
  });
  userMarker = L.marker([userLat, userLon], { icon: userIcon, zIndexOffset: 1000 })
    .addTo(myMap)
    .bindPopup(`<strong>📍 Your Location</strong><br>${escapeHtml(activeLocationLabel)}`);
}

function getHospitalMarkerColor(hos) {
  if (!hos.doctorAvailable || hos.availableBeds === 0 || hos.bedStatus.toLowerCase() === "full") {
    return "#ef4444"; // Red — Full or No Doctor
  }
  if (hos.bedStatus.toLowerCase() === "limited" || hos.availableBeds <= 5) {
    return "#f59e0b"; // Amber — Limited
  }
  return "#10b981"; // Green — Available
}

function renderMapMarkers(hospitals) {
  if (!myMap || !hospitalMarkersLayer || typeof L === "undefined") return;

  hospitalMarkersLayer.clearLayers();
  hospitalMarkerMap.clear();

  hospitals.forEach((hos, idx) => {
    const color = getHospitalMarkerColor(hos);
    const pinIcon = L.divIcon({
      className: "",
      html: `<div class="custom-hos-pin" style="background:${color};"><span>${idx + 1}</span></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -28]
    });

    const popupHtml = `
      <div style="min-width:230px; font-family:'Plus Jakarta Sans',sans-serif;">
        <div style="font-weight:800; font-size:0.98rem; color:#071e38; margin-bottom:3px;">${escapeHtml(hos.name)}</div>
        <div style="font-size:0.8rem; color:#475569; margin-bottom:8px;">📍 ${escapeHtml(hos.area)} · <strong>${hos.distance} km</strong> (~${hos.etaMinutes || 10} min)</div>
        <div style="font-size:0.8rem; line-height:1.5; margin-bottom:9px;">
          <div>🩺 <strong>Doctor:</strong> ${escapeHtml(hos.doctorStatus)} (${hos.availableDoctorsCount} on duty)</div>
          <div>🛏️ <strong>Beds:</strong> ${hos.availableBeds}/${hos.totalBeds} (ICU: ${hos.icuBeds}, O₂: ${hos.oxygenBeds})</div>
          <div>🚑 <strong>Ambulance:</strong> ${hos.ambulanceAvailable ? `Available (${hos.ambulanceCount}) · ${escapeHtml(hos.ambulancePhone || "On Request")}` : "Not Available"}</div>
          <div>🩸 <strong>Blood:</strong> ${hos.bloodAvailable ? escapeHtml(hos.bloodGroups) : "Unavailable"}</div>
        </div>
        <div style="display:flex; gap:6px;">
          <button onclick="openBookingModal('${escapeHtml(hos.id)}')" style="flex:1; padding:7px 10px; border:none; border-radius:7px; background:#059669; color:#fff; font-weight:700; cursor:pointer;">Book Slot</button>
          <button onclick="openOsmDirections(${hos.lat}, ${hos.lon})" style="padding:7px 10px; border:1px solid #cbd5e1; border-radius:7px; background:#fff; font-weight:700; cursor:pointer;">Route</button>
        </div>
      </div>
    `;

    const marker = L.marker([hos.lat, hos.lon], { icon: pinIcon }).bindPopup(popupHtml);
    marker.addTo(hospitalMarkersLayer);
    hospitalMarkerMap.set(hos.id, marker);
  });
}

function focusHospitalOnMap(hospitalId) {
  const hos = allHospitals.find((h) => h.id === hospitalId);
  if (!hos || !myMap) return;

  myMap.setView([hos.lat, hos.lon], 14, { animate: true });
  const marker = hospitalMarkerMap.get(hospitalId);
  if (marker) marker.openPopup();

  if (routeLine) {
    myMap.removeLayer(routeLine);
  }
  routeLine = L.polyline(
    [
      [userLat, userLon],
      [hos.lat, hos.lon]
    ],
    { color: "#0b5ed7", weight: 3, dashArray: "7, 7", opacity: 0.75 }
  ).addTo(myMap);
}

function openOsmDirections(lat, lon) {
  const url = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLat}%2C${userLon}%3B${lat}%2C${lon}`;
  window.open(url, "_blank", "noopener");
}

function parseBloodGroupPills(bloodText, available) {
  if (!available) {
    return `<span class="badge badge-danger">No Blood Stock</span>`;
  }
  const parts = String(bloodText || "Available")
    .split(/[,;|]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 6);
  if (parts.length === 0) return `<span class="badge badge-success">Available</span>`;
  return parts.map((p) => `<span class="blood-chip">🩸 ${escapeHtml(p)}</span>`).join("");
}

function renderHospitals(hospitals) {
  filteredHospitals = hospitals;
  const listDiv = document.getElementById("hospitalList");
  const countLabel = document.getElementById("resultsCountLabel");

  if (countLabel) {
    countLabel.textContent = `Showing ${hospitals.length} of ${allHospitals.length} selective Google Sheet hospitals`;
  }

  renderMapMarkers(hospitals);

  if (!listDiv) return;
  listDiv.innerHTML = "";

  if (hospitals.length === 0) {
    listDiv.innerHTML = `
      <div class="hospital-card" style="text-align:center; padding: 32px;">
        <h3>No selective hospitals match your current filters</h3>
        <p style="margin:8px 0 14px;">Only selective hospitals listed in your connected Google Sheet are shown here.</p>
        <button class="btn btn-outline btn-sm" onclick="resetAllBookingFilters()">Reset Filters</button>
      </div>
    `;
    return;
  }

  hospitals.forEach((hos) => {
    const statusClass =
      !hos.doctorAvailable || hos.availableBeds === 0 || hos.bedStatus.toLowerCase() === "full"
        ? "status-full"
        : hos.bedStatus.toLowerCase() === "limited" || hos.availableBeds <= 5
        ? "status-limited"
        : "";
    const flashClass = recentlyUpdatedHospitalIds.has(hos.id) ? "sheet-updated-flash" : "";

    const card = document.createElement("article");
    card.className = `hospital-card ${statusClass} ${flashClass}`;
    card.innerHTML = `
      <div class="hospital-card-top">
        <div>
          <h3>${escapeHtml(hos.name)}</h3>
          <div class="hospital-area">📍 ${escapeHtml(hos.address || hos.area)}</div>
        </div>
        <div class="distance-pill">
          ${hos.distance} km
          <span>~${hos.etaMinutes || 10} min · ${escapeHtml(hos.distanceType || "Estimated")}</span>
        </div>
      </div>

      <div class="hospital-meta-strip">
        <span class="badge">${escapeHtml(hos.specialty)}</span>
        ${hos.open24x7 ? `<span class="badge badge-success">24×7 Emergency</span>` : `<span class="badge badge-neutral">Scheduled OPD</span>`}
        <span class="badge badge-neutral">Fee: ₹${escapeHtml(hos.consultationFee)}</span>
        <span class="badge badge-neutral">★ ${escapeHtml(hos.rating)}</span>
      </div>

      <div class="hospital-telemetry-grid">
        <div class="telemetry-box">
          <div class="telemetry-box-title">
            <span>🩺 Doctor Availability</span>
            <span class="badge ${hos.doctorAvailable ? "badge-success" : "badge-danger"}">
              ${escapeHtml(hos.doctorStatus)}
            </span>
          </div>
          <div class="telemetry-box-main">${hos.availableDoctorsCount} Doctors On Duty</div>
          <div class="telemetry-box-sub">${escapeHtml(hos.dutyDoctors)}</div>
        </div>

        <div class="telemetry-box">
          <div class="telemetry-box-title">
            <span>🛏️ Bed Availability</span>
            <span class="badge ${hos.availableBeds > 5 ? "badge-success" : hos.availableBeds > 0 ? "badge-warning" : "badge-danger"}">
              ${escapeHtml(hos.bedStatus)}
            </span>
          </div>
          <div class="telemetry-box-main">${hos.availableBeds} Free / ${hos.totalBeds} Total Beds</div>
          <div class="telemetry-box-sub">ICU: ${hos.icuBeds} · Oxygen: ${hos.oxygenBeds} · General: ${hos.generalBeds}</div>
        </div>

        <div class="telemetry-box">
          <div class="telemetry-box-title">
            <span>🚑 Ambulance Service</span>
            <span class="badge ${hos.ambulanceAvailable ? "badge-success" : "badge-danger"}">
              ${hos.ambulanceAvailable ? `Ready (${hos.ambulanceCount})` : "Not Available"}
            </span>
          </div>
          <div class="telemetry-box-main">
            ${hos.ambulanceAvailable ? (hos.ambulancePhone ? escapeHtml(hos.ambulancePhone) : "Dispatch Desk Active") : "No Ambulance Free"}
          </div>
          <div class="telemetry-box-sub">
            ${hos.ambulanceAvailable ? `${hos.ambulanceCount} vehicle(s) stationed` : "Try nearest alternative hospital"}
          </div>
        </div>

        <div class="telemetry-box">
          <div class="telemetry-box-title">
            <span>🩸 Blood Bank Stock</span>
            <span class="badge ${hos.bloodAvailable ? "badge-success" : "badge-neutral"}">
              ${hos.bloodAvailable ? "Available" : "Unavailable"}
            </span>
          </div>
          <div class="blood-chips-row">
            ${parseBloodGroupPills(hos.bloodGroups, hos.bloodAvailable)}
          </div>
        </div>
      </div>

      ${hos.notes ? `<p style="font-size:0.82rem; color:#475569; margin-bottom:12px;">ℹ️ ${escapeHtml(hos.notes)}</p>` : ""}

      <div class="hospital-actions">
        <button class="btn btn-emerald btn-sm" onclick="openBookingModal('${escapeHtml(hos.id)}')">📅 Book Appointment</button>
        <button class="btn btn-outline btn-sm" onclick="focusHospitalOnMap('${escapeHtml(hos.id)}')">🗺️ Show on Map</button>
        <button class="btn btn-outline btn-sm" onclick="openOsmDirections(${hos.lat}, ${hos.lon})">🧭 Directions</button>
        ${
          hos.ambulanceAvailable && hos.ambulancePhone
            ? `<a class="btn btn-crimson btn-sm" href="tel:${escapeHtml(hos.ambulancePhone.replace(/\s+/g, ""))}">🚑 Call Ambulance</a>`
            : ""
        }
        ${
          hos.emergencyPhone
            ? `<a class="btn btn-outline btn-sm" href="tel:${escapeHtml(hos.emergencyPhone.replace(/\s+/g, ""))}">📞 Helpline</a>`
            : ""
        }
      </div>
    `;
    listDiv.appendChild(card);
  });
}

function applyFilters() {
  const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const distFilter = document.getElementById("filterDistance")?.value || "all";
  const specFilter = document.getElementById("filterSpecialty")?.value || "all";

  let filtered = [...allHospitals];

  // Text search strictly over selective Google Sheet hospitals
  if (query) {
    filtered = filtered.filter((h) => {
      const searchable = [h.name, h.area, h.address, h.specialty, h.dutyDoctors, h.bloodGroups, h.notes]
        .join(" ")
        .toLowerCase();
      return searchable.includes(query);
    });
  }

  // Distance Filter
  if (distFilter === "short") filtered = filtered.filter((h) => h.distance <= 4);
  if (distFilter === "medium") filtered = filtered.filter((h) => h.distance > 4 && h.distance <= 10);
  if (distFilter === "long") filtered = filtered.filter((h) => h.distance > 10 && h.distance <= 18);
  if (distFilter === "far") filtered = filtered.filter((h) => h.distance > 18);

  // Specialty Filter
  if (specFilter !== "all") {
    filtered = filtered.filter(
      (h) =>
        h.specialty.toLowerCase().includes(specFilter.toLowerCase()) ||
        h.name.toLowerCase().includes(specFilter.toLowerCase())
    );
  }

  // Quick Availability Toggles
  if (quickFiltersState.doctorOnly) filtered = filtered.filter((h) => h.doctorAvailable);
  if (quickFiltersState.bedsOnly) filtered = filtered.filter((h) => h.availableBeds > 0);
  if (quickFiltersState.ambulanceOnly) filtered = filtered.filter((h) => h.ambulanceAvailable);
  if (quickFiltersState.bloodOnly) filtered = filtered.filter((h) => h.bloodAvailable);

  renderHospitals(filtered);
}

function toggleQuickFilter(key, btnEl) {
  quickFiltersState[key] = !quickFiltersState[key];
  if (btnEl) {
    btnEl.classList.toggle("active", quickFiltersState[key]);
  }
  applyFilters();
}

function resetAllBookingFilters() {
  const s = document.getElementById("searchInput");
  const d = document.getElementById("filterDistance");
  const sp = document.getElementById("filterSpecialty");
  if (s) s.value = "";
  if (d) d.value = "all";
  if (sp) sp.value = "all";
  Object.keys(quickFiltersState).forEach((k) => (quickFiltersState[k] = false));
  document.querySelectorAll(".filter-chip").forEach((el) => el.classList.remove("active"));
  applyFilters();
}

/**
 * Search ONLY inside the selective hospitals fetched from Google Sheets
 * (replaces the old Photon/Overpass global dump).
 */
function searchHospital() {
  applyFilters();
}

async function recalculateAllDistancesAndRender() {
  if (!window.JeevanSheetBackend) return;
  await window.JeevanSheetBackend.enrichWithRoadDistances(userLat, userLon, allHospitals);
  placeUserLocationMarker();
  applyFilters();
}

function selectNagpurLocality() {
  const select = document.getElementById("localitySelect");
  if (!select || !window.JeevanSheetBackend) return;
  const loc = window.JeevanSheetBackend.NAGPUR_LOCALITIES.find((l) => l.id === select.value);
  if (!loc) return;

  userLat = loc.lat;
  userLon = loc.lon;
  activeLocationLabel = loc.name;
  if (myMap) myMap.setView([userLat, userLon], 13);
  showToast(`Reference updated to ${loc.name}. Recalculating selective hospital distances...`);
  recalculateAllDistancesAndRender();
}

function getLocationAndSearch() {
  if (!navigator.geolocation) {
    showToast("Geolocation is not supported by your browser. Choose a Nagpur area from the dropdown.", "warning");
    return;
  }

  showToast("Detecting your GPS location for selective hospitals near you...");
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      userLat = position.coords.latitude;
      userLon = position.coords.longitude;
      activeLocationLabel = `GPS (${userLat.toFixed(4)}, ${userLon.toFixed(4)})`;

      const locSelect = document.getElementById("localitySelect");
      if (locSelect && locSelect.options[0]) {
        locSelect.options[0].textContent = `📍 Live GPS (${userLat.toFixed(3)}, ${userLon.toFixed(3)})`;
        locSelect.selectedIndex = 0;
      }

      if (myMap) myMap.setView([userLat, userLon], 13);
      await recalculateAllDistancesAndRender();
      showToast(`Found your location! Sorted ${allHospitals.length} selective hospitals by nearest distance.`);
    },
    () => {
      showToast("GPS permission denied. Using Nagpur center — or select your area in the dropdown.", "warning");
      recalculateAllDistancesAndRender();
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

async function syncHospitalsNow(isAutoPoll = false) {
  if (!window.JeevanSheetBackend) return;

  const syncBtn = document.getElementById("manualSyncBtn");
  if (syncBtn && !isAutoPoll) {
    syncBtn.disabled = true;
    syncBtn.textContent = "⟳ Syncing Sheet...";
  }

  const result = await window.JeevanSheetBackend.loadSelectiveHospitals();
  allHospitals = result.hospitals || [];

  await window.JeevanSheetBackend.enrichWithRoadDistances(userLat, userLon, allHospitals);
  updateNavbarSheetBadge(result);
  renderHomeLiveTelemetry(result);

  if (result.changed && isAutoPoll) {
    recentlyUpdatedHospitalIds = new Set(result.updatedIds || []);
    showToast(`Google Sheet updated: ${result.changes.slice(0, 2).join(", ")}`);
    setTimeout(() => {
      recentlyUpdatedHospitalIds.clear();
    }, 3000);
  } else if (!isAutoPoll && result.error) {
    showToast(result.error, "warning", 5000);
  } else if (!isAutoPoll && result.live) {
    showToast(`Synced ${allHospitals.length} selective hospitals from ${result.source}.`);
  }

  const lastSyncEl = document.getElementById("bookingLastSynced");
  if (lastSyncEl) {
    lastSyncEl.textContent = `${result.source} · Last Sync: ${result.syncedAt}`;
  }

  if (document.getElementById("hospitalList")) {
    applyFilters();
  }

  if (syncBtn && !isAutoPoll) {
    syncBtn.disabled = false;
    syncBtn.textContent = "⟳ Sync Google Sheet";
  }
}

function startSheetLiveSync() {
  if (!window.JeevanSheetBackend) return;
  const shouldSync =
    Boolean(document.getElementById("hospitalList")) ||
    Boolean(document.getElementById("homeStatHospitals")) ||
    Boolean(document.querySelector("[data-sheet-status-pill]"));

  if (!shouldSync) return;

  syncHospitalsNow(false);

  if (livePollTimer) clearInterval(livePollTimer);
  const pollMs = window.JeevanSheetBackend.getBackendConfig().pollIntervalMs;
  livePollTimer = setInterval(() => syncHospitalsNow(true), pollMs);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncHospitalsNow(true);
  });
}

// ============================================================================
// 4. APPOINTMENT BOOKING MODAL & DIGITAL WHATSAPP SLIP
// ============================================================================

let selectedBookingHospital = null;
let lastGeneratedSlip = null;

function bookSlot(hospitalName) {
  const match = allHospitals.find((h) => h.name === hospitalName);
  if (match) {
    openBookingModal(match.id);
  } else {
    showToast(`Booking request sent for ${hospitalName}.`);
  }
}

function openBookingModal(hospitalId) {
  const hos = allHospitals.find((h) => h.id === hospitalId);
  if (!hos) return;
  selectedBookingHospital = hos;

  const modal = document.getElementById("bookingModal");
  if (!modal) {
    alert(`Booking request sent for ${hos.name}.\nYou will receive a WhatsApp confirmation shortly!`);
    return;
  }

  const user = getCurrentUser() || {};
  document.getElementById("bookHosName").textContent = hos.name;
  document.getElementById("bookHosMeta").textContent = `${hos.area} · ${hos.distance} km away · OPD Fee: ₹${hos.consultationFee}`;
  document.getElementById("bookPatientName").value = user.name || "";
  document.getElementById("bookPatientPhone").value = user.mobile || "";
  document.getElementById("bookVisitDate").value = new Date().toISOString().split("T")[0];
  document.getElementById("bookReason").value = "";

  const needAmbCheck = document.getElementById("bookNeedAmbulance");
  if (needAmbCheck) {
    needAmbCheck.checked = false;
    needAmbCheck.disabled = !hos.ambulanceAvailable;
  }

  const formView = document.getElementById("bookingFormView");
  const slipView = document.getElementById("bookingSlipView");
  if (formView) formView.style.display = "block";
  if (slipView) slipView.style.display = "none";

  modal.style.display = "flex";
}

function closeBookingModal() {
  const modal = document.getElementById("bookingModal");
  if (modal) modal.style.display = "none";
}

async function confirmAppointmentBooking() {
  if (!selectedBookingHospital) return;
  const user = getCurrentUser() || {};
  const patientName = (document.getElementById("bookPatientName")?.value || "").trim();
  const patientPhone = (document.getElementById("bookPatientPhone")?.value || "").trim();
  const visitDate = document.getElementById("bookVisitDate")?.value || new Date().toISOString().split("T")[0];
  const slotTime = document.getElementById("bookTimeSlot")?.value || "10:30 AM - 11:00 AM";
  const visitType = document.getElementById("bookVisitType")?.value || "OPD Consultation";
  const needAmbulance = Boolean(document.getElementById("bookNeedAmbulance")?.checked);
  const reason = (document.getElementById("bookReason")?.value || "").trim() || "General checkup";

  if (!patientName || !patientPhone) {
    showToast("Please enter Patient Name and Mobile Number.", "error");
    return;
  }

  const bookingId = `JR-APT-${Math.floor(100000 + Math.random() * 900000)}`;
  const slip = {
    bookingId,
    jeevanID: user.jeevanID || "GUEST",
    patientName,
    patientPhone,
    hospitalId: selectedBookingHospital.id,
    hospitalName: selectedBookingHospital.name,
    hospitalArea: selectedBookingHospital.area,
    distanceKm: selectedBookingHospital.distance,
    visitDate,
    slotTime,
    visitType,
    needAmbulance,
    ambulancePhone: selectedBookingHospital.ambulancePhone || "",
    consultationFee: selectedBookingHospital.consultationFee,
    reason,
    createdAt: new Date().toLocaleString()
  };

  lastGeneratedSlip = slip;

  // Save locally in Booking History
  let bookings = [];
  try {
    bookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKINGS) || "[]");
  } catch (_) {}
  bookings.unshift(slip);
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));

  // Sync to Google Sheets Bookings tab if Apps Script is configured
  let sheetMsg = "Saved locally (connect Apps Script /exec URL to log directly into Google Sheet).";
  if (window.JeevanSheetBackend && window.JeevanSheetBackend.getBackendConfig().hasScriptUrl) {
    const res = await window.JeevanSheetBackend.postToGoogleSheet("createBooking", "Bookings", slip);
    if (res.ok) {
      sheetMsg = "Confirmed & synced live to Google Sheet (Bookings tab)!";
    }
  }

  // Render Slip UI
  const slipBody = document.getElementById("slipDetailsContainer");
  if (slipBody) {
    slipBody.innerHTML = `
      <div class="slip-row"><strong>Booking ID</strong><span class="mono">${escapeHtml(slip.bookingId)}</span></div>
      <div class="slip-row"><strong>Jeevan ID</strong><span class="mono">${escapeHtml(slip.jeevanID)}</span></div>
      <div class="slip-row"><strong>Patient</strong><span>${escapeHtml(slip.patientName)} (${escapeHtml(slip.patientPhone)})</span></div>
      <div class="slip-row"><strong>Hospital</strong><span>${escapeHtml(slip.hospitalName)}</span></div>
      <div class="slip-row"><strong>Visit Date & Slot</strong><span>${escapeHtml(slip.visitDate)} · ${escapeHtml(slip.slotTime)}</span></div>
      <div class="slip-row"><strong>Department / Type</strong><span>${escapeHtml(slip.visitType)}</span></div>
      <div class="slip-row"><strong>Ambulance Requested</strong><span>${slip.needAmbulance ? `YES (${escapeHtml(slip.ambulancePhone || "Desk Notified")})` : "No"}</span></div>
      <div class="slip-row"><strong>Estimated Fee</strong><span>₹${escapeHtml(slip.consultationFee)}</span></div>
    `;
  }

  const slipSyncNote = document.getElementById("slipSyncStatusNote");
  if (slipSyncNote) slipSyncNote.textContent = sheetMsg;

  document.getElementById("bookingFormView").style.display = "none";
  document.getElementById("bookingSlipView").style.display = "block";
  showToast(`Appointment ${bookingId} booked!`);
}

function sendSlipOnWhatsApp() {
  if (!lastGeneratedSlip) return;
  const s = lastGeneratedSlip;
  const text = [
    `*JEEVAN RATH — DIGITAL APPOINTMENT SLIP*`,
    `Booking ID: ${s.bookingId}`,
    `Jeevan ID: ${s.jeevanID}`,
    `Patient: ${s.patientName} (${s.patientPhone})`,
    `Hospital: ${s.hospitalName} (${s.hospitalArea})`,
    `Date & Slot: ${s.visitDate} | ${s.slotTime}`,
    `Type: ${s.visitType}`,
    `Ambulance Needed: ${s.needAmbulance ? "YES" : "No"}`,
    `Fee: Rs. ${s.consultationFee}`,
    `Notes: ${s.reason}`
  ].join("\n");

  const phone = (selectedBookingHospital && selectedBookingHospital.whatsappNumber) || "";
  const waUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(waUrl, "_blank", "noopener");
}

// ============================================================================
// 5. PROFILE PAGE & DIGITAL JEEVAN ID (profile.html)
// ============================================================================

function initProfilePage() {
  if (getCurrentPageName() !== "profile.html") return;
  const user = getCurrentUser();
  if (!user) return;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val || "-";
  };
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
  };

  setText("cardJeevanId", user.jeevanID);
  setText("cardUserName", user.name);
  setText("cardUserEmail", user.email);
  setText("cardUserMobile", user.mobile);
  setText("cardUserBlood", user.bloodGroup || "O+");
  setText("cardUserEmergency", user.emergencyContact || "Not Set");

  setVal("profName", user.name);
  setVal("profEmail", user.email);
  setVal("profMobile", user.mobile);
  setVal("profBloodGroup", user.bloodGroup || "O+");
  setVal("profEmergencyContact", user.emergencyContact || "");
  setVal("profAllergies", user.allergies || "");

  renderBookingHistoryList();
}

function saveProfileDetails() {
  const user = getCurrentUser();
  if (!user) return;

  user.name = (document.getElementById("profName")?.value || user.name).trim();
  user.email = (document.getElementById("profEmail")?.value || user.email).trim();
  user.bloodGroup = document.getElementById("profBloodGroup")?.value || "O+";
  user.emergencyContact = (document.getElementById("profEmergencyContact")?.value || "").trim();
  user.allergies = (document.getElementById("profAllergies")?.value || "").trim();

  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  initProfilePage();
  showToast("Profile & Digital Jeevan ID updated!");
}

function renderBookingHistoryList() {
  const container = document.getElementById("bookingHistoryList");
  if (!container) return;

  let bookings = [];
  try {
    bookings = JSON.parse(localStorage.getItem(STORAGE_KEYS.BOOKINGS) || "[]");
  } catch (_) {}

  if (bookings.length === 0) {
    container.innerHTML = `<p style="color:#64748b; padding:14px 0;">No hospital bookings yet. Visit <strong>Book Now</strong> to schedule an appointment.</p>`;
    return;
  }

  container.innerHTML = bookings
    .map(
      (b) => `
      <div class="booking-history-item">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
          <strong>${escapeHtml(b.hospitalName)}</strong>
          <span class="badge badge-success mono">${escapeHtml(b.bookingId)}</span>
        </div>
        <div style="font-size:0.85rem; color:#475569;">
          📅 ${escapeHtml(b.visitDate)} · ⏰ ${escapeHtml(b.slotTime)} · ${escapeHtml(b.visitType)}
        </div>
        <div style="font-size:0.8rem; color:#64748b; margin-top:4px;">
          Fee: ₹${escapeHtml(b.consultationFee)} ${b.needAmbulance ? "· 🚑 Ambulance Requested" : ""}
        </div>
      </div>
    `
    )
    .join("");
}

// ============================================================================
// 6. UNIVERSAL GOOGLE SHEETS BACKEND SETTINGS MODAL
// ============================================================================

function ensureSettingsModalExists() {
  if (document.getElementById("jrSettingsModal")) return;

  const modal = document.createElement("div");
  modal.id = "jrSettingsModal";
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content modal-lg">
      <span class="close-btn" onclick="closeSettingsModal()">&times;</span>
      <h3 style="font-size:1.35rem; font-weight:800; color:#071e38; margin-bottom:4px;">⚙️ Google Sheets Backend & Live Sync</h3>
      <p style="font-size:0.86rem; color:#64748b; margin-bottom:14px;">
        Changes you make in your Google Sheet (doctor availability, bed counts, ambulance count/number, blood stock, selective hospitals) automatically update Jeevan Rath in real time.
      </p>

      <div class="settings-tabs">
        <button type="button" class="settings-tab-btn active" onclick="switchSettingsTab('connect', this)">1. Connect Sheet</button>
        <button type="button" class="settings-tab-btn" onclick="switchSettingsTab('guide', this)">2. Sheet Columns & Setup</button>
      </div>

      <div id="settingsTabConnect">
        <div class="form-group">
          <label>Option A — Google Sheet URL or Sheet ID (Zero-Code Live Read):</label>
          <input type="text" id="cfgSheetInput" placeholder="https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit or paste Sheet ID">
        </div>
        <div class="input-row-2">
          <div class="form-group">
            <label>Sheet Tab Name:</label>
            <input type="text" id="cfgSheetTab" placeholder="Hospitals">
          </div>
          <div class="form-group">
            <label>Live Auto-Refresh Interval:</label>
            <select id="cfgPollInterval">
              <option value="10000">Every 10 seconds (Fastest)</option>
              <option value="15000">Every 15 seconds (Recommended)</option>
              <option value="30000">Every 30 seconds</option>
              <option value="60000">Every 60 seconds</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Option B — Google Apps Script Web App URL (/exec) for Two-Way Read + Booking Write:</label>
          <input type="text" id="cfgScriptUrl" placeholder="https://script.google.com/macros/s/.../exec">
        </div>
        <div id="cfgTestFeedback" style="display:none; padding:10px 12px; border-radius:10px; font-size:0.84rem; margin-bottom:12px;"></div>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <button type="button" class="btn btn-primary" onclick="saveAndApplySheetSettings()">💾 Save & Sync Now</button>
          <button type="button" class="btn btn-outline" onclick="testSheetSettings()">🔌 Test Connection</button>
          <button type="button" class="btn btn-teal" onclick="downloadSheetTemplate()">⬇️ Download Sheet CSV Template</button>
        </div>
      </div>

      <div id="settingsTabGuide" style="display:none; font-size:0.86rem; color:#334155; line-height:1.6;">
        <p style="margin-bottom:10px;"><strong>How selective Google Sheet hospitals work:</strong></p>
        <ul style="padding-left:18px; margin-bottom:12px;">
          <li>Only hospitals added as rows in your Google Sheet (with <code>Active = TRUE</code>) appear on the OpenStreetMap &amp; search results.</li>
          <li>Required columns: <code>Name</code>, <code>Area</code>, <code>Latitude</code>, <code>Longitude</code>, <code>Active</code>, <code>Specialties</code>, <code>Doctor_Availability</code>, <code>Available_Doctors_Count</code>, <code>Bed_Availability</code>, <code>Available_Beds</code>, <code>ICU_Beds</code>, <code>Ambulance_Available</code>, <code>Ambulance_Count</code>, <code>Ambulance_Phone</code>, <code>Blood_Available</code>, <code>Blood_Groups</code>.</li>
          <li>For Option A (Direct Sheet), click <strong>Share → Anyone with the link (Viewer)</strong> in Google Sheets and paste the Sheet link above.</li>
          <li>For Option B (Two-way bookings &amp; records), deploy <code>google-apps-script/Code.gs</code> as a Web App (Execute as: Me, Access: Anyone) and paste the <code>/exec</code> URL above.</li>
        </ul>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

function openSettingsModal() {
  ensureSettingsModalExists();
  const cfg = window.JeevanSheetBackend.getBackendConfig();
  document.getElementById("cfgSheetInput").value = cfg.sheetInput || "";
  document.getElementById("cfgSheetTab").value = cfg.sheetTab || "Hospitals";
  document.getElementById("cfgScriptUrl").value = cfg.scriptUrl || "";
  document.getElementById("cfgPollInterval").value = String(cfg.pollIntervalMs || 15000);
  const fb = document.getElementById("cfgTestFeedback");
  if (fb) fb.style.display = "none";
  document.getElementById("jrSettingsModal").style.display = "flex";
}

function closeSettingsModal() {
  const modal = document.getElementById("jrSettingsModal");
  if (modal) modal.style.display = "none";
}

function switchSettingsTab(tab, btn) {
  document.querySelectorAll(".settings-tab-btn").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  document.getElementById("settingsTabConnect").style.display = tab === "connect" ? "block" : "none";
  document.getElementById("settingsTabGuide").style.display = tab === "guide" ? "block" : "none";
}

async function testSheetSettings() {
  const sheetInput = document.getElementById("cfgSheetInput").value;
  const sheetTab = document.getElementById("cfgSheetTab").value || "Hospitals";
  const scriptUrl = document.getElementById("cfgScriptUrl").value;
  const fb = document.getElementById("cfgTestFeedback");

  fb.style.display = "block";
  fb.style.background = "#eff6ff";
  fb.style.color = "#1e3a8a";
  fb.textContent = "Testing connection to Google Sheets...";

  const res = await window.JeevanSheetBackend.testBackendConnection(scriptUrl, sheetInput, sheetTab);
  fb.style.background = res.ok ? "#d1fae5" : "#fee2e2";
  fb.style.color = res.ok ? "#065f46" : "#991b1b";
  fb.textContent = res.message;
}

async function saveAndApplySheetSettings() {
  const sheetInput = document.getElementById("cfgSheetInput").value.trim();
  const sheetTab = (document.getElementById("cfgSheetTab").value || "Hospitals").trim();
  const scriptUrl = document.getElementById("cfgScriptUrl").value.trim();
  const pollIntervalMs = parseInt(document.getElementById("cfgPollInterval").value, 10) || 15000;

  window.JeevanSheetBackend.saveBackendConfig({
    sheetInput,
    sheetTab,
    scriptUrl,
    pollIntervalMs
  });

  closeSettingsModal();
  startSheetLiveSync();
  showToast("Google Sheet settings saved & syncing live!");
}

function downloadSheetTemplate() {
  if (!window.JeevanSheetBackend) return;
  const csv = window.JeevanSheetBackend.generateCsvTemplate();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "jeevan-rath-hospitals-template.csv";
  a.click();
  URL.revokeObjectURL(url);
  showToast("Downloaded Google Sheet CSV template!");
}

// ============================================================================
// 7. BOOTSTRAP ON DOM READY
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  initBookingMapIfPresent();
  initProfilePage();
  startSheetLiveSync();
});

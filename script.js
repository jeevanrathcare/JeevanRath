// ==========================================
// 1. AUTHENTICATION (LOGIN / OTP)
// ==========================================
let generatedOTP = null; 

function sendOTP() {
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const mobile = document.getElementById('mobile').value;
    
    if(!name || !email || !mobile) {
        alert("Please fill all fields!");
        return;
    }

    generatedOTP = Math.floor(100000 + Math.random() * 900000);
    console.log("Mock OTP for testing: ", generatedOTP); 
    alert(`OTP sent to ${email}. Check console (F12) for mock OTP.`);

    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('otpForm').style.display = 'block';
    document.getElementById('displayEmail').innerText = email;
}

function verifyOTP() {
    const inputOTP = document.getElementById('otpInput').value;
    if(inputOTP == generatedOTP) {
        const mobile = document.getElementById('mobile').value;
        const jeevanID = "JEEVAN-" + mobile.slice(-4);
        
        const user = {
            name: document.getElementById('name').value,
            accountType: document.getElementById('accountType').value,
            year: document.getElementById('year').value,
            email: document.getElementById('email').value,
            mobile: mobile,
            jeevanID: jeevanID
        };
        localStorage.setItem('jeevanUser', JSON.stringify(user));
        
        alert("Login Successful!");
        window.location.href = 'home.html';
    } else {
        alert("Invalid OTP! Try again.");
    }
}

// Check Auth on Load
if(window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
    if(!localStorage.getItem('jeevanUser')) {
        window.location.href = 'index.html';
    }
}

// ==========================================
// 2. JEEVAN FILE (RECORDS & IMAGES)
// ==========================================
let records = JSON.parse(localStorage.getItem('jeevanRecords')) || [];
let currentImageData = null; // To store Base64 image string
let webcamStream = null; // To store webcam stream

function renderTable() {
    const tbody = document.getElementById('tableBody');
    if(!tbody) return;
    tbody.innerHTML = '';

    records.forEach((record, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${record.date}</td>
            <td>${record.hospital}</td>
            <td>
                ${record.image ? 
                    `<button class="view-btn" onclick="viewImage('${record.image}')">View File</button>` 
                    : 'No File'}
            </td>
            <td>${record.doctor}</td>
            <td>${record.disease}</td>
            <td>${record.fees}</td>
            <td>${record.paymentMode}</td>
            <td class="action-btns">
                <button class="edit-btn" onclick="editRecord(${index})">Edit</button>
                <button class="delete-btn" onclick="deleteRecord(${index})">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Modal Open/Close
function openAddModal() {
    document.getElementById('modalTitle').innerText = "Add New Record";
    document.getElementById('editIndex').value = "-1";
    document.getElementById('inputDate').value = "";
    document.getElementById('inputHospital').value = "";
    document.getElementById('inputDoctor').value = "";
    document.getElementById('inputDisease').value = "";
    document.getElementById('inputFees').value = "";
    document.getElementById('inputPayment').value = "Online";
    currentImageData = null;
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('webcamContainer').style.display = 'none';
    document.getElementById('recordModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('recordModal').style.display = 'none';
    stopWebcam();
}

// Webcam Logic (Back Camera Fixed)
function startWebcam() {
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('webcamContainer').style.display = 'block';
    
    // Back camera force karne ke liye facingMode add kiya hai
    const constraints = { 
        video: { 
            facingMode: "environment" 
        } 
    };

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia(constraints)
            .then(function (stream) {
                webcamStream = stream;
                document.getElementById('webcamVideo').srcObject = stream;
            })
            .catch(function (error) {
                // Agar phone back camera support nahi karta, toh default try karega
                navigator.mediaDevices.getUserMedia({ video: true })
                    .then(function (stream) {
                        webcamStream = stream;
                        document.getElementById('webcamVideo').srcObject = stream;
                    })
                    .catch(function (err) {
                        showToast("Camera access denied or not found.", true);
                    });
            });
    }
}

function stopWebcam() {
    if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
        webcamStream = null;
    }
}

function capturePhoto() {
    const video = document.getElementById('webcamVideo');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    
    currentImageData = canvas.toDataURL('image/jpeg');
    
    const preview = document.getElementById('imagePreview');
    preview.src = currentImageData;
    preview.style.display = 'block';
    
    document.getElementById('webcamContainer').style.display = 'none';
    stopWebcam();
}
// Gallery Upload Logic
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            currentImageData = e.target.result;
            const preview = document.getElementById('imagePreview');
            preview.src = currentImageData;
            preview.style.display = 'block';
            document.getElementById('webcamContainer').style.display = 'none';
            stopWebcam();
        };
        reader.readAsDataURL(file);
    }
}

// Save Record (Add or Edit)
function saveRecord() {
    const index = document.getElementById('editIndex').value;
    const date = document.getElementById('inputDate').value;
    const hospital = document.getElementById('inputHospital').value;
    const doctor = document.getElementById('inputDoctor').value;
    const disease = document.getElementById('inputDisease').value;
    const fees = document.getElementById('inputFees').value;
    const paymentMode = document.getElementById('inputPayment').value;
    
    if(!date || !hospital) {
        alert("Please fill Date and Hospital Name at least.");
        return;
    }

    const newRecord = {
        date, hospital, doctor, disease, fees, paymentMode, 
        image: currentImageData 
    };

    if(index == "-1") {
        // Add new
        records.push(newRecord);
    } else {
        // Edit existing
        records[index] = newRecord;
    }

    localStorage.setItem('jeevanRecords', JSON.stringify(records));
    closeModal();
    renderTable();
}

// Edit Record
function editRecord(index) {
    const record = records[index];
    document.getElementById('modalTitle').innerText = "Edit Record";
    document.getElementById('editIndex').value = index;
    
    document.getElementById('inputDate').value = record.date;
    document.getElementById('inputHospital').value = record.hospital;
    document.getElementById('inputDoctor').value = record.doctor;
    document.getElementById('inputDisease').value = record.disease;
    document.getElementById('inputFees').value = record.fees;
    document.getElementById('inputPayment').value = record.paymentMode;
    
    currentImageData = record.image;
    
    const preview = document.getElementById('imagePreview');
    if(currentImageData) {
        preview.src = currentImageData;
        preview.style.display = 'block';
    } else {
        preview.style.display = 'none';
    }
    
    document.getElementById('webcamContainer').style.display = 'none';
    document.getElementById('recordModal').style.display = 'flex';
}

// Delete Record
function deleteRecord(index) {
    if(confirm("Kya aap is record ko delete karna chahte hain?")) {
        records.splice(index, 1);
        localStorage.setItem('jeevanRecords', JSON.stringify(records));
        renderTable();
    }
}

// View Full Screen Image
function viewImage(imageSrc) {
    document.getElementById('fullScreenImage').src = imageSrc;
    document.getElementById('imageViewerModal').style.display = 'flex';
}

function closeImageViewer() {
    document.getElementById('imageViewerModal').style.display = 'none';
}

// Initial Render
if(document.getElementById('tableBody')) {
    renderTable();
}
// ==========================================
// 4. BOOKING PAGE (NAGPUR OPENSTREETMAP & APIs)
// ==========================================

let allHospitals = []; // To store all fetched data
let myMap = null; // Map variable
let userLat = 21.1458; // Default Nagpur Center
let userLon = 79.0882;

// 1. Initialize Map & Load Hospitals
if(document.getElementById('map')) {
    // Leaflet Map Setup (OpenStreetMap)
    myMap = L.map('map').setView([userLat, userLon], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(myMap);

    // Load all Nagpur hospitals by default via Overpass API
    fetchNagpurHospitals();
}

// 2. Fetch Default Hospitals from Overpass API
async function fetchNagpurHospitals() {
    const overpassUrl = `https://overpass-api.de/api/interpreter?data=[out:json];node["amenity"="hospital"](21.0300,78.9500,21.2600,79.2200);out;`;
    
    try {
        const response = await fetch(overpassUrl);
        const data = await response.json();
        
        allHospitals = data.elements.map(node => {
            return {
                name: node.tags.name || "Unknown Hospital",
                address: (node.tags["addr:street"] || node.tags["addr:suburb"] || "Nagpur Area"),
                specialty: node.tags["healthcare:speciality"] || "General",
                lat: node.lat,
                lon: node.lon
            };
        });
        
        calculateDistancesAndRender();
    } catch (error) {
        console.error("Overpass API Error:", error);
        // Fallback mock data if API fails
        allHospitals = [
            { name: "AIIMS Nagpur", address: "MIHAN", specialty: "General", lat: 21.0563, lon: 79.0508 },
            { name: "GMC Nagpur", address: "Hanuman Nagar", specialty: "General", lat: 21.1353, lon: 79.1000 },
            { name: "Wockhardt Hospital", address: "Dhantoli", specialty: "Heart", lat: 21.1320, lon: 79.0850 }
        ];
        calculateDistancesAndRender();
    }
}

// 3. Distance Calculation (Haversine Formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(1); // Return distance in km
}

// 4. Calculate Distances and Render
function calculateDistancesAndRender() {
    allHospitals.forEach(hos => {
        hos.distance = parseFloat(calculateDistance(userLat, userLon, hos.lat, hos.lon));
    });
    
    // Always sort nearest to farthest
    allHospitals.sort((a, b) => a.distance - b.distance);
    
    applyFilters();
}

// 5. Render Hospital List UI
function renderHospitals(hospitals) {
    const listDiv = document.getElementById('hospitalList');
    listDiv.innerHTML = '';

    if(hospitals.length === 0) {
        listDiv.innerHTML = '<p style="text-align:center;">No hospitals found in this area/filter.</p>';
        return;
    }

    hospitals.forEach(hos => {
        const card = document.createElement('div');
        card.className = 'hospital-card';
        card.innerHTML = `
            <h3>${hos.name}</h3>
            <p><strong>📍 Location:</strong> ${hos.address}</p>
            <p><span class="badge">${hos.specialty}</span> | <strong>${hos.distance} km away</strong></p>
            <div class="hospital-actions">
                <button class="btn-book" onclick="bookSlot('${hos.name}')">Book Appointment</button>
            </div>
        `;
        listDiv.appendChild(card);
    });
}

// 6. Apply Filters
function applyFilters() {
    const distFilter = document.getElementById('filterDistance').value;
    const specFilter = document.getElementById('filterSpecialty').value;
    
    let filtered = allHospitals;

    // Distance Filter
    if(distFilter === 'short') filtered = filtered.filter(h => h.distance <= 4);
    if(distFilter === 'medium') filtered = filtered.filter(h => h.distance > 4 && h.distance <= 10);
    if(distFilter === 'long') filtered = filtered.filter(h => h.distance > 10 && h.distance <= 18);

    // Specialty Filter
    if(specFilter !== 'all') {
        filtered = filtered.filter(h => h.specialty.toLowerCase().includes(specFilter.toLowerCase()) || 
                                        (h.name.toLowerCase().includes(specFilter.toLowerCase())));
    }

    renderHospitals(filtered);
}

// 7. Live Search using Photon API
async function searchHospital(event) {
    const query = document.getElementById('searchInput').value;
    if(query.length < 3) return; // Search only if 3+ characters

    const photonUrl = `https://photon.komoot.io/api/?q=${query}&lat=21.1458&lon=79.0882&bbox=78.9500,21.0300,79.2200,79.2600&limit=30`;

    try {
        const response = await fetch(photonUrl);
        const data = await response.json();
        
        let searchResults = data.features
            .filter(f => f.properties.countrycode === "IN" && f.properties.name)
            .map(f => {
                return {
                    name: f.properties.name,
                    address: f.properties.street || f.properties.city || "Nagpur Area",
                    specialty: f.properties.osm_value || "General",
                    lat: f.geometry.coordinates[1],
                    lon: f.geometry.coordinates[0]
                };
            });

        // If search returns results, show them directly
        if(searchResults.length > 0) {
            allHospitals = searchResults;
            calculateDistancesAndRender();
        }
    } catch (error) {
        console.error("Search API Error:", error);
    }
}

// 8. Get User Location
function getLocationAndSearch() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLat = position.coords.latitude;
                userLon = position.coords.longitude;
                alert("Location Found! Calculating distances...");
                
                // Center map on user
                if(myMap) myMap.setView([userLat, userLon], 13);
                
                // Re-calculate distances from new location
                calculateDistancesAndRender();
            },
            (error) => {
                alert("Location access denied. Showing default Nagpur center.");
            }
        );
    } else {
        alert("Geolocation is not supported by this browser.");
    }
}

// 9. Booking Alert
function bookSlot(hospitalName) {
    // Yaha aap WhatsApp API link laga sakte hain
    alert(`Booking request sent for ${hospitalName}.\nYou will receive a WhatsApp confirmation shortly!`);
}

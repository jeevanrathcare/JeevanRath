// ==========================================
// 1. AUTHENTICATION (LOGIN / OTP)
// ==========================================
let generatedOTP = null; // Backend me isko secure karna hoga

function sendOTP() {
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const mobile = document.getElementById('mobile').value;
    
    if(!name || !email || !mobile) {
        alert("Please fill all fields!");
        return;
    }

    // Mocking OTP sending (Real implementation requires Backend/EmailJS)
    generatedOTP = Math.floor(100000 + Math.random() * 900000);
    console.log("Mock OTP for testing: ", generatedOTP); // Isko console me dekh lena testing ke liye
    alert(`OTP sent to ${email}. (Check console for mock OTP)`);

    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('otpForm').style.display = 'block';
    document.getElementById('displayEmail').innerText = email;
}

function verifyOTP() {
    const inputOTP = document.getElementById('otpInput').value;
    if(inputOTP == generatedOTP) {
        // Generate Jeevan ID (Name-XXYY from mobile)
        const mobile = document.getElementById('mobile').value;
        const jeevanID = "JEEVAN-" + mobile.slice(-4);
        
        // Save to LocalStorage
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

// Check Auth on Load (Except index.html)
if(window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
    if(!localStorage.getItem('jeevanUser')) {
        window.location.href = 'index.html';
    }
}


// ==========================================
// 2. JEEVAN FILE (LOCAL STORAGE TABLE)
// ==========================================
let records = JSON.parse(localStorage.getItem('jeevanRecords')) || [];

function renderTable() {
    const tbody = document.getElementById('tableBody');
    if(!tbody) return;
    tbody.innerHTML = '';

    records.forEach((record, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${record.date}</td>
            <td>${record.hospital}</td>
            <td>${record.prescription ? '📎 Uploaded' : 'None'}</td>
            <td>${record.doctor}</td>
            <td>${record.disease}</td>
            <td>${record.fees}</td>
            <td>${record.paymentMode}</td>
            <td>
                <button onclick="deleteRecord(${index})" style="color:red;">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function addNewRow() {
    const date = prompt("Enter Date (YYYY-MM-DD):");
    const hospital = prompt("Enter Hospital Name:");
    const doctor = prompt("Enter Doctor Name:");
    const disease = prompt("Enter Disease:");
    const fees = prompt("Enter Fees:");
    const paymentMode = prompt("Enter Payment Mode (Online/Offline):");
    
    if(date && hospital) {
        records.push({ date, hospital, doctor, disease, fees, paymentMode, prescription: true });
        localStorage.setItem('jeevanRecords', JSON.stringify(records));
        renderTable();
    }
}

function deleteRecord(index) {
    if(confirm("Delete this record?")) {
        records.splice(index, 1);
        localStorage.setItem('jeevanRecords', JSON.stringify(records));
        renderTable();
    }
}

if(document.getElementById('tableBody')) {
    renderTable();
}


// ==========================================
// 3. BOOKING PAGE (GOOGLE MAPS & SEARCH)
// ==========================================
// Mock Data representing Google Sheets Database (Hospitals)
const mockHospitals = [
    { id: 1, name: "Nandanwar Hospital", address: "Civil Lines", distance: 2, beds: true, blood: "O+, B+", ambulance: "9876543210", doctors: "Dr. A. Sharma" },
    { id: 2, name: "City Care Hospital", address: "Main Road", distance: 5, beds: false, blood: "None", ambulance: "None", doctors: "Dr. B. Verma" },
    { id: 3, name: "LifeLine Hospital", address: "Sector 4", distance: 8, beds: true, blood: "O-", ambulance: "9123456780", doctors: "Dr. C. Gupta" }
];

function getLocationAndSearch() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                // Yaha aap Google Maps API lagayenge (Lat/Lng se nearby fetch karne ke liye)
                alert(`Location Found! Lat: ${position.coords.latitude}, Lng: ${position.coords.longitude}. Showing results...`);
                renderHospitals(mockHospitals); // Fetching mock data
            },
            (error) => {
                alert("Location access denied or error. Showing default list.");
                renderHospitals(mockHospitals);
            }
        );
    } else {
        alert("Geolocation is not supported by this browser.");
    }
}

function renderHospitals(hospitals) {
    const listDiv = document.getElementById('hospitalList');
    if(!listDiv) return;
    listDiv.innerHTML = '';

    // Apply Filters (Basic Example)
    const filterBed = document.getElementById('filterBed').value;
    let filteredData = hospitals;

    if(filterBed === 'yes') {
        filteredData = filteredData.filter(h => h.beds === true);
    }

    filteredData.forEach(hos => {
        const card = document.createElement('div');
        card.className = 'hospital-card';
        card.innerHTML = `
            <h3>${hos.name}</h3>
            <p><strong>Location:</strong> ${hos.address} (${hos.distance} km away)</p>
            <p><strong>Doctors:</strong> ${hos.doctors}</p>
            <p><strong>Blood:</strong> ${hos.blood} | <strong>Beds:</strong> ${hos.beds ? 'Available' : 'Full'}</p>
            <p><strong>Ambulance:</strong> ${hos.ambulance !== 'None' ? 'Available' : 'Not Available'}</p>
            <div class="hospital-actions">
                <button class="btn-book" onclick="bookSlot('${hos.name}')">Book Slot</button>
                ${hos.ambulance !== 'None' ? `<button class="btn-call" onclick="callDriver('${hos.ambulance}')">Call Driver</button>` : ''}
            </div>
        `;
        listDiv.appendChild(card);
    });
}

function bookSlot(hospitalName) {
    // Yaha aapka WhatsApp API link aayega
    // e.g., window.open('https://wa.me/91XXXXXXXXXX?text=...')
    alert(`Slot Booking request sent for ${hospitalName}. You will receive a WhatsApp confirmation shortly!`);
}

function callDriver(number) {
    window.location.href = `tel:${number}`;
}

// Filter Event Listeners (Page 4)
if(document.getElementById('filterBed')) {
    document.getElementById('filterBed').addEventListener('change', () => renderHospitals(mockHospitals));
}

// ==========================================
// 4. PROFILE PAGE (Mock - Since no HTML provided)
// ==========================================
// Agar aap profile.html banate hain toh usme user data fetch kar sakte hain:
// const user = JSON.parse(localStorage.getItem('jeevanUser'));
// console.log(user.name, user.jeevanID);

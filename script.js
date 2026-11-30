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

// Webcam Logic
function startWebcam() {
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('webcamContainer').style.display = 'block';
    
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(function (stream) {
                webcamStream = stream;
                document.getElementById('webcamVideo').srcObject = stream;
            })
            .catch(function (error) {
                alert("Webcam access denied or not found.");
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

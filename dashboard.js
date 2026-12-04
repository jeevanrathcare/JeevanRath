// ==========================================
// 1. CALENDAR LOGIC
// ==========================================
const calendarGrid = document.getElementById('calendarGrid');
const monthYearDisplay = document.getElementById('monthYear');
let currentDate = new Date();
let today = new Date();

function renderCalendar(date) {
    calendarGrid.innerHTML = '';
    const year = date.getFullYear();
    const month = date.getMonth();
    
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    monthYearDisplay.innerText = `${months[month]} ${year}`;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Days of week (SUN to SAT)
    const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
    days.forEach(day => {
        const div = document.createElement('div');
        div.className = 'cal-day-name';
        div.innerText = day;
        calendarGrid.appendChild(div);
    });

    // Empty slots for first day
    for (let i = 0; i < firstDay; i++) {
        const div = document.createElement('div');
        div.className = 'cal-date empty';
        calendarGrid.appendChild(div);
    }

    // Actual dates
    for (let i = 1; i <= daysInMonth; i++) {
        const div = document.createElement('div');
        div.className = 'cal-date';
        div.innerText = i;
        
        // Highlight today
        if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            div.classList.add('today');
        }
        calendarGrid.appendChild(div);
    }
}

document.getElementById('prevMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar(currentDate);
});

document.getElementById('nextMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar(currentDate);
});

renderCalendar(currentDate);

// ==========================================
// 2. TIMER & CLOCK LOGIC (24 Hours)
// ==========================================
function updateClock() {
    const now = new Date();
    
    // Digital Clock
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
    document.getElementById('currentDateTime').innerText = now.toLocaleDateString('en-US', options);

    // 24-Hour Shift Timer (Calculating time since midnight)
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    
    document.getElementById('timerDisplay').innerText = `${hours}:${minutes}:${seconds}`;
}
setInterval(updateClock, 1000);
updateClock();

// ==========================================
// 3. LOCK / UNLOCK LOGIC
// ==========================================
// Saare inputs ko by default read-only/disabled kar denge taaki galti se change na ho
const lockableFields = ['ambulance', 'blood', 'bed', 'doctor', 'services', 'receptionist'];

lockableFields.forEach(field => {
    let inputElement = document.getElementById(`${field}Status`) || document.getElementById(`${field}List`) || document.getElementById(`${field}Num`);
    if(inputElement) inputElement.disabled = true;
    document.getElementById(`lock-${field}`).classList.add('locked');
    document.getElementById(`lock-${field}`).innerHTML = '<i class="fa-solid fa-lock"></i> Locked';
});

function toggleLock(fieldId) {
    const btn = document.getElementById(`lock-${fieldId}`);
    const inputElement = document.getElementById(`${fieldId}Status`) || document.getElementById(`${fieldId}List`) || document.getElementById(`${fieldId}Num`);
    const msg = btn.nextElementSibling;

    if (btn.classList.contains('locked')) {
        // Unlock
        btn.classList.remove('locked');
        btn.classList.add('unlocked');
        btn.innerHTML = '<i class="fa-solid fa-lock-open"></i> Unlock';
        if(inputElement) inputElement.disabled = false;
        msg.style.display = 'block';
    } else {
        // Lock
        btn.classList.add('locked');
        btn.classList.remove('unlocked');
        btn.innerHTML = '<i class="fa-solid fa-lock"></i> Locked';
        if(inputElement) inputElement.disabled = true;
        msg.style.display = 'none';
    }
}

// Status Change (Open/Close)
document.getElementById('hospStatus').addEventListener('change', function() {
    document.getElementById('closeTimeGroup').style.display = this.value === 'close' ? 'block' : 'none';
});

// ==========================================
// 4. SAVE DATA (LocalStorage for now)
// ==========================================
function saveDashboardData() {
    const data = {
        hospitalName: document.getElementById('hospName').value,
        date: document.getElementById('hospDate').value,
        status: document.getElementById('hospStatus').value,
        closeTime: document.getElementById('hospCloseTime').value,
        ambulance: document.getElementById('ambulanceStatus').value,
        driver: document.getElementById('driverNumber').value,
        blood: document.getElementById('bloodStatus').value,
        bloodTypes: document.getElementById('bloodTypes').value,
        bed: document.getElementById('bedStatus').value,
        doctor: document.getElementById('doctorStatus').value,
        services: document.getElementById('servicesList').value,
        receptionist: document.getElementById('receptionistNum').value
    };

    localStorage.setItem('hospitalDashboardData', JSON.stringify(data));
    alert("Dashboard Details Saved Successfully! (Google Sheet me baad me jodega)");
}

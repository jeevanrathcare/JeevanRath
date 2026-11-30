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
        window.location.href = 'home.html'; // Ye link check karein
    } else {
        alert("Invalid OTP! Try again.");
    }
}

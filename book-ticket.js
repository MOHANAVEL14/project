import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getFirestore, doc, getDoc, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

// Firebase Config
const firebaseConfig = {
    apiKey: "AIzaSyBloB9afFkfiMnxjQFH5N0WCehAsqWJ0oc",
    authDomain: "event-hub-439ab.web.app",
    projectId: "event-hub-439ab",
    storageBucket: "event-hub-439ab.firebasestorage.app", 
    messagingSenderId: "1099014263723",
    appId: "1:1099014263723:web:034962c3e732fe48c038ee",
    measurementId: "G-5829WVGYZB"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// DOM Elements
const loadingState = document.getElementById('loadingState');
const bookingContent = document.getElementById('bookingContent');
const errorState = document.getElementById('errorState');

const eventHero = document.getElementById('eventHero');
const eventTitle = document.getElementById('eventTitle');
const eventDateDisplay = document.getElementById('eventDateDisplay');
const eventLocationDisplay = document.getElementById('eventLocationDisplay');

const bookingForm = document.getElementById('bookingForm');
const submitBtn = document.getElementById('submitBtn');
const successModal = document.getElementById('successModal');

// Form Inputs
const fullNameInput = document.getElementById('fullName');
const emailInput = document.getElementById('email');

let currentEventId = null;
let currentEventName = null;
let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUser = user;
            loadBookingPage();
            // Pre-fill user data if available
            if (user.displayName) fullNameInput.value = user.displayName;
            if (user.email) emailInput.value = user.email;
        } else {
            const urlParams = new URLSearchParams(window.location.search);
            const eventId = urlParams.get('id');
            alert("You must be logged in to book a ticket!");
            window.location.href = `login/login.html?redirect=../book-ticket.html?id=${eventId || ''}`;
        }
    });
});

async function loadBookingPage() {
    // 1. Get Event ID from URL query parameters
    const urlParams = new URLSearchParams(window.location.search);
    currentEventId = urlParams.get('id');

    if (!currentEventId) {
        showError();
        return;
    }

    try {
        // 2. Fetch the document from Firestore 'event_requests'
        const docRef = doc(db, "event_requests", currentEventId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().status === 'approved') {
            const data = docSnap.data();
            renderEventHeader(data);
        } else {
            // Event doesn't exist or isn't approved
            showError();
        }
    } catch (error) {
        console.error("Error fetching event for booking:", error);
        showError();
    }
}

function renderEventHeader(event) {
    loadingState.classList.add('hidden');
    bookingContent.classList.remove('hidden');

    currentEventName = event.eventName || event.title || "Untitled Event";
    const rawDate = event.eventDate || event.date || "TBD";
    const location = event.eventLocation || event.location || "TBD";

    // Format Date beautifully
    let formattedDate = rawDate;
    if (rawDate !== "TBD") {
        const dateObj = new Date(rawDate + 'T00:00:00');
        formattedDate = dateObj.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }

    // Update DOM
    eventTitle.textContent = currentEventName;
    eventDateDisplay.textContent = formattedDate;
    eventLocationDisplay.textContent = location;

    // Set Image Background 
    if (event.imageUrl) {
        eventHero.style.backgroundImage = `url('${event.imageUrl}')`;
    } else {
        eventHero.style.backgroundImage = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
    }
}

function showError() {
    loadingState.classList.add('hidden');
    bookingContent.classList.add('hidden');
    errorState.classList.remove('hidden');
}

// Handle Form Submission
bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Disable button to prevent double submission
    submitBtn.disabled = true;
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin text-xl"></i> Processing...';
    submitBtn.classList.add('opacity-75', 'cursor-not-allowed');

    const bookingData = {
        eventId: currentEventId,
        eventName: currentEventName,
        userId: currentUser.uid,
        fullName: fullNameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: document.getElementById('phone').value.trim(),
        ticketCount: parseInt(document.getElementById('ticketCount').value),
        notes: document.getElementById('notes').value.trim(),
        bookingDate: serverTimestamp(),
        status: 'confirmed'
    };

    try {
        // Store booking in 'bookings' collection
        await addDoc(collection(db, "bookings"), bookingData);
        
        // Show success modal
        successModal.classList.remove('hidden');
        
    } catch (error) {
        console.error("Error submitting booking:", error);
        alert("Failed to confirm booking. Please try again.");
        // Re-enable button
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
        submitBtn.classList.remove('opacity-75', 'cursor-not-allowed');
    }
});

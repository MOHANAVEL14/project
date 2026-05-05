import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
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
const eventContent = document.getElementById('eventContent');
const errorState = document.getElementById('errorState');

const eventHero = document.getElementById('eventHero');
const eventTitle = document.getElementById('eventTitle');
const eventBadge = document.getElementById('eventBadge');
const eventHeroDate = document.getElementById('eventHeroDate');
const eventDescription = document.getElementById('eventDescription');

const eventLocationDisplay = document.getElementById('eventLocationDisplay');
const eventDateDisplay = document.getElementById('eventDateDisplay');
const eventEmailDisplay = document.getElementById('eventEmailDisplay');
const eventPhoneDisplay = document.getElementById('eventPhoneDisplay');
const bookNowBtn = document.getElementById('bookNowBtn');

async function loadEventDetails() {
    // 1. Get Event ID from URL query parameters
    const urlParams = new URLSearchParams(window.location.search);
    const eventId = urlParams.get('id');

    if (!eventId) {
        showError();
        return;
    }

    try {
        // 2. Fetch the document from Firestore 'event_requests' branch 
        // (Since all approved events remain in event_requests with status: 'approved')
        const docRef = doc(db, "event_requests", eventId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().status === 'approved') {
            const data = docSnap.data();
            renderEvent(data);
        } else {
            // Event doesn't exist or isn't approved
            showError();
        }
    } catch (error) {
        console.error("Error fetching event details:", error);
        showError();
    }
}

function renderEvent(event) {
    // Hide loading, show content
    loadingState.classList.add('hidden');
    eventContent.classList.remove('hidden');

    // Populate Data
    const title = event.eventName || event.title || "Untitled Event";
    const type = event.eventType || event.category || "General Event";
    const rawDate = event.eventDate || event.date || "TBD";
    const location = event.eventLocation || event.location || "TBD";

    // Format Date beautifully
    let formattedDate = rawDate;
    if (rawDate !== "TBD") {
        const dateObj = new Date(rawDate + 'T00:00:00');
        formattedDate = dateObj.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }

    // Update DOM
    eventTitle.textContent = title;
    eventBadge.textContent = type;
    eventHeroDate.textContent = formattedDate;
    eventDateDisplay.textContent = formattedDate;
    eventLocationDisplay.textContent = location;
    
    // Links & Contacts (Handle potential undefined fields cleanly)
    if(event.organizerEmail) {
        eventEmailDisplay.textContent = event.organizerEmail;
        eventEmailDisplay.href = `mailto:${event.organizerEmail}`;
    } else {
        eventEmailDisplay.textContent = "Not Provided";
        eventEmailDisplay.removeAttribute('href');
        eventEmailDisplay.classList.remove('text-blue-600', 'hover:underline');
        eventEmailDisplay.classList.add('text-gray-500');
    }

    if(event.organizerPhone) {
        eventPhoneDisplay.textContent = event.organizerPhone;
        eventPhoneDisplay.href = `tel:${event.organizerPhone}`;
    } else {
        eventPhoneDisplay.textContent = "Not Provided";
        eventPhoneDisplay.removeAttribute('href');
        eventPhoneDisplay.classList.remove('text-blue-600', 'hover:underline');
        eventPhoneDisplay.classList.add('text-gray-500');
    }

    // Set Image Background 
    // Fallback to a gradient if no image URL is supplied
    if (event.imageUrl) {
        eventHero.style.backgroundImage = `url('${event.imageUrl}')`;
    } else {
        eventHero.style.backgroundImage = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
    }

    // Description fallback
    if (event.description) {
        eventDescription.textContent = event.description;
    }

    // Book Now functionality
    bookNowBtn.addEventListener('click', () => {
        const urlParams = new URLSearchParams(window.location.search);
        const eventId = urlParams.get('id');
        window.location.href = `book-ticket.html?id=${eventId || ''}`;
    });
}

function showError() {
    loadingState.classList.add('hidden');
    eventContent.classList.add('hidden');
    errorState.classList.remove('hidden');
}

// Initial Call
document.addEventListener('DOMContentLoaded', () => {
    onAuthStateChanged(auth, (user) => {
        if (user) {
            loadEventDetails();
        } else {
            const urlParams = new URLSearchParams(window.location.search);
            const eventId = urlParams.get('id');
            alert("You must be logged in to view event details!");
            window.location.href = `login/login.html?redirect=../event-details.html?id=${eventId || ''}`;
        }
    });
});

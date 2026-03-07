import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { 
    getFirestore,
    collection,
    query,
    where,
    getDocs
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js"; 

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBloB9afFkfiMnxjQFH5N0WCehAsqWJ0oc",
    authDomain: "event-hub-439ab.firebaseapp.com",
    projectId: "event-hub-439ab",
    storageBucket: "event-hub-439ab.firebasestorage.app",
    messagingSenderId: "1099014263723",
    appId: "1:1099014263723:web:034962c3e732fe48c038ee",
    measurementId: "G-5829WVGYZB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const eventsContainer = document.getElementById('eventsContainer');
const searchForm = document.getElementById('eventSearchForm');
const searchInput = document.getElementById('searchInput');
const locationInput = document.getElementById('locationInput');
const categorySelect = document.getElementById('categorySelect');
const dateInput = document.getElementById('dateInput');
const resultCount = document.getElementById('resultCount');

let events = []; // Array to hold dynamic events

// Function to render events
function renderEvents(eventsToRender) {
    eventsContainer.innerHTML = ''; // Clear existing

    if (eventsToRender.length === 0) {
        eventsContainer.innerHTML = '<div class="no-results">No events found matching your criteria.</div>';
        resultCount.textContent = '0 events found';
        return;
    }

    resultCount.textContent = `${eventsToRender.length} event${eventsToRender.length !== 1 ? 's' : ''} found`;

    eventsToRender.forEach(event => {
        const eventCard = document.createElement('div');
        eventCard.className = 'event-card';
        
        // Use a generic gradient and badge if none are provided dynamically
        const imageColor = event.imageColor || "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)";
        const badgeText = event.badge || event.eventType || "Event";
        
        eventCard.innerHTML = `
            <div class="event-image" style="background: ${imageColor};">
                <span class="event-badge">${badgeText}</span>
            </div>
            <div class="event-content">
                <h3>${event.eventName || event.title}</h3>
                <p class="event-date">📅 ${event.eventDate || event.date}</p>
                <p class="event-location">📍 ${event.eventLocation || event.location}</p>
                <p class="event-description" style="font-size: 0.9em; color: #666; margin-bottom: 10px;">${event.description || 'Join us for this amazing event!'}</p>
                <button class="btn btn-small btn-primary" onclick="alert('Booking feature coming soon for: ${event.eventName || event.title}')">View Details</button>
            </div>
        `;
        
        eventsContainer.appendChild(eventCard);
    });
}

// Fetch events from Firebase
async function loadEvents() {
    eventsContainer.innerHTML = '<div class="no-results">Loading events...</div>';
    try {
        const q = query(collection(db, "event_requests"), where("status", "==", "approved"));
        const querySnapshot = await getDocs(q);
        
        events = [];
        querySnapshot.forEach((doc) => {
            events.push({ id: doc.id, ...doc.data() });
        });
        
        // 1. Check for URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const searchLocation = urlParams.get('location');
        const searchDate = urlParams.get('date');
        const searchCat = urlParams.get('category');
        
        if (searchLocation) locationInput.value = searchLocation;
        if (searchDate) dateInput.value = searchDate;
        if (searchCat) categorySelect.value = searchCat;

        // 2. Either apply the filter if parameters exist, or render all
        if (searchLocation || searchDate || searchCat) {
            filterEvents();
        } else {
            renderEvents(events);
        }
        
    } catch (error) {
        console.error("Error fetching events:", error);
        eventsContainer.innerHTML = '<div class="no-results">Error loading events. Please try again later.</div>';
    }
}

// Initial fetch
loadEvents();

// Filter function
function filterEvents(e) {
    if(e) e.preventDefault(); // Prevent form submission if triggered by submit

    const searchTerm = searchInput.value.toLowerCase();
    const locationTerm = locationInput.value.toLowerCase();
    const selectedCategory = categorySelect.value;
    const selectedDate = dateInput.value;

    const filteredEvents = events.filter(event => {
        const title = (event.eventName || event.title || "").toLowerCase();
        const description = (event.description || "").toLowerCase();
        const matchesName = title.includes(searchTerm) || description.includes(searchTerm);
        
        // Location check
        const location = (event.eventLocation || event.location || "").toLowerCase();
        const matchesLocation = location.includes(locationTerm);

        // Category check
        const category = event.eventType || event.category;
        const matchesCategory = selectedCategory === '' || selectedCategory === 'all' || selectedCategory === 'all categories' || category === selectedCategory;
        
        // Date check (if selected)
        let matchesDate = true;
        if (selectedDate) {
            const date = event.eventDate || event.date;
            matchesDate = date === selectedDate;
        }

        return matchesName && matchesLocation && matchesCategory && matchesDate;
    });

    renderEvents(filteredEvents);
}

// Event Listeners
searchForm.addEventListener('submit', filterEvents);
searchInput.addEventListener('input', filterEvents);
locationInput.addEventListener('input', filterEvents);
categorySelect.addEventListener('change', filterEvents);
dateInput.addEventListener('change', filterEvents);

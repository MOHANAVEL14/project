import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { 
    getFirestore,
    collection,
    query,
    where,
    getDocs
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js"; 
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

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
const auth = getAuth(app);

let isUserLoggedIn = false;
onAuthStateChanged(auth, (user) => {
    isUserLoggedIn = !!user;
});

const eventsContainer = document.getElementById('eventsContainer');
const searchForm = document.getElementById('eventSearchForm');
const searchInput = document.getElementById('searchInput');
const locationInput = document.getElementById('locationInput');
const categorySelect = document.getElementById('categorySelect');
const dateInput = document.getElementById('dateInput');
const resultCount = document.getElementById('resultCount');

// Set minimum date for search date input
if (dateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
}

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
        
        // Handle existing Supabase imageUrl
        const imageStyle = event.imageUrl 
            ? `background-image: url('${event.imageUrl}'); background-size: cover; background-position: center; transition: background-size 0.5s ease;`
            : `background: ${event.imageColor || "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)"};`;
            
        const badgeText = event.badge || event.eventType || "Event";
        
        eventCard.innerHTML = `
            <div class="event-image" style="${imageStyle}">
                <span class="event-badge">${badgeText}</span>
            </div>
            <div class="event-content">
                <h3>${event.eventName || event.title}</h3>
                <p class="event-date">📅 ${event.eventDate || event.date}</p>
                <p class="event-location">📍 ${event.eventLocation || event.location}</p>
                <p class="event-description" style="font-size: 0.9em; color: #666; margin-bottom: 10px;">${event.description || 'Join us for this amazing event!'}</p>
                <button class="btn btn-small btn-primary view-details-btn" data-id="${event.id}">View Details</button>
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
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        querySnapshot.forEach((doc) => {
            const eventData = doc.data();
            
            // Filter out past events
            let isUpcoming = true;
            if (eventData.eventDate) {
                const evDateRaw = eventData.eventDate.includes('T') ? eventData.eventDate.split('T')[0] : eventData.eventDate;
                const eventDateObj = new Date(evDateRaw + 'T00:00:00');
                if (eventDateObj < today) {
                    isUpcoming = false;
                }
            }

            if (isUpcoming) {
                events.push({ id: doc.id, ...eventData });
            }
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

    // Sort events chronologically by date
    filteredEvents.sort((a, b) => {
        const dateA = new Date(a.eventDate || a.date || '9999-12-31');
        const dateB = new Date(b.eventDate || b.date || '9999-12-31');
        return dateA - dateB;
    });

    renderEvents(filteredEvents);
}

// Event Listeners
searchForm.addEventListener('submit', filterEvents);
searchInput.addEventListener('input', filterEvents);
locationInput.addEventListener('input', filterEvents);
categorySelect.addEventListener('change', filterEvents);
dateInput.addEventListener('change', filterEvents);

// Require Auth to view details
eventsContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('view-details-btn')) {
        const eventId = e.target.getAttribute('data-id');
        
        if (isUserLoggedIn) {
            window.location.href = `event-details.html?id=${eventId}`;
        } else {
            alert("You must be logged in to view event details!");
            window.location.href = `login/login.html?redirect=../event-details.html?id=${eventId}`;
        }
    }
});

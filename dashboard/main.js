// main.js - Logic for the public homepage (index.html)

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    query, 
    where, 
    getDocs 
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js"; 
import { 
    getStorage, 
    ref, 
    getDownloadURL 
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-storage.js";
import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";


// 🛑 IMPORTANT: Replace with your actual Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBloB9afFkfiMnxjQFH5N0WCehAsqWJ0oc",
  authDomain: "event-hub-439ab.firebaseapp.com",
  projectId: "event-hub-439ab",
  storageBucket: "event-hub-439ab.firebasestorage.app",
  messagingSenderId: "1099014263723",
  appId: "1:1099014263723:web:034962c3e732fe48c038ee",
  measurementId: "G-5829WVGYZB"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app); 

// Fallback gradients for event cards without an image
const GRADIENT_COLORS = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', 
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', 
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
];

let allEventsCache = []; // Global cache for search filtering

function renderEventsToContainer(eventsList, container) {
    container.innerHTML = '';
    
    if (eventsList.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 20px; font-size: 1.125rem; color: var(--text-primary); grid-column: 1 / -1;">😔 No events found.</p>';
        return;
    }

    eventsList.forEach((event, index) => {
        // Date formatting based on eventDate strings safely
        const dateString = event.eventDate ? (event.eventDate.includes('T') ? event.eventDate : event.eventDate + 'T00:00:00') : new Date();
        const date = new Date(dateString);
        const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        
        const randomGradient = GRADIENT_COLORS[Math.floor(Math.random() * GRADIENT_COLORS.length)];

        const imageStyle = event.imageUrl 
            ? `background-image: url('${event.imageUrl}'); background-size: cover; background-position: center; transition: background-size 0.5s ease;`
            : `background: ${randomGradient};`;

        const staggerDelay = index * 0.1;

        const eventCardHTML = `
            <div class="event-card" data-id="${event.id}" style="animation-delay: ${staggerDelay}s">
                <div class="event-image" style="${imageStyle}">
                    <span class="event-badge">${event.eventType || 'Event'}</span> 
                </div>
                <div class="event-content">
                    <h3>${event.eventName}</h3>
                    <p class="event-date">📅 ${formattedDate}</p>
                    <p class="event-location">📍 ${event.eventLocation}</p>
                    
                    <p class="event-organizer" style="font-size: 0.8rem; color: #9ca3af;">
                        Hosted by: ${event.organizerName || event.organizerEmail || 'Organizer'}
                    </p>

                    <button class="btn btn-small btn-primary view-details-btn" data-id="${event.id}">
                        View Details
                    </button>
                </div>
            </div>
        `;
        
        container.insertAdjacentHTML('beforeend', eventCardHTML);
    });

    attachViewDetailsListener(eventsList);
}

/**
 * Loads approved events from Firestore and dynamically builds the HTML cards.
 */
async function loadApprovedEvents() {
    const eventsGrid = document.getElementById('dynamicEventsGrid');
    if (!eventsGrid) return;

    eventsGrid.innerHTML = '<p style="text-align: center; padding: 20px; color: var(--text-secondary);">Loading amazing events...</p>';

    try {
        const q = query(
            collection(db, "event_requests"),
            where("status", "==", "approved")
        );
        const querySnapshot = await getDocs(q);

        eventsGrid.innerHTML = ''; // Clear loading message

        if (querySnapshot.empty) {
            eventsGrid.innerHTML = '<p style="text-align: center; padding: 20px; font-size: 1.125rem; color: var(--text-primary);">😔 No upcoming events found right now.</p>';
            return;
        }

        const eventPromises = querySnapshot.docs.map(async (docSnap) => {
            const event = docSnap.data();
            let imageUrl = event.imageUrl || null;
            
            if (event.imagePath && !imageUrl) { 
                try {
                    const imageRef = ref(storage, event.imagePath);
                    imageUrl = await getDownloadURL(imageRef);
                } catch (error) {
                    console.warn(`Could not fetch image for ${event.eventName}. Falling back to gradient.`, error.message);
                }
            }
            return { id: docSnap.id, ...event, imageUrl };
        });

        const allFetchedEvents = await Promise.all(eventPromises);
        
        // Filter out past events
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
        
        allEventsCache = allFetchedEvents.filter(event => {
            if (!event.eventDate) return true; // keep if no date
            const evDateRaw = event.eventDate.includes('T') ? event.eventDate.split('T')[0] : event.eventDate;
            const eventDateObj = new Date(evDateRaw + 'T00:00:00');
            return eventDateObj >= today;
        });
        
        renderEventsToContainer(allEventsCache, eventsGrid);
        
        // Setup Date Filters after events are loaded
        setupDateFilters();

    } catch (error) {
        console.error("Error loading approved events:", error);
        eventsGrid.innerHTML = `<p style="text-align: center; padding: 20px; color: red;">Error loading events. Please check your Firebase connection.</p>`;
    }
}
// ----------------- DATE FILTER FUNCTIONALITY -----------------

function setupDateFilters() {
    const filterBtns = document.querySelectorAll('.date-filter-btn');
    const eventsGrid = document.getElementById('dynamicEventsGrid');
    if (!filterBtns.length || !eventsGrid) return;

    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Update active state
            filterBtns.forEach(b => {
                b.classList.remove('active');
                b.classList.remove('btn-primary');
                b.classList.add('btn-white');
            });
            const clickedBtn = e.target;
            clickedBtn.classList.add('active');
            clickedBtn.classList.remove('btn-white');
            clickedBtn.classList.add('btn-primary');

            const filterType = clickedBtn.getAttribute('data-filter');
            filterEventsByDateRange(filterType, eventsGrid);
        });
    });
}

function filterEventsByDateRange(filterType, container) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const filteredEvents = allEventsCache.filter(event => {
        if (!event.eventDate) return true; // Keep events without dates or handle as needed
        
        const evDateRaw = event.eventDate.includes('T') ? event.eventDate.split('T')[0] : event.eventDate;
        const eventDateObj = new Date(evDateRaw + 'T00:00:00');
        eventDateObj.setHours(0, 0, 0, 0);

        if (filterType === 'all') {
            return true;
        } else if (filterType === 'today') {
            return eventDateObj.getTime() === today.getTime();
        } else if (filterType === 'week') {
            // Check if within the next 7 days
            const nextWeek = new Date(today);
            nextWeek.setDate(today.getDate() + 7);
            return eventDateObj >= today && eventDateObj <= nextWeek;
        } else if (filterType === 'month') {
            // Check if in the current month and year
            return eventDateObj.getMonth() === today.getMonth() && 
                   eventDateObj.getFullYear() === today.getFullYear() &&
                   eventDateObj >= today; // Still ensure it's not past
        }
        return true;
    });

    renderEventsToContainer(filteredEvents, container);
}

// ----------------- VIEW DETAILS FUNCTIONALITY -----------------

function attachViewDetailsListener(events) {
    document.querySelectorAll('.view-details-btn').forEach(button => {
        button.addEventListener('click', (e) => {
            const eventId = e.target.getAttribute('data-id');
            // Navigate to the dynamic Event Details page, passing the ID in the URL
            window.location.href = `../event-details.html?id=${eventId}`;
        });
    });
}

// ----------------- SEARCH FUNCTIONALITY -----------------
const searchForm = document.getElementById("eventSearchForm");
if (searchForm) {
    // Set minimum date for search date input
    const searchDateInput = document.getElementById("searchDate");
    if (searchDateInput) {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        searchDateInput.min = `${yyyy}-${mm}-${dd}`;
    }

    searchForm.addEventListener("submit", function(e) {
        e.preventDefault();
        
        const location = document.getElementById("searchLocation").value.trim().toLowerCase();
        const date = document.getElementById("searchDate").value;
        const category = document.getElementById("searchCategory").value;
        
        const resultsContainer = document.getElementById("dashboardSearchResults");
        if (!resultsContainer) return;
        
        resultsContainer.style.display = "grid"; 

        const filteredEvents = allEventsCache.filter(event => {
            const evLocation = (event.eventLocation || event.location || "").toLowerCase();
            const matchesLocation = location ? evLocation.includes(location) : true;
            
            // Handle both potential date formats safely
            const evDateRaw = event.eventDate || event.date || "";
            const evDate = evDateRaw.includes('T') ? evDateRaw.split('T')[0] : evDateRaw;
            const matchesDate = date ? (evDate === date) : true;
            
            const evCategory = event.eventType || event.category || "";
            let matchesCategory = true;
            if (category) {
                matchesCategory = (evCategory.toLowerCase() === category.toLowerCase());
            }

            return matchesLocation && matchesDate && matchesCategory;
        });

        renderEventsToContainer(filteredEvents, resultsContainer);
        resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
}

// ----------------- INITIALIZATION -----------------

// 🔑 Call the function immediately to load the events when the page loads
loadApprovedEvents();

// You can add the theme toggle logic here if it was in your original main.js
/*
document.querySelector('.theme-toggle').addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});
*/

// --- THEME TOGGLE ---
const themeBtn = document.querySelector('.theme-toggle'); // Match the class in your HTML
if (themeBtn) {
    themeBtn.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });
}

// --- SIDEBAR MENU LOGIC ---
// --- SIDEBAR MENU LOGIC ---
const initMenu = () => {
    const menuBtn = document.getElementById('menuBtn');
    const sideMenu = document.getElementById('sideMenu');
    const closeBtn = document.getElementById('closeBtn');
    const overlay = document.getElementById('menuOverlay');
    const menuLinks = document.querySelectorAll('.menu-content a'); // Select all links

    if (!menuBtn || !sideMenu || !overlay) return;

    // Function to close the menu
    const closeMenu = () => {
        sideMenu.classList.remove('open');
        overlay.classList.remove('active');
    };

    const toggleSidebar = (e) => {
        if (e) e.preventDefault();
        if (window.innerWidth <= 768) {
            sideMenu.classList.toggle('open');
            overlay.classList.toggle('active');
        } else {
            window.location.href = "../profile/index.html";
        }
    };

    // 1. Open/Toggle with the main button
    menuBtn.addEventListener('click', toggleSidebar);

    // 2. Close when clicking the 'X' or the dark overlay
    if (closeBtn) closeBtn.addEventListener('click', closeMenu);
    if (overlay) overlay.addEventListener('click', closeMenu);

    // 3. NEW: Close when clicking any link inside the menu
    menuLinks.forEach(link => {
        link.addEventListener('click', () => {
            closeMenu();
            // The browser will naturally follow the href link after this
        });
    });
};

initMenu();
initLogout();

function initLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault(); 
            signOut(auth).then(() => {
                window.location.href = "../login/login.html";
            }).catch((error) => {
                console.error("Logout error:", error);
                alert("Failed to log out.");
            });
        });
    }
}
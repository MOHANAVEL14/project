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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app); 

const GRADIENT_COLORS = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', 
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', 
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
];

async function loadCategoryEvents() {
    const eventsGrid = document.getElementById('categoryEventsGrid');
    if (!eventsGrid) return;
    
    // The specific category should be defined in a global variable on the HTML page
    const category = window.PAGE_CATEGORY || 'all';

    eventsGrid.innerHTML = '<p style="text-align: center; padding: 20px; color: var(--text-secondary); grid-column: 1 / -1;">Loading amazing events...</p>';

    try {
        const q = query(
            collection(db, "event_requests"),
            where("status", "==", "approved")
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            eventsGrid.innerHTML = '<p style="text-align: center; padding: 20px; font-size: 1.125rem; color: var(--text-primary); grid-column: 1 / -1;">😔 No events found for this category right now.</p>';
            return;
        }

        const events = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (const docSnap of querySnapshot.docs) {
            const event = docSnap.data();
            
            // Filter out past events
            if (event.eventDate) {
                const evDateRaw = event.eventDate.includes('T') ? event.eventDate.split('T')[0] : event.eventDate;
                const eventDateObj = new Date(evDateRaw + 'T00:00:00');
                if (eventDateObj < today) {
                    continue; // Skip past events
                }
            }

            // Filter locally by category
            const evCategory = (event.eventType || event.category || "").toLowerCase();
            if (category !== 'all' && evCategory !== category.toLowerCase()) {
                continue; // Skip if it doesn't match the page's category
            }
            
            let imageUrl = event.imageUrl || null;
            if (event.imagePath && !imageUrl) { 
                try {
                    const imageRef = ref(storage, event.imagePath);
                    imageUrl = await getDownloadURL(imageRef);
                } catch (error) {
                    console.warn(`Could not fetch image for ${event.eventName}.`);
                }
            }
            events.push({ id: docSnap.id, ...event, imageUrl });
        }
        
        eventsGrid.innerHTML = ''; // Clear loading message

        if (events.length === 0) {
            eventsGrid.innerHTML = '<p style="text-align: center; padding: 20px; font-size: 1.125rem; color: var(--text-primary); grid-column: 1 / -1;">😔 No events found for this category right now.</p>';
            return;
        }

        events.forEach((event) => {
            const dateString = event.eventDate ? (event.eventDate.includes('T') ? event.eventDate : event.eventDate + 'T00:00:00') : new Date();
            const date = new Date(dateString);
            const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
            
            const randomGradient = GRADIENT_COLORS[Math.floor(Math.random() * GRADIENT_COLORS.length)];

            const imageStyle = event.imageUrl 
                ? `background-image: url('${event.imageUrl}'); background-size: cover; background-position: center;`
                : `background: ${randomGradient};`;

            const eventCardHTML = `
                <div class="event-card" data-id="${event.id}">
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

                        <button class="btn btn-small btn-primary" onclick="alert('View details functionality coming soon!')">
                            View Details
                        </button>
                    </div>
                </div>
            `;
            
            eventsGrid.insertAdjacentHTML('beforeend', eventCardHTML);
        });

    } catch (error) {
        console.error("Error loading approved events:", error);
        eventsGrid.innerHTML = `<p style="text-align: center; padding: 20px; color: red; grid-column: 1 / -1;">Error loading events. Please check your Firebase connection.</p>`;
    }
}

// Automatically execute
loadCategoryEvents();

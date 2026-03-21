import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth, signOut } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { 
    getFirestore,
    collection,
    doc,
    setDoc,
    Timestamp
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";
import {
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-storage.js";

// Firebase config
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

// Update file input text when a file is selected
const eventImageAdminInput = document.getElementById('eventImageAdmin');
const eventImageAdminFileName = document.getElementById('eventImageAdminFileName');
if (eventImageAdminInput && eventImageAdminFileName) {
    eventImageAdminInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            eventImageAdminFileName.textContent = e.target.files[0].name;
        } else {
            eventImageAdminFileName.textContent = 'Select Event Cover Image...';
        }
    });
}

// Set Minimum Date to Today for the event date input
const eventDateInput = document.querySelector('[name="event-date"]');
if (eventDateInput) {
    const today = new Date();
    // Format to YYYY-MM-DD
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    eventDateInput.min = `${yyyy}-${mm}-${dd}`;
}

// ----------------- ADD EVENT LOGIC -----------------

const form = document.getElementById('adminAddEventForm');

if (form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = document.getElementById('adminSubmitEventBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating...';

        // 1. Get input values
        const eventName = document.getElementById('sname').value.trim();
        const eventType = document.getElementById('eventTypeSelect').value;
        const eventLocation = document.getElementById('s-location').value.trim();
        const organizerPhone = document.getElementById('s-phone').value.trim();
        const eventDate = document.querySelector('[name="event-date"]').value;
        const organizerEmail = document.getElementById('semail').value.trim();
        const imageFile = eventImageAdminInput ? eventImageAdminInput.files[0] : null;

        // Basic Validation
        if (!eventName || !eventType || !eventLocation || !organizerEmail || !eventDate || !imageFile) {
            alert("Please fill out all required fields, including selecting an image.");
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Event';
            return;
        }
        
        submitBtn.textContent = 'Uploading Image...';

        try {
            // 2. Upload Image to Storage
            const uniqueFilename = `${Date.now()}_${imageFile.name}`;
            const storageRef = ref(storage, 'event_images/' + uniqueFilename);
            
            // Add a timeout to prevent the upload from hanging indefinitely
            const uploadPromise = uploadBytes(storageRef, imageFile);
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error("Image upload timed out. Please check your network connection or try a smaller image.")), 15000);
            });
            await Promise.race([uploadPromise, timeoutPromise]);
            
            submitBtn.textContent = 'Saving Event...';
            const imageUrl = await getDownloadURL(storageRef);

            // 3. Prepare Event Data for Admin direct insertion
            const eventData = {
                eventName: eventName,
                eventType: eventType,
                eventLocation: eventLocation,
                organizerPhone: organizerPhone,
                eventDate: eventDate,
                organizerEmail: organizerEmail,
                imageUrl: imageUrl, // Save image URL
                status: 'approved', // Automatically approved because Admin added it
                submittedAt: Timestamp.fromDate(new Date()),
                reviewedAt: Timestamp.fromDate(new Date()),
                reviewedBy: 'admin' // In a full auth system, this would be admin UID
            };

            // 4. Save Event to Firestore
            const eventsCollection = collection(db, 'event_requests');
            await setDoc(doc(eventsCollection), eventData);

            alert("Event created successfully! It is now live.");
            form.reset();
            if (eventImageAdminFileName) eventImageAdminFileName.textContent = 'Select Event Cover Image...';
            
            // Redirect to dashboard
            window.location.href = "admin_dashboard.html";

        } catch (error) {
            console.error("Error creating event:", error);
            alert(`Failed to create event: ${error.message}`);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Event';
        }
    });
}

// ----------------- AUTH AND LOGOUT -----------------

// Admin Logout
const logoutBtn = document.getElementById('adminLogoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            // Usually there is signOut here if full Firebase auth is used for admin
            // await signOut(auth);
            window.location.href = "../index.html";
        } catch (error) {
            console.error("Logout error:", error);
            window.location.href = "../index.html";
        }
    });
}

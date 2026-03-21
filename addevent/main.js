// main.js - Event Submission and Firebase Setup

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { 
    getFirestore,
    doc,        
    setDoc,
    collection
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js"; 
import {
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-storage.js";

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

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app); // Note: We don't sign in here, but we need auth initialized
const db = getFirestore(app);
const storage = getStorage(app);

// Update file input text when a file is selected
const eventImageInput = document.getElementById('eventImage');
const eventImageFileName = document.getElementById('eventImageFileName');
if (eventImageInput && eventImageFileName) {
    eventImageInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            eventImageFileName.textContent = e.target.files[0].name;
        } else {
            eventImageFileName.textContent = 'Select Event Cover Image...';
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

// Get the submission button
const submitEventBtn = document.getElementById('submitEventBtn');

if (submitEventBtn) {
    submitEventBtn.addEventListener('click', async (e) => {
        e.preventDefault();

        // 1. Get input values from the form
        const eventName = document.getElementById('sname').value;
        const eventType = document.getElementById('eventTypeSelect').value;
        const eventLocation = document.getElementById('s-location').value;
        const organizerPhone = document.getElementById('s-phone').value;
        const eventDate = document.querySelector('[name="event-date"]').value; // Select by name as the class is generic
        const organizerEmail = document.getElementById('semail').value;
        const imageFile = eventImageInput ? eventImageInput.files[0] : null;

        // Simple Validation Check
        if (!eventName || eventType === '' || !eventLocation || !organizerEmail || !eventDate || !imageFile) {
            alert("Please fill out all required fields, including selecting an image.");
            return;
        }

        // Change button state
        const originalBtnText = submitEventBtn.textContent;
        submitEventBtn.textContent = 'Uploading Image...';
        submitEventBtn.disabled = true;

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
            
            submitEventBtn.textContent = 'Saving Event...';
            const imageUrl = await getDownloadURL(storageRef);

            // 3. Prepare Event Data for Firestore
            const eventData = {
                eventName: eventName,
                eventType: eventType,
                eventLocation: eventLocation,
                organizerPhone: organizerPhone,
                eventDate: eventDate,
                organizerEmail: organizerEmail,
                imageUrl: imageUrl, // Save image URL
                status: 'pending', // Key field for Admin to filter
                submittedAt: new Date(),
                // You might want to include the current user's UID if they are logged in
                // submittedBy: auth.currentUser ? auth.currentUser.uid : 'anonymous'
            };

            // 4. Save Event Request to a Firestore Collection
            // Creates a unique document ID using collection(db, 'collectionName')
            const eventsCollection = collection(db, 'event_requests');
            // The doc() function without a second argument auto-generates a unique ID
            await setDoc(doc(eventsCollection), eventData); 
            
            alert("Event request submitted successfully! Awaiting Admin approval.");
            console.log("Event data stored successfully in Firestore.");
            
            // Clear the form
            e.target.closest('form').reset();
            if (eventImageFileName) eventImageFileName.textContent = 'Select Event Cover Image...';
            
            // Optionally, redirect the user back to the main user page:
             window.location.href = "../dashboard/index.html"; 

        } catch (error) {
            console.error("Error during event submission:", error);
            alert(`Error: Failed to submit event. ${error.message}`);
        } finally {
            submitEventBtn.textContent = originalBtnText;
            submitEventBtn.disabled = false;
        }
    });
}
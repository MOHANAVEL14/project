// main.js - Event Submission and Firebase Setup

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { 
    getFirestore,
    collection,
    addDoc                          // ✅ FIXED: use addDoc instead of setDoc + doc()
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js"; 
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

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
const auth = getAuth(app);
const db = getFirestore(app);
// Initialize Supabase (Find these in your Supabase Dashboard -> Project Settings -> API)
const supabaseUrl = 'https://oppkngrvmuhbahqkfdkv.supabase.co'; 
const supabaseKey = 'sb_publishable_jvaBdnp1l4kiKFZ8ZItzhw_Zj-MuJKe';
const supabase = createClient(supabaseUrl, supabaseKey);

// Update file input text when a file is selected
const eventImageInput = document.getElementById('eventImage');
const eventImageFileName = document.getElementById('eventImageFileName');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');
const imagePreview = document.getElementById('imagePreview');

if (eventImageInput && eventImageFileName) {
    eventImageInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            eventImageFileName.textContent = file.name;
            
            // Show Image Preview
            if (imagePreviewContainer && imagePreview) {
                imagePreview.src = URL.createObjectURL(file);
                imagePreviewContainer.classList.remove('hidden');
            }
        } else {
            eventImageFileName.textContent = 'Select Event Cover Image...';
            // Hide Image Preview
            if (imagePreviewContainer) {
                imagePreviewContainer.classList.add('hidden');
                imagePreview.src = '';
            }
        }
    });
}

// Set Minimum Date to Today for the event date input
const eventDateInput = document.querySelector('[name="event-date"]');
if (eventDateInput) {
    const today = new Date();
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
        const eventName = document.getElementById('sname').value.trim();
        const eventType = document.getElementById('eventTypeSelect').value;
        const eventLocation = document.getElementById('s-location').value.trim();
        const organizerPhone = document.getElementById('s-phone').value.trim();
        const eventDate = document.querySelector('[name="event-date"]').value;
        const organizerEmail = document.getElementById('semail').value.trim();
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
            // 2. Upload Image to Supabase Storage
            const uniqueFilename = `${Date.now()}_${imageFile.name}`;

            submitEventBtn.textContent = 'Uploading Image to Supabase...';

            if (supabaseUrl === 'YOUR_SUPABASE_URL') {
                alert("Please add your Supabase URL and Anon Key in main.js!");
                throw new Error("Missing Supabase configuration");
            }

            const { data, error: uploadError } = await supabase.storage
                .from('event_images') // IMPORTANT: Create a bucket named 'event_images' in Supabase and make it PUBLIC!
                .upload(uniqueFilename, imageFile, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (uploadError) {
                console.error("Supabase upload error:", uploadError);
                throw new Error(`Image upload failed: ${uploadError.message}`);
            }

            submitEventBtn.textContent = 'Saving Event...';
            
            // Get public URL of the uploaded image
            const { data: publicUrlData } = supabase.storage
                .from('event_images')
                .getPublicUrl(uniqueFilename);

            const imageUrl = publicUrlData.publicUrl;

            // 3. Prepare Event Data for Firestore
            const eventData = {
                eventName: eventName,
                eventType: eventType,
                eventLocation: eventLocation,
                organizerPhone: organizerPhone,
                eventDate: eventDate,
                organizerEmail: organizerEmail,
                imageUrl: imageUrl,
                status: 'pending',
                submittedAt: new Date(),
                // Uncomment below if user login is implemented:
                // submittedBy: auth.currentUser ? auth.currentUser.uid : 'anonymous'
            };

            // 4. ✅ FIXED: Save to Firestore using addDoc (auto-generates unique document ID)
            const eventsCollection = collection(db, 'event_requests');
            await addDoc(eventsCollection, eventData);

            alert("Event request submitted successfully! Awaiting Admin approval.");
            console.log("Event data stored successfully in Firestore.");

            // Clear the form
            const form = submitEventBtn.closest('form');
            if (form) form.reset();
            if (eventImageFileName) eventImageFileName.textContent = 'Select Event Cover Image...';

            // Redirect to dashboard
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
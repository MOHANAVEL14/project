import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getAuth, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";

// Firebase Configuration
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

// DOM Elements
const userNameDisplay = document.getElementById('userNameDisplay');
const userEmailDisplay = document.getElementById('userEmailDisplay');
const bioDisplay = document.getElementById('userBioDisplay');
const locationDisplay = document.getElementById('userLocationDisplay');
const phoneDisplay = document.getElementById('userPhoneDisplay');

// Tab Logic
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            // Add active class to clicked tab and corresponding content
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            document.getElementById('tab-' + targetId).classList.add('active');
        });
    });
}

// Side Menu Logic (Reused from dashboard/main.js)
const initMenu = () => {
    const menuBtn = document.getElementById('menuBtn');
    const sideMenu = document.getElementById('sideMenu');
    const closeBtn = document.getElementById('closeBtn');
    const overlay = document.getElementById('menuOverlay');

    if (!menuBtn || !sideMenu || !overlay) return;

    const closeMenu = () => {
        sideMenu.classList.remove('open');
        overlay.classList.remove('active');
    };

    menuBtn.addEventListener('click', (e) => {
        e.preventDefault();
        sideMenu.classList.toggle('open');
        overlay.classList.toggle('active');
    });

    if (closeBtn) closeBtn.addEventListener('click', closeMenu);
    if (overlay) overlay.addEventListener('click', closeMenu);
};

// Application Auth Initializer
function initAuth() {
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            // Populate basic info
            userNameDisplay.textContent = user.displayName || 'Eventz Member';
            userEmailDisplay.textContent = user.email;
            
            try {
                // Fetch extra details if you store them in a 'users' collection
                const userDocRef = doc(db, "users", user.uid);
                const userDocSnap = await getDoc(userDocRef);

                if (userDocSnap.exists()) {
                    const userData = userDocSnap.data();
                    if (userData.bio) bioDisplay.textContent = userData.bio;
                    if (userData.location) locationDisplay.textContent = userData.location;
                    if (userData.phone) phoneDisplay.textContent = userData.phone;
                }
            } catch (err) {
                console.warn("Could not fetch extra user info", err);
            }
        } else {
            console.log("No user signed in. You might want to redirect to login.");
            userNameDisplay.textContent = "Guest User";
            userEmailDisplay.textContent = "Not logged in";
            // Optional: window.location.href = "../login/login.html";
        }
    });

    // Logout
    const logoutBtns = [
        document.getElementById('logoutBtn'),
        document.getElementById('headerLogoutBtn'),
        document.getElementById('settingsLogoutBtn')
    ];

    logoutBtns.forEach(btn => {
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                signOut(auth).then(() => {
                    window.location.href = "../login/login.html";
                }).catch(error => {
                    console.error("Logout Error:", error);
                });
            });
        }
    });
}

// Settings Form Handlers
function initSettingsForm() {
    const form = document.getElementById('profileSettingsForm');
    if(form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            // Just a placeholder alert for now
            alert("This feature will update your profile in the database!");
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initMenu();
    initAuth();
    initSettingsForm();
});

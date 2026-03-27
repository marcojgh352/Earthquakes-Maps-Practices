import { auth, db } from "./firebase-config.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  getDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// -----------------------------
// HTML ELEMENTS
// -----------------------------

const loader = document.getElementById("loader");
const authStatus = document.getElementById("authStatus");

const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const confirmPasswordInput = document.getElementById("confirmPasswordInput");

const registerBtn = document.getElementById("registerBtn");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");

const showApiBtn = document.getElementById("showApiBtn");
const showFavoritesBtn = document.getElementById("showFavoritesBtn");

const minMagInput = document.getElementById("minMagnitude");
const maxMagInput = document.getElementById("maxMagnitude");
const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");

// -----------------------------
// VARIABLES
// -----------------------------

let currentUser = null;
let allEarthquakes = [];
let map2Timeout;

// -----------------------------
// TIMER
// -----------------------------

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// -----------------------------
// MAP 1
// -----------------------------

const map1 = L.map("map1").setView([20, 0], 2);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map1);

let markersLayer1 = L.layerGroup().addTo(map1);

// -----------------------------
// MAP 2
// -----------------------------

const map2 = L.map("map2").setView([20, 0], 2);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map2);

let markersLayer2 = L.layerGroup().addTo(map2);

// -----------------------------
// SIMPLE FUNCTIONS
// -----------------------------

function showLoader() {
  loader.style.display = "block";
}

function hideLoader() {
  loader.style.display = "none";
}

function getColor(mag) {
  if (mag >= 7) return "#d946ef";
  if (mag >= 6) return "#ef4444";
  if (mag >= 5) return "#f97316";
  if (mag >= 4) return "#facc15";
  if (mag >= 3) return "#fde047";
  if (mag >= 2) return "#84cc16";
  if (mag >= 1) return "#22c55e";
  return "#cbd5e1";
}

function getRadius(mag) {
  if (mag === null || mag === undefined || isNaN(mag)) {
    return 6;
  }

  if (mag < 1) return 6;
  return mag * 4;
}

function formatDate(time) {
  const date = new Date(time);
  return date.toLocaleString() + " (local time)";
}

function clearMap1() {
  markersLayer1.clearLayers();
}

function clearMap2() {
  markersLayer2.clearLayers();
}

// -----------------------------
// API DATA
// -----------------------------

async function getDailyEarthquakes() {
  const response = await fetch(
    "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
  );

  const data = await response.json();

  return data.features.map((item) => {
    return {
      id: item.id,
      title: item.properties.title,
      magnitude: item.properties.mag,
      magType: item.properties.magType,
      place: item.properties.place,
      code: item.properties.code,
      date: item.properties.time,
      lat: item.geometry.coordinates[1],
      lng: item.geometry.coordinates[0],
    };
  });
}

async function getFilteredEarthquakes() {
  let url = "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson";

  if (minMagInput.value) {
    url += `&minmagnitude=${minMagInput.value}`;
  }

  if (maxMagInput.value) {
    url += `&maxmagnitude=${maxMagInput.value}`;
  }

  if (startDateInput.value) {
    url += `&starttime=${startDateInput.value}`;
  }

  if (endDateInput.value) {
    url += `&endtime=${endDateInput.value}`;
  }

  const response = await fetch(url);
  const data = await response.json();

  return data.features.map((item) => {
    return {
      id: item.id,
      title: item.properties.title,
      magnitude: item.properties.mag,
      magType: item.properties.magType,
      place: item.properties.place,
      code: item.properties.code,
      date: item.properties.time,
      lat: item.geometry.coordinates[1],
      lng: item.geometry.coordinates[0],
    };
  });
}

// -----------------------------
// MAP DRAWING
// -----------------------------

function drawApiEarthquakesOnMap1(earthquakes) {
  clearMap1();

  earthquakes.forEach((eq) => {
    const marker = L.circleMarker([eq.lat, eq.lng], {
      radius: getRadius(eq.magnitude),
      fillColor: getColor(eq.magnitude),
      color: getColor(eq.magnitude),
      fillOpacity: 0.7,
      weight: 2,
    }).addTo(markersLayer1);

    marker.bindPopup(`
      <strong>${eq.title}</strong><br>
      Date: ${formatDate(eq.date)}<br>
      Location: ${eq.place}<br>
      Code: ${eq.code}<br>
      Magnitude: ${eq.magnitude}<br>
      Magnitude type: ${eq.magType}<br><br>
      <button class="favorite-btn" onclick="addFavorite('${eq.id}')">Add to favorites</button>
    `);
  });
}

function drawFavoritesOnMap1(favorites) {
  clearMap1();

  favorites.forEach((eq) => {
    const marker = L.circleMarker([eq.lat, eq.lng], {
      radius: getRadius(eq.magnitude),
      fillColor: getColor(eq.magnitude),
      color: getColor(eq.magnitude),
      fillOpacity: 0.7,
      weight: 2,
    }).addTo(markersLayer1);

    marker.bindPopup(`
      <strong>${eq.title}</strong><br>
      Date: ${formatDate(eq.date)}<br>
      Location: ${eq.place}<br>
      Code: ${eq.code}<br>
      Magnitude: ${eq.magnitude}<br>
      Magnitude type: ${eq.magType}<br><br>
      <button class="delete-btn" onclick="deleteFavorite('${eq.id}')">Delete from favorites</button>
    `);
  });
}

function drawEarthquakesOnMap2(earthquakes) {
  clearMap2();

  earthquakes.forEach((eq) => {
    const marker = L.circleMarker([eq.lat, eq.lng], {
      radius: getRadius(eq.magnitude),
      fillColor: getColor(eq.magnitude),
      color: getColor(eq.magnitude),
      fillOpacity: 0.7,
      weight: 2,
    }).addTo(markersLayer2);

    marker.bindPopup(`
      <strong>${eq.title}</strong><br>
      Date: ${formatDate(eq.date)}<br>
      Location: ${eq.place}<br>
      Code: ${eq.code}<br>
      Magnitude: ${eq.magnitude}<br>
      Magnitude type: ${eq.magType}
    `);
  });
}

// -----------------------------
// FIRESTORE FAVORITES
// -----------------------------

async function addFavorite(id) {
  if (!currentUser) {
    alert("You must be logged in to add favorites.");
    return;
  }

  const earthquake = allEarthquakes.find((item) => item.id === id);

  if (!earthquake) {
    alert("Earthquake not found.");
    return;
  }

  try {
    const favoriteRef = doc(db, "users", currentUser.uid, "favorites", earthquake.id);
    const favoriteSnap = await getDoc(favoriteRef);

    if (favoriteSnap.exists()) {
      alert("Already in favorites.");
      return;
    }

    await setDoc(favoriteRef, {
      ...earthquake,
      userId: currentUser.uid,
    });

    alert("Favorite saved.");
  } catch (error) {
    console.error(error);
    alert("Error saving favorite.");
  }
}

async function loadFavorites() {
  if (!currentUser) {
    alert("You must be logged in to see favorites.");
    return;
  }

  try {
    showLoader();

    const favoritesRef = collection(db, "users", currentUser.uid, "favorites");
    const snapshot = await getDocs(favoritesRef);

    const favorites = snapshot.docs.map((docItem) => docItem.data());


    
    drawFavoritesOnMap1(favorites);
    await wait(400)
  } catch (error) {
    console.error(error);
    alert("Error loading favorites.");
  } finally {
    hideLoader();
  }
}

async function deleteFavorite(id) {
  if (!currentUser) {
    alert("You must be logged in.");
    return;
  }

  try {
    await deleteDoc(doc(db, "users", currentUser.uid, "favorites", id));
    alert("Favorite deleted.");

    loadFavorites();
  } catch (error) {
    console.error(error);
    alert("Error deleting favorite.");
  }
}

// Make funcs global for the popups
window.addFavorite = addFavorite;
window.deleteFavorite = deleteFavorite;

// -----------------------------
// LOAD MAP 1
// -----------------------------

async function loadApiMap1() {
  try {

    showLoader();

    allEarthquakes = await getDailyEarthquakes();
    drawApiEarthquakesOnMap1(allEarthquakes);

    await wait(400)
  } catch (error) {
    console.error(error);
    alert("Error loading earthquake API.");
  } finally {
    hideLoader();
  }
}

// -----------------------------
// LOAD MAP 2
// -----------------------------

async function updateMap2() {
  try {
    showLoader();

    const earthquakes = await getFilteredEarthquakes();
    drawEarthquakesOnMap2(earthquakes);

    await wait(400)
  } catch (error) {
    console.error(error);
    alert("Error loading filtered earthquakes.");
  } finally {
    hideLoader();
  }
}

// -----------------------------
// AUTH
// -----------------------------

async function registerUser() {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();
  const confirmPassword = confirmPasswordInput.value.trim();

  if (!email || !password || !confirmPassword) {
    alert("Please fill in all fields.");
    return;
  }

  if (password !== confirmPassword) {
    alert("Passwords do not match.");
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);

    await setDoc(doc(db, "users", userCredential.user.uid), {
      uid: userCredential.user.uid,
      email: userCredential.user.email,
      createdAt: serverTimestamp(),
    });

    alert("User registered successfully.");
  } catch (error) {
    console.error(error);
    alert(error.message);
  }
}

async function loginUser() {
  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();

  if (!email || !password) {
    alert("Please enter email and password.");
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    alert("Login successful.");
  } catch (error) {
    console.error(error);
    alert(error.message);
  }
}

async function logoutUser() {
  try {
    await signOut(auth);
    alert("Logged out.");
  } catch (error) {
    console.error(error);
    alert(error.message);
  }
}

// -----------------------------
// EVENTS
// -----------------------------

registerBtn.addEventListener("click", registerUser);
loginBtn.addEventListener("click", loginUser);
logoutBtn.addEventListener("click", logoutUser);

showApiBtn.addEventListener("click", loadApiMap1);
showFavoritesBtn.addEventListener("click", loadFavorites);

minMagInput.addEventListener("input", function () {
  clearTimeout(map2Timeout);
  map2Timeout = setTimeout(updateMap2, 500);
});

maxMagInput.addEventListener("input", function () {
  clearTimeout(map2Timeout);
  map2Timeout = setTimeout(updateMap2, 500);
});

startDateInput.addEventListener("change", function () {
  clearTimeout(map2Timeout);
  map2Timeout = setTimeout(updateMap2, 500);
});

endDateInput.addEventListener("change", function () {
  clearTimeout(map2Timeout);
  map2Timeout = setTimeout(updateMap2, 500);
});

clearFiltersBtn.addEventListener("click", function () {
  minMagInput.value = "";
  maxMagInput.value = "";
  startDateInput.value = "";
  endDateInput.value = "";
  updateMap2();
});

onAuthStateChanged(auth, function (user) {
  currentUser = user;

  if (user) {
    authStatus.textContent = "Logged in as: " + user.email;
  } else {
    authStatus.textContent = "Not logged in";
  }
});

// -----------------------------
// INITIAL LOAD
// -----------------------------

loadApiMap1();
updateMap2();
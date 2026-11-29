/* =====================================================================
   STEP 1 — YOUR SETTINGS (the only part you need to edit)
   ===================================================================== */

// Your Firebase settings (already filled in with your project's values)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC3wFTz_0Rl-AbMO0TI8olKlAbd1WUNKZE",
  authDomain: "racusj-valentine.firebaseapp.com",
  projectId: "racusj-valentine",
  storageBucket: "racusj-valentine.firebasestorage.app",
  messagingSenderId: "841279805102",
  appId: "1:841279805102:web:a84448fd40f31fdeee3f3f"
};

// Event details shown on the website and at the end of every card
const EVENT = {
  date: "14 February 2027",
  time: "6:00 PM onwards",
  venue: "Venue to be announced",
  entry: "Entry details coming soon"
};

// Contact tiles: [emoji, title, text]
const CONTACT = [
  ["✉️", "Email", "club-email@example.com"],
  ["📞", "Phone", "+94 70 000 0000"],
  ["📸", "Instagram", "@your_club_handle"]
];

/* =====================================================================
   STEP 2 — SMALL HELPERS (you don't need to change anything below)
   ===================================================================== */

const $ = (selector) => document.querySelector(selector);   // short name for "find this element"
const THEMES = ["rose", "night", "gold", "lav"];              // names of the 4 card backgrounds
const SWATCH_COLOURS = ["#ff9eb5,#fff0f3", "#1b1040,#d4508b", "#ffecd2,#fcb69f", "#e0c3fc,#8ec5fc"];

// Connect to Firebase when a real key is present (Firebase keys always start with "AIza")
let db = null;
if (FIREBASE_CONFIG.apiKey.startsWith("AIza")) {
  firebase.initializeApp(FIREBASE_CONFIG);
  db = firebase.firestore();
}

// Fill the Details and Contact tiles on the home page
function addTiles(container, rows) {
  rows.forEach(([emoji, title, text]) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.innerHTML = "<span></span><b></b><p></p>";
    tile.children[0].textContent = emoji;   // textContent is the safe way to put text on a page
    tile.children[1].textContent = title;
    tile.children[2].textContent = text;
    container.append(tile);
  });
}
addTiles($("#details-grid"), [
  ["📅", "Date", EVENT.date], ["🕕", "Time", EVENT.time],
  ["📍", "Venue", EVENT.venue], ["🎟️", "Entry", EVENT.entry]
]);
addTiles($("#contact-grid"), CONTACT);

// Create the floating hearts inside an element
function addHearts(box) {
  for (let i = 0; i < 9; i++) {
    const heart = document.createElement("i");
    heart.textContent = "♥";
    heart.style.cssText = "left:" + (i * 11 + 2) + "%;font-size:" + (14 + (i % 4) * 8) + "px;" +
      "animation-delay:" + (-i * 1.1) + "s;animation-duration:" + (8 + (i % 3) * 2) + "s";
    box.append(heart);
  }
}
addHearts($("#hero-hearts"));

/* =====================================================================
   STEP 3 — THE LOVE CARD (used for the preview AND the partner's page)
   ===================================================================== */

// Build an empty card
function makeCard() {
  const card = document.createElement("article");
  card.innerHTML =
    '<div class="hearts"></div><div class="photos"></div>' +
    '<p class="to">My dearest <b></b>,</p><p class="letter"></p>' +
    '<p class="from">Forever yours,<br><b></b></p>' +
    '<div class="invite"><h3>♥ You’re invited ♥</h3>' +
    '<p>Come celebrate Valentine with us at the RACUSJ Valentine event.</p>' +
    '<p><b class="when"></b></p><a class="btn" href="#details">See event details</a></div>';
  addHearts(card.firstChild);
  card.querySelector(".when").textContent = EVENT.date + " · " + EVENT.venue;
  return card;
}

// Put the data (names, letter, theme, photos) into a card
function fillCard(card, data) {
  card.className = "card t-" + (THEMES.includes(data.theme) ? data.theme : "rose");
  card.querySelector(".to b").textContent = data.to || "love";
  card.querySelector(".letter").textContent = data.letter || "Your letter will appear here…";
  card.querySelector(".from b").textContent = data.from || "Someone special";
  const tilts = [-4, 3, -2];   // each photo is tilted a little
  card.querySelector(".photos").replaceChildren(
    ...(data.photos || [])
      .filter((p) => /^data:image\/jpeg/.test(p))   // only accept our own JPEG pictures
      .slice(0, 3)
      .map((p, i) => {
        const img = new Image();
        img.src = p;
        img.alt = "Memory " + (i + 1);
        img.style.setProperty("--r", tilts[i] + "deg");
        return img;
      })
  );
}

/* =====================================================================
   STEP 4 — THE CARD CREATOR PAGE
   ===================================================================== */

const state = { to: "", from: "", letter: "", theme: "rose", photos: [] };  // what the user has chosen
const preview = makeCard();
$("#preview-box").append(preview);

function refreshPreview() {
  state.to = $("#to").value.trim();
  state.from = $("#from").value.trim();
  state.letter = $("#letter").value;
  fillCard(preview, state);
}
["#to", "#from", "#letter"].forEach((id) => $(id).addEventListener("input", refreshPreview));

// Background colour buttons
THEMES.forEach((theme, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", theme + " background");
  button.style.background = "linear-gradient(135deg," + SWATCH_COLOURS[i] + ")";
  button.setAttribute("aria-pressed", i === 0);
  button.onclick = () => {
    state.theme = theme;
    [...$("#swatches").children].forEach((b) => b.setAttribute("aria-pressed", b === button));
    refreshPreview();
  };
  $("#swatches").append(button);
});

// Make a photo small (max 440px) so it fits in the free database
function shrinkPhoto(file) {
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 440 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL("image/jpeg", 0.65));   // photo turned into text, quality 65%
      };
      img.onerror = () => done(null);
      img.src = reader.result;
    };
    reader.onerror = () => done(null);
    reader.readAsDataURL(file);
  });
}
$("#photos").onchange = async (event) => {
  const files = [...event.target.files].slice(0, 3);   // maximum 3 photos
  state.photos = (await Promise.all(files.map(shrinkPhoto))).filter(Boolean);
  refreshPreview();
};

const showNote = (text) => ($("#note").textContent = text);   // small message under the buttons

// "Write my letter" — builds a letter from the feelings. (This is a template, not AI.)
$("#write-btn").onclick = () => {
  const feelings = $("#feel").value.trim();
  if (!feelings) return showNote("Tell us a few words about how you feel first ♥");
  const pick = (list) => list[Math.floor(Math.random() * list.length)];   // choose a random line
  const openers = [
    "Every day with you feels like a gift I never knew I needed.",
    "From the moment you came into my life, everything became a little brighter.",
    "I have been wanting to put my feelings into words, so here I am, trying."
  ];
  const closers = [
    "Thank you for being you. This Valentine, and always, my heart is yours.",
    "No words are big enough, but I hope this tells you how much you mean to me.",
    "With you, every ordinary day turns into a beautiful memory."
  ];
  const ending = /[.!?]$/.test(feelings) ? "" : ".";   // add a full stop if missing
  $("#letter").value = pick(openers) + "\n\nHere is what is in my heart: " + feelings + ending + "\n\n" + pick(closers);
  refreshPreview();
  showNote("Here’s your letter — change anything you like.");
};

// "Create share link" — saves the card in Firebase and shows the link
$("#share-btn").onclick = async () => {
  refreshPreview();
  if (!state.letter.trim()) return showNote("Please write your letter first ♥");
  if (!db) return showNote("Sharing is not set up yet: paste your Firebase settings into script.js.");

  const card = { to: state.to, from: state.from, letter: state.letter, theme: state.theme, photos: state.photos, at: Date.now() };
  if (JSON.stringify(card).length > 900000) return showNote("Those photos are too large. Please use fewer or smaller photos.");

  // Random 8-character code that becomes the secret part of the link
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join("");
  showNote("Creating your link…");
  try {
    await db.collection("cards").doc(id).set(card);   // save to the free database
  } catch (error) {
    console.error(error);
    return showNote("Couldn’t save your card. Please try again.");
  }
  const link = location.href.split("#")[0] + "#c-" + id;
  $("#link").value = link;
  $("#wa-btn").href = "https://wa.me/?text=" + encodeURIComponent("I made a love letter card for you ♥ " + link);
  $("#result").hidden = false;
  showNote("Your card is ready! Send this link to your partner ♥");
};

$("#copy-btn").onclick = () => {
  const box = $("#link");
  box.select();
  const copied = navigator.clipboard ? navigator.clipboard.writeText(box.value) : Promise.reject();
  copied.then(() => showNote("Link copied ♥"), () => showNote("Press and hold the link, then choose Copy."));
};

/* =====================================================================
   STEP 5 — WHAT YOUR PARTNER SEES (link ending in #c-xxxxxxxx)
   ===================================================================== */

async function loadSharedCard(id) {
  const box = $("#card-box");
  box.textContent = "Opening your love letter…";
  if (!db) { box.textContent = "This site is not connected to its database yet."; return; }
  try {
    const snapshot = await db.collection("cards").doc(id).get();
    if (!snapshot.exists) { box.textContent = "We couldn’t find this card."; return; }
    const card = makeCard();
    fillCard(card, snapshot.data());
    box.replaceChildren(card);
  } catch (error) {
    console.error(error);
    box.textContent = "Something went wrong opening this card.";
  }
}

/* =====================================================================
   STEP 6 — MENU + PAGE SWITCHING
   ===================================================================== */

const menu = $("#menu"), burger = $("#burger");
burger.onclick = () => {                       // ☰ button opens/closes the menu on phones
  const open = menu.classList.toggle("open");
  burger.setAttribute("aria-expanded", open);
};

// Looks at the address ending (#about, #create, #c-abc123...) and shows the right page
function route() {
  const hash = location.hash.slice(1) || "home";
  const view = hash === "create" ? "create" : hash.startsWith("c-") ? "card" : "home";
  menu.classList.remove("open");               // close the phone menu after a click
  burger.setAttribute("aria-expanded", "false");
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === "view-" + view));
  if (view === "home") {
    const target = document.getElementById(["home", "about", "details", "contact"].includes(hash) ? hash : "home");
    target.scrollIntoView({ behavior: "smooth" });   // smooth slide to the section
  } else {
    scrollTo(0, 0);
    if (view === "card") loadSharedCard(hash.slice(2));
  }
}
addEventListener("hashchange", route);   // run again whenever the address ending changes
route();
refreshPreview();
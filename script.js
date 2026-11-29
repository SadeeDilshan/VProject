/* =====================================================================
   STEP 1 — YOUR SETTINGS
   ===================================================================== */

const GROQ_API_KEY = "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";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC3wFTz_0Rl-AbMO0TI8olKlAbd1WUNKZE",
  authDomain: "racusj-valentine.firebaseapp.com",
  projectId: "racusj-valentine",
  storageBucket: "racusj-valentine.firebasestorage.app",
  messagingSenderId: "841279805102",
  appId: "1:841279805102:web:a84448fd40f31fdeee3f3f"
};

const EVENT = {
  date: "14 February 2027",
  time: "6:00 PM onwards",
  venue: "Venue to be announced",
  entry: "Entry details coming soon"
};

const CONTACT = [
  ["✉️", "Email", "club-email@example.com"],
  ["📞", "Phone", "+94 70 000 0000"],
  ["📸", "Instagram", "@your_club_handle"]
];

/* =====================================================================
   STEP 2 — HELPERS & PRESETS
   ===================================================================== */

const $ = (selector) => document.querySelector(selector);
const THEMES = ["rose", "night", "gold", "lav"];
const SWATCH_COLOURS = ["#ff9eb5,#fff0f3", "#1b1040,#d4508b", "#ffecd2,#fcb69f", "#e0c3fc,#8ec5fc"];

// Curated wishing-card picture backgrounds
const BG_PRESETS = [
  { name: "None", url: "" },
  { name: "Roses", url: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=900&q=80" },
  { name: "Sunset", url: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=900&q=80" },
  { name: "Starlight", url: "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80" },
  { name: "Sakura", url: "https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=900&q=80" },
  { name: "Lights", url: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80" }
];

let db = null;
if (FIREBASE_CONFIG.apiKey.startsWith("AIza")) {
  firebase.initializeApp(FIREBASE_CONFIG);
  db = firebase.firestore();
}

function addTiles(container, rows) {
  rows.forEach(([emoji, title, text]) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.innerHTML = "<span></span><b></b><p></p>";
    tile.children[0].textContent = emoji;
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
   STEP 3 — THE LOVE CARD
   ===================================================================== */

function makeCard() {
  const card = document.createElement("article");
  card.innerHTML =
    '<div class="hearts"></div><div class="photos"></div>' +
    '<div class="letter-sheet">' +
      '<p class="to">My dearest <b></b>,</p>' +
      '<p class="letter"></p>' +
      '<p class="from">Forever yours,<br><b></b></p>' +
    '</div>' +
    '<div class="invite"><h3>♥ You’re invited ♥</h3>' +
    '<p>Come celebrate Valentine with us at the RACUSJ Valentine event.</p>' +
    '<p><b class="when"></b></p><a class="btn" href="#details">See event details</a></div>';
  addHearts(card.firstChild);
  card.querySelector(".when").textContent = EVENT.date + " · " + EVENT.venue;
  return card;
}

function fillCard(card, data) {
  const theme = THEMES.includes(data.theme) ? data.theme : "rose";
  const hasBg = Boolean(data.bgImage && (/^https:\/\//.test(data.bgImage) || /^data:image\/jpeg/.test(data.bgImage)));

  card.className = "card t-" + theme + (hasBg ? " has-bg" : "");
  card.style.backgroundImage = hasBg ? `url("${data.bgImage}")` : "";

  card.querySelector(".to b").textContent = data.to || "love";
  card.querySelector(".letter").textContent = data.letter || "Your letter will appear here…";
  card.querySelector(".from b").textContent = data.from || "Someone special";

  const tilts = [-4, 3, -2];
  card.querySelector(".photos").replaceChildren(
    ...(data.photos || [])
      .filter((p) => /^data:image\/jpeg/.test(p))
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
   STEP 4 — CARD CREATOR & GROQ AI WRITER
   ===================================================================== */

const state = { to: "", from: "", letter: "", theme: "rose", bgImage: "", tone: "romantic", photos: [] };
const preview = makeCard();
$("#preview-box").append(preview);

function refreshPreview() {
  state.to = $("#to").value.trim();
  state.from = $("#from").value.trim();
  state.letter = $("#letter").value;
  fillCard(preview, state);
}
["#to", "#from", "#letter"].forEach((id) => $(id).addEventListener("input", refreshPreview));

// Tone selector
$("#tones").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-tone]");
  if (!btn) return;
  state.tone = btn.dataset.tone;
  [...$("#tones").children].forEach((b) => b.setAttribute("aria-pressed", b === btn));
});

// Color theme swatches
THEMES.forEach((theme, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", theme + " background");
  button.style.background = "linear-gradient(135deg," + SWATCH_COLOURS[i] + ")";
  button.setAttribute("aria-pressed", i === 0);
  button.onclick = () => {
    state.theme = theme;
    state.bgImage = "";
    [...$("#swatches").children].forEach((b) => b.setAttribute("aria-pressed", b === button));
    [...$("#bg-presets").children].forEach((b, idx) => b.setAttribute("aria-pressed", idx === 0));
    refreshPreview();
  };
  $("#swatches").append(button);
});

// Wishing-card picture background presets
BG_PRESETS.forEach((preset, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.setAttribute("aria-label", preset.name + " background");
  btn.setAttribute("aria-pressed", i === 0);
  if (preset.url) {
    btn.style.backgroundImage = `url("${preset.url}")`;
  } else {
    btn.textContent = "None";
  }
  btn.onclick = () => {
    state.bgImage = preset.url;
    [...$("#bg-presets").children].forEach((b) => b.setAttribute("aria-pressed", b === btn));
    refreshPreview();
  };
  $("#bg-presets").append(btn);
});

// Compress image helper (for Polaroids & custom background)
function shrinkPhoto(file, maxSize = 440, quality = 0.65) {
  return new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        done(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => done(null);
      img.src = reader.result;
    };
    reader.onerror = () => done(null);
    reader.readAsDataURL(file);
  });
}

// Custom background upload
$("#bg-upload").onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const compressed = await shrinkPhoto(file, 720, 0.7);
  if (compressed) {
    state.bgImage = compressed;
    [...$("#bg-presets").children].forEach((b) => b.setAttribute("aria-pressed", "false"));
    refreshPreview();
  }
};

// Polaroid photos upload
$("#photos").onchange = async (event) => {
  const files = [...event.target.files].slice(0, 3);
  state.photos = (await Promise.all(files.map((f) => shrinkPhoto(f, 440, 0.65)))).filter(Boolean);
  refreshPreview();
};

const showNote = (text) => ($("#note").textContent = text);

// Fallback template if AI request fails
function fallbackLetter(feelings) {
  const ending = /[.!?]$/.test(feelings) ? "" : ".";
  return `Every day with you feels like a gift I never knew I needed.\n\n${feelings}${ending}\n\nThank you for being you. This Valentine, and always, my heart is yours.`;
}

// Groq AI Letter Generator (Streaming + Fast)
$("#write-btn").onclick = async () => {
  const feelings = $("#feel").value.trim();
  if (!feelings) return showNote("Tell us a few words about how you feel first ♥");

  const toName = $("#to").value.trim() || "my love";
  const fromName = $("#from").value.trim() || "someone who adores you";
  const btn = $("#write-btn");

  btn.disabled = true;
  btn.textContent = "✨ Writing...";
  showNote("Crafting your custom love letter…");

  const payload = {
    model: "openai/gpt-oss-20b",
    stream: true,
    temperature: 0.85,
    max_completion_tokens: 1024,
    reasoning_effort: "low",
    messages: [
      {
        role: "system",
        content: "You write creative, genuine, heartfelt Valentine's love letter bodies. Output ONLY the body paragraphs—never include greetings like 'My dearest' or sign-offs like 'Forever yours', because the card already displays them. Keep it to 2-3 short, flowing paragraphs (80-130 words)."
      },
      {
        role: "user",
        content: `Recipient: ${toName}\nSender: ${fromName}\nTone: ${state.tone}\nPersonal thoughts to weave in naturally: "${feelings}"`
      }
    ]
  };

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `HTTP ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";

    $("#letter").value = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop();

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          const chunk = JSON.parse(jsonStr);
          const part = chunk?.choices?.[0]?.delta?.content || "";
          if (part) {
            fullText += part;
            $("#letter").value = fullText;
            refreshPreview();
          }
        } catch (_) {}
      }
    }

    if (!fullText.trim()) throw new Error("Empty response");
    showNote("Your custom letter is ready — feel free to tweak it ♥");
  } catch (err) {
    console.error("Groq error:", err);
    $("#letter").value = fallbackLetter(feelings);
    refreshPreview();
    showNote("AI error: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "✨ Generate Custom Letter with AI";
  }
};

// Save & Share Card
$("#share-btn").onclick = async () => {
  refreshPreview();
  if (!state.letter.trim()) return showNote("Please write your letter first ♥");
  if (!db) return showNote("Sharing is not set up yet: paste your Firebase settings into script.js.");

  const card = {
    to: state.to,
    from: state.from,
    letter: state.letter,
    theme: state.theme,
    bgImage: state.bgImage,
    photos: state.photos,
    at: Date.now()
  };

  if (JSON.stringify(card).length > 900000) {
    return showNote("Those photos are too large. Please use fewer or smaller photos.");
  }

  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join("");
  showNote("Creating your link…");
  try {
    await db.collection("cards").doc(id).set(card);
  } catch (error) {
    console.error("Firebase save error:", error);
    return showNote("Firebase error: " + (error.code || error.message));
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
   STEP 5 — PARTNER VIEW & ROUTING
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
    console.error("Firebase load error:", error);
    box.textContent = "Firebase error: " + (error.code || error.message);
  }
}

const menu = $("#menu"), burger = $("#burger");
burger.onclick = () => {
  const open = menu.classList.toggle("open");
  burger.setAttribute("aria-expanded", open);
};

function route() {
  const hash = location.hash.slice(1) || "home";
  const view = hash === "create" ? "create" : hash.startsWith("c-") ? "card" : "home";
  menu.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("on", v.id === "view-" + view));
  if (view === "home") {
    const target = document.getElementById(["home", "about", "details", "contact"].includes(hash) ? hash : "home");
    target.scrollIntoView({ behavior: "smooth" });
  } else {
    scrollTo(0, 0);
    if (view === "card") loadSharedCard(hash.slice(2));
  }
}
addEventListener("hashchange", route);
route();
refreshPreview();
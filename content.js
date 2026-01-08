/* -------------------- STATE -------------------- */
const state = {
  songKey: null,
  lyrics: "",
  editMode: false,
  saving: false
};

let debounceTimer = null;
let lastKey = null;
let lastSrc = null;

/* -------------------- UTIL -------------------- */
function normalize(text) {
  return text
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/feat\.?|ft\.?/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return "lyr_" + Math.abs(hash);
}

function buildSongKey(videoId) {
  const titleEl =
    document.querySelector("ytmusic-player-bar .title") ||
    document.querySelector("h1");

  const artistEl =
    document.querySelector("ytmusic-player-bar .byline") ||
    document.querySelector(".subtitle");

  const title = titleEl ? normalize(titleEl.textContent) : "";
  const artist = artistEl ? normalize(artistEl.textContent) : "";

  return hashString(`${videoId}::${title}::${artist}`);
}

/* -------------------- SONG CHANGE -------------------- */
function handleVideoChange(videoId) {
  clearTimeout(debounceTimer);

  debounceTimer = setTimeout(() => {
    const key = buildSongKey(videoId);
    if (!key || key === lastKey) return;
    lastKey = key;
    onSongChanged(key);
  }, 300);
}

/* -------------------- DRAG -------------------- */
let dragging = false;
let resizing = false;
let ox = 0, oy = 0;

function enableDrag(box) {
  const handle = box.querySelector("#lyrics-drag-handle");
  if (!handle) return;

  handle.addEventListener("mousedown", e => {
    if (e.button !== 0 || resizing) return;

    dragging = true;
    ox = e.clientX - box.offsetLeft;
    oy = e.clientY - box.offsetTop;

    document.body.style.userSelect = "none";
    box.style.cursor = "grabbing";
    e.preventDefault();
  });

  if (box._dragBound) return;

  document.addEventListener("mousemove", e => {
    if (!dragging) return;
    const b = document.getElementById("custom-lyrics-box");
    if (!b) return;

    b.style.left = e.clientX - ox + "px";
    b.style.top = e.clientY - oy + "px";
    b.style.right = "auto";
    b.style.bottom = "auto";
  });

  document.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    document.body.style.userSelect = "";
    box.style.cursor = "grab";
  });

  box._dragBound = true;
}

/* -------------------- RESIZE -------------------- */
let startW = 0, startH = 0;
let startX = 0, startY = 0;

function enableResize(box) {
  const handle = box.querySelector("#resize-handle");
  if (!handle) return;

  handle.addEventListener("mousedown", e => {
    if (e.button !== 0 || dragging) return;

    resizing = true;
    startW = box.offsetWidth;
    startH = box.offsetHeight;
    startX = e.clientX;
    startY = e.clientY;

    document.body.style.userSelect = "none";
    e.stopPropagation();
    e.preventDefault();
  });

  if (box._resizeBound) return;

  document.addEventListener("mousemove", e => {
    if (!resizing) return;
    const b = document.getElementById("custom-lyrics-box");
    if (!b) return;

    b.style.width = Math.max(240, startW + (e.clientX - startX)) + "px";
    b.style.height = Math.max(160, startH + (e.clientY - startY)) + "px";
  });

  document.addEventListener("mouseup", () => {
    if (!resizing) return;
    resizing = false;
    document.body.style.userSelect = "";
  });

  box._resizeBound = true;
}

/* -------------------- SAVE -------------------- */
function saveLyrics() {
  const textarea = document.getElementById("lyrics-editor");
  if (!textarea || !state.songKey) return;

  state.lyrics = textarea.value.trim();
  state.saving = true;
  state.editMode = false;
  render();

  try {
    chrome.storage.local.set({ [state.songKey]: state.lyrics }, () => {
      state.saving = false;
      render();
    });
  } catch {
    state.saving = false;
    render();
  }
}

/* -------------------- UI -------------------- */
function updateUI() {
  const box = document.getElementById("custom-lyrics-box");
  if (!box) return;

  if (state.editMode) {
    box.innerHTML = `
      <div id="lyrics-drag-handle">Lyrics (edit)</div>
      <textarea id="lyrics-editor">${state.lyrics || ""}</textarea>
      <div class="btn-row">
        <button id="save-btn" ${state.saving ? "disabled" : ""}>
          ${state.saving ? "Saving..." : "Save"}
        </button>
        <button id="cancel-btn">Cancel</button>
      </div>
      <div id="resize-handle"></div>
    `;
  } else {
    box.innerHTML = `
      <div id="lyrics-drag-handle">Lyrics</div>
      <div class="lyrics-text">
        ${state.lyrics ? state.lyrics.replace(/\n/g, "<br>") : "No custom lyrics added."}
      </div>
      <button id="lyrics-edit-btn">
        ${state.lyrics ? "Edit" : "Add lyrics"}
      </button>
      <div id="resize-handle"></div>
    `;
  }

  enableDrag(box);
  enableResize(box);
}

/* -------------------- EVENT DELEGATION -------------------- */
function attachBoxListeners(box) {
  if (box._listenersAttached) return;

  box.addEventListener("click", e => {
    if (e.target.id === "lyrics-edit-btn") {
      state.editMode = true;
      render();
    }
    if (e.target.id === "cancel-btn") {
      state.editMode = false;
      render();
    }
    if (e.target.id === "save-btn") {
      saveLyrics();
    }
  });

  box._listenersAttached = true;
}

/* -------------------- RENDER -------------------- */
function render() {
  let box = document.getElementById("custom-lyrics-box");

  if (!box) {
    box = document.createElement("div");
    box.id = "custom-lyrics-box";
    box.classList.add("hidden");
    document.body.appendChild(box);
    attachBoxListeners(box);
  }

  updateUI();
}

/* -------------------- TOGGLE -------------------- */
document.addEventListener("keydown", e => {
  if (e.ctrlKey && e.key.toLowerCase() === "i") {
    const box = document.getElementById("custom-lyrics-box");
    if (box) box.classList.toggle("hidden");
  }
});

/* -------------------- STORAGE LOAD -------------------- */
function onSongChanged(key) {
  state.songKey = key;
  state.editMode = false;

  try {
    chrome.storage.local.get([key], res => {
      state.lyrics = res[key] || "";
      render();
    });
  } catch {
    state.lyrics = "";
    render();
  }
}

/* -------------------- WATCHERS -------------------- */
setInterval(() => {
  const videoId = new URLSearchParams(location.search).get("v");
  if (videoId) handleVideoChange(videoId);
}, 800);

setInterval(() => {
  const video = document.querySelector("video");
  if (!video || video.currentSrc === lastSrc) return;

  lastSrc = video.currentSrc;
  const videoId = new URLSearchParams(location.search).get("v");
  if (videoId) handleVideoChange(videoId);
}, 1000);

/* -------------------- CLEANUP -------------------- */
window.addEventListener("beforeunload", () => {
  if (debounceTimer) clearTimeout(debounceTimer);
});

render();

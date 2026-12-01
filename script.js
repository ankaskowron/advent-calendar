(function () {
  const cfg = window.ADVENT_CONFIG;
  const STORAGE_KEY = "advent-opened-" + cfg.year;

  // Door order on the grid (shuffled like a real advent calendar, but fixed).
  const LAYOUT = [7, 15, 1, 22, 11, 18, 3, 20, 9, 24, 5, 13, 16, 2, 19, 8, 23, 12, 6, 21, 14, 4, 17, 10];

  const LOCK_SVG = '<svg viewBox="0 0 24 24"><path d="M12 1a5 5 0 0 0-5 5v4H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5zm-3 9V6a3 3 0 1 1 6 0v4H9z"/></svg>';
  const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l15 8-15 8z"/></svg>';

  // ---------- date logic ----------
  // Preview a date: config previewDate, or ?date=YYYY-MM-DD in the address —
  // the address trick only works when the page is opened on your own computer
  // (file:// or localhost), never on the published site.
  const isLocal = location.protocol === "file:" ||
    ["localhost", "127.0.0.1", ""].includes(location.hostname);
  const urlDate = isLocal ? new URLSearchParams(location.search).get("date") : null;
  const previewDate = urlDate || cfg.previewDate;

  function today() {
    if (previewDate && /^\d{4}-\d{2}-\d{2}$/.test(previewDate)) {
      const [y, m, d] = previewDate.split("-").map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date();
  }

  // ---------- starry sky ----------
  (function makeStars() {
    const sky = document.getElementById("sky");
    if (!sky) return;
    const count = window.innerWidth < 600 ? 90 : 180;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      const big = Math.random() < 0.08;
      const size = big ? 2.5 + Math.random() * 1.5 : 0.8 + Math.random() * 1.4;
      s.className = "star" + (big ? " big" : "");
      s.style.cssText =
        `left:${Math.random() * 100}%;top:${Math.random() * 100}%;` +
        `width:${size}px;height:${size}px;` +
        `--o:${(0.5 + Math.random() * 0.5).toFixed(2)};` +
        `--d:${(2.5 + Math.random() * 4).toFixed(1)}s;` +
        `--delay:${(Math.random() * 5).toFixed(1)}s`;
      frag.append(s);
    }
    sky.append(frag);
  })();

  function unlockDate(day) {
    // midnight, local time of the viewer
    return new Date(cfg.year, 11, day);
  }

  function isUnlocked(day) {
    return today() >= unlockDate(day);
  }

  // ---------- storage (safe) ----------
  function loadOpened() {
    try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]")); }
    catch (e) { return new Set(); }
  }
  function saveOpened(set) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...set])); } catch (e) {}
  }
  const opened = loadOpened();

  // ---------- YouTube ----------
  function youtubeId(input) {
    if (!input) return "";
    input = input.trim();
    if (/^[\w-]{11}$/.test(input)) return input;
    try {
      const u = new URL(input);
      if (u.hostname.includes("youtu.be")) return u.pathname.slice(1, 12);
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = u.pathname.match(/\/(embed|shorts|live)\/([\w-]{11})/);
      if (m) return m[2];
    } catch (e) {}
    return "";
  }

  // Songs are stored scrambled in config.js (see advent-calendar-songs/build.js)
  // and only unscrambled when a door is opened.
  function decode(day, secret) {
    try {
      const key = new TextEncoder().encode("snow" + day * 37 + "flake");
      const bin = atob(secret);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i) ^ key[i % key.length] ^ ((i * 29 + day * 11) & 255);
      }
      const o = JSON.parse(new TextDecoder().decode(bytes));
      return { song: o.s, youtube: o.y };
    } catch (e) { return {}; }
  }
  function songFor(data) {
    if (data.s && isUnlocked(data.day)) return Object.assign({ day: data.day }, decode(data.day, data.s));
    return data;
  }

  // ---------- UI ----------
  const grid = document.getElementById("grid");
  const modal = document.getElementById("modal");
  const player = document.getElementById("player");
  const toast = document.getElementById("toast");

  document.getElementById("title").textContent = cfg.title;
  document.getElementById("subtitle").textContent = cfg.subtitle || "";
  document.title = cfg.title;

  function setStatus() {
    const t = today();
    const status = document.getElementById("status");
    const first = unlockDate(1);
    if (t < first) {
      const days = Math.ceil((first - t) / 86400000);
      status.textContent = days === 1
        ? "🎅 The first door opens tomorrow!"
        : `🎅 ${days} days until the first door opens`;
    } else if (t.getFullYear() === cfg.year && t.getMonth() === 11 && t.getDate() <= 24) {
      // don't give the number away: finding the door is the fun part
      status.textContent = opened.has(t.getDate())
        ? "🎁 You found today's door!"
        : "🎁 A new door is waiting. Can you find it?";
    } else {
      status.textContent = "🎄 Merry Christmas! All doors are open.";
    }
  }

  const cells = {};
  let currentDay = null;

  function render() {
    grid.innerHTML = "";
    const t = today();
    const isTodayDay = (d) =>
      t.getFullYear() === cfg.year && t.getMonth() === 11 && t.getDate() === d;

    LAYOUT.forEach((day) => {
      const data = cfg.days.find((x) => x.day === day) || { day };
      const unlocked = isUnlocked(day);

      const cell = document.createElement("div");
      cell.className = "cell " + (unlocked ? "available" : "locked");
      if (isTodayDay(day)) cell.classList.add("today");
      if (unlocked && opened.has(day)) cell.classList.add("visited");
      cells[day] = cell;

      const inside = document.createElement("div");
      inside.className = "inside";
      inside.innerHTML = `<span class="play">${PLAY_SVG}</span>`;
      inside.setAttribute("role", "button");
      inside.setAttribute("tabindex", "-1");
      inside.setAttribute("aria-label", `Play song for day ${day}`);
      inside.addEventListener("click", () => openModal(data));
      inside.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(data); }
      });

      const door = document.createElement("button");
      door.className = "door";
      door.setAttribute("aria-label", unlocked ? `Open door ${day}` : `Door ${day} is locked`);
      door.innerHTML =
        `<img alt="" loading="lazy">` +
        `<span class="num">${day}</span>` +
        (unlocked ? `<span class="seen" title="Already opened">♪</span>` : "") +
        `<span class="back"></span>`;

      const img = door.querySelector("img");
      img.addEventListener("error", () => door.classList.add("no-img"));
      if (data.image) img.src = data.image; else door.classList.add("no-img");

      door.addEventListener("click", () => {
        if (!isUnlocked(day)) {
          cell.classList.remove("shake"); void cell.offsetWidth; cell.classList.add("shake");
          const d = unlockDate(day).toLocaleDateString(undefined, { day: "numeric", month: "long" });
          showToast(`🔒 Not yet! Door ${day} opens on ${d}.`);
          return;
        }
        cell.classList.add("opened");
        inside.setAttribute("tabindex", "0");
        opened.add(day);
        saveOpened(opened);
        setTimeout(() => openModal(data), 650);
      });

      cell.append(inside, door);
      grid.append(cell);
    });
  }

  function openModal(entry) {
    const data = songFor(entry);
    currentDay = data.day;
    document.getElementById("modal-day").textContent = `December ${data.day}`;
    document.getElementById("modal-title").textContent = data.song || "Christmas song";
    const id = youtubeId(data.youtube);
    const title = (data.song || "Christmas song").replace(/"/g, "&quot;");
    if (!id) {
      player.innerHTML = `<div class="empty">🎶 No video yet — add a YouTube link for day ${data.day} in config.js</div>`;
    } else if (location.protocol === "file:") {
      // YouTube refuses to play embeds on pages opened straight from disk (Error 153).
      player.innerHTML = `<div class="empty">
          <p>🎬 YouTube can't play inside a page opened straight from a file.<br>
          To preview with music, double-click <b>Preview advent calendar.command</b><br>
          (next to the advent-calendar folder), or open the published site.</p>
          <p><a class="yt-link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">▶ Watch on YouTube</a></p>
        </div>`;
    } else {
      const origin = encodeURIComponent(location.origin);
      player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&origin=${origin}"
           title="${title}"
           referrerpolicy="strict-origin-when-cross-origin"
           allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
           allowfullscreen></iframe>`;
    }
    modal.hidden = false;
    modal.querySelector(".modal-close").focus();
  }

  function closeModal() {
    modal.hidden = true;
    player.innerHTML = ""; // stops the video
    // swing the door shut again and mark it as already opened
    const cell = cells[currentDay];
    if (cell) {
      cell.classList.remove("opened");
      cell.classList.add("visited");
      setStatus();
      const door = cell.querySelector(".door");
      if (door) setTimeout(() => door.focus({ preventScroll: true }), 50);
    }
    currentDay = null;
  }

  modal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  setStatus();
  render();

  // If the page stays open past midnight, unlock the new door automatically.
  setInterval(() => { setStatus(); render(); }, 60 * 1000 * 10);
})();

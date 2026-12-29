// Mobile navigation toggle (the header leaves the menu out when it has no links)
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");

if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    }
  });
}

// "Jump to section" menu in the header: "Home" (the top of the page) and then every section that
// has an id (its link name) by its heading. Picking one scrolls there, and the menu follows along
// as the visitor scrolls.
const sectionMenu = document.querySelector("[data-section-menu]");
if (sectionMenu) {
  const select = sectionMenu.querySelector("select");
  const header = document.querySelector(".site-header");
  const sections = [...document.querySelectorAll("main section[id]")]
    .map((el) => ({ el, title: el.querySelector("h2")?.textContent.trim() }))
    .filter((s) => s.title);

  sections.forEach(({ el, title }) => select.add(new Option(title, el.id)));

  // A drop-down is as wide as its longest option; size it to the one showing so the arrow sits
  // right after the text.
  const measure = document.createElement("canvas").getContext("2d");
  const fit = () => {
    const cs = getComputedStyle(select);
    measure.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = select.selectedOptions[0]?.text || "";
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    select.style.width = `${Math.ceil(measure.measureText(text).width + pad) + 2}px`;
  };

  if (sections.length > 1) {
    sectionMenu.hidden = false;

    select.addEventListener("change", () => {
      fit();
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      const target = select.value && document.getElementById(select.value);
      if (target) {
        target.scrollIntoView({ behavior, block: "start" });
        history.replaceState(null, "", `#${target.id}`);
      } else {
        window.scrollTo({ top: 0, behavior });
        history.replaceState(null, "", location.pathname + location.search);
      }
    });

    // The current section is the last one whose top has passed a line a little below the header.
    // At the very top of the page, or before the first section, the menu shows "Home".
    const update = () => {
      const line = (header ? header.offsetHeight : 0) + window.innerHeight * 0.25;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current = atBottom ? sections[sections.length - 1] : null;
      if (!current && window.scrollY > 40) {
        for (const s of sections) {
          if (s.el.getBoundingClientRect().top <= line) current = s;
        }
      }
      const value = current ? current.el.id : "";
      if (select.value !== value) {
        select.value = value;
        fit();
      }
    };
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", () => {
      fit();
      onScroll();
    });
    // Refit once the web font has loaded, as it changes the text width.
    document.fonts?.ready.then(fit);
    fit();
    update();
  }
}

// Product video (same player as coursecadence.com): a silent loop that plays on its own unless
// the visitor prefers reduced motion; the play and pause buttons control it either way.
document.querySelectorAll("[data-autoplay-video]").forEach((frame) => {
  const video = frame.querySelector("video");
  const play = frame.querySelector(".play-btn");
  const pause = frame.querySelector(".pause-btn");
  const sync = () => {
    play.hidden = !video.paused;
    pause.hidden = video.paused;
  };
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  play.addEventListener("click", () => {
    video.play().catch(() => {});
  });
  pause.addEventListener("click", () => video.pause());
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    video.play().catch(sync);
  }
  sync();
});

// Team bios: CSS shows them on hover and keyboard focus. This adds tap (or click) to open, closing
// with Escape or a click elsewhere, and placing the popup where it fits on screen.
const bios = [...document.querySelectorAll(".bio")];
bios.forEach((bio) => {
  const pop = bio.querySelector(".bio-pop");
  const place = () => {
    pop.style.setProperty("--bio-max", "none");
    pop.style.display = "flex";
    const { offsetWidth: width, offsetHeight: height } = pop;
    pop.style.display = "";
    const box = bio.getBoundingClientRect();
    const margin = 16;
    const left = box.left + box.width / 2 - width / 2;
    const maxLeft = document.documentElement.clientWidth - margin - width;
    pop.style.setProperty("--bio-dx", `${Math.max(margin, Math.min(left, maxLeft)) - left}px`);
    // Room on each side after the gap next to the picture (18px) and a small margin at the edge.
    const above = box.top - (document.querySelector(".site-header")?.offsetHeight || 0) - 26;
    const below = window.innerHeight - box.bottom - 26;
    const up = below < height && above > below;
    bio.classList.toggle("bio-up", up);
    pop.style.setProperty("--bio-max", `${Math.max(160, up ? above : below)}px`);
  };
  const reset = () => bio.classList.remove("closed");
  // Go by the pointer in use: some touchscreen laptops report that they cannot hover, which turns
  // off the hover rule in the stylesheet even when a mouse is being used.
  bio.addEventListener("pointerenter", (e) => {
    place();
    if (e.pointerType !== "touch") bio.classList.add("hovered");
  });
  bio.addEventListener("pointerleave", () => {
    bio.classList.remove("hovered");
    reset();
  });
  bio.addEventListener("focusin", place);
  bio.addEventListener("focusout", reset);
  bio.querySelector(".bio-trigger").addEventListener("click", () => {
    reset();
    place();
    bio.classList.toggle("open");
  });
});
if (bios.length) {
  document.addEventListener("click", (e) => {
    bios.forEach((bio) => bio.contains(e.target) || bio.classList.remove("open"));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    bios.forEach((bio) => {
      bio.classList.remove("open");
      if (bio.matches(":hover, :focus-within")) bio.classList.add("closed");
    });
  });
}

// Sign-up form: client-side validation only.
// TODO: POST to the real sign-up endpoint once the backend exists.
const form = document.getElementById("signup-form");

if (form) {
const errorEl = form.querySelector(".form-error");
const successEl = form.querySelector(".form-success");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const required = [...form.querySelectorAll("[required]")];
  let firstInvalid = null;

  required.forEach((input) => {
    const valid = input.checkValidity() && input.value.trim() !== "";
    input.setAttribute("aria-invalid", String(!valid));
    if (!valid && !firstInvalid) firstInvalid = input;
  });

  if (firstInvalid) {
    errorEl.textContent = "Please fill in your first name, last name, and a valid email.";
    errorEl.hidden = false;
    successEl.hidden = true;
    firstInvalid.focus();
    return;
  }

  errorEl.hidden = true;
  successEl.hidden = false;
  form.querySelector("button[type=submit]").disabled = true;
  console.info("Sign-up data (not yet sent anywhere):", Object.fromEntries(new FormData(form)));
});
}

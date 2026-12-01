(function () {
  "use strict";

  // Contact form backend. Put the web address of the Excel backend between the quotes.
  // It receives a POST with: submitted_at, name, phone, email, location, service, message.
  // It must allow requests from this site (CORS) and reply with a 2xx status once the row is saved.
  // While this is empty, the form opens the visitor's email app with the enquiry filled in.
  var FORM_ENDPOINT = "";
  var FORM_EMAIL = "sandnpaper@gmail.com";

  var doc = document;
  doc.documentElement.classList.add("js");

  doc.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Mobile menu
  var menuBtn = doc.querySelector(".menu-btn");
  var nav = doc.getElementById("site-nav");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  }
  menuBtn.addEventListener("click", function () {
    setMenu(!nav.classList.contains("open"));
  });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menuBtn.focus();
    }
  });

  // Home: service list swaps the preview image
  var preview = doc.getElementById("service-preview");
  if (preview) {
    doc.querySelectorAll(".services-list a").forEach(function (a) {
      var show = function () { preview.src = a.dataset.img; };
      a.addEventListener("mouseenter", show);
      a.addEventListener("focus", show);
    });
  }

  // Projects: filter by category
  var filters = doc.querySelectorAll("[data-filter]");
  var status = doc.getElementById("filter-status");
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var shown = 0;
      filters.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      doc.querySelectorAll("[data-cat]").forEach(function (item) {
        item.hidden = btn.dataset.filter !== "all" && item.dataset.cat !== btn.dataset.filter;
        if (!item.hidden) shown++;
      });
      status.textContent = shown + (shown === 1 ? " project shown" : " projects shown");
    });
  });

  // Gallery: plan and exterior comparison
  var compare = doc.querySelector(".compare");
  if (compare) {
    var range = compare.querySelector("input");
    var update = function () { compare.style.setProperty("--pos", range.value + "%"); };
    range.addEventListener("input", update);
    update();
  }

  // Lightbox
  var box = doc.querySelector(".lightbox");
  if (box) {
    var setText = function (sel, text) {
      var el = box.querySelector(sel);
      el.textContent = text || "";
      el.hidden = !text;
    };
    doc.querySelectorAll("[data-lightbox]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var img = box.querySelector("img");
        img.src = btn.dataset.lightbox;
        img.alt = btn.dataset.title;
        img.hidden = false;
        setText("h2", btn.dataset.title);
        setText(".lb-desc", btn.dataset.desc);
        setText(".lb-scope", btn.dataset.scope && "Scope: " + btn.dataset.scope);
        doc.documentElement.style.overflow = "hidden";
        box.showModal();
        box.scrollTop = 0;
      });
    });
    box.querySelector(".lb-close").addEventListener("click", function () { box.close(); });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
    box.querySelector(".link").addEventListener("click", function () { box.close(); });
    box.addEventListener("close", function () { doc.documentElement.style.overflow = ""; });
  }

  // Contact form (the full one on the page and the short one in the popup)
  var SENT_KEY = "enquiry-sent";
  function markSent() { try { sessionStorage.setItem(SENT_KEY, "1"); } catch (e) {} }
  function wasSent() { try { return sessionStorage.getItem(SENT_KEY) === "1"; } catch (e) { return false; } }

  function initForm(form) {
    var formStatus = form.querySelector(".form-status");
    var sendBtn = form.querySelector("button[type=submit]");
    var sendLabel = sendBtn.textContent;
    var required = Array.prototype.slice.call(form.querySelectorAll("[required]"));
    form.noValidate = true;

    var check = function (el) {
      var ok = el.value.trim() !== "" && el.checkValidity();
      if (ok && el.type === "tel") ok = el.value.replace(/\D/g, "").length >= 10;
      var err = doc.getElementById(el.id + "-error");
      el.setAttribute("aria-invalid", String(!ok));
      err.textContent = ok ? "" : el.dataset.error;
      err.hidden = ok;
      return ok;
    };
    var say = function (text, state) {
      formStatus.dataset.state = state;
      formStatus.textContent = text;
    };
    required.forEach(function (el) {
      el.addEventListener("input", function () {
        if (el.getAttribute("aria-invalid") === "true") check(el);
      });
    });

    // "Ask about" links choose the service in the form
    doc.querySelectorAll("[data-service]").forEach(function (a) {
      a.addEventListener("click", function () { if (form.elements.service) form.elements.service.value = a.dataset.service; });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sendBtn.disabled) return;
      say("", "");
      var bad = required.filter(function (el) { return !check(el); });
      if (bad.length) { bad[0].focus(); return; }
      if (form.elements.website.value) return; // filled in only by bots

      var data = new URLSearchParams({ submitted_at: new Date().toISOString() });
      ["name", "phone", "email", "location", "service", "message"].forEach(function (key) {
        data.set(key, form.elements[key] ? form.elements[key].value.trim() : "");
      });

      if (!FORM_ENDPOINT) {
        var body = ["Name: " + data.get("name"), "Contact number: " + data.get("phone"), "Email: " + (data.get("email") || "-"),
          "Project location: " + (data.get("location") || "-"), "Service: " + (data.get("service") || "Not sure yet"),
          "", data.get("message")].join("\r\n");
        say("Your email app should open with the enquiry filled in. Press send there to reach us. If nothing opens, email " + FORM_EMAIL + " or call +91 73499 99119.", "info");
        markSent();
        window.location.href = "mailto:" + FORM_EMAIL + "?subject=" + encodeURIComponent("Website enquiry from " + data.get("name")) + "&body=" + encodeURIComponent(body);
        return;
      }

      sendBtn.disabled = true;
      sendBtn.textContent = "Sending";
      fetch(FORM_ENDPOINT, { method: "POST", body: data }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.reset();
        markSent();
        say("Enquiry sent. We will get back to you soon.", "info");
      }).catch(function () {
        say("Your enquiry was not sent. Check your connection and try again, or call +91 73499 99119.", "error");
      }).then(function () {
        sendBtn.disabled = false;
        sendBtn.textContent = sendLabel;
      });
    });
  }

  // WhatsApp button steps aside while someone is using a form
  var wa = doc.querySelector(".whatsapp");
  var areas = doc.querySelectorAll("#contact-form");
  if (wa && "IntersectionObserver" in window) {
    var seen = new Set();
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
      wa.classList.toggle("away", seen.size > 0);
    }, { rootMargin: "-25% 0px -10% 0px" });
    areas.forEach(function (el) { watch.observe(el); });
  }

  // Popup with the contact form. Opens once at 50% and once at 100% of each page.
  var pageForm = doc.getElementById("contact-form");
  if (pageForm) {
    initForm(pageForm);
    if (window.HTMLDialogElement) setupPopup();
  }

  function popupField(name, label, attrs, error) {
    var id = "popup-" + name;
    return '<div class="field"><label class="sr" for="' + id + '">' + label + '</label><input id="' + id + '" name="' + name + '" placeholder="' + label + '" ' + attrs +
      (error ? ' aria-describedby="' + id + '-error" data-error="' + error + '"><p class="field-error" id="' + id + '-error" hidden></p>' : '>') + '</div>';
  }

  function setupPopup() {
    var root = doc.documentElement;
    var pop = doc.createElement("dialog");
    pop.className = "popup";
    pop.setAttribute("aria-labelledby", "popup-title");
    pop.innerHTML =
      '<button class="popup-close" type="button" aria-label="Close"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>' +
      '<form id="popup-form" method="post" action="mailto:' + FORM_EMAIL + '" enctype="text/plain">' +
      '<img src="images/icon.svg" alt="" width="52" height="52">' +
      '<h2 id="popup-title">Discuss your project</h2>' +
      '<p class="popup-intro">Leave your details and we will get back to you.</p>' +
      popupField("name", "Your name", 'type="text" autocomplete="name" maxlength="100" required', "Enter your name.") +
      popupField("phone", "Phone number", 'type="tel" autocomplete="tel" maxlength="18" pattern="\\+?[0-9][0-9 \\-]{8,16}" required', "Enter a phone number with at least 10 digits.") +
      popupField("location", "Your city (optional)", 'type="text" autocomplete="address-level2" maxlength="100"', "") +
      '<input type="hidden" name="message" value="Callback request from the website popup">' +
      '<div class="trap" aria-hidden="true"><input name="website" type="text" tabindex="-1" autocomplete="off" aria-label="Leave this empty"></div>' +
      '<button class="btn" type="submit">Send enquiry</button>' +
      '<p class="form-status" role="status"></p></form>';
    doc.body.appendChild(pop);
    initForm(pop.querySelector("form"));

    pop.querySelector(".popup-close").addEventListener("click", function () { pop.close(); });
    pop.addEventListener("mousedown", function (e) { if (e.target === pop) pop.close(); });
    pop.addEventListener("close", function () { root.style.overflow = ""; });

    // Not while someone is using the form on the page, has an image open, or has already sent an enquiry
    function busy() {
      if (wasSent() || doc.querySelector("dialog[open]") || pageForm.contains(doc.activeElement)) return true;
      return ["name", "phone", "email", "message"].some(function (key) { return pageForm.elements[key].value.trim(); });
    }
    function open() {
      if (busy()) return;
      setMenu(false);
      root.style.overflow = "hidden";
      pop.showModal();
      pop.scrollTop = 0;
    }

    var points = [0.5, 1], done = {}, last = null, quietUntil = 0;
    function progress() {
      var max = root.scrollHeight - window.innerHeight;
      if (max < 120) return 0;
      return window.scrollY >= max - 4 ? 1 : window.scrollY / max;
    }
    // Jumping to the form with a link, or a page opening part-way down, is not scrolling
    function quiet(ms) { quietUntil = Math.max(quietUntil, Date.now() + ms); }
    quiet(700);
    doc.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest('a[href^="#"]')) quiet(1000);
    });
    window.addEventListener("hashchange", function () { quiet(1000); });

    window.addEventListener("scroll", function () {
      var now = progress();
      if (last === null || pop.open || Date.now() < quietUntil) { last = now; return; }
      var hit = false;
      points.forEach(function (pt) {
        if (!done[pt] && last < pt && now >= pt) { done[pt] = true; hit = true; }
      });
      last = now;
      if (hit) open();
    }, { passive: true });
    last = progress();
  }

  // Drawing intro on the first visit: any tap, key or scroll skips it
  var intro = doc.querySelector(".intro-screen");
  if (intro && doc.documentElement.classList.contains("intro")) {
    var endIntro = function () {
      ["pointerdown", "keydown", "wheel", "touchmove"].forEach(function (n) { window.removeEventListener(n, endIntro); });
      doc.documentElement.classList.remove("intro");
      intro.remove();
    };
    ["pointerdown", "keydown", "wheel", "touchmove"].forEach(function (n) { window.addEventListener(n, endIntro, { passive: true }); });
    setTimeout(endIntro, 2100);
  }
})();

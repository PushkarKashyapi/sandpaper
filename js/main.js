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

  // Hero video: pause control, and no autoplay for people who prefer reduced motion
  var video = doc.querySelector(".hero-media video");
  if (video) {
    var pause = doc.querySelector(".pause");
    pause.hidden = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.removeAttribute("autoplay");
      video.pause();
    }
    var label = function () {
      pause.textContent = video.paused ? "Play video" : "Pause video";
    };
    pause.addEventListener("click", function () {
      if (video.paused) video.play().catch(function () {});
      else video.pause();
    });
    video.addEventListener("play", label);
    video.addEventListener("pause", label);
    label();
  }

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

  // Contact form
  var form = doc.getElementById("contact-form");
  if (form) {
    var formStatus = form.querySelector(".form-status");
    var sendBtn = form.querySelector("button[type=submit]");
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
      a.addEventListener("click", function () { form.elements.service.value = a.dataset.service; });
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
        data.set(key, form.elements[key].value.trim());
      });

      if (!FORM_ENDPOINT) {
        var body = ["Name: " + data.get("name"), "Contact number: " + data.get("phone"), "Email: " + data.get("email"),
          "Project location: " + (data.get("location") || "-"), "Service: " + (data.get("service") || "Not sure yet"),
          "", data.get("message")].join("\r\n");
        say("Your email app should open with the enquiry filled in. Press send there to reach us. If nothing opens, email " + FORM_EMAIL + " or call +91 73499 99119.", "info");
        window.location.href = "mailto:" + FORM_EMAIL + "?subject=" + encodeURIComponent("Website enquiry from " + data.get("name")) + "&body=" + encodeURIComponent(body);
        return;
      }

      sendBtn.disabled = true;
      sendBtn.textContent = "Sending";
      fetch(FORM_ENDPOINT, { method: "POST", body: data }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.reset();
        say("Enquiry sent. We will get back to you soon.", "info");
      }).catch(function () {
        say("Your enquiry was not sent. Check your connection and try again, or call +91 73499 99119.", "error");
      }).then(function () {
        sendBtn.disabled = false;
        sendBtn.textContent = "Send enquiry";
      });
    });
  }

  // WhatsApp button steps aside while someone is using the form
  var wa = doc.querySelector(".whatsapp");
  var formArea = doc.getElementById("contact-form");
  if (wa && formArea && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      wa.classList.toggle("away", entries[0].isIntersecting);
    }, { rootMargin: "-25% 0px -10% 0px" }).observe(formArea);
  }
})();

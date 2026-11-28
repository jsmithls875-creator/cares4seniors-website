import { wixRequest } from "/js/wix/client.js";
import { createServicesStore } from "/js/wix/services-store.js";
import { fetchServiceBySlug } from "/js/wix/services.js";

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
  });
}
function card(item) {
  var label = item.slug === "cash-private-pay-in-home-care-1-hour" ? "$30 / hour for care" :
    item.price ? (item.priceFrom ? "From " : "") + item.price : "";
  return '<a class="consult-card" href="/service.html?slug=' + encodeURIComponent(item.slug) + '">' +
    '<div class="card-top"><span class="tag">' + esc(item.categoryName || "CONSULTATION") + '</span><span class="price">' + esc(label || item.durationLabel || "Details") + '</span></div>' +
    '<h3>' + esc(item.name) + '</h3>' +
    '<p>' + esc(item.tagLine || "A conversation to understand your needs and discuss the next steps.") + '</p>' +
    '<span class="card-link">View details &amp; send a request &nbsp; ↗</span></a>';
}
function listing(containerId, limit, chosenSlugs) {
  var node = document.getElementById(containerId);
  if (!node) return;
  var store = createServicesStore();
  function render(s) {
    if (s.error) {
      node.innerHTML = '<div class="loading-card">We could not load consultation options right now. Please <a href="mailto:cares4seniors26@gmail.com">email us</a> instead.</div>';
      return;
    }
    if (s.services == null) {
      node.innerHTML = '<div class="loading-card">Loading consultations…</div>';
      return;
    }
    var items = Array.isArray(s.services) ? s.services : [];
    if (Array.isArray(chosenSlugs) && chosenSlugs.length) {
      var indexed = new Map(items.map(function (item) { return [item.slug, item]; }));
      items = chosenSlugs.map(function (slug) { return indexed.get(slug); }).filter(Boolean);
    }
    if (limit) items = items.slice(0, limit);
    node.innerHTML = items.length ? items.map(card).join("") : '<div class="loading-card">No booking options are currently published. Please <a href="mailto:cares4seniors26@gmail.com">get in touch by email</a>.</div>';
  }
  store.subscribe(render);
  render(store.getState());
  Promise.resolve(store.start()).catch(function () {
    node.innerHTML = '<div class="loading-card">Consultations are temporarily unavailable. Please <a href="mailto:cares4seniors26@gmail.com">email us</a>.</div>';
  });
}

async function detail() {
  var slug = new URLSearchParams(window.location.search).get("slug");
  var title = document.getElementById("service-title");
  if (!slug) {
    title.textContent = "Consultation not found";
    document.getElementById("service-lookup-status").innerHTML = '<p class="loading-card"><a href="/services.html">Browse the available consultations.</a></p>';
    return;
  }
  var service;
  try {
    service = await fetchServiceBySlug(slug);
  } catch (error) {
    title.textContent = "Request care or a consultation";
    document.getElementById("service-lookup-status").innerHTML = '<p class="loading-card">Please try again, or <a href="mailto:cares4seniors26@gmail.com">email us</a>.</p>';
    return;
  }
  if (!service) {
    title.textContent = "Consultation not found";
    document.getElementById("service-lookup-status").innerHTML = '<p class="loading-card"><a href="/services.html">See all available consultations.</a></p>';
    return;
  }
  var isCareVisit = service.slug === "cash-private-pay-in-home-care-1-hour";
  var isApplicationHelp = service.slug === "medicaid-eligibility-application-help-in-person";
  var isExtraHours = service.slug === "medicaid-cash-additional-hours-planning-call";
  var eyebrow = document.querySelector(".service-details .eyebrow");
  if (eyebrow) eyebrow.textContent = isCareVisit ? "PRIVATE-PAY CARE REQUEST" : isApplicationHelp ? "IN-PERSON APPLICATION HELP" : isExtraHours ? "ADDITIONAL HOURS PLANNING" : "FREE CARE CONSULTATION";
  var bookingHeading = document.querySelector(".booking-card-top h2");
  if (bookingHeading) bookingHeading.textContent = isCareVisit ? "Request a care visit." : isApplicationHelp ? "Request an in-person meeting." : isExtraHours ? "Discuss additional hours." : "Request a free consultation.";
  if (isCareVisit) {
    document.getElementById("inquiry-note").textContent =
      "It’s free to send a request. Approved hourly care visits are $30 per hour, with a one-hour minimum. For one-time help or 1–2 visits per week, each under 4 hours. Payment is arranged separately.";
  }
  title.textContent = service.name;
  document.getElementById("crumb-name").textContent = service.name;
  document.getElementById("service-tagline").textContent = service.tagLine || "";
  document.getElementById("service-description").innerHTML = service.description || "";
  var chips = [];
  if (service.durationLabel) chips.push("<span>" + esc(service.durationLabel) + "</span>");
  if (isCareVisit) chips.push("<span>$30 / hour for care</span>");
  else if (service.price) chips.push("<span>" + esc((service.priceFrom ? "From " : "") + service.price) + "</span>");
  if (service.requiresManualApproval) chips.push("<span>Approval required</span>");
  document.getElementById("service-metadata").innerHTML = chips.join("");
  document.title = service.name + " | Cares4Seniors";
  var description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", "Request " + service.name + " with Cares4Seniors. Local non-medical senior care consultations in Genesee County, Michigan.");
}

function setupInquiryForm() {
  const form = document.getElementById("care-inquiry");
  const button = form.querySelector("button[type=submit]");
  const status = document.getElementById("inquiry-status");
  button.disabled = false;

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (button.disabled) return;
    const fields = new FormData(form);
    const submissions = Object.fromEntries(
      Array.from(fields, ([key, value]) => [key, value.trim()]).filter(([, value]) => value)
    );
    submissions.care_option = document.getElementById("service-title").textContent.trim();
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "Sending your request…";
    try {
      const response = await wixRequest("/forms/v4/submissions", {
        body: {
          submission: {
            formId: "65504996-fed1-40b0-863e-2595c0ac6d14",
            submissions,
          },
        },
      });
      if (!response?.submission?.id) throw new Error("Missing submission ID");
      form.reset();
      button.textContent = "Request sent";
      status.textContent = "Thank you. We’ll follow up about availability and next steps.";
    } catch {
      button.disabled = false;
      status.textContent = "We couldn’t verify your request was sent. Please email Cares4Seniors26@gmail.com if the problem continues.";
    } finally {
      form.removeAttribute("aria-busy");
    }
  });
}

if (document.getElementById("year")) document.getElementById("year").textContent = String(new Date().getFullYear());
var page = document.body.dataset.page;
var supportSlugs = [
  "cash-private-pay-in-home-care-1-hour",
  "medicaid-eligibility-application-help-in-person",
  "medicaid-cash-additional-hours-planning-call"
];
var consultationSlugs = [
  "introductory-care-consultation",
  "family-care-planning-call",
  "after-hospital-home-support-consultation"
];
if (page === "home") {
  listing("featured-services", 3, consultationSlugs);
  listing("care-options-cards", 3, supportSlugs);
}
if (page === "services") {
  listing("payment-options-list", 3, supportSlugs);
  listing("services-list", 3, consultationSlugs);
}
if (page === "service") {
  // Calendar links fill the inquiry's preferred-time field; submitting is still a request, never an automatic booking.
  const requested = new URLSearchParams(window.location.search);
  const date = requested.get("date");
  const time = requested.get("time");
  if (/^\d{4}-\d{2}-\d{2}$/.test(date || "") && /^([01]\d|2[0-3]):[0-5]\d$/.test(time || "")) {
    const field = document.getElementById("inquiry-time");
    if (field) {
      const hour = Number(time.slice(0,2));
      const minute = time.slice(3,5);
      const label = ((hour % 12) || 12) + ":" + minute + " " + (hour < 12 ? "AM" : "PM");
      field.value = date + " at " + label + " Eastern";
    }
  }
  setupInquiryForm();
  detail();
}
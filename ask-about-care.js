import { wixRequest } from "/js/wix/client.js";
import { requireEmailOrPhone } from "/form-helpers.js";

const form = document.getElementById("ask-care-form");
const status = document.getElementById("ask-care-status");
const button = form.querySelector("button[type='submit']");
const choice = document.getElementById("ask-request-type");
const preferredDay = document.getElementById("ask-preferred-date");
const query = new URLSearchParams(window.location.search);
// ?type= links (pricing buttons, holiday links) pre-select the matching menu option.
const TYPE_OPTIONS = {
  meet: "Free meet-and-greet",
  intake: "Free intake conversation",
  hourly: "Hourly care · $30/hour",
  silver: "Silver Care Plan · $224/week",
  gold: "Gold Care Plan · $432/week",
  platinum: "Platinum Care Plan · $624/week"
};
if (choice && TYPE_OPTIONS[query.get("type")]) choice.value = TYPE_OPTIONS[query.get("type")];
if (preferredDay && /^20\d{2}-\d{2}-\d{2}$/.test(query.get("date") || "")) {
  preferredDay.value = query.get("date");
}
requireEmailOrPhone(form, "ask-phone", "ask-email");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled || !form.reportValidity()) return;
  const fields = new FormData(form);
  const requestType = String(fields.get("request_type") || "General care question");
  const date = String(fields.get("preferred_date") || "").trim();
  const time = String(fields.get("preferred_time") || "").trim();
  const message = String(fields.get("message") || "").trim();
  const pref = date ? "Preferred consultation: " + date + (time ? " at " + time + " Eastern" : " (time to arrange)") : (time ? "Preferred consultation time: " + time + " Eastern; date to arrange" : "");
  const combinedMessage = [pref, message].filter(Boolean).join("\n").slice(0, 350);
  const submissions = {
    name: String(fields.get("name") || "").trim(),
    city: String(fields.get("city") || "").trim(),
    care_option: requestType
  };
  const email = String(fields.get("email") || "").trim();
  if (email) submissions.email = email;
  const phone = String(fields.get("phone") || "").trim();
  if (phone) submissions.phone = phone;
  if (combinedMessage) submissions.message = combinedMessage;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  status.textContent = "Sending your request…";
  try {
    const response = await wixRequest("/forms/v4/submissions", {
      body: {
        submission: {
          formId: "65504996-fed1-40b0-863e-2595c0ac6d14",
          submissions
        }
      }
    });
    if (!response?.submission?.id) throw new Error("Submission not verified");
    form.reset();
    button.textContent = "Request sent";
    status.textContent = "Thank you! We received your request and will get back to you within 24 hours. A requested date or time isn’t confirmed until we follow up.";
  } catch {
    status.textContent = "We couldn't confirm your request was sent. Please call or text 810-213-5341 instead.";
    button.disabled = false;
  } finally {
    button.removeAttribute("aria-busy");
  }
});

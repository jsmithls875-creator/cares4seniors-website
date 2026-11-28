// Many older relatives prefer a phone call, so an email address OR a phone number is enough.
// The first field listed on the page carries the validation message, so the browser points there.
export function requireEmailOrPhone(form, firstId, secondId) {
  const first = document.getElementById(firstId);
  const second = document.getElementById(secondId);
  if (!first || !second) return;
  function sync() {
    const hasOne = first.value.trim() !== "" || second.value.trim() !== "";
    first.setCustomValidity(hasOne ? "" : "Please enter a phone number or an email address.");
  }
  first.addEventListener("input", sync);
  second.addEventListener("input", sync);
  form.addEventListener("reset", () => setTimeout(sync));
  sync();
}

import { parseDisplayName } from "@/profile/display-name";

type NameResult = string | null;

let overlay: HTMLDivElement | null = null;
let pending: ((value: NameResult) => void) | null = null;

export function mountNameForm(parent: HTMLElement): { destroy: () => void } {
  destroyNameForm();
  overlay = document.createElement("div");
  overlay.className = "pixdisc-email";
  overlay.hidden = true;
  overlay.innerHTML = `
    <form class="pixdisc-email__card" autocomplete="nickname">
      <p class="pixdisc-email__title">NAMN</p>
      <p class="pixdisc-email__hint">Visas i lobby och score. Max 24 tecken.</p>
      <label class="pixdisc-email__label">SPELARNAMN
        <input class="pixdisc-email__input" name="displayName" type="text" maxlength="24" autocomplete="nickname" required />
      </label>
      <p class="pixdisc-email__error" hidden></p>
      <div class="pixdisc-email__row">
        <button class="pixdisc-email__btn" type="submit">SPARA</button>
        <button class="pixdisc-email__btn pixdisc-email__btn--ghost" type="button" data-cancel>AVBRYT</button>
      </div>
    </form>
  `;
  const form = overlay.querySelector("form");
  const error = overlay.querySelector(".pixdisc-email__error");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const parsed = parseDisplayName(String(data.get("displayName") ?? ""));
    if (!parsed.ok) {
      if (error instanceof HTMLElement) {
        error.hidden = false;
        error.textContent = parsed.message;
      }
      return;
    }
    finish(parsed.name);
  });
  overlay.querySelector("[data-cancel]")?.addEventListener("click", () => finish(null));
  overlay.addEventListener("keydown", (event) => {
    // Phaser captures shortcuts on window even when the scene keyboard is disabled.
    event.stopPropagation();
    if (event.key === "Escape" && !event.isComposing) {
      event.preventDefault();
      finish(null);
    }
  });
  overlay.addEventListener("keyup", (event) => event.stopPropagation());
  parent.appendChild(overlay);
  return { destroy: destroyNameForm };
}

export function promptDisplayName(current: string): Promise<NameResult> {
  if (!overlay) return Promise.resolve(null);
  overlay.hidden = false;
  const error = overlay.querySelector(".pixdisc-email__error");
  if (error instanceof HTMLElement) {
    error.hidden = true;
    error.textContent = "";
  }
  const input = overlay.querySelector<HTMLInputElement>("input[name=displayName]");
  if (input) {
    input.value = current;
    input.focus();
    input.select();
  }
  return new Promise((resolve) => {
    pending = resolve;
  });
}

function finish(value: NameResult) {
  if (overlay) {
    overlay.querySelector<HTMLElement>(":focus")?.blur();
    overlay.hidden = true;
  }
  const resolve = pending;
  pending = null;
  resolve?.(value);
}

function destroyNameForm() {
  if (pending) finish(null);
  overlay?.remove();
  overlay = null;
}

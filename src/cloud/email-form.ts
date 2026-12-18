import { parseEmailForm } from "@/cloud/account";

type EmailResult = { email: string; password: string } | null;

let overlay: HTMLDivElement | null = null;
let pending: ((value: EmailResult) => void) | null = null;

export function mountEmailForm(parent: HTMLElement): { destroy: () => void } {
  destroyEmailForm();
  overlay = document.createElement("div");
  overlay.className = "pixdisc-email";
  overlay.hidden = true;
  overlay.innerHTML = `
    <form class="pixdisc-email__card" autocomplete="on">
      <p class="pixdisc-email__title">E-POST</p>
      <p class="pixdisc-email__hint">Nytt konto sparar gästen. Gammalt hämtar kläder.</p>
      <label class="pixdisc-email__label">E-POST
        <input class="pixdisc-email__input" name="email" type="email" autocomplete="username" required />
      </label>
      <label class="pixdisc-email__label">LÖSEN
        <input class="pixdisc-email__input" name="password" type="password" autocomplete="current-password" minlength="6" required />
      </label>
      <p class="pixdisc-email__error" hidden></p>
      <div class="pixdisc-email__row">
        <button class="pixdisc-email__btn" type="submit">SPARA / HÄMTA</button>
        <button class="pixdisc-email__btn pixdisc-email__btn--ghost" type="button" data-cancel>AVBRYT</button>
      </div>
    </form>
  `;
  const form = overlay.querySelector("form");
  const error = overlay.querySelector(".pixdisc-email__error");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const parsed = parseEmailForm(String(data.get("email") ?? ""), String(data.get("password") ?? ""));
    if (!parsed.ok) {
      if (error instanceof HTMLElement) {
        error.hidden = false;
        error.textContent = parsed.message;
      }
      return;
    }
    finish({ email: parsed.email, password: parsed.password });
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
  return { destroy: destroyEmailForm };
}

export function promptEmailPassword(): Promise<EmailResult> {
  if (!overlay) return Promise.resolve(null);
  overlay.hidden = false;
  const error = overlay.querySelector(".pixdisc-email__error");
  if (error instanceof HTMLElement) {
    error.hidden = true;
    error.textContent = "";
  }
  const form = overlay.querySelector("form");
  if (form instanceof HTMLFormElement) form.reset();
  overlay.querySelector<HTMLInputElement>("input[name=email]")?.focus();
  return new Promise((resolve) => {
    pending = resolve;
  });
}

function finish(value: EmailResult) {
  if (overlay) {
    overlay.querySelector<HTMLElement>(":focus")?.blur();
    overlay.hidden = true;
  }
  const resolve = pending;
  pending = null;
  resolve?.(value);
}

function destroyEmailForm() {
  if (pending) finish(null);
  overlay?.remove();
  overlay = null;
}

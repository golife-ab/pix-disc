import { parseRoomCode } from "@/game/sim/lobby";
import { parseDisplayName } from "@/profile/display-name";

type TextResult = string | null;

let overlay: HTMLDivElement | null = null;
let pending: ((value: TextResult) => void) | null = null;

export function mountNameForm(parent: HTMLElement): { destroy: () => void } {
  destroyNameForm();
  overlay = document.createElement("div");
  overlay.className = "pixdisc-email";
  overlay.hidden = true;
  overlay.innerHTML = `
    <form class="pixdisc-email__card" role="dialog" aria-modal="true" aria-labelledby="pixdisc-text-title">
      <p class="pixdisc-email__title" id="pixdisc-text-title"></p>
      <p class="pixdisc-email__hint"></p>
      <label class="pixdisc-email__label"><span>SPELARNAMN</span>
        <input class="pixdisc-email__input" name="displayName" type="text" maxlength="24" autocomplete="nickname" required />
      </label>
      <p class="pixdisc-email__error" role="alert" hidden></p>
      <div class="pixdisc-email__row">
        <button class="pixdisc-email__btn" type="submit">SPARA</button>
        <button class="pixdisc-email__btn pixdisc-email__btn--ghost" type="button" data-cancel>AVBRYT</button>
      </div>
    </form>
  `;
  const form = overlay.querySelector("form");
  const error = overlay.querySelector(".pixdisc-email__error");
  form?.addEventListener("input", () => {
    if (error instanceof HTMLElement) {
      error.hidden = true;
      error.textContent = "";
    }
  });
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const parsed = data.has("roomCode")
      ? parseRoomCode(String(data.get("roomCode")))
      : parseDisplayName(String(data.get("displayName") ?? ""));
    if (!parsed.ok) {
      if (error instanceof HTMLElement) {
        error.hidden = false;
        error.textContent = parsed.message;
      }
      return;
    }
    finish("code" in parsed ? parsed.code : parsed.name);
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

export function promptDisplayName(current: string) {
  return promptText(current, "displayName");
}

export function promptRoomCode(current: string) {
  return promptText(current, "roomCode");
}

function promptText(current: string, field: "displayName" | "roomCode"): Promise<TextResult> {
  if (!overlay) return Promise.resolve(null);
  overlay.hidden = false;
  const error = overlay.querySelector(".pixdisc-email__error");
  if (error instanceof HTMLElement) {
    error.hidden = true;
    error.textContent = "";
  }
  const code = field === "roomCode";
  overlay.querySelector(".pixdisc-email__title")!.textContent = code ? "GÅ MED I GRUPP" : "NAMN";
  overlay.querySelector(".pixdisc-email__hint")!.textContent = code
    ? "Skriv eller klistra in fyra bokstäver. I och O används inte."
    : "Visas i lobby och score. Max 24 tecken.";
  overlay.querySelector("label span")!.textContent = code ? "RUMSKOD" : "SPELARNAMN";
  overlay.querySelector("button[type=submit]")!.textContent = code ? "GÅ MED" : "SPARA";
  const input = overlay.querySelector<HTMLInputElement>("input");
  if (input) {
    input.name = field;
    input.setAttribute("autocomplete", code ? "off" : "nickname");
    input.autocapitalize = code ? "characters" : "words";
    input.spellcheck = false;
    input.style.textTransform = code ? "uppercase" : "";
    if (code) input.removeAttribute("maxlength");
    else input.maxLength = 24;
    input.value = current;
    input.focus();
    input.select();
  }
  return new Promise((resolve) => {
    pending = resolve;
  });
}

function finish(value: TextResult) {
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

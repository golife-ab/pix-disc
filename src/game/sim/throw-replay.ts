import type { Flight, ThrowInput } from "@/game/sim/flight";
import type { BagDisc } from "@/content/discs";

/** Senaste kastet som går att spela om lokalt (ingen scoring). */
export type ThrowReplay = {
  discId?: BagDisc["id"];
  input: ThrowInput;
  flight: Flight;
};

export function captureThrowReplay(input: ThrowInput, flight: Flight, discId?: BagDisc["id"]): ThrowReplay {
  return {
    discId,
    input: { ...input, wind: { ...input.wind }, disc: { ...input.disc } },
    flight,
  };
}

export function canStartThrowReplay(input: {
  mode: string;
  hasReplay: boolean;
  discInFlight: boolean;
}): boolean {
  return input.mode === "walk" && input.hasReplay && !input.discInFlight;
}

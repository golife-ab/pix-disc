import type { Flight, ThrowInput } from "@/game/sim/flight";

/** Senaste kastet som går att spela om lokalt (ingen scoring). */
export type ThrowReplay = {
  input: ThrowInput;
  flight: Flight;
};

export function captureThrowReplay(input: ThrowInput, flight: Flight): ThrowReplay {
  return {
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

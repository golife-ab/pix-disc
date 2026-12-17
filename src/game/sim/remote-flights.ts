/**
 * Online remotes may throw while another disc is still airborne.
 * Sample index is shared with local flight: 60 Hz from `startedAt`.
 */

export type TimedFlight = {
  id: string;
  startedAt: number;
  sampleCount: number;
};

export function flightSampleIndex(
  startedAt: number,
  now: number,
  sampleCount: number,
): number {
  if (sampleCount <= 0) return 0;
  const last = sampleCount - 1;
  const ticks = Math.floor((now - startedAt) / (1000 / 60));
  return Math.min(last, Math.max(0, ticks));
}

export function flightHasLanded(
  startedAt: number,
  now: number,
  sampleCount: number,
): boolean {
  if (sampleCount <= 0) return true;
  return flightSampleIndex(startedAt, now, sampleCount) >= sampleCount - 1;
}

/** Split remotes into still-airborne vs landed this frame (order preserved). */
export function partitionRemoteFlights<T extends TimedFlight>(
  flights: readonly T[],
  now: number,
): { airborne: T[]; landed: T[] } {
  const airborne: T[] = [];
  const landed: T[] = [];
  for (const flight of flights) {
    if (flightHasLanded(flight.startedAt, now, flight.sampleCount)) {
      landed.push(flight);
    } else {
      airborne.push(flight);
    }
  }
  return { airborne, landed };
}

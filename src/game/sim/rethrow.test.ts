import { expect, test } from "vitest";
import { createGroup, recordPlayerBasket, recordPlayerPenalty, recordPlayerThrow, resolvePlayerThrow, turnPlayerId } from "./group";
import { abandonThrow } from "./rethrow";

const tee = { x: 10, y: 30 };
const green = { x: 7000, y: 100 };
const group = createGroup(["Ada", "Bo"], tee, green, 3);
const flying = recordPlayerThrow(group, "p0");
const landed = resolvePlayerThrow(flying, "p0", { x: 5000, y: 200 });

test("kast, plikt, nytt kast ger tre slag och bara det egna läget flyttas", () => {
  const penalty = abandonThrow(landed, "p0", tee);
  expect(penalty.players[0]).toMatchObject({ strokes: 2, lie: tee });
  expect(penalty.players[1]).toEqual(group.players[1]);
  expect(turnPlayerId(penalty)).toBe("p0");
  expect(abandonThrow(penalty, "p0", tee)).toBe(penalty);
  expect(recordPlayerThrow(penalty, "p0").players[0]?.strokes).toBe(3);
});

test("ingen extra plikt före kast, i luften, efter vatten eller avslutat hål", () => {
  for (const state of [group, flying, recordPlayerPenalty(flying, "p0", { sameLie: true }), recordPlayerBasket(flying, "p0")]) {
    expect(abandonThrow(state, "p0", tee)).toBe(state);
  }
});

test("plikt vid slagtaket stänger hålet", () => {
  const oneLeft = { ...landed, players: landed.players.map(p => ({ ...p, strokes: 6 })) };
  expect(abandonThrow(oneLeft, "p0", tee).players[0]).toMatchObject({ strokes: 7, complete: true });
});

import { describe, expect, test } from "vitest";
import {
  allComplete,
  canStartNextHole,
  createGroup,
  cycleActivePlayer,
  distanceToBasket,
  markComplete,
  nextHoleTeeOrder,
  recordPlayerBasket,
  recordPlayerPenalty,
  recordPlayerThrow,
  resolvePlayerThrow,
  setActivePlayer,
  shuffleTeeOrder,
  startNextHole,
  startPlayerThrow,
  turnPlayerId,
  updateLie,
  type GroupHoleState,
} from "@/game/sim/group";

const TEE = { x: 0, y: 0 };
const BASKET = { x: 10000, y: 0 };

function group(names = ["Ada", "Bo", "Cia"]): GroupHoleState {
  return createGroup(names, TEE, BASKET, 3);
}

function drive(state: GroupHoleState, playerId: string, lie: { x: number; y: number }): GroupHoleState {
  return resolvePlayerThrow(startPlayerThrow(state, playerId), playerId, lie);
}

describe("hot-seat-grupp", () => {
  test("skapas med namn, tee-läge och första spelaren aktiv", () => {
    const state = group(["Ada", "Bo"]);
    expect(state.players).toHaveLength(2);
    expect(state.players[0]).toMatchObject({
      id: "p0",
      name: "Ada",
      lie: TEE,
      complete: false,
      strokes: 0,
    });
    expect(state.players[1]).toMatchObject({
      id: "p1",
      name: "Bo",
      lie: { x: 0, y: 0 },
      complete: false,
      strokes: 0,
    });
    expect(state.activePlayerId).toBe("p0");
    expect(state.basket).toEqual(BASKET);
    expect(state.par).toBe(3);
    expect(state.teeOrder).toEqual(["p0", "p1"]);
    expect(state.lieClock).toBe(0);
    expect(state.players[0]).toMatchObject({
      teed: false,
      inFlight: false,
      lieEstablishedSeq: 0,
      sameLieRethrow: false,
    });
  });

  test("kräver minst ett namn", () => {
    expect(() => createGroup([], TEE, BASKET, 3)).toThrow(/at least one/i);
  });

  test("setActivePlayer byter kontrollerad spelare utan att vänta", () => {
    const state = setActivePlayer(group(), "p2");
    expect(state.activePlayerId).toBe("p2");
  });

  test("setActivePlayer ignorerar okänt id", () => {
    const state = group();
    expect(setActivePlayer(state, "p99")).toBe(state);
  });

  test("cycleActivePlayer går runt i gruppordning", () => {
    let state = group();
    state = cycleActivePlayer(state);
    expect(state.activePlayerId).toBe("p1");
    state = cycleActivePlayer(state);
    expect(state.activePlayerId).toBe("p2");
    state = cycleActivePlayer(state);
    expect(state.activePlayerId).toBe("p0");
  });

  test("distanceToBasket mäter cm från liggläge", () => {
    const state = updateLie(group(["Ada"]), "p0", { x: 4000, y: 3000 });
    const player = state.players[0]!;
    expect(distanceToBasket(player, BASKET)).toBe(Math.hypot(6000, 3000));
  });

  test("turmarkering är den ofullständiga längst från korgen", () => {
    let state = group();
    state = updateLie(state, "p0", { x: 9000, y: 0 });
    state = updateLie(state, "p1", { x: 2000, y: 0 });
    state = updateLie(state, "p2", { x: 5000, y: 0 });
    expect(turnPlayerId(state)).toBe("p1");
  });

  test("lika avstånd ger tidigare i gruppordningen turen", () => {
    let state = group();
    state = updateLie(state, "p0", { x: 3000, y: 0 });
    state = updateLie(state, "p1", { x: 3000, y: 0 });
    state = updateLie(state, "p2", { x: 8000, y: 0 });
    expect(turnPlayerId(state)).toBe("p0");
  });

  test("klara spelare räknas inte i turmarkeringen", () => {
    let state = group();
    state = updateLie(state, "p0", { x: 100, y: 0 });
    state = updateLie(state, "p1", { x: 100, y: 0 });
    state = updateLie(state, "p2", { x: 9000, y: 0 });
    state = recordPlayerBasket(state, "p0");
    expect(turnPlayerId(state)).toBe("p1");
  });

  test("när alla är klara finns ingen turmarkering", () => {
    let state = group(["Ada", "Bo"]);
    state = recordPlayerBasket(state, "p0");
    state = recordPlayerBasket(state, "p1");
    expect(turnPlayerId(state)).toBeNull();
  });

  test("vem som helst får kasta — inte bara turmarkeringen", () => {
    let state = group(["Ada", "Bo"]);
    state = updateLie(state, "p0", { x: 9000, y: 0 });
    state = updateLie(state, "p1", { x: 1000, y: 0 });
    expect(turnPlayerId(state)).toBe("p1");
    state = setActivePlayer(state, "p0");
    state = recordPlayerThrow(state, "p0");
    expect(state.players[0]!.strokes).toBe(1);
    expect(state.players[1]!.strokes).toBe(0);
  });

  test("recordPlayerThrow ökar slag och no-opar efter klart", () => {
    let state = recordPlayerThrow(group(["Ada"]), "p0");
    expect(state.players[0]!.strokes).toBe(1);
    state = recordPlayerBasket(state, "p0");
    expect(recordPlayerThrow(state, "p0")).toBe(state);
  });

  test("recordPlayerPenalty ger extra slag", () => {
    let state = recordPlayerThrow(group(["Ada"]), "p0");
    state = recordPlayerPenalty(state, "p0");
    expect(state.players[0]!.strokes).toBe(2);
  });

  test("par plus fyra låser spelaren på hålet", () => {
    let state = group(["Ada"]);
    for (let i = 0; i < 7; i += 1) state = drive(state, "p0", { x: 1000, y: 0 });
    expect(state.players[0]!.strokes).toBe(7);
    expect(state.players[0]!.complete).toBe(true);
  });

  test("recordPlayerBasket och markComplete sätter complete", () => {
    let state = recordPlayerThrow(group(["Ada", "Bo"]), "p0");
    state = recordPlayerBasket(state, "p0");
    expect(state.players[0]!.complete).toBe(true);
    expect(state.players[0]!.strokes).toBe(1);

    state = markComplete(state, "p1");
    expect(state.players[1]!.complete).toBe(true);
  });

  test("updateLie flyttar liggläge för ofullständig spelare", () => {
    const lie = { x: 4500, y: 120 };
    const state = updateLie(group(["Ada"]), "p0", lie);
    expect(state.players[0]!.lie).toEqual(lie);
    expect(state.players[0]!.lie).not.toBe(lie);
  });

  test("updateLie ändrar inte klar spelare", () => {
    let state = recordPlayerBasket(group(["Ada"]), "p0");
    const before = state;
    state = updateLie(state, "p0", { x: 1, y: 1 });
    expect(state).toBe(before);
  });

  test("nästa hål öppnar först när alla är klara", () => {
    let state = group(["Ada", "Bo"]);
    expect(allComplete(state)).toBe(false);
    expect(canStartNextHole(state)).toBe(false);

    state = recordPlayerBasket(state, "p0");
    expect(canStartNextHole(state)).toBe(false);

    state = recordPlayerBasket(state, "p1");
    expect(allComplete(state)).toBe(true);
    expect(canStartNextHole(state)).toBe(true);
  });

  test("uppdateringar är immutabla (spread-kopior)", () => {
    const original = group(["Ada", "Bo"]);
    const afterThrow = recordPlayerThrow(original, "p0");
    expect(afterThrow).not.toBe(original);
    expect(afterThrow.players).not.toBe(original.players);
    expect(original.players[0]!.strokes).toBe(0);
    expect(afterThrow.players[0]!.strokes).toBe(1);
    expect(afterThrow.players[1]).toBe(original.players[1]);
  });
});

describe("PDGA 802.02 turordning", () => {
  test("createGroup tar playerIds och blandad teeOrder från lobby", () => {
    const state = createGroup(["Ada", "Bo", "Cia"], TEE, BASKET, 3, {
      playerIds: ["uid-a", "uid-b", "uid-c"],
      teeOrder: ["uid-c", "uid-a", "uid-b"],
    });
    expect(state.players.map((player) => player.id)).toEqual(["uid-a", "uid-b", "uid-c"]);
    expect(state.teeOrder).toEqual(["uid-c", "uid-a", "uid-b"]);
    expect(state.activePlayerId).toBe("uid-a");
    expect(turnPlayerId(state)).toBe("uid-c");
  });

  test("shuffleTeeOrder är en permutation och muterar inte indata", () => {
    const ids = ["p0", "p1", "p2"];
    const shuffled = shuffleTeeOrder(ids, () => 0);
    expect(ids).toEqual(["p0", "p1", "p2"]);
    expect([...shuffled].sort()).toEqual(["p0", "p1", "p2"]);
    expect(shuffled).toEqual(["p1", "p2", "p0"]);
  });

  test("dåligt utkast ger inte extra kast innan de andra slagit ut", () => {
    let state = group();
    expect(turnPlayerId(state)).toBe("p0");
    state = drive(state, "p0", { x: 500, y: 0 });
    expect(state.players[0]!.teed).toBe(true);
    expect(state.players[0]!.inFlight).toBe(false);
    expect(turnPlayerId(state)).toBe("p1");
    state = drive(state, "p1", { x: 8000, y: 0 });
    expect(turnPlayerId(state)).toBe("p2");
    state = drive(state, "p2", { x: 7000, y: 0 });
    expect(turnPlayerId(state)).toBe("p0");
  });

  test("när discen är i luften räknas det gamla liggläget", () => {
    let state = group(["Ada", "Bo"]);
    state = drive(state, "p0", { x: 1000, y: 0 });
    state = drive(state, "p1", { x: 8000, y: 0 });
    expect(turnPlayerId(state)).toBe("p0");

    state = startPlayerThrow(state, "p0");
    expect(state.players[0]!.inFlight).toBe(true);
    expect(state.players[0]!.lie).toEqual({ x: 1000, y: 0 });
    expect(turnPlayerId(state)).toBe("p0");

    state = resolvePlayerThrow(state, "p0", { x: 9000, y: 0 });
    expect(state.players[0]!.inFlight).toBe(false);
    expect(turnPlayerId(state)).toBe("p1");
  });

  test("flera kast kan vara i luften samtidigt (online)", () => {
    let state = group(["Ada", "Bo"]);
    state = startPlayerThrow(state, "p0");
    state = startPlayerThrow(state, "p1");
    expect(state.players[0]!.inFlight).toBe(true);
    expect(state.players[1]!.inFlight).toBe(true);
    expect(state.players[0]!.strokes).toBe(1);
    expect(state.players[1]!.strokes).toBe(1);
    // Away still uses tee / previous lie until each disc stops.
    expect(turnPlayerId(state)).toBe("p0");

    state = resolvePlayerThrow(state, "p0", { x: 2000, y: 0 });
    expect(state.players[0]!.inFlight).toBe(false);
    expect(state.players[1]!.inFlight).toBe(true);
    expect(turnPlayerId(state)).toBe("p1");

    state = resolvePlayerThrow(state, "p1", { x: 8000, y: 0 });
    expect(state.players.every((player) => !player.inFlight)).toBe(true);
    expect(turnPlayerId(state)).toBe("p0");
  });

  test("lika avstånd: den vars disc stannade först har turen", () => {
    let state = group(["Ada", "Bo", "Cia"]);
    state = drive(state, "p0", { x: 8000, y: 0 });
    state = drive(state, "p1", { x: 3000, y: 0 });
    state = drive(state, "p2", { x: 3000, y: 0 });
    expect(turnPlayerId(state)).toBe("p1");
  });

  test("vatten från samma läge: kastaren behåller turen (802.02.D)", () => {
    let state = group(["Ada", "Bo"]);
    state = startPlayerThrow(state, "p0");
    state = recordPlayerPenalty(state, "p0", { sameLie: true });
    state = updateLie(state, "p0", TEE);
    expect(state.players[0]!.sameLieRethrow).toBe(true);
    expect(state.players[0]!.lieEstablishedSeq).toBe(0);
    expect(turnPlayerId(state)).toBe("p0");
  });

  test("nästa hål: lägst slag först, lika slag behåller tee-ordning", () => {
    let state = createGroup(["Ada", "Bo", "Cia"], TEE, BASKET, 3, {
      teeOrder: ["p0", "p1", "p2"],
    });
    state = {
      ...state,
      players: [
        { ...state.players[0]!, strokes: 4, complete: true },
        { ...state.players[1]!, strokes: 3, complete: true },
        { ...state.players[2]!, strokes: 4, complete: true },
      ],
    };
    expect(nextHoleTeeOrder(state)).toEqual(["p1", "p0", "p2"]);

    const next = startNextHole(state, { x: 50, y: 50 }, { x: 9000, y: 50 }, 3);
    expect(next.teeOrder).toEqual(["p1", "p0", "p2"]);
    expect(next.players.map((player) => player.id)).toEqual(["p0", "p1", "p2"]);
    expect(next.players[0]!.lie).toEqual({ x: 50, y: 50 });
    expect(next.players.every((player) => player.strokes === 0 && !player.complete)).toBe(true);
    expect(turnPlayerId(next)).toBe("p1");
    expect(next.activePlayerId).toBe("p0");
  });

  test("startPlayerThrow är samma som recordPlayerThrow", () => {
    const state = group(["Ada"]);
    expect(startPlayerThrow(state, "p0")).toEqual(recordPlayerThrow(state, "p0"));
  });

  test("recordPlayerThrow no-opar medan discen flyger", () => {
    let state = recordPlayerThrow(group(["Ada"]), "p0");
    const flying = state;
    state = recordPlayerThrow(state, "p0");
    expect(state).toBe(flying);
    expect(state.players[0]!.strokes).toBe(1);
  });
});

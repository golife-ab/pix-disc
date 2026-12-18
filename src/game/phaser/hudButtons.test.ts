import { describe, expect, test } from "vitest";
import {
  hitHudButton,
  lobbyHomeButtons,
  lobbyJoinButtons,
  lobbyJoinSlots,
  lobbyPlayButtons,
  lobbyRoomButtons,
  playActionButtons,
} from "@/game/phaser/hudButtons";
import { dpadHit, hitBagSlot, prefersOnScreenDpad } from "@/game/phaser/pixelUi";
import { hitThrowHud, throwHudRows } from "@/game/phaser/throwHud";
import { createHostRoom, createLobbyState, enterRoom, openPlay } from "@/game/sim/lobby";

describe("klickbara knappar", () => {
  test("hemmenyträffar startar rätt rad", () => {
    const state = createLobbyState("Anton", "u1");
    const buttons = lobbyHomeButtons(state);
    expect(buttons).toHaveLength(3);
    expect(buttons.map((btn) => btn.id)).toEqual(["home:play", "home:create", "home:join"]);
    const hit = hitHudButton(buttons, buttons[1]!.x + 4, buttons[1]!.y + 4);
    expect(hit).toBe("home:create");
    const last = buttons[2]!;
    expect(last.y + last.h).toBeLessThanOrEqual(178);
  });

  test("Spela bana listar banor och tillbaka", () => {
    const state = openPlay(createLobbyState("Anton", "u1"));
    const buttons = lobbyPlayButtons(state);
    expect(buttons.map((btn) => btn.id)).toEqual([
      "play:practice",
      "play:jarva-front9",
      "play:skogsbana",
      "play:jarva-back18",
      "play:back",
    ]);
    expect(hitHudButton(buttons, buttons[0]!.x + 4, buttons[0]!.y + 4)).toBe("play:practice");
    expect(buttons[4]!.shortcut).toBe("ESC");
  });

  test("gå med har kodrutor plus GÅ MED, RADERA och TILLBAKA", () => {
    const state = { ...createLobbyState("Anton", "u1"), screen: "join" as const };
    const slots = lobbyJoinSlots(state);
    const buttons = [...slots, ...lobbyJoinButtons()];
    expect(slots.map((btn) => btn.shortcut)).toEqual(["1", "2", "3", "4"]);
    expect(hitHudButton(buttons, 150, 112)).toBe("join:slot:0");
    expect(hitHudButton(lobbyJoinButtons(), 132, 152)).toBe("join:go");
    expect(hitHudButton(lobbyJoinButtons(), 220, 152)).toBe("join:erase");
    expect(hitHudButton(lobbyJoinButtons(), 300, 152)).toBe("join:back");
  });

  test("rum STARTA är klickbar", () => {
    const room = createHostRoom("Anton", "u1", "practice", "K7PM");
    const state = enterRoom(createLobbyState("Anton", "u1"), room);
    const buttons = lobbyRoomButtons(state);
    expect(hitHudButton(buttons, 120, 112)).toBe("room:start");
  });

  test("spelrad har väska och kast utan butik", () => {
    const buttons = playActionButtons({ mode: "walk", twoPlayers: false, bagOpen: false });
    expect(buttons.map((btn) => btn.id)).toEqual([
      "space",
      "bag",
      "clothes",
      "guest",
      "turn",
      "lobby",
    ]);
    expect(hitHudButton(buttons, 90, 276)).toBe("bag");
    expect(hitHudButton(buttons, 10, 276)).toBe("space");
    expect(hitHudButton(buttons, 220, 276)).toBe("clothes");
    expect(buttons.find((btn) => btn.id === "bag")?.selected).toBeFalsy();
  });

  test("online-spelrad döljer hot-seat GÄST/TUR", () => {
    const buttons = playActionButtons({
      mode: "walk",
      twoPlayers: true,
      hotSeat: false,
      bagOpen: false,
    });
    expect(buttons.map((btn) => btn.id)).toEqual(["space", "bag", "clothes", "lobby"]);
    expect(buttons.find((btn) => btn.id === "guest")).toBeUndefined();
    expect(buttons.find((btn) => btn.id === "turn")).toBeUndefined();
    expect(hitHudButton(buttons, 300, 276)).toBe("lobby");
  });

  test("KAST är av när spelaren inte står vid läget", () => {
    const locked = playActionButtons({
      mode: "walk",
      twoPlayers: false,
      bagOpen: false,
      spaceEnabled: false,
    });
    expect(locked.find((btn) => btn.id === "space")).toMatchObject({ enabled: false, shortcut: "" });
    expect(hitHudButton(locked, 10, 276)).toBeNull();
    const atLie = playActionButtons({
      mode: "walk",
      twoPlayers: false,
      bagOpen: false,
      spaceLabel: "KAST",
      spaceEnabled: true,
    });
    expect(atLie.find((btn) => btn.id === "space")?.enabled).toBe(true);
    expect(hitHudButton(atLie, 10, 276)).toBe("space");
  });

  test("VÄSKA är markerad när menyn är öppen", () => {
    const buttons = playActionButtons({ mode: "bag", twoPlayers: false, bagOpen: true });
    expect(buttons.find((btn) => btn.id === "bag")?.selected).toBe(true);
    expect(hitHudButton(buttons, 90, 276)).toBe("bag");
  });

  test("väskpanel träffar slot 0", () => {
    expect(hitBagSlot(400, 30)).toBe(0);
    expect(hitBagSlot(10, 10)).toBeNull();
  });

  test("sikte har hårdhet, väska, avbryt och lobby", () => {
    const buttons = playActionButtons({ mode: "aim", twoPlayers: false, bagOpen: false });
    expect(buttons.map((btn) => btn.id)).toEqual(["space", "bag", "esc", "lobby"]);
    expect(buttons.every((btn) => btn.enabled)).toBe(true);
    expect(hitHudButton(buttons, 10, 276)).toBe("space");
    expect(hitHudButton(buttons, 140, 276)).toBe("bag");
    expect(hitHudButton(buttons, 200, 276)).toBe("esc");
    expect(hitHudButton(buttons, 320, 276)).toBe("lobby");
  });

  test("hårdhet har väska också", () => {
    const buttons = playActionButtons({ mode: "power", twoPlayers: false, bagOpen: false });
    expect(buttons.map((btn) => btn.id)).toEqual(["space", "bag", "esc", "lobby"]);
    expect(hitHudButton(buttons, 140, 276)).toBe("bag");
  });

  test("d-pad träffar upp och vänster", () => {
    expect(dpadHit(30, 205)).toBe("up");
    expect(dpadHit(12, 222)).toBe("left");
    expect(dpadHit(200, 200)).toBeNull();
    expect(prefersOnScreenDpad({ matches: false })).toBe(false);
  });

  test("kast-HUD klickar samma som pilar och W/S", () => {
    const rows = throwHudRows({
      mode: "aim",
      aimDegrees: 0,
      hyzer: 0,
      nose: 0,
      power: 0,
    });
    expect(hitThrowHud(150, 14, rows)).toBe("aimLeft");
    expect(hitThrowHud(400, 14, rows)).toBe("aimRight");
    expect(hitThrowHud(150, 28, rows)).toBe("hyzerDown");
    expect(hitThrowHud(400, 42, rows)).toBe("noseUp");
    expect(hitThrowHud(250, 56, rows)).toBe("heightDown");
    expect(hitThrowHud(400, 56, rows)).toBe("heightUp");
    expect(hitThrowHud(250, 70, rows)).toBe("space");
  });
});

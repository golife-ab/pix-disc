import { describe, expect, test } from "vitest";
import { jarvaParTotal } from "@/content/courses/jarva-front9";
import {
  COURSE_BASE_RATING,
  playerRating,
  roundRating,
} from "@/game/sim/rating";

describe("rundrating", () => {
  const par = jarvaParTotal();

  test("par på Järva Front9 ger basrating 900", () => {
    expect(par).toBe(27);
    expect(COURSE_BASE_RATING).toBe(900);
    expect(roundRating(COURSE_BASE_RATING, par, par)).toBe(900);
  });

  test("varje slag under/över par är ±16", () => {
    expect(roundRating(COURSE_BASE_RATING, par, par - 1)).toBe(916);
    expect(roundRating(COURSE_BASE_RATING, par, par + 1)).toBe(884);
    expect(roundRating(COURSE_BASE_RATING, par, par - 3)).toBe(948);
  });

  test("klampar mellan 600 och 1100", () => {
    expect(roundRating(COURSE_BASE_RATING, par, par + 100)).toBe(600);
    expect(roundRating(COURSE_BASE_RATING, par, par - 100)).toBe(1100);
  });
});

describe("spelarating", () => {
  test("under tre rundor är orankad", () => {
    expect(playerRating([])).toEqual({ status: "unranked" });
    expect(playerRating([900])).toEqual({ status: "unranked" });
    expect(playerRating([900, 916])).toEqual({ status: "unranked" });
  });

  test("tre eller fler rundor ger snitt av senaste åtta, avrundat", () => {
    expect(playerRating([900, 916, 884])).toEqual({ status: "rated", rating: 900 });
    expect(playerRating([901, 902, 903])).toEqual({ status: "rated", rating: 902 });
    expect(playerRating([900, 900, 901])).toEqual({ status: "rated", rating: 900 });
    expect(playerRating([900, 901, 901])).toEqual({ status: "rated", rating: 901 });
  });

  test("mer än åtta rundor använder bara de senaste åtta", () => {
    const ratings = [600, 600, 600, 900, 900, 900, 900, 900, 900, 900, 900];
    // latest 8 are all 900
    expect(playerRating(ratings)).toEqual({ status: "rated", rating: 900 });
  });
});

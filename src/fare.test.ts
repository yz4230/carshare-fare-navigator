import { describe, expect, test } from "bun:test";
import {
  calculateDistanceCharge,
  calculateFare,
  calculateTimeCharge,
  type FareForm,
} from "./fare.js";

const BASE_FORM = {
  mode: "time",
  carClass: "basic",
  durationMinutes: 360,
  distanceKm: 35,
  memberPlan: "individual",
  freeCredit: 0,
  safetyPackage: false,
  otherOptions: 0,
  reservedOver24Hours: false,
  unauthorizedOverrunMinutes: 0,
  nightExtensionMinutes: 0,
} satisfies FareForm;

describe("料金計算", () => {
  test("15分単位の通常料金を計算する", () => {
    expect(calculateTimeCharge(15, "basic")).toBe(220);
    expect(calculateTimeCharge(31, "basic")).toBe(660);
  });

  test("各時間帯の最大時間料金を適用する", () => {
    expect(calculateTimeCharge(360, "basic")).toBe(4290);
    expect(calculateTimeCharge(375, "basic")).toBe(4510);
    expect(calculateTimeCharge(720, "basic")).toBe(5500);
    expect(calculateTimeCharge(4320, "basic")).toBe(14300);
  });

  test("72時間以降は1日ごとの上限料金を加算する", () => {
    expect(calculateTimeCharge(5760, "basic")).toBe(19800);
    expect(calculateTimeCharge(5820, "basic")).toBe(20680);
  });

  test("通常料金とナイトパックで距離課金の起点を変える", () => {
    expect(calculateDistanceCharge("time", 20)).toBe(0);
    expect(calculateDistanceCharge("time", 21)).toBe(20);
    expect(calculateDistanceCharge("night", 21)).toBe(420);
  });

  test("無料利用料金はオプション料金には充当しない", () => {
    const result = calculateFare({
      ...BASE_FORM,
      durationMinutes: 15,
      distanceKm: 0,
      freeCredit: 880,
      safetyPackage: true,
    });

    expect(result.creditApplied).toBe(220);
    expect(result.total).toBe(550);
  });

  test("ミニマムチャージと無断超過料金を計算する", () => {
    const result = calculateFare({
      ...BASE_FORM,
      durationMinutes: 60,
      reservedOver24Hours: true,
      unauthorizedOverrunMinutes: 30,
    });

    expect(result.timeCharge).toBe(1760);
    expect(result.overrunCharge).toBe(880);
    expect(result.minimumApplied).toBeTrue();
  });

  test("ナイトパックの定額、距離、延長を合算する", () => {
    const result = calculateFare({
      ...BASE_FORM,
      mode: "night",
      durationMinutes: 600,
      distanceKm: 100,
      nightExtensionMinutes: 60,
    });

    expect(result.timeCharge).toBe(2640);
    expect(result.distanceCharge).toBe(2000);
    expect(result.extensionCharge).toBe(880);
    expect(result.total).toBe(5520);
  });
});

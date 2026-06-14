export const DISTANCE_RATE = 20;
export const SAFETY_PACKAGE_FEE = 550;

export const CAR_CLASS_KEYS = ["basic", "middle", "premium"] as const;
export type CarClassKey = (typeof CAR_CLASS_KEYS)[number];

type PriceCap = readonly [minutes: number, price: number];

interface CarClassPricing {
  label: string;
  per15: number;
  night: number;
  minimumCharge: number;
  caps: readonly PriceCap[];
  additionalDay: number;
}

export const CAR_CLASSES: Record<CarClassKey, CarClassPricing> = {
  basic: {
    label: "ベーシック",
    per15: 220,
    night: 2640,
    minimumCharge: 1760,
    caps: [
      [360, 4290],
      [720, 5500],
      [1440, 6600],
      [2160, 8800],
      [2880, 9900],
      [4320, 14300],
    ],
    additionalDay: 5500,
  },
  middle: {
    label: "ミドル",
    per15: 330,
    night: 3960,
    minimumCharge: 2640,
    caps: [
      [360, 6490],
      [720, 7700],
      [1440, 8800],
      [2160, 11000],
      [2880, 13200],
      [4320, 18700],
    ],
    additionalDay: 6600,
  },
  premium: {
    label: "プレミアム",
    per15: 440,
    night: 5280,
    minimumCharge: 3520,
    caps: [
      [360, 8690],
      [720, 9900],
      [1440, 12100],
      [2160, 17600],
      [2880, 20900],
      [4320, 27500],
    ],
    additionalDay: 7700,
  },
};

export const MEMBER_PLAN_KEYS = ["individual", "family", "student", "corporate"] as const;
export type MemberPlanKey = (typeof MEMBER_PLAN_KEYS)[number];

interface MemberPlan {
  label: string;
  monthlyFee: number;
  freeCredit: number;
}

export const MEMBER_PLANS: Record<MemberPlanKey, MemberPlan> = {
  individual: { label: "個人プラン", monthlyFee: 880, freeCredit: 880 },
  family: { label: "家族プラン", monthlyFee: 880, freeCredit: 880 },
  student: { label: "学生プラン", monthlyFee: 0, freeCredit: 0 },
  corporate: { label: "法人プラン", monthlyFee: 0, freeCredit: 0 },
};

export type FareMode = "time" | "night";

export interface FareForm {
  mode: FareMode;
  carClass: CarClassKey;
  durationMinutes: number;
  distanceKm: number;
  memberPlan: MemberPlanKey;
  freeCredit: number;
  safetyPackage: boolean;
  otherOptions: number;
  reservedOver24Hours: boolean;
  unauthorizedOverrunMinutes: number;
  nightExtensionMinutes: number;
}

export interface FareResult {
  total: number;
  timeCharge: number;
  distanceCharge: number;
  extensionCharge: number;
  overrunCharge: number;
  optionCharge: number;
  creditApplied: number;
  minimumApplied: boolean;
  timeDescription: string;
  distanceDescription: string;
  optionDescription: string;
  rules: string[];
  warning: string;
}

function roundedUnits(minutes: number): number {
  return Math.ceil(Math.max(0, minutes) / 15);
}

export function calculateTimeCharge(minutes: number, carClass: CarClassKey): number {
  const pricing = CAR_CLASSES[carClass];
  const safeMinutes = Math.max(15, minutes);
  const lastCap = pricing.caps.at(-1);
  if (!lastCap) {
    throw new Error(`料金上限が設定されていません: ${carClass}`);
  }
  const lastThreshold = lastCap[0];

  if (safeMinutes > lastThreshold) {
    const remaining = safeMinutes - lastThreshold;
    const fullDays = Math.floor(remaining / 1440);
    const remainder = remaining % 1440;
    const remainderCharge = Math.min(
      roundedUnits(remainder) * pricing.per15,
      pricing.additionalDay,
    );

    return lastCap[1] + fullDays * pricing.additionalDay + remainderCharge;
  }

  let previousThreshold = 0;
  let previousCap = 0;

  for (const [threshold, cap] of pricing.caps) {
    if (safeMinutes <= threshold) {
      const incremental = roundedUnits(safeMinutes - previousThreshold) * pricing.per15;
      return Math.min(previousCap + incremental, cap);
    }
    previousThreshold = threshold;
    previousCap = cap;
  }

  return lastCap[1];
}

export function calculateDistanceCharge(mode: FareMode, distanceKm: number): number {
  const billableDistance = mode === "night" ? distanceKm : Math.max(0, distanceKm - 20);
  return Math.max(0, billableDistance) * DISTANCE_RATE;
}

function getTimeDescription(form: FareForm, timeCharge: number, minimumApplied: boolean): string {
  if (form.mode === "night") {
    return `18:00〜翌9:00の定額・${formatDuration(form.durationMinutes)}`;
  }

  if (minimumApplied) {
    return "24時間以上の予約・実利用2時間未満";
  }

  const pricing = CAR_CLASSES[form.carClass];
  const matchingCap = pricing.caps.find(([, cap]) => cap === timeCharge);
  if (matchingCap) {
    return `${formatDuration(matchingCap[0])}までの最大時間料金`;
  }

  if (form.durationMinutes > 4320) {
    return `${formatDuration(form.durationMinutes)}・72時間以降は1日ごとの上限`;
  }

  return `${formatDuration(form.durationMinutes)}・15分単位`;
}

export function calculateFare(form: FareForm): FareResult {
  const pricing = CAR_CLASSES[form.carClass];
  const baseTimeCharge =
    form.mode === "night"
      ? pricing.night
      : calculateTimeCharge(form.durationMinutes, form.carClass);
  const minimumApplied =
    form.mode === "time" &&
    form.reservedOver24Hours &&
    form.durationMinutes < 120 &&
    baseTimeCharge < pricing.minimumCharge;
  const timeCharge = minimumApplied ? pricing.minimumCharge : baseTimeCharge;
  const distanceCharge = calculateDistanceCharge(form.mode, form.distanceKm);
  const extensionCharge =
    form.mode === "night" ? roundedUnits(form.nightExtensionMinutes) * pricing.per15 : 0;
  const overrunCharge = roundedUnits(form.unauthorizedOverrunMinutes) * pricing.per15 * 2;
  const optionCharge =
    (form.safetyPackage ? SAFETY_PACKAGE_FEE : 0) + Math.max(0, form.otherOptions);
  const creditEligible = timeCharge + distanceCharge + extensionCharge + overrunCharge;
  const creditApplied = Math.min(Math.max(0, form.freeCredit), creditEligible);
  const total = Math.max(
    0,
    timeCharge + distanceCharge + extensionCharge + overrunCharge + optionCharge - creditApplied,
  );

  const rules = [
    `${pricing.label}クラスの料金を適用`,
    form.mode === "night"
      ? "ナイトパックの定額料金を適用"
      : "利用時間に応じた最大時間料金を自動判定",
    form.mode === "night"
      ? `全走行距離${form.distanceKm}kmに距離料金を適用`
      : form.distanceKm > 20
        ? `20kmを超えた${form.distanceKm - 20}kmに距離料金を適用`
        : "走行距離が20km以内のため距離料金なし",
  ];

  if (minimumApplied) rules.push("2時間分のミニマムチャージを適用");
  if (form.safetyPackage) rules.push("安心補償サービスを追加");
  if (extensionCharge > 0) rules.push("ナイトパック延長分は最大時間料金の対象外");
  if (overrunCharge > 0) rules.push("無断超過分は通常料金の2倍で計算");
  if (creditApplied > 0) rules.push(`${formatYen(creditApplied)}の無料利用料金を充当`);

  const optionParts = [];
  if (form.safetyPackage) optionParts.push("安心補償 550円");
  if (form.otherOptions > 0) optionParts.push(`その他 ${formatYen(form.otherOptions)}`);

  return {
    total,
    timeCharge,
    distanceCharge,
    extensionCharge,
    overrunCharge,
    optionCharge,
    creditApplied,
    minimumApplied,
    timeDescription: getTimeDescription(form, timeCharge, minimumApplied),
    distanceDescription:
      form.mode === "night"
        ? `${form.distanceKm}km × ${DISTANCE_RATE}円`
        : `${Math.max(0, form.distanceKm - 20)}km × ${DISTANCE_RATE}円`,
    optionDescription: optionParts.length > 0 ? optionParts.join("・") : "なし",
    rules,
    warning:
      form.mode === "night" && form.durationMinutes > 900
        ? "ナイトパックの対象時間は最大15時間です。"
        : "",
  };
}

export function formatYen(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}${Math.abs(value).toLocaleString("ja-JP")}円`;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours === 0) return `${remainingMinutes}分`;
  if (remainingMinutes === 0) return `${hours}時間`;
  return `${hours}時間${remainingMinutes}分`;
}

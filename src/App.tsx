import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowCounterClockwise,
  CarProfile,
  CaretDown,
  CheckCircle,
  Clock,
  Info,
  Moon,
  PlusCircle,
  Question,
  Receipt,
  RoadHorizon,
  Sun,
  UserCircle,
  Wallet,
  Warning,
  X,
  type Icon,
} from "@phosphor-icons/react";
import {
  CAR_CLASSES,
  CAR_CLASS_KEYS,
  MEMBER_PLANS,
  MEMBER_PLAN_KEYS,
  calculateFare,
  formatDuration,
  formatYen,
  type FareForm,
  type FareMode,
  type MemberPlanKey,
} from "./fare.js";

const INITIAL_FORM = {
  mode: "time",
  carClass: "basic",
  durationMinutes: 360,
  distanceKm: 35,
  memberPlan: "individual",
  freeCredit: 880,
  safetyPackage: true,
  otherOptions: 0,
  reservedOver24Hours: false,
  unauthorizedOverrunMinutes: 0,
  nightExtensionMinutes: 0,
} satisfies FareForm;

const QUICK_DURATIONS = [
  { label: "1時間", minutes: 60 },
  { label: "3時間", minutes: 180 },
  { label: "6時間", minutes: 360 },
  { label: "12時間", minutes: 720 },
  { label: "24時間", minutes: 1440 },
  { label: "48時間", minutes: 2880 },
];

function isMemberPlanKey(value: string): value is MemberPlanKey {
  return MEMBER_PLAN_KEYS.some((key) => key === value);
}

interface IconLabelProps {
  icon: Icon;
  children: ReactNode;
  info?: string;
}

function IconLabel({ icon: IconComponent, children, info }: IconLabelProps) {
  return (
    <div className="field-title">
      <IconComponent aria-hidden="true" size={27} weight="regular" />
      <span>{children}</span>
      {info ? (
        <span className="info-dot" title={info} aria-label={info}>
          <Info size={16} weight="bold" />
        </span>
      ) : null}
    </div>
  );
}

interface SegmentedButtonProps {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
  icon?: Icon;
}

function SegmentedButton({ active, children, onClick, icon: IconComponent }: SegmentedButtonProps) {
  return (
    <button
      className={`segment-button ${active ? "is-active" : ""}`}
      type="button"
      aria-pressed={active}
      onClick={onClick}
    >
      {IconComponent ? <IconComponent aria-hidden="true" size={23} /> : null}
      <span>{children}</span>
    </button>
  );
}

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <label className="toggle-row">
      <span>
        <strong>{label}</strong>
        {description ? <small>{description}</small> : null}
      </span>
      <span className={`toggle ${checked ? "is-on" : ""}`}>
        <input
          aria-label={label}
          checked={checked}
          type="checkbox"
          onChange={(event) => onChange(event.target.checked)}
        />
        <span aria-hidden="true" />
      </span>
    </label>
  );
}

interface ResultRowProps {
  label: string;
  sublabel?: string;
  value: number;
  negative?: boolean;
}

function ResultRow({ label, sublabel, value, negative = false }: ResultRowProps) {
  return (
    <div className="result-row">
      <div>
        <strong>{label}</strong>
        {sublabel ? <small>{sublabel}</small> : null}
      </div>
      <span className={negative ? "negative" : ""}>{formatYen(value)}</span>
    </div>
  );
}

function AppHeader({ onHelp }: { onHelp: () => void }) {
  return (
    <header className="app-header">
      <a className="brand" href="#calculator" aria-label="カーシェア料金ナビ ホーム">
        <span className="brand-mark">
          <CarProfile size={28} weight="fill" />
        </span>
        <span>カーシェア料金ナビ</span>
      </a>
      <button className="help-button" type="button" onClick={onHelp}>
        <Question size={21} weight="bold" />
        <span>使い方</span>
      </button>
    </header>
  );
}

function HelpDialog({ onClose }: { onClose: () => void }) {
  return (
    <dialog aria-labelledby="help-title" aria-modal="true" className="modal-backdrop" open>
      <section className="help-dialog">
        <button className="modal-close" type="button" onClick={onClose} aria-label="閉じる">
          <X size={22} />
        </button>
        <Receipt size={34} weight="duotone" />
        <h2 id="help-title">使い方</h2>
        <ol>
          <li>通常料金またはナイトパックを選びます。</li>
          <li>車両クラス、利用時間、走行距離を入力します。</li>
          <li>会員プランと必要なオプションを選びます。</li>
          <li>右側の内訳で、適用された料金ルールを確認します。</li>
        </ol>
        <p>
          実際の請求額は予約条件、利用状況、ステーション限定サービスなどにより異なる場合があります。
        </p>
        <button className="primary-button" type="button" onClick={onClose}>
          計算をはじめる
        </button>
      </section>
    </dialog>
  );
}

export function App() {
  const [form, setForm] = useState<FareForm>(INITIAL_FORM);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const result = useMemo(() => calculateFare(form), [form]);
  const selectedClass = CAR_CLASSES[form.carClass];
  const selectedPlan = MEMBER_PLANS[form.memberPlan];
  const maximumDuration = form.mode === "night" ? 900 : 10080;

  function updateForm<Key extends keyof FareForm>(key: Key, value: FareForm[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function selectMode(mode: FareMode) {
    setForm((current) => ({
      ...current,
      mode,
      durationMinutes:
        mode === "night" ? Math.min(current.durationMinutes, 900) : current.durationMinutes,
      nightExtensionMinutes: mode === "night" ? current.nightExtensionMinutes : 0,
    }));
  }

  function selectPlan(plan: MemberPlanKey) {
    setForm((current) => ({
      ...current,
      memberPlan: plan,
      freeCredit: MEMBER_PLANS[plan].freeCredit,
    }));
  }

  function resetForm() {
    setForm(INITIAL_FORM);
    setDetailsOpen(false);
  }

  return (
    <>
      <AppHeader onHelp={() => setHelpOpen(true)} />
      <main className="app-shell" id="calculator">
        <section className="calculator-column" aria-labelledby="page-title">
          <div className="title-block">
            <h1 id="page-title">料金をかんたん計算</h1>
            <p>利用条件を選ぶと、料金と適用ルールがすぐにわかります。</p>
          </div>

          <div className="mode-switch" aria-label="料金タイプ">
            <SegmentedButton
              active={form.mode === "time"}
              icon={Sun}
              onClick={() => selectMode("time")}
            >
              通常料金
            </SegmentedButton>
            <SegmentedButton
              active={form.mode === "night"}
              icon={Moon}
              onClick={() => selectMode("night")}
            >
              ナイトパック
            </SegmentedButton>
          </div>
          <p className="mode-note">
            {form.mode === "time"
              ? "15分単位で計算し、利用時間に応じた最大時間料金を自動で適用します。"
              : "18:00〜翌9:00の間に出発・返却する利用を想定しています。"}
          </p>

          <section className="form-section">
            <IconLabel icon={CarProfile}>車両クラス</IconLabel>
            <div className="class-switch" aria-label="車両クラス">
              {CAR_CLASS_KEYS.map((key) => (
                <SegmentedButton
                  active={form.carClass === key}
                  icon={CarProfile}
                  key={key}
                  onClick={() => updateForm("carClass", key)}
                >
                  {CAR_CLASSES[key].label}
                </SegmentedButton>
              ))}
            </div>
            <p className="field-caption">
              15分あたり {formatYen(selectedClass.per15)}
              {form.mode === "night" ? ` ／ ナイトパック ${formatYen(selectedClass.night)}` : ""}
            </p>
          </section>

          <section className="form-section">
            <div className="field-heading">
              <IconLabel icon={Clock}>利用時間</IconLabel>
              <div className="number-control duration-control">
                <input
                  aria-label="利用時間（時間）"
                  min="0"
                  max={Math.floor(maximumDuration / 60)}
                  type="number"
                  value={Math.floor(form.durationMinutes / 60)}
                  onChange={(event) => {
                    const hours = Number(event.target.value) || 0;
                    updateForm(
                      "durationMinutes",
                      Math.min(maximumDuration, hours * 60 + (form.durationMinutes % 60)),
                    );
                  }}
                />
                <span>時間</span>
                <select
                  aria-label="利用時間（分）"
                  value={form.durationMinutes % 60}
                  onChange={(event) => {
                    const minutes = Number(event.target.value);
                    const hours = Math.floor(form.durationMinutes / 60);
                    updateForm(
                      "durationMinutes",
                      Math.min(maximumDuration, Math.max(15, hours * 60 + minutes)),
                    );
                  }}
                >
                  <option value="0">00分</option>
                  <option value="15">15分</option>
                  <option value="30">30分</option>
                  <option value="45">45分</option>
                </select>
              </div>
            </div>
            <input
              aria-label="利用時間スライダー"
              className="range-input"
              max={form.mode === "night" ? 900 : 1440}
              min="15"
              step="15"
              type="range"
              value={Math.min(form.durationMinutes, form.mode === "night" ? 900 : 1440)}
              onChange={(event) => updateForm("durationMinutes", Number(event.target.value))}
            />
            <div className="range-labels" aria-hidden="true">
              <span>15分</span>
              <span>6時間</span>
              <span>12時間</span>
              <span>{form.mode === "night" ? "15時間" : "24時間"}</span>
            </div>
            <div className="quick-buttons" aria-label="利用時間のクイック選択">
              {QUICK_DURATIONS.filter((item) => form.mode === "time" || item.minutes <= 900).map(
                (item) => (
                  <button
                    className={form.durationMinutes === item.minutes ? "is-active" : ""}
                    key={item.minutes}
                    type="button"
                    onClick={() => updateForm("durationMinutes", item.minutes)}
                  >
                    {item.label}
                  </button>
                ),
              )}
            </div>
          </section>

          <section className="form-section">
            <div className="field-heading">
              <IconLabel icon={RoadHorizon}>走行距離</IconLabel>
              <div className="number-control">
                <input
                  aria-label="走行距離"
                  min="0"
                  max="3000"
                  step="1"
                  type="number"
                  value={form.distanceKm}
                  onChange={(event) =>
                    updateForm(
                      "distanceKm",
                      Math.max(0, Math.min(3000, Number(event.target.value) || 0)),
                    )
                  }
                />
                <span>km</span>
              </div>
            </div>
            <input
              aria-label="走行距離スライダー"
              className="range-input"
              max="500"
              min="0"
              step="1"
              type="range"
              value={Math.min(form.distanceKm, 500)}
              onChange={(event) => updateForm("distanceKm", Number(event.target.value))}
            />
            <div className="range-labels" aria-hidden="true">
              <span>0km</span>
              <span>20km</span>
              <span>100km</span>
              <span>500km</span>
            </div>
            <div className="inline-guidance">
              <Info size={19} weight="bold" />
              <span>
                {form.mode === "time"
                  ? "通常料金は20kmを超えた走行距離に20円/kmがかかります。"
                  : "ナイトパックは利用開始時から20円/kmがかかります。"}
              </span>
            </div>
          </section>

          <section className="form-section compact-section">
            <IconLabel icon={UserCircle}>会員プラン</IconLabel>
            <select
              className="plan-select"
              aria-label="会員プラン"
              value={form.memberPlan}
              onChange={(event) => {
                if (isMemberPlanKey(event.target.value)) {
                  selectPlan(event.target.value);
                }
              }}
            >
              {MEMBER_PLAN_KEYS.map((key) => (
                <option key={key} value={key}>
                  {MEMBER_PLANS[key].label}
                </option>
              ))}
            </select>
            <p className="field-caption plan-caption">
              月額基本料金 {formatYen(selectedPlan.monthlyFee)} ／ 無料利用料金{" "}
              {formatYen(selectedPlan.freeCredit)}
            </p>
          </section>

          <section className="form-section option-section">
            <Toggle
              checked={form.safetyPackage}
              description="事故時のNOCなどが免除されるサービス"
              label="安心補償サービス（550円）"
              onChange={(checked) => updateForm("safetyPackage", checked)}
            />
          </section>

          <section className={`details-section ${detailsOpen ? "is-open" : ""}`}>
            <button
              className="details-trigger"
              type="button"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((open) => !open)}
            >
              <span>
                <PlusCircle size={25} />
                詳細設定
              </span>
              <CaretDown size={20} weight="bold" />
            </button>
            {detailsOpen ? (
              <div className="details-content">
                <div className="detail-grid">
                  <label>
                    <span>無料利用料金の残高</span>
                    <div className="number-control full-width">
                      <input
                        aria-label="無料利用料金の残高"
                        min="0"
                        max={selectedPlan.freeCredit}
                        step="10"
                        type="number"
                        value={form.freeCredit}
                        onChange={(event) =>
                          updateForm(
                            "freeCredit",
                            Math.max(
                              0,
                              Math.min(selectedPlan.freeCredit, Number(event.target.value) || 0),
                            ),
                          )
                        }
                      />
                      <span>円</span>
                    </div>
                  </label>
                  <label>
                    <span>その他のオプション合計</span>
                    <div className="number-control full-width">
                      <input
                        aria-label="その他のオプション合計"
                        min="0"
                        max="100000"
                        step="10"
                        type="number"
                        value={form.otherOptions}
                        onChange={(event) =>
                          updateForm("otherOptions", Math.max(0, Number(event.target.value) || 0))
                        }
                      />
                      <span>円</span>
                    </div>
                  </label>
                  <label>
                    <span>無断超過時間</span>
                    <select
                      value={form.unauthorizedOverrunMinutes}
                      onChange={(event) =>
                        updateForm("unauthorizedOverrunMinutes", Number(event.target.value))
                      }
                    >
                      <option value="0">なし</option>
                      <option value="15">15分</option>
                      <option value="30">30分</option>
                      <option value="60">1時間</option>
                      <option value="120">2時間</option>
                    </select>
                  </label>
                  {form.mode === "night" ? (
                    <label>
                      <span>ナイトパック終了後の延長</span>
                      <select
                        value={form.nightExtensionMinutes}
                        onChange={(event) =>
                          updateForm("nightExtensionMinutes", Number(event.target.value))
                        }
                      >
                        <option value="0">なし</option>
                        <option value="15">15分</option>
                        <option value="30">30分</option>
                        <option value="60">1時間</option>
                        <option value="180">3時間</option>
                        <option value="360">6時間</option>
                      </select>
                    </label>
                  ) : null}
                </div>
                {form.mode === "time" ? (
                  <Toggle
                    checked={form.reservedOver24Hours}
                    description="実利用が2時間未満の場合、2時間分のミニマムチャージを適用"
                    label="24時間以上の予約だった"
                    onChange={(checked) => updateForm("reservedOver24Hours", checked)}
                  />
                ) : null}
              </div>
            ) : null}
          </section>

          <button className="reset-button" type="button" onClick={resetForm}>
            <ArrowCounterClockwise size={20} weight="bold" />
            条件をリセット
          </button>
        </section>

        <aside className="result-card" aria-live="polite" aria-labelledby="result-title">
          <div className="result-card-header">
            <Wallet size={28} weight="duotone" />
            <h2 id="result-title">お支払い見込み</h2>
          </div>
          <span className="total-label">合計（税込）</span>
          <div className="total-price">
            <strong>{result.total.toLocaleString("ja-JP")}</strong>
            <span>円</span>
          </div>
          <div className="result-breakdown">
            <ResultRow
              label={form.mode === "night" ? "ナイトパック" : "時間料金"}
              sublabel={result.timeDescription}
              value={result.timeCharge}
            />
            <ResultRow
              label="距離料金"
              sublabel={result.distanceDescription}
              value={result.distanceCharge}
            />
            {result.extensionCharge > 0 ? (
              <ResultRow
                label="延長料金"
                sublabel={`${formatDuration(form.nightExtensionMinutes)}・最大時間料金なし`}
                value={result.extensionCharge}
              />
            ) : null}
            {result.overrunCharge > 0 ? (
              <ResultRow
                label="無断超過料金"
                sublabel={`${formatDuration(form.unauthorizedOverrunMinutes)}・通常料金の2倍`}
                value={result.overrunCharge}
              />
            ) : null}
            <ResultRow
              label="オプション"
              sublabel={result.optionDescription}
              value={result.optionCharge}
            />
            <ResultRow
              label="無料利用料金"
              sublabel="時間・距離料金などに充当"
              value={-result.creditApplied}
              negative
            />
          </div>

          <section className="rules-panel" aria-labelledby="rules-title">
            <h3 id="rules-title">
              <Receipt size={23} />
              適用されたルール
            </h3>
            <ul>
              {result.rules.map((rule) => (
                <li key={rule}>
                  <CheckCircle size={18} weight="fill" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="monthly-note">
            <UserCircle size={19} />
            <span>
              {selectedPlan.label}の月額基本料金は{formatYen(selectedPlan.monthlyFee)}
              です。今回の利用料金には含めていません。
            </span>
          </div>
          {result.warning ? (
            <div className="warning-note">
              <Warning size={20} weight="fill" />
              <span>{result.warning}</span>
            </div>
          ) : null}
          <p className="disclaimer">
            2026年6月14日時点の公式料金をもとにした概算です。実際の請求額とは異なる場合があります。
          </p>
        </aside>
      </main>
      <footer>
        <a href="https://share.timescar.jp/fare/use.html" target="_blank" rel="noreferrer">
          公式の料金表を確認する
        </a>
        <span>非公式の料金計算ツールです</span>
      </footer>
      {helpOpen ? <HelpDialog onClose={() => setHelpOpen(false)} /> : null}
    </>
  );
}

import { useEffect, useState, type CSSProperties } from "react";
import { Check, Copy, Gift, X } from "@phosphor-icons/react";
import { useI18n } from "@/i18n";

type FlakeSpec = {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
  crystal: boolean;
};

const FLAKES: FlakeSpec[] = [
  { id: 1, left: "3%", size: 12, opacity: 0.72, duration: "17s", delay: "-2s", drift: "28px", crystal: true },
  { id: 2, left: "8%", size: 6, opacity: 0.55, duration: "13s", delay: "-9s", drift: "-18px", crystal: false },
  { id: 3, left: "13%", size: 9, opacity: 0.65, duration: "20s", delay: "-5s", drift: "22px", crystal: true },
  { id: 4, left: "18%", size: 5, opacity: 0.5, duration: "12s", delay: "-11s", drift: "-14px", crystal: false },
  { id: 5, left: "24%", size: 14, opacity: 0.6, duration: "22s", delay: "-7s", drift: "32px", crystal: true },
  { id: 6, left: "29%", size: 6, opacity: 0.52, duration: "15s", delay: "-1s", drift: "-24px", crystal: false },
  { id: 7, left: "35%", size: 10, opacity: 0.68, duration: "18s", delay: "-13s", drift: "18px", crystal: true },
  { id: 8, left: "41%", size: 5, opacity: 0.48, duration: "14s", delay: "-4s", drift: "-20px", crystal: false },
  { id: 9, left: "46%", size: 13, opacity: 0.58, duration: "21s", delay: "-16s", drift: "26px", crystal: true },
  { id: 10, left: "52%", size: 7, opacity: 0.56, duration: "16s", delay: "-6s", drift: "-16px", crystal: false },
  { id: 11, left: "58%", size: 11, opacity: 0.7, duration: "19s", delay: "-10s", drift: "24px", crystal: true },
  { id: 12, left: "63%", size: 5, opacity: 0.46, duration: "12.5s", delay: "-3s", drift: "-22px", crystal: false },
  { id: 13, left: "69%", size: 14, opacity: 0.62, duration: "23s", delay: "-14s", drift: "30px", crystal: true },
  { id: 14, left: "74%", size: 6, opacity: 0.54, duration: "15.5s", delay: "-8s", drift: "-15px", crystal: false },
  { id: 15, left: "79%", size: 10, opacity: 0.66, duration: "17.5s", delay: "-12s", drift: "20px", crystal: true },
  { id: 16, left: "84%", size: 5, opacity: 0.5, duration: "13.5s", delay: "-1.5s", drift: "-26px", crystal: false },
  { id: 17, left: "89%", size: 13, opacity: 0.64, duration: "20.5s", delay: "-15s", drift: "18px", crystal: true },
  { id: 18, left: "94%", size: 6, opacity: 0.52, duration: "14.5s", delay: "-6.5s", drift: "-19px", crystal: false },
  { id: 19, left: "11%", size: 8, opacity: 0.48, duration: "24s", delay: "-18s", drift: "14px", crystal: false },
  { id: 20, left: "32%", size: 11, opacity: 0.56, duration: "19.5s", delay: "-17s", drift: "-28px", crystal: true },
  { id: 21, left: "55%", size: 9, opacity: 0.5, duration: "22.5s", delay: "-19s", drift: "16px", crystal: false },
  { id: 22, left: "77%", size: 12, opacity: 0.58, duration: "18.5s", delay: "-4.5s", drift: "-24px", crystal: true },
];

function SnowflakeCrystal() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <line x1="12" y1="2.5" x2="12" y2="21.5" />
      <line x1="3.8" y1="7.2" x2="20.2" y2="16.8" />
      <line x1="20.2" y1="7.2" x2="3.8" y2="16.8" />
      <path d="M9.6 5.2L12 7.2L14.4 5.2M9.6 18.8L12 16.8L14.4 18.8" />
    </svg>
  );
}

export function ChristmasSnowfall() {
  return (
    <div aria-hidden="true" className="xmas-snow">
      {FLAKES.map((f) => {
        const style = {
          left: f.left,
          width: `${f.size}px`,
          height: `${f.size}px`,
          opacity: f.opacity,
          animationDuration: f.duration,
          animationDelay: f.delay,
          "--xmas-drift": f.drift,
        } as CSSProperties;
        return (
          <span
            key={f.id}
            className={`xmas-flake ${f.crystal ? "xmas-flake--crystal" : "xmas-flake--dot"}`}
            style={style}
          >
            {f.crystal ? <SnowflakeCrystal /> : null}
          </span>
        );
      })}
    </div>
  );
}

const BULB_COLORS = [
  "#ef4444",
  "#f59e0b",
  "#10b981",
  "#38bdf8",
  "#f43f5e",
  "#fbbf24",
];

const BULB_POSITIONS = [
  { x: 18, y: 9 },
  { x: 46, y: 13 },
  { x: 74, y: 10 },
  { x: 102, y: 13 },
  { x: 130, y: 9 },
  { x: 158, y: 13 },
];

/** Subtle string lights hanging along the bottom edge of `.app-header`. */
export function ChristmasGarland() {
  return (
    <div aria-hidden="true" className="xmas-garland">
      <div className="xmas-garland__track">
        {Array.from({ length: 16 }).map((_, seg) => (
          <svg
            key={seg}
            className="xmas-garland__seg"
            viewBox="0 0 180 24"
            fill="none"
          >
            <path
              className="xmas-garland__wire"
              d="M0 3 Q22.5 14 45 9 Q67.5 4 90 10 Q112.5 16 135 9 Q157.5 3 180 3"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            {BULB_POSITIONS.map((b, idx) => {
              const colorIdx = (seg * 2 + idx) % BULB_COLORS.length;
              const color = BULB_COLORS[colorIdx];
              const delay = `${((seg * 3 + idx * 7) % 12) * 0.28}s`;
              return (
                <g key={idx}>
                  <rect x={b.x - 1.6} y={b.y - 3.6} width="3.2" height="2.8" rx="0.7" fill="#334155" />
                  <ellipse
                    className={`xmas-bulb xmas-bulb--${idx % 3}`}
                    cx={b.x}
                    cy={b.y + 1.8}
                    rx="3.1"
                    ry="4.2"
                    fill={color}
                    style={{ animationDelay: delay, color }}
                  />
                  <ellipse
                    cx={b.x - 0.9}
                    cy={b.y + 0.5}
                    rx="0.9"
                    ry="1.3"
                    fill="#ffffff"
                    opacity="0.55"
                  />
                </g>
              );
            })}
          </svg>
        ))}
      </div>
    </div>
  );
}

/** Cute Santa hat sitting tilted on the top-left corner of BrandLogo. */
export function ChristmasSantaHat({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`xmas-santa-hat ${className}`}
      viewBox="0 0 40 32"
      fill="none"
    >
      {/* Hat body */}
      <path
        d="M8 21C9 11 16 4 27 6C31.5 6.8 34.5 10.5 35 15.5C32.5 14 29 13 26.5 13.5C27.5 15.8 28.2 18.6 28.5 21H8Z"
        fill="#dc2626"
      />
      {/* Subtle shading fold */}
      <path
        d="M11 20.5C12.5 13 17.5 7.8 24.5 7.2C20.5 9.8 18 14.5 17.5 20.5H11Z"
        fill="#b91c1c"
        opacity="0.45"
      />
      {/* Curved tail highlight */}
      <path
        d="M19 8.5C22.5 7.4 26 7.5 29 9.5"
        stroke="#fca5a5"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Pom-pom */}
      <circle cx="35.2" cy="17.2" r="3.6" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.9" />
      {/* Fluffy brim */}
      <rect x="4.5" y="19.5" width="26.5" height="6.8" rx="3.4" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.9" />
    </svg>
  );
}

/** Small decorative holly sprig for the footer. */
export function ChristmasHolly({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 36 22" fill="none">
      {/* Left leaf */}
      <path
        d="M18 13C14 8 8 6 2 8C5 11 5 14 3 17C8 17 14 16 18 13Z"
        fill="#15803d"
      />
      {/* Right leaf */}
      <path
        d="M18 13C22 8 28 6 34 8C31 11 31 14 33 17C28 17 22 16 18 13Z"
        fill="#16a34a"
      />
      {/* Berries */}
      <circle cx="16.2" cy="14.2" r="2.6" fill="#dc2626" />
      <circle cx="20.2" cy="14.2" r="2.6" fill="#ef4444" />
      <circle cx="18.2" cy="11.2" r="2.6" fill="#b91c1c" />
      <circle cx="17.4" cy="10.4" r="0.7" fill="#fecaca" />
      <circle cx="15.4" cy="13.4" r="0.65" fill="#fecaca" />
      <circle cx="19.4" cy="13.4" r="0.65" fill="#fecaca" />
    </svg>
  );
}

const PROMO_CODE = "XMAS2026";
const PROMO_DISMISS_KEY = "jimicdk.promoDismissed";
const PROMO_EXPIRES_AT = Date.parse("2026-12-31T23:59:59+08:00");

function isPromoDismissed(): boolean {
  try {
    return localStorage.getItem(PROMO_DISMISS_KEY) === PROMO_CODE;
  } catch {
    return false;
  }
}

async function copyPromoCode(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/** Dismissible top announcement bar for the Christmas discount code. */
export function ChristmasPromoBar() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(
    () => Date.now() <= PROMO_EXPIRES_AT && !isPromoDismissed(),
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!visible) return null;

  async function handleCopy() {
    const ok = await copyPromoCode(PROMO_CODE);
    if (ok) setCopied(true);
  }

  function handleDismiss() {
    try {
      localStorage.setItem(PROMO_DISMISS_KEY, PROMO_CODE);
    } catch {
      /* ignore */
    }
    setVisible(false);
  }

  return (
    <div className="xmas-promo-bar" role="region" aria-label={t("xmas.promoAria")}>
      <div className="xmas-promo-bar__inner">
        <Gift className="shrink-0" size={16} weight="fill" aria-hidden="true" />
        <p className="xmas-promo-bar__text">
          <span>{t("xmas.promoPrefix")}</span>
          <button
            className="xmas-promo-bar__code"
            type="button"
            title={copied ? t("refresh.copied") : t("refresh.copy")}
            aria-label={`${copied ? t("refresh.copied") : t("refresh.copy")} ${PROMO_CODE}`}
            onClick={handleCopy}
          >
            <span>{PROMO_CODE}</span>
            {copied ? (
              <Check size={13} weight="bold" aria-hidden="true" />
            ) : (
              <Copy size={13} weight="bold" aria-hidden="true" />
            )}
          </button>
          <span>{copied ? t("xmas.promoCopied") : t("xmas.promoSuffix")}</span>
        </p>
      </div>
      <button
        className="xmas-promo-bar__close"
        type="button"
        aria-label={t("xmas.promoClose")}
        onClick={handleDismiss}
      >
        <X size={15} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}

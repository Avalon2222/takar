import { useCallback, useEffect, useMemo, useState } from "react";
import { BUSINESS } from "./data/catalog";
import { Icon, Logo } from "./components/ui";
import { ForecastTab, HowTab, Hero, Intro, OrderTab, SavingsTab, StockTab, WhatIfBar } from "./components/views";
import { clockTime, longDate, type Lang } from "./lib/format";
import { AGENCY_URL, REPO_URL, text, type TabId } from "./lib/i18n";
import { nowWib, type Clock } from "./lib/time";
import { DEFAULT_WHAT_IF, buildBase, buildPlan, type WhatIf } from "./lib/world";

type Theme = "light" | "dark";
const TABS: TabId[] = ["order", "forecast", "stock", "savings", "how"];
const TAB_ICONS: Record<TabId, string> = { order: "send", forecast: "chart", stock: "box", savings: "leaf", how: "gear" };

function stored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function remember(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* Penyimpanan lokal bisa dimatikan; pilihan tetap berlaku untuk sesi ini. */
  }
}

function initial() {
  const params = new URLSearchParams(window.location.search);
  const langParam = params.get("lang") ?? stored("takar-lang");
  const themeParam = params.get("theme") ?? stored("takar-theme");
  const hash = window.location.hash.replace("#", "") as TabId;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let seen = false;
  try {
    seen = window.sessionStorage.getItem("takar-intro") === "1";
  } catch {
    seen = false;
  }
  return {
    lang: (langParam === "en" || langParam === "id" ? langParam : window.navigator.languages.some((code) => code.toLowerCase().startsWith("id")) ? "id" : "en") as Lang,
    theme: (themeParam === "dark" || themeParam === "light" ? themeParam : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") as Theme,
    tab: TABS.includes(hash) ? hash : ("order" as TabId),
    intro: params.get("intro") !== "0" && !reduce && !seen,
  };
}

function useClock(): Clock {
  const [clock, setClock] = useState(nowWib);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = nowWib();
      setClock((current) => (current.day === next.day && current.minute === next.minute ? current : next));
    }, 20_000);
    return () => window.clearInterval(timer);
  }, []);
  return clock;
}

export function App() {
  const [start] = useState(initial);
  const [lang, setLang] = useState<Lang>(start.lang);
  const [theme, setTheme] = useState<Theme>(start.theme);
  const [tab, setTab] = useState<TabId>(start.tab);
  const [intro, setIntro] = useState(start.intro);
  const [whatIf, setWhatIf] = useState<WhatIf>(DEFAULT_WHAT_IF);
  const [selected, setSelected] = useState("eskopi");
  const clock = useClock();
  const t = text[lang];

  const base = useMemo(() => buildBase(clock.day), [clock.day]);
  const plan = useMemo(() => buildPlan(base, whatIf), [base, whatIf]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === "id" ? "Takar · Prediksi stok & belanja untuk Dapur Sanggar" : "Takar · Stock forecasting & shopping for Dapur Sanggar";
    remember("takar-lang", lang);
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    remember("takar-theme", theme);
  }, [theme]);
  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.replace("#", "") as TabId;
      if (TABS.includes(hash)) setTab(hash);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((next: TabId) => {
    setTab(next);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${next}`);
    document.getElementById("tabs")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, []);

  /** Logo membawa kembali ke tab pertama, di paling atas halaman. */
  const home = useCallback((event: React.MouseEvent) => {
    event.preventDefault();
    setTab("order");
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);

  const closeIntro = useCallback(() => {
    setIntro(false);
    try {
      window.sessionStorage.setItem("takar-intro", "1");
    } catch {
      /* abaikan */
    }
  }, []);

  const onTabKey = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const next = TABS[(index + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  return (
    <>
      {intro && <Intro lang={lang} onDone={closeIntro} />}
      <div className="concept">
        <span>{t.conceptNote}</span>
        <a href={AGENCY_URL} target="_blank" rel="noreferrer">
          {t.conceptCta} <Icon name="arrow" size={14} />
        </a>
      </div>
      <header className="topbar">
        <a className="brand" href="#" onClick={home}>
          <Logo />
          <div>
            <strong>Takar</strong>
            <span className="muted small">
              {BUSINESS.name} · {BUSINESS.city}
            </span>
          </div>
        </a>
        <div className="top-actions">
          <span className="clock">
            <span className="live-dot" aria-hidden="true" />
            {longDate(clock.day, lang)} · {clockTime(clock.minute)} {t.wib}
          </span>
          <div className="lang" role="group" aria-label={t.language}>
            <button type="button" aria-pressed={lang === "en"} className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>
              ENG
            </button>
            <span aria-hidden="true">|</span>
            <button type="button" aria-pressed={lang === "id"} className={lang === "id" ? "on" : ""} onClick={() => setLang("id")}>
              ID
            </button>
          </div>
          <button type="button" className="icon-btn" aria-label={theme === "dark" ? t.themeToLight : t.themeToDark} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Icon name={theme === "dark" ? "sunSmall" : "moon"} size={18} />
          </button>
        </div>
      </header>
      <main>
        <Hero base={base} plan={plan} lang={lang} onGo={go} />
        <WhatIfBar whatIf={whatIf} setWhatIf={setWhatIf} lang={lang} />
        <nav className="tabs" id="tabs" role="tablist" aria-label="Takar">
          {TABS.map((id, i) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              className={tab === id ? "on" : ""}
              onClick={() => go(id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <Icon name={TAB_ICONS[id]} size={16} /> {t.tabs[id]}
            </button>
          ))}
        </nav>
        <div className="panel" id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} key={tab}>
          {tab === "order" && <OrderTab plan={plan} lang={lang} />}
          {tab === "forecast" && <ForecastTab base={base} plan={plan} lang={lang} selected={selected} onSelect={setSelected} />}
          {tab === "stock" && <StockTab base={base} plan={plan} lang={lang} whatIf={whatIf} setWhatIf={setWhatIf} />}
          {tab === "savings" && <SavingsTab base={base} lang={lang} />}
          {tab === "how" && <HowTab lang={lang} minute={clock.minute} />}
        </div>
      </main>
      <footer className="footer">
        <span>{t.footer(new Date().getFullYear())}</span>
        <span className="footer-links">
          <a href={AGENCY_URL} target="_blank" rel="noreferrer">
            adfastones.com
          </a>
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            GitHub
          </a>
        </span>
      </footer>
    </>
  );
}

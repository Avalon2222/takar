import { useEffect, useMemo, useState } from "react";
import { BUSINESS, INGREDIENT, INGREDIENTS, MENU, SUPPLIERS, supplierOf, type IngredientId } from "../data/catalog";
import { demand } from "../data/sales";
import { deliversOn, serviceLevel } from "../lib/inventory";
import { clockTime, dayMonth, longDate, number, percent, qty as fmtQty, rupiah, rupiahCompact, type Lang } from "../lib/format";
import { AGENCY_URL, REPO_URL, text } from "../lib/i18n";
import type { Base, Plan, PlanLine, WhatIf } from "../lib/world";
import { AccuracyChart, Sparkline, WasteBars, Waterfall, WeekChart } from "./charts";
import { Card, Icon, Segmented, useTween } from "./ui";

type T = (typeof text)["id"];

export const CROWD = [0.8, 1, 1.15, 1.3];

export function savingsOf(base: Base) {
  const g = base.gutTotals;
  const k = base.takarTotals;
  const margin = 0.62;
  const perPeriod = g.waste - k.waste + (g.lost - k.lost) * margin;
  return { perMonth: Math.max(0, (perPeriod * 30) / 28), wasteCut: g.waste > 0 ? 1 - k.waste / g.waste : 0 };
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function signedWhole(value: number, lang: Lang) {
  const pct = Math.round(Math.abs(value) * 100);
  return `${value >= 0 ? "+" : "−"}${number(pct, lang)}%`;
}

function unit(id: IngredientId, lang: Lang) {
  return INGREDIENT[id].unit[lang];
}

/* ------------------------------------------------------------------ Hero */

export function Hero({ base, plan, lang, onGo }: { base: Base; plan: Plan; lang: Lang; onGo: (tab: "order" | "forecast") => void }) {
  const t = text[lang];
  const cost = useTween(plan.cost);
  const portions = useTween(plan.portions.mean);
  const { perMonth, wasteCut } = savingsOf(base);
  const ctx = plan.ctx;
  const chips: { icon: string; label: string; tone?: string }[] = [];
  if (ctx.rainChance >= 0.99) chips.push({ icon: "rain", label: t.chips.rainSure, tone: "rain" });
  else if (ctx.rainChance <= 0.01) chips.push({ icon: "sun", label: t.chips.drySure });
  else chips.push({ icon: ctx.rainChance >= 0.5 ? "rain" : "sun", label: t.chips.rain(percent(ctx.rainChance, lang, 0)), tone: ctx.rainChance >= 0.5 ? "rain" : undefined });
  chips.push({ icon: "calendar", label: new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", { weekday: "long", timeZone: "UTC" }).format(plan.tomorrow * 86_400_000) });
  if (ctx.holiday) chips.push({ icon: "party", label: ctx.holiday[lang], tone: "hot" });
  else if (ctx.eve) chips.push({ icon: "party", label: t.chips.eve, tone: "hot" });
  if (ctx.school) chips.push({ icon: "school", label: t.chips.school, tone: "hot" });
  if (ctx.payday) chips.push({ icon: "wallet", label: t.chips.payday });
  const [costText, portionText] = [rupiahCompact(cost, lang), number(portions, lang)];
  const title = t.hero.title("\u0000", "\u0001");
  const [before, mid, after] = (() => {
    const a = title.split("\u0000");
    const b = a[1].split("\u0001");
    return [a[0], b[0], b[1]];
  })();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-main">
        <p className="eyebrow">
          <Icon name="spark" size={14} /> {t.hero.eyebrow(dayMonth(plan.tomorrow, lang))}
        </p>
        <h1 id="hero-title">
          {before}
          <span className="hl">{costText}</span>
          {mid}
          <span className="hl">{portionText}</span>
          {after}
        </h1>
        <p className="hero-sub">{t.hero.sub(clockTime(BUSINESS.orderMinute))}</p>
        <ul className="chips" aria-label="Context">
          {chips.map((chip) => (
            <li key={chip.label} className={`chip ${chip.tone ?? ""}`}>
              <Icon name={chip.icon} size={15} />
              {chip.label}
            </li>
          ))}
        </ul>
        <div className="hero-actions">
          <button type="button" className="btn primary" onClick={() => onGo("order")}>
            {t.hero.send} <Icon name="arrow" size={16} />
          </button>
          <button type="button" className="btn ghost" onClick={() => onGo("forecast")}>
            {t.hero.why}
          </button>
        </div>
      </div>
      <div className="hero-side">
        <div className="stat">
          <span className="stat-label">{t.kpi.waste}</span>
          <strong className="stat-value">{rupiahCompact(base.takarTotals.waste, lang)}</strong>
          <span className="stat-sub">
            <span className="good-pill">−{percent(wasteCut, lang, 0)}</span> {t.kpi.wasteVs(rupiahCompact(base.gutTotals.waste, lang))}
          </span>
        </div>
        <div className="stat">
          <span className="stat-label">{t.kpi.accuracy}</span>
          <strong className="stat-value">{percent(base.accuracy.takar, lang, 0)}</strong>
          <span className="stat-sub">{t.kpi.accuracyVs(percent(base.accuracy.gut, lang, 0))}</span>
        </div>
        <div className="stat accent">
          <span className="stat-label">{t.kpi.saving}</span>
          <strong className="stat-value">{rupiahCompact(perMonth, lang)}</strong>
          <span className="stat-sub">{t.kpi.savingHint}</span>
        </div>
        <p className="hero-range">{t.hero.range(number(plan.portions.low, lang), number(plan.portions.high, lang))}</p>
      </div>
    </section>
  );
}

export function WhatIfBar({ whatIf, setWhatIf, lang }: { whatIf: WhatIf; setWhatIf: (w: WhatIf) => void; lang: Lang }) {
  const t = text[lang];
  const crowdIndex = Math.max(0, CROWD.indexOf(whatIf.boost));
  return (
    <section className="whatif" aria-label={t.whatIf.title}>
      <div className="whatif-title">
        <Icon name="gear" size={16} />
        <strong>{t.whatIf.title}</strong>
        <span className="muted">{t.whatIf.note}</span>
      </div>
      <div className="whatif-controls">
        <label className="control">
          <span>{t.whatIf.weather}</span>
          <Segmented
            label={t.whatIf.weather}
            value={whatIf.weather}
            onChange={(weather) => setWhatIf({ ...whatIf, weather })}
            options={(["auto", "rain", "dry"] as const).map((value) => ({ value, label: t.whatIf.weatherOptions[value] }))}
          />
        </label>
        <label className="control">
          <span>{t.whatIf.crowd}</span>
          <Segmented label={t.whatIf.crowd} value={crowdIndex} onChange={(i) => setWhatIf({ ...whatIf, boost: CROWD[i] })} options={t.whatIf.crowdOptions.map((label, value) => ({ value, label }))} />
        </label>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Order */

function waMessage(lines: PlanLine[], supplierName: string, day: number, lang: Lang): string {
  const t = text[lang];
  const body = lines.map((line) => `• ${INGREDIENT[line.ing].name[lang]}: ${fmtQty(line.qty, lang)} ${unit(line.ing, lang)}`).join("\n");
  return t.order.message(supplierName, dayMonth(day, lang), body, BUSINESS.name);
}

function OrderRow({ line, lang, open, onToggle }: { line: PlanLine; lang: Lang; open: boolean; onToggle: () => void }) {
  const t = text[lang];
  const ing = INGREDIENT[line.ing];
  const service = serviceLevel(ing);
  const max = Math.max(line.usable + line.qty, line.target, line.need) || 1;
  return (
    <li className={`order-row${open ? " open" : ""}`}>
      <button type="button" className="order-main" aria-expanded={open} onClick={onToggle}>
        <span className="emoji" aria-hidden="true">
          {ing.emoji}
        </span>
        <span className="order-name">
          <strong>{ing.name[lang]}</strong>
          <span className="muted small">
            {t.order.stock} {fmtQty(round1(line.usable), lang)} · {t.order.need} {fmtQty(round1(line.need), lang)} {unit(line.ing, lang)} · {t.order.covers(line.coverage.length)}
          </span>
          <span className="fill-track" aria-hidden="true">
            <span className="fill have" style={{ width: `${(Math.min(line.usable, max) / max) * 100}%` }} />
            <span className="fill buy" style={{ width: `${(line.qty / max) * 100}%` }} />
            <span className="fill-mark" style={{ left: `${(line.need / max) * 100}%` }} />
          </span>
        </span>
        <span className="order-qty">
          <strong>
            {fmtQty(line.qty, lang)} <small>{unit(line.ing, lang)}</small>
          </strong>
          <span className="muted small">{rupiah(line.cost, lang)}</span>
        </span>
        <Icon name="chevron" size={16} />
      </button>
      {open && (
        <div className="order-why">
          <div>
            <h4>{t.order.usedFor}</h4>
            <ul className="usage">
              {line.reason.menus.slice(0, 4).map((m) => (
                <li key={m.item.id}>
                  <span>
                    {m.item.emoji} {m.item.name}
                  </span>
                  <span className="usage-bar" aria-hidden="true">
                    <span style={{ width: `${m.share * 100}%` }} />
                  </span>
                  <span className="muted small">
                    {percent(m.share, lang, 0)} · {t.order.portions(number(m.portions, lang))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>
              {t.order.whyTitle} <span className="badge">{t.order.target(percent(line.level, lang, 0))}</span>
            </h4>
            <p className="small">{t.order.whyBody(rupiah(service.short, lang), rupiah(service.over, lang), percent(line.level, lang, 0))}</p>
          </div>
        </div>
      )}
    </li>
  );
}

export function OrderTab({ plan, lang }: { plan: Plan; lang: Lang }) {
  const t = text[lang];
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const zero = plan.lines.filter((line) => line.qty === 0);
  const idle = SUPPLIERS.filter((s) => s.deliveryDays.length > 0 && !INGREDIENTS.filter((i) => i.supplier === s.id).some((i) => deliversOn(i, plan.tomorrow)));
  const copy = async (key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setPreview(key);
    }
  };
  return (
    <div className="tab-grid order-grid">
      <div className="stack">
        <header className="section-head">
          <h2>{t.order.title}</h2>
          <p className="muted">{t.order.sub(clockTime(BUSINESS.orderMinute))}</p>
        </header>
        {plan.suppliers.map((group) => {
          const supplier = supplierOf(group.supplier);
          const message = waMessage(group.lines, supplier.name, plan.tomorrow, lang);
          return (
            <Card
              key={group.supplier}
              className="supplier"
              title={
                <span className="supplier-title">
                  <span className="avatar" aria-hidden="true">
                    {supplier.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <span>
                    {supplier.name}
                    <span className="muted small block">{supplier.what[lang]}</span>
                  </span>
                </span>
              }
              actions={
                <div className="supplier-actions">
                  <span className="supplier-total">{rupiah(group.cost, lang)}</span>
                  <a className="btn wa small" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
                    <Icon name="wa" size={16} /> {t.order.sendWa}
                  </a>
                  <button type="button" className="btn ghost small" onClick={() => copy(group.supplier, message)}>
                    <Icon name={copied === group.supplier ? "check" : "copy"} size={15} /> {copied === group.supplier ? t.order.copied : t.order.copy}
                  </button>
                  <button type="button" className="link small" aria-expanded={preview === group.supplier} onClick={() => setPreview(preview === group.supplier ? null : group.supplier)}>
                    {t.order.preview}
                  </button>
                </div>
              }
            >
              {preview === group.supplier && <pre className="wa-bubble">{message}</pre>}
              <ul className="order-list">
                {group.lines.map((line) => (
                  <OrderRow key={line.ing} line={line} lang={lang} open={open === line.ing} onToggle={() => setOpen(open === line.ing ? null : line.ing)} />
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      <aside className="stack">
        <Card className="total-card">
          <span className="muted">{t.order.total}</span>
          <strong className="big-number">{rupiah(plan.cost, lang)}</strong>
          <ul className="mini-list">
            {plan.suppliers.map((group) => (
              <li key={group.supplier}>
                <span>{supplierOf(group.supplier).name}</span>
                <span>{rupiah(group.cost, lang)}</span>
              </li>
            ))}
          </ul>
        </Card>
        {zero.length > 0 && (
          <Card title={t.order.noNeed} sub={t.order.noNeedSub}>
            <ul className="pill-list">
              {zero.map((line) => (
                <li key={line.ing}>
                  {INGREDIENT[line.ing].emoji} {INGREDIENT[line.ing].name[lang]}{" "}
                  <span className="muted small">
                    {fmtQty(round1(line.usable), lang)} {unit(line.ing, lang)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {idle.length > 0 && (
          <p className="note">
            <Icon name="clock" size={15} /> {t.order.notToday(idle.map((s) => s.name).join(", "))}
          </p>
        )}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ Forecast */

export function ForecastTab({ base, plan, lang, selected, onSelect }: { base: Base; plan: Plan; lang: Lang; selected: string; onSelect: (id: string) => void }) {
  const t = text[lang];
  const [table, setTable] = useState(false);
  const points: { day: number; actual?: number; mean?: number; low?: number; high?: number }[] = [
    ...base.history.slice(-14).map((h) => ({ day: h.day, actual: h.actual.reduce((s, v) => s + v, 0) })),
    ...plan.week.map((w) => ({ day: w.day, mean: w.mean, low: w.low, high: w.high })),
  ];
  const current = plan.items.find((f) => f.item.id === selected) ?? plan.items[0];
  const index = MENU.findIndex((m) => m.id === current.item.id);
  const sorted = [...plan.items].sort((a, b) => b.forecast.mean - a.forecast.mean);
  return (
    <div className="stack">
      <Card
        title={t.forecast.weekTitle}
        sub={t.forecast.weekSub}
        actions={
          <button type="button" className="link small" onClick={() => setTable(!table)}>
            {table ? t.forecast.chartToggle : t.forecast.tableToggle}
          </button>
        }
      >
        {table ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.forecast.date}</th>
                  <th className="num">{t.forecast.actual}</th>
                  <th className="num">{t.forecast.predicted}</th>
                  <th className="num">{t.forecast.low}</th>
                  <th className="num">{t.forecast.high}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.day}>
                    <td>{longDate(p.day, lang)}</td>
                    <td className="num">{p.actual !== undefined ? number(p.actual, lang) : "–"}</td>
                    <td className="num">{p.mean !== undefined ? number(p.mean, lang) : "–"}</td>
                    <td className="num">{p.low !== undefined ? number(p.low, lang) : "–"}</td>
                    <td className="num">{p.high !== undefined ? number(p.high, lang) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <WeekChart points={points} today={base.today} lang={lang} labels={{ actual: t.forecast.actual, predicted: t.forecast.predicted, band: t.forecast.band, today: t.forecast.today }} />
            <div className="legend">
              <span>
                <i className="key actual" /> {t.forecast.actual}
              </span>
              <span>
                <i className="key forecast dashed" /> {t.forecast.predicted}
              </span>
              <span>
                <i className="key band" /> {t.forecast.band}
              </span>
            </div>
          </>
        )}
      </Card>
      <div className="tab-grid forecast-grid">
        <Card title={t.forecast.menuTitle} sub={t.forecast.menuSub}>
          <ul className="menu-grid">
            {sorted.map((f) => {
              const delta = f.lastWeek > 0 ? f.forecast.mean / f.lastWeek - 1 : 0;
              const i = MENU.findIndex((m) => m.id === f.item.id);
              const spark = base.history.slice(-14).map((h) => h.actual[i]);
              return (
                <li key={f.item.id}>
                  <button type="button" className={`menu-card${f.item.id === current.item.id ? " on" : ""}`} aria-pressed={f.item.id === current.item.id} onClick={() => {
                        onSelect(f.item.id);
                        if (window.innerWidth < 1020) window.setTimeout(() => document.getElementById("explain")?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
                      }}>
                    <span className="menu-top">
                      <span className="emoji" aria-hidden="true">
                        {f.item.emoji}
                      </span>
                      <span className="menu-name">
                        {f.item.name}
                        {lang === "en" && <span className="muted small block">{f.item.en}</span>}
                      </span>
                    </span>
                    <span className="menu-num">
                      <strong>{number(f.forecast.mean, lang)}</strong> <span className="muted small">{t.forecast.portions}</span>
                    </span>
                    <span className="muted small">
                      {number(f.forecast.low, lang)}–{number(f.forecast.high, lang)} ·{" "}
                      <span className={Math.abs(delta) < 0.005 ? "" : delta > 0 ? "up" : "down"}>{Math.abs(delta) < 0.005 ? t.forecast.sameAsLastWeek : t.forecast.vsLastWeek(signedWhole(delta, lang))}</span>
                    </span>
                    <Sparkline values={spark} highlightLast />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card className="explain-card" id="explain" title={t.forecast.explainTitle(current.item.name)} sub={lang === "en" ? current.item.en : undefined}>
          <div className="explain-head">
            <span className="emoji big" aria-hidden="true">
              {current.item.emoji}
            </span>
            <div>
              <strong className="big-number">{number(current.forecast.mean, lang)}</strong> <span className="muted">{t.forecast.portions}</span>
              <p className="muted small">{t.hero.range(number(current.forecast.low, lang), number(current.forecast.high, lang)).replace(/porsi|dishes/, t.forecast.portions)}</p>
            </div>
          </div>
          <Waterfall
            start={current.explain.start}
            end={current.explain.end}
            steps={current.explain.steps.map((s) => ({ label: t.forecast.factor[s.id], delta: s.delta }))}
            lang={lang}
            labels={{ start: t.forecast.explainStart, end: t.forecast.explainEnd }}
          />
          <p className="muted small explain-foot">
            {lang === "id" ? "Perkiraan omzet" : "Expected sales"} {rupiahCompact(current.forecast.mean * MENU[index].price, lang)} · {Object.keys(current.item.recipe).length} {lang === "id" ? "bahan" : "ingredients"}:{" "}
            {Object.keys(current.item.recipe)
              .map((id) => INGREDIENT[id as IngredientId].emoji)
              .join(" ")}
          </p>
        </Card>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Stock */

function freshness(daysLeft: number): "critical" | "warning" | "ok" {
  return daysLeft <= 1 ? "critical" : daysLeft === 2 ? "warning" : "ok";
}

export function StockTab({ base, plan, lang, whatIf, setWhatIf }: { base: Base; plan: Plan; lang: Lang; whatIf: WhatIf; setWhatIf: (w: WhatIf) => void }) {
  const t = text[lang];
  const [counting, setCounting] = useState(Object.keys(whatIf.stock ?? {}).length > 0);
  const counted = whatIf.stock ?? {};
  const setCount = (ing: IngredientId, value: number) => setWhatIf({ ...whatIf, stock: { ...counted, [ing]: Math.max(0, Math.round(value * 100) / 100) } });
  const preset = () => {
    const next: Partial<Record<IngredientId, number>> = { ...counted };
    for (const batch of plan.stock) {
      if (batch.lastDay !== base.today + 1) continue;
      const ing = INGREDIENT[batch.ing];
      next[batch.ing] = Math.ceil((plan.tomorrowNeed[batch.ing] * 1.45) / ing.pack) * ing.pack;
    }
    setCounting(true);
    setWhatIf({ ...whatIf, stock: next });
  };
  const rows = useMemo(() => {
    const ids = counting ? INGREDIENTS.map((i) => i.id) : [...new Set(plan.stock.map((b) => b.ing))];
    return ids
      .map((ing) => {
        const batches = plan.stock.filter((b) => b.ing === ing).map((b) => ({ ...b, daysLeft: b.lastDay - base.today }));
        const total = batches.reduce((s, b) => s + b.qty, 0);
        const soonest = Math.min(...batches.map((b) => b.daysLeft));
        const risk = plan.expiring.some((e) => e.ing === ing && e.surplus > 0.001);
        return { ing, batches, total, soonest, risk };
      })
      .sort((a, b) => a.soonest - b.soonest || Number(b.risk) - Number(a.risk));
  }, [plan, base.today, counting]);
  const rescue = plan.expiring.filter((e) => e.surplus > 0.001);
  const oldWaste = useMemo(() => {
    const totals: Partial<Record<IngredientId, number>> = {};
    for (const log of base.gut.logs.slice(-28)) for (const [id, q] of Object.entries(log.waste) as [IngredientId, number][]) totals[id] = (totals[id] ?? 0) + q;
    return (Object.entries(totals) as [IngredientId, number][]).map(([ing, q]) => ({ ing, q, value: q * INGREDIENT[ing].price })).sort((a, b) => b.value - a.value);
  }, [base]);
  const maxTotal = Math.max(...rows.map((r) => r.total * INGREDIENT[r.ing].price), 1);
  return (
    <div className="tab-grid stock-grid">
      <Card
        title={t.stock.title}
        sub={t.stock.sub}
        actions={
          <div className="stock-actions">
            <button type="button" className={`btn small ${counting ? "primary" : "ghost"}`} aria-pressed={counting} onClick={() => setCounting(!counting)}>
              <Icon name={counting ? "check" : "box"} size={15} /> {counting ? t.stock.countDone : t.stock.count}
            </button>
            <button type="button" className="btn small ghost" onClick={preset}>
              <Icon name="spark" size={15} /> {t.stock.countPreset}
            </button>
          </div>
        }
      >
        <div className="legend compact stock-legend">
          <span>
            <i className="key fresh-critical" /> {t.stock.legend.critical}
          </span>
          <span>
            <i className="key fresh-warning" /> {t.stock.legend.warning}
          </span>
          <span>
            <i className="key fresh-ok" /> {t.stock.legend.ok}
          </span>
        </div>
        {counting && (
          <p className="note count-note">
            <Icon name="box" size={15} />
            <span>
              {t.stock.countHint}{" "}
              {Object.keys(counted).length > 0 && (
                <button type="button" className="link small" onClick={() => setWhatIf({ ...whatIf, stock: {} })}>
                  {t.stock.countReset}
                </button>
              )}
            </span>
          </p>
        )}
        <ul className="stock-list">
          {rows.map((row) => {
            const ing = INGREDIENT[row.ing];
            const width = row.total > 0 ? Math.max(8, ((row.total * ing.price) / maxTotal) * 100) : 0;
            const status = row.risk ? "risk" : row.soonest <= 1 ? "use" : "safe";
            return (
              <li key={row.ing} className="stock-row">
                <span className="emoji" aria-hidden="true">
                  {ing.emoji}
                </span>
                <span className="stock-name">
                  <strong>{ing.name[lang]}</strong>
                  <span className="muted small">
                    {fmtQty(round1(row.total), lang)} {unit(row.ing, lang)}
                    {Number.isFinite(row.soonest) ? ` · ${t.stock.daysLeft(row.soonest)}` : ""}
                  </span>
                </span>
                <span className="batch-track" style={{ width: `${width}%` }} aria-hidden="true">
                  {row.batches.map((b, i) => (
                    <span key={i} className={`batch fresh-${freshness(b.daysLeft)}`} style={{ flexGrow: b.qty }} title={`${fmtQty(b.qty, lang)} ${unit(row.ing, lang)} · ${t.stock.daysLeft(b.daysLeft)}`} />
                  ))}
                </span>
                {counting ? (
                  <span className="stepper">
                    <button type="button" aria-label={t.stock.less(ing.name[lang])} onClick={() => setCount(row.ing, row.total - ing.pack)}>
                      −
                    </button>
                    <span className="stepper-value">
                      {fmtQty(round1(row.total), lang)}
                      {counted[row.ing] !== undefined && <span className="edited">{t.stock.edited}</span>}
                    </span>
                    <button type="button" aria-label={t.stock.more(ing.name[lang])} onClick={() => setCount(row.ing, row.total + ing.pack)}>
                      +
                    </button>
                  </span>
                ) : (
                  <span className={`status ${status}`}>
                    <Icon name={status === "risk" ? "alert" : status === "use" ? "clock" : "check"} size={14} />
                    {status === "risk" ? t.stock.atRisk : status === "use" ? t.stock.willUse : t.stock.safe}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
      <aside className="stack">
        <Card title={t.stock.rescueTitle} sub={t.stock.rescueSub} className="rescue">
          {rescue.length === 0 ? (
            <div className="empty">
              <Icon name="leaf" size={22} />
              <p>{t.stock.rescueNone}</p>
              <p className="muted small">{t.stock.rescueHint}</p>
            </div>
          ) : (
            <ul className="rescue-list">
              {rescue.map((r, i) => (
                <li key={i}>
                  <span className="emoji" aria-hidden="true">
                    {INGREDIENT[r.ing].emoji}
                  </span>
                  <div>
                    <strong>
                      {fmtQty(round1(r.surplus), lang)} {unit(r.ing, lang)} {INGREDIENT[r.ing].name[lang].toLowerCase()}
                    </strong>
                    <span className="muted small block">
                      {t.stock.daysLeft(r.daysLeft)} · {rupiah(Math.round(r.value / 100) * 100, lang)}
                    </span>
                    {r.idea && <p className="small idea">💡 {t.stock.rescueIdea(r.idea.name, r.ideaPortions)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={t.stock.tonight}>
          {plan.tonightWaste.length === 0 ? (
            <p className="muted small">{t.stock.tonightNone}</p>
          ) : (
            <ul className="mini-list">
              {plan.tonightWaste.map((w) => (
                <li key={w.ing}>
                  <span>
                    {INGREDIENT[w.ing].emoji} {INGREDIENT[w.ing].name[lang]} · {fmtQty(w.qty, lang)} {unit(w.ing, lang)}
                  </span>
                  <span>{rupiah(w.value, lang)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="small old-way">{t.stock.oldWay}</p>
          <ul className="mini-list old">
            {oldWaste.slice(0, 5).map((w) => (
              <li key={w.ing}>
                <span>
                  {INGREDIENT[w.ing].emoji} {INGREDIENT[w.ing].name[lang]} · {fmtQty(Math.round(w.q * 10) / 10, lang)} {unit(w.ing, lang)}
                </span>
                <span>{rupiah(w.value, lang)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ Savings */

export function SavingsTab({ base, lang }: { base: Base; lang: Lang }) {
  const t = text[lang];
  const g = base.gutTotals;
  const k = base.takarTotals;
  const { perMonth } = savingsOf(base);
  const gutLogs = base.gut.logs.slice(-28);
  const takarLogs = base.takar.logs.slice(-28);
  const weeks = [0, 1, 2, 3].map((w) => ({
    label: t.savings.week(w + 1),
    old: gutLogs.slice(w * 7, w * 7 + 7).reduce((s, l) => s + l.wasteValue, 0),
    takar: takarLogs.slice(w * 7, w * 7 + 7).reduce((s, l) => s + l.wasteValue, 0),
  }));
  const rows = takarLogs
    .filter((log) => base.takar.forecasts.has(log.day))
    .map((log) => ({
      day: log.day,
      actual: log.demand.reduce((s, v) => s + v, 0),
      takar: base.takar.forecasts.get(log.day)!.reduce((s, f) => s + f.mean, 0),
      guess: MENU.reduce((s, item) => s + demand(log.day - 7, item), 0),
    }));
  const table: [keyof T["savings"]["rows"], string, string, boolean][] = [
    ["waste", rupiah(g.waste, lang), rupiah(k.waste, lang), k.waste <= g.waste],
    ["wasteKg", fmtQty(Math.round(g.wasteKg * 10) / 10, lang), fmtQty(Math.round(k.wasteKg * 10) / 10, lang), k.wasteKg <= g.wasteKg],
    ["spend", rupiah(g.spend, lang), rupiah(k.spend, lang), k.spend <= g.spend],
    ["lost", rupiah(g.lost, lang), rupiah(k.lost, lang), k.lost <= g.lost],
    ["soldOut", number(g.soldOut, lang), number(k.soldOut, lang), k.soldOut <= g.soldOut],
    ["topUps", number(g.topUps, lang), number(k.topUps, lang), false],
  ];
  return (
    <div className="stack">
      <section className="savings-hero">
        <div>
          <p className="eyebrow dark">{t.savings.title}</p>
          <h2>{t.savings.headline(rupiahCompact(g.waste, lang), rupiahCompact(k.waste, lang))}</h2>
          <p className="muted">{t.savings.sub}</p>
        </div>
        <div className="savings-big">
          <span className="muted">{t.savings.perMonth("")}</span>
          <strong>{rupiahCompact(perMonth, lang)}</strong>
        </div>
      </section>
      <div className="tab-grid savings-grid">
        <Card title={t.savings.weekly}>
          <WasteBars weeks={weeks} lang={lang} labels={{ old: t.savings.old, takar: t.savings.takar }} />
          <div className="legend">
            <span>
              <i className="key old" /> {t.savings.old}
            </span>
            <span>
              <i className="key takar" /> {t.savings.takar}
            </span>
          </div>
        </Card>
        <Card title={`${t.savings.old} vs ${t.savings.takar}`}>
          <div className="table-wrap">
            <table className="compare">
              <thead>
                <tr>
                  <th>{t.savings.metric}</th>
                  <th className="num">{t.savings.old}</th>
                  <th className="num">{t.savings.takar}</th>
                </tr>
              </thead>
              <tbody>
                {table.map(([key, old, now, better]) => (
                  <tr key={key}>
                    <td>{t.savings.rows[key]}</td>
                    <td className="num">{old}</td>
                    <td className={`num strong${better ? " better" : ""}`}>{now}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">{t.savings.note}</p>
        </Card>
      </div>
      <Card title={t.savings.accuracyTitle} sub={t.savings.accuracySub(percent(1 - base.accuracy.takar, lang, 0), percent(1 - base.accuracy.gut, lang, 0))}>
        <AccuracyChart rows={rows} lang={lang} labels={{ actual: t.forecast.actual, takar: "Takar", guess: t.savings.guess }} />
        <div className="legend">
          <span>
            <i className="key actual" /> {t.forecast.actual}
          </span>
          <span>
            <i className="key takar" /> Takar
          </span>
          <span>
            <i className="key guess" /> {t.savings.guess}
          </span>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ How */

export function HowTab({ lang, minute }: { lang: Lang; minute: number }) {
  const t = text[lang];
  const times = t.how.schedule.map(([time]) => {
    const [h, m] = time.split(".").map(Number);
    return h * 60 + m;
  });
  const nextIndex = times.findIndex((m) => m > minute);
  return (
    <div className="stack">
      <header className="section-head">
        <h2>{t.how.title}</h2>
        <p className="muted">{t.how.sub}</p>
      </header>
      <ol className="steps">
        {t.how.steps.map(([title, body], i) => (
          <li key={title} className="step">
            <span className="step-num">{i + 1}</span>
            <strong>{title}</strong>
            <p className="muted small">{body}</p>
          </li>
        ))}
      </ol>
      <div className="tab-grid how-grid">
        <Card title={t.how.scheduleTitle}>
          <ol className="timeline">
            {t.how.schedule.map(([time, title, body], i) => {
              const state = minute >= times[i] ? "done" : i === nextIndex ? "next" : "later";
              return (
                <li key={time} className={`tl ${state}`}>
                  <span className="tl-time">{time}</span>
                  <span className="tl-dot" aria-hidden="true">
                    {state === "done" && <Icon name="check" size={12} />}
                  </span>
                  <div>
                    <strong>{title}</strong> <span className={`tl-state ${state}`}>{state === "done" ? t.how.done : state === "next" ? t.how.next : t.how.later}</span>
                    <p className="muted small">{body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
        <div className="stack">
          <Card title={t.how.needTitle}>
            <ul className="check-list">
              {t.how.needs.map((need) => (
                <li key={need}>
                  <Icon name="check" size={15} /> {need}
                </li>
              ))}
            </ul>
          </Card>
          <Card title={t.how.modelTitle}>
            <p className="small">{t.how.model}</p>
            <div className="cta-row">
              <a className="btn primary" href={AGENCY_URL} target="_blank" rel="noreferrer">
                {t.how.cta} <Icon name="arrow" size={16} />
              </a>
              <a className="btn ghost" href={REPO_URL} target="_blank" rel="noreferrer">
                <Icon name="github" size={16} /> {t.how.repo}
              </a>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Intro */

export function Intro({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const t = text[lang];
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= t.intro.steps.length) {
      const timer = window.setTimeout(onDone, 380);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setStep(step + 1), 360);
    return () => window.clearTimeout(timer);
  }, [step, onDone, t.intro.steps.length]);
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label={t.intro.title}>
      <div className="intro-card">
        <div className="intro-logo">
          <span className="pulse" aria-hidden="true" />
          <svg viewBox="0 0 40 40" width="60" height="60" aria-hidden="true">
            <path d="M11 12h18l-2.2 17.2a3 3 0 0 1-3 2.6h-7.6a3 3 0 0 1-3-2.6Z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path className="intro-wave" d="M12.2 26.4c3.4-2 6.6 1.6 10 0s4.4-.8 5.4 0" fill="none" stroke="var(--lime)" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
        <h2>{t.intro.title}</h2>
        <ol>
          {t.intro.steps.map((label, i) => (
            <li key={label} className={i < step ? "done" : i === step ? "now" : ""}>
              <span className="tick" aria-hidden="true">
                {i < step ? <Icon name="check" size={13} /> : null}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <div className="intro-bar" aria-hidden="true">
          <span style={{ width: `${(step / t.intro.steps.length) * 100}%` }} />
        </div>
        <button type="button" className="link small" onClick={onDone}>
          {t.intro.skip}
        </button>
      </div>
    </div>
  );
}

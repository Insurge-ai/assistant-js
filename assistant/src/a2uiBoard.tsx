// The data board's outputs as our catalog draws them by default: Chart,
// Table and Figures (framework/a2ui.py :: board_surface). Plain SVG and HTML,
// no chart library: bars, lines, areas, pies and donuts are drawn, and every
// other kind (scatter, sankey, treemap, calendar…) as the table of its numbers.
// A page with a chart library of its own names its component instead:
//
//   useInsurgeCards({ own: { Chart: MyChart } });
//
// Colours: --insurge-chart-1 … --insurge-chart-6 for the series (the first is
// the cards' accent), and the cards' own variables for the rest.

import type { FC, ReactNode } from "react";

type Words = Record<string, string>;
const say = (words: Words, key: string, fill: Record<string, string | number> = {}): string =>
  (words[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(fill[k] ?? ""));

// ── What they are given ───────────────────────────────────────────────────

export type ChartKind =
  | "bar" | "stacked_bar" | "line" | "area" | "pie" | "donut" | "scatter"
  | "calendar" | "treemap" | "sankey" | "funnel" | "gauge" | "combo" | "small_multiples";
export type Cell = number | string | null;
export interface BoardKey { key: string; label: string }
/** Where the numbers came from, and when they were read (ISO time). */
export interface BoardSource { name: string; at: string }

export interface ChartData {
  title: string;
  subtitle: string | null;
  source: BoardSource | null;
  chart: ChartKind;
  /** Bars drawn across: long or many labels. */
  horizontal: boolean;
  /** Along the bottom, or the slices: each row's value at x.key. */
  x: { key: string; label: string; type: "category" | "time" | "number" };
  /** The number columns: each row's value at series[i].key. */
  series: BoardKey[];
  /** "₹" goes before a number, anything else after it. */
  unit: string | null;
  rows: Record<string, Cell>[];
  /** A treemap's inner groups. */
  group?: BoardKey;
  /** Where a Sankey's amounts go. */
  to?: BoardKey;
  point_label?: string;
  inner?: "line" | "bar";
  max?: number;
}
export interface TableData {
  title: string;
  subtitle: string | null;
  source: BoardSource | null;
  columns: { key: string; label: string; type: "text" | "number" | "date" }[];
  rows: Record<string, Cell>[];
  /** How many rows the data has; rows may hold fewer. */
  total_rows: number;
}
export interface FiguresData {
  title: string;
  subtitle: string | null;
  source: BoardSource | null;
  items: { label: string; value: Cell; unit: string | null }[];
}

export interface ChartProps { block: ChartData; words: Words }
export interface TableProps { block: TableData; words: Words }
export interface FiguresProps { block: FiguresData; words: Words }

// ── Numbers ───────────────────────────────────────────────────────────────

const BEFORE = new Set(["₹", "$", "€", "£", "¥"]);

/** A value as the board writes it: 1,240 · ₹15,30,118 · 78% · 12 beds; short: 1.2K. */
export function formatValue(v: Cell | undefined, unit?: string | null, short = false): string {
  if (v === null || v === undefined || v === "") return "";
  if (typeof v !== "number") return String(v);
  let s: string;
  const a = Math.abs(v), u = (unit || "").trim();
  if (short && a >= 1000) {
    const [d, k] = a >= 1e9 ? [1e9, "B"] : a >= 1e6 ? [1e6, "M"] : [1e3, "K"];
    s = (v / d).toFixed(a / d >= 10 ? 0 : 1).replace(/\.0$/, "") + k;
  } else {
    // Rupees are written in lakhs and crores.
    s = v.toLocaleString(u === "₹" ? "en-IN" : "en", { maximumFractionDigits: 2 });
  }
  if (!u) return s;
  if (BEFORE.has(u)) return u + s;
  return u === "%" ? `${s}%` : `${s} ${u}`;
}

const num = (v: Cell | undefined): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const colour = (i: number) => `var(--insurge-chart-${(i % 6) + 1}, ${DEFAULT_COLOURS[i % 6]})`;
const DEFAULT_COLOURS = ["var(--_accent)", "#0f766e", "#b45309", "#7c3aed", "#be123c", "#475569"];

/** A round top for an axis: 0 to 1, 2, 2.5 or 5 times a power of ten. */
function niceMax(v: number): number {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= v) ?? 10) * p;
}
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// ── Their frame ───────────────────────────────────────────────────────────

function Frame({ kind, block, words, children, foot }: { kind: string; block: { title: string; subtitle: string | null; source: BoardSource | null }; words: Words; children: ReactNode; foot?: ReactNode }) {
  return (
    <figure className={`ins-card ins-board ins-${kind}`}>
      <figcaption>
        <h3 className="ins-title">{block.title}</h3>
        {block.subtitle ? <p className="ins-soft">{block.subtitle}</p> : null}
      </figcaption>
      {children}
      {foot}
      {block.source?.name ? <p className="ins-soft ins-from">{say(words, "from", { name: block.source.name })}</p> : null}
    </figure>
  );
}

function Legend({ series }: { series: BoardKey[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="ins-legend">
      {series.map((s, i) => (
        <li key={s.key}>
          <i style={{ background: colour(i) }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

// ── Table ─────────────────────────────────────────────────────────────────

function Rows({ columns, rows, units }: { columns: { key: string; label: string; type?: string }[]; rows: Record<string, Cell>[]; units?: Record<string, string | null> }) {
  return (
    <div className="ins-scroll">
      <table className="ins-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} data-num={c.type === "number" || undefined}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key} data-num={typeof r[c.key] === "number" || undefined}>{formatValue(r[c.key], units?.[c.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const DefaultTable: FC<TableProps> = ({ block, words }) => (
  <Frame
    kind="table"
    block={block}
    words={words}
    foot={block.total_rows > block.rows.length ? <p className="ins-soft">{say(words, "rows_of", { n: block.rows.length.toLocaleString("en"), total: block.total_rows.toLocaleString("en") })}</p> : null}
  >
    <Rows columns={block.columns} rows={block.rows} />
  </Frame>
);

// ── Figures ───────────────────────────────────────────────────────────────

export const DefaultFigures: FC<FiguresProps> = ({ block, words }) => (
  <Frame kind="figures" block={block} words={words}>
    <dl className="ins-figs">
      {block.items.map((it, i) => (
        <div key={i}>
          <dd>{formatValue(it.value, it.unit)}</dd>
          <dt>{it.label}</dt>
        </div>
      ))}
    </dl>
  </Frame>
);

// ── Chart ─────────────────────────────────────────────────────────────────

const W = 360;
const H = 200;
const PAD = { l: 44, r: 8, t: 8, b: 26 };

function Axis({ top, unit }: { top: number; unit: string | null }) {
  const h = H - PAD.t - PAD.b;
  // A symbol on the axis ("₹1K", "50%"); a word ("tests") is in the title.
  const mark = unit && (BEFORE.has(unit.trim()) || unit.trim() === "%") ? unit : null;
  return (
    <g className="ins-axis">
      {[0, 0.5, 1].map((f) => {
        const y = PAD.t + h * (1 - f);
        return (
          <g key={f}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} />
            <text x={PAD.l - 6} y={y + 4} textAnchor="end">{formatValue(top * f, mark, true)}</text>
          </g>
        );
      })}
    </g>
  );
}

function XLabels({ labels }: { labels: string[] }) {
  const w = (W - PAD.l - PAD.r) / Math.max(1, labels.length);
  const every = Math.ceil(labels.length / 7);
  return (
    <g className="ins-axis">
      {labels.map((l, i) =>
        i % every ? null : (
          <text key={i} x={PAD.l + w * (i + 0.5)} y={H - 8} textAnchor="middle">{cut(l, Math.max(4, Math.floor((w * every) / 6)))}</text>
        ),
      )}
    </g>
  );
}

function Bars({ block }: { block: ChartData }) {
  const keys = block.series.map((s) => s.key);
  const stacked = block.chart === "stacked_bar";
  const top = niceMax(Math.max(0, ...block.rows.map((r) => (stacked ? keys.reduce((a, k) => a + num(r[k]), 0) : Math.max(0, ...keys.map((k) => num(r[k])))))));
  const h = H - PAD.t - PAD.b;
  const slot = (W - PAD.l - PAD.r) / Math.max(1, block.rows.length);
  const bar = stacked ? slot * 0.7 : (slot * 0.75) / Math.max(1, keys.length);
  // Each bar's value over it while there are few enough to read.
  const label = !stacked && block.rows.length * keys.length <= 12;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={block.title} className="ins-svg">
      <Axis top={top} unit={block.unit} />
      {block.rows.map((r, i) => {
        let base = 0;
        return keys.map((k, j) => {
          const v = Math.max(0, num(r[k]));
          const bh = (v / top) * h;
          const x = PAD.l + slot * i + (stacked ? slot * 0.15 : slot * 0.125 + bar * j);
          const y = PAD.t + h - bh - (stacked ? (base / top) * h : 0);
          if (stacked) base += v;
          return (
            <g key={`${i}-${k}`}>
              <rect x={x} y={y} width={Math.max(1, bar - 1)} height={bh} fill={colour(j)} rx={2}>
                <title>{`${String(r[block.x.key] ?? "")}: ${formatValue(r[k], block.unit)}`}</title>
              </rect>
              {label ? (
                <text className="ins-value" x={x + bar / 2} y={y - 4} textAnchor="middle">{formatValue(r[k], null, true)}</text>
              ) : null}
            </g>
          );
        });
      })}
      <XLabels labels={block.rows.map((r) => String(r[block.x.key] ?? ""))} />
    </svg>
  );
}

function BarsAcross({ block }: { block: ChartData }) {
  const keys = block.series.map((s) => s.key);
  const stacked = block.chart === "stacked_bar";
  const top = Math.max(1e-9, ...block.rows.map((r) => (stacked ? keys.reduce((a, k) => a + num(r[k]), 0) : Math.max(0, ...keys.map((k) => num(r[k]))))));
  return (
    <ul className="ins-across" aria-label={block.title}>
      {block.rows.map((r, i) => (
        <li key={i}>
          <span className="ins-across-label">{String(r[block.x.key] ?? "")}</span>
          <span className={stacked ? "ins-track ins-stack" : "ins-track"}>
            {keys.map((k, j) => (
              <i key={k} style={{ width: `${(Math.max(0, num(r[k])) / top) * 100}%`, background: colour(j) }} title={`${block.series[j].label}: ${formatValue(r[k], block.unit)}`} />
            ))}
          </span>
          <span className="ins-across-value">{formatValue(stacked ? keys.reduce((a, k) => a + num(r[k]), 0) : r[keys[0]], block.unit)}</span>
        </li>
      ))}
    </ul>
  );
}

function Lines({ block }: { block: ChartData }) {
  const keys = block.series.map((s) => s.key);
  const top = niceMax(Math.max(0, ...block.rows.flatMap((r) => keys.map((k) => num(r[k])))));
  const h = H - PAD.t - PAD.b;
  const slot = (W - PAD.l - PAD.r) / Math.max(1, block.rows.length);
  const at = (i: number, v: number): [number, number] => [PAD.l + slot * (i + 0.5), PAD.t + h - (Math.max(0, v) / top) * h];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={block.title} className="ins-svg">
      <Axis top={top} unit={block.unit} />
      {keys.map((k, j) => {
        const pts = block.rows.map((r, i) => at(i, num(r[k])));
        const line = pts.map((p) => p.join(",")).join(" ");
        return (
          <g key={k}>
            {block.chart === "area" && pts.length ? (
              <polygon points={`${pts[0][0]},${PAD.t + h} ${line} ${pts[pts.length - 1][0]},${PAD.t + h}`} fill={colour(j)} opacity={0.15} />
            ) : null}
            <polyline points={line} fill="none" stroke={colour(j)} strokeWidth={2} strokeLinejoin="round" />
            {pts.length <= 31
              ? pts.map((p, i) => (
                  <circle key={i} cx={p[0]} cy={p[1]} r={2.5} fill={colour(j)}>
                    <title>{`${String(block.rows[i][block.x.key] ?? "")}: ${formatValue(block.rows[i][k], block.unit)}`}</title>
                  </circle>
                ))
              : null}
          </g>
        );
      })}
      <XLabels labels={block.rows.map((r) => String(r[block.x.key] ?? ""))} />
    </svg>
  );
}

function Pie({ block }: { block: ChartData }) {
  const k = block.series[0]?.key ?? "";
  const parts = block.rows.map((r) => ({ label: String(r[block.x.key] ?? ""), v: Math.max(0, num(r[k])), raw: r[k] }));
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  const R = 60;
  const inner = block.chart === "donut" ? 34 : 0;
  let angle = -Math.PI / 2;
  const arc = (a0: number, a1: number) => {
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a: number, r: number) => `${70 + r * Math.cos(a)},${70 + r * Math.sin(a)}`;
    if (a1 - a0 >= 2 * Math.PI - 1e-6) a1 = a0 + 2 * Math.PI - 1e-4;
    return inner
      ? `M${p(a0, R)} A${R},${R} 0 ${big} 1 ${p(a1, R)} L${p(a1, inner)} A${inner},${inner} 0 ${big} 0 ${p(a0, inner)} Z`
      : `M70,70 L${p(a0, R)} A${R},${R} 0 ${big} 1 ${p(a1, R)} Z`;
  };
  return (
    <div className="ins-pie">
      <svg viewBox="0 0 140 140" role="img" aria-label={block.title}>
        {parts.map((p, i) => {
          const a0 = angle;
          angle += (p.v / total) * 2 * Math.PI;
          return p.v ? (
            <path key={i} d={arc(a0, angle)} fill={colour(i)}>
              <title>{`${p.label}: ${formatValue(p.raw, block.unit)}`}</title>
            </path>
          ) : null;
        })}
      </svg>
      <ul className="ins-legend ins-legend-list">
        {parts.map((p, i) => (
          <li key={i}>
            <i style={{ background: colour(i) }} />
            <span>{p.label}</span>
            <b>{formatValue(p.raw, block.unit)}</b>
            <small>{Math.round((p.v / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A chart's rows as a table: for the kinds drawn no other way here. */
export function chartColumns(block: ChartData): { key: string; label: string; type?: string }[] {
  return [
    { key: block.x.key, label: block.x.label },
    ...(block.group ? [block.group] : []),
    ...(block.to ? [block.to] : []),
    ...block.series.map((s) => ({ ...s, type: "number" })),
  ];
}

export const DefaultChart: FC<ChartProps> = ({ block, words }) => {
  let body: ReactNode;
  const drawn = block.rows.length > 0 && block.series.length > 0;
  if (drawn && (block.chart === "bar" || block.chart === "stacked_bar")) {
    body = block.horizontal ? <BarsAcross block={block} /> : <Bars block={block} />;
  } else if (drawn && (block.chart === "line" || block.chart === "area") && block.rows.length > 1) {
    body = <Lines block={block} />;
  } else if (drawn && (block.chart === "pie" || block.chart === "donut")) {
    body = <Pie block={block} />;
  } else {
    const units = Object.fromEntries(block.series.map((s) => [s.key, block.unit]));
    body = (
      <>
        <p className="ins-soft">{say(words, "numbers")}</p>
        <Rows columns={chartColumns(block)} rows={block.rows} units={units} />
      </>
    );
  }
  return (
    <Frame kind="chart" block={block} words={words}>
      {block.chart !== "pie" && block.chart !== "donut" ? <Legend series={block.series} /> : null}
      {body}
    </Frame>
  );
};

// A view lays our parts out with A2UI's own Row and Card (web_core's
// a2ui-basic-row and .a2ui-card): a row of them wraps in a narrow chat, and
// a part inside a card does without a frame of its own. A part's weight
// comes as an inline flex of basis 0%, hence the !important on the basis
// alone: the weight still shares out the width left over.
export const BOARD_STYLES = `
.ins-board{margin:0;min-width:0}.ins-board figcaption{display:grid;gap:2px}
a2ui-basic-row:has(.ins-board){flex-wrap:wrap;gap:12px}a2ui-basic-row:has(.ins-board)>*{flex-grow:1;flex-basis:220px!important;min-width:0}
.a2ui-card .ins-board{padding:0;border:0;background:none;box-shadow:none}
.ins-svg{width:100%;height:auto;display:block;overflow:visible}
.ins-axis line{stroke:var(--_line);stroke-width:1}.ins-axis text{fill:var(--_soft);font-size:10px}.ins-value{fill:var(--_ink);font-size:10px;font-weight:600}
.ins-legend{display:flex;flex-wrap:wrap;gap:4px 12px;margin:0;padding:0;list-style:none;font-size:.85em;color:var(--_soft)}
.ins-legend li{display:flex;align-items:center;gap:5px}.ins-legend i{width:10px;height:10px;border-radius:2px;flex:none}
.ins-pie{display:flex;flex-wrap:wrap;align-items:center;gap:12px}.ins-pie svg{width:140px;height:140px;flex:none}
.ins-legend-list{flex-direction:column;flex:1;min-width:140px}.ins-legend-list li{gap:6px}.ins-legend-list span{flex:1;color:var(--_ink)}.ins-legend-list b{font-weight:600;color:var(--_ink)}
.ins-across{display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:.92em}
.ins-across li{display:grid;grid-template-columns:minmax(0,9em) 1fr auto;align-items:center;gap:8px}
.ins-across-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ins-across-value{font-variant-numeric:tabular-nums}
.ins-track{display:grid;gap:2px;background:color-mix(in srgb,var(--_line) 45%,transparent);border-radius:3px;padding:1px}
.ins-track.ins-stack{display:flex;gap:0}.ins-track i{display:block;height:8px;border-radius:2px;min-width:1px}
.ins-figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:12px;margin:0}
.ins-figs div{display:flex;flex-direction:column-reverse;gap:2px}.ins-figs dd{margin:0;font-size:1.5em;font-weight:600;font-variant-numeric:tabular-nums}.ins-figs dt{color:var(--_soft);font-size:.9em}
.ins-table td[data-num],.ins-table th[data-num]{text-align:right;font-variant-numeric:tabular-nums}
.ins-table thead th{position:sticky;top:0;background:var(--_bg)}
.ins-from{font-size:.85em}
`;

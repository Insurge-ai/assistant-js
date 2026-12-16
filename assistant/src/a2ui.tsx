// @insurge-ai/assistant/a2ui: our cards drawn in your own chat, with A2UI's
// React renderer (@a2ui/react and @a2ui/web_core, peers you install).
//
//   useChat({ place, composer: true, a2ui: "insurge" });
//   const cards = useInsurgeCards();                 // the cards up now
//   return <>{messages}{cards.map((s) => <A2uiSurface key={s.id} surface={s} />)}</>;
//
// Each card of ours (SaveCard, OpenQuestion, JobCard, Choices, and the data
// board's Chart, Table and Figures) is drawn by a default component here,
// restyled with CSS variables, or by one of yours:
//
//   useInsurgeCards({ own: { JobCard: MyJobCard } });
//
// Your component gets the card's data, its labels in the person's language,
// and plain functions for what can be pressed. It is never handed a yes for a
// save: SaveCard's review() only brings our own card, with the button, forward.
// The catalog itself is in this package as a2ui/catalog.json.

import { useEffect, useRef, useState, type FC, type ReactNode } from "react";
import { A2uiSurface, createComponentImplementation, type ReactCatalogComponent } from "@a2ui/react";
import { Catalog, MessageProcessor, injectBasicCatalogStyles, type SurfaceModel } from "@a2ui/web_core/v1_0";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";

import { takeAway } from "./index";
import type { A2uiAction, A2uiMessage, A2uiTaken } from "./index";
import { useAssistant } from "./react";
import doc from "@insurge-ai/page-types/a2ui-catalog.json";
import {
  BOARD_STYLES,
  DefaultChart,
  DefaultFigures,
  DefaultTable,
  type ChartData,
  type ChartProps,
  type FiguresData,
  type FiguresProps,
  type TableData,
  type TableProps,
} from "./a2uiBoard";

export { A2uiSurface };
export {
  DefaultChart,
  DefaultFigures,
  DefaultTable,
  chartColumns,
  formatValue,
  type BoardKey,
  type BoardSource,
  type Cell,
  type ChartData,
  type ChartKind,
  type ChartProps,
  type FiguresData,
  type FiguresProps,
  type TableData,
  type TableProps,
} from "./a2uiBoard";

/** Our catalog's id: chat({ a2ui: "insurge" }) cards carry it. */
export const CATALOG_ID: string = doc.catalogId;
/** The catalog document (A2UI 1.0), for a renderer of another kind. */
export const catalogDocument: Record<string, unknown> = doc;

// ── The cards' data (the catalog's $defs) ─────────────────────────────────

export type Words = Record<string, string>;
export type Mode = "do_it" | "with_me" | "suggest";

export interface SaveCardData {
  id: string;
  title: string;
  subject: string;
  note: string;
  button: string;
  kind: "action" | "press" | "fill";
  state: "open" | "approved" | "running" | "done" | "failed" | "stopped" | "unknown";
  rows: { label: string; before: string | null; after: string }[];
  /** Saved with the app's own button, named here: nothing to say yes to in a chat. */
  own?: string;
  problem?: string;
  stopping?: boolean;
  progress?: { done?: number; of?: number; now?: string };
  table?: {
    columns: { key: string; label: string }[];
    rows: { cells: { v: string; was: string | null }[]; state: "" | "running" | "done" | "failed" | "unknown"; error: string }[];
    keep: number[];
  };
}

export interface OpenQuestionData {
  key: string;
  id: string;
  title: string;
  left: number;
  item: string;
  why: string;
  own: string;
  all: number;
  fields: {
    key: string;
    label: string;
    type: "text" | "number";
    suggested: string;
    unit: string;
    other: boolean;
    choices: { value: string; label: string }[];
  }[];
}

export interface JobCardData {
  key: string;
  title: string;
  mode: Mode;
  modes: Mode[];
  at: number;
  ended: string;
  steps: { key: string; title: string; state: "" | "done" | "skipped"; came_to: string; waiting?: string }[];
}

export interface ChoicesData {
  say: string;
  items: { id: string; label: string; primary: boolean }[];
}

// ── What a component of yours is given ────────────────────────────────────

export interface SaveCardProps {
  card: SaveCardData;
  words: Words;
  /** Brings our card, with the save's button, forward. */
  review(): void;
  stop(): void;
}
export interface OpenQuestionProps {
  card: OpenQuestionData;
  words: Words;
  /** Field key to value, the suggestions to start with. */
  values: Record<string, string>;
  answer(values: Record<string, string>): void;
  /** Every one of the list as suggested (card.all of them). */
  answerAll(): void;
}
export interface JobCardProps {
  card: JobCardData;
  words: Words;
  mode(mode: Mode): void;
  /** They did the current step themselves. */
  checkStep(): void;
  stop(): void;
}
export interface ChoicesProps {
  card: ChoicesData;
  choose(id: string): void;
}
export interface OwnCards {
  SaveCard?: FC<SaveCardProps>;
  OpenQuestion?: FC<OpenQuestionProps>;
  JobCard?: FC<JobCardProps>;
  Choices?: FC<ChoicesProps>;
  /** The data board's chart: yours to draw it with your own chart library. */
  Chart?: FC<ChartProps>;
  Table?: FC<TableProps>;
  Figures?: FC<FiguresProps>;
}

/** A label with its {places} filled. */
export function say(words: Words, key: string, fill: Record<string, string | number> = {}): string {
  return (words[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(fill[k] ?? ""));
}

// ── The default drawing ───────────────────────────────────────────────────

function Card({ kind, state, children }: { kind: string; state?: string; children: ReactNode }) {
  return (
    <section className={`ins-card ins-${kind}`} data-state={state || undefined}>
      {children}
    </section>
  );
}

function Button({ primary, onClick, children }: { primary?: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button type="button" className={primary ? "ins-btn ins-primary" : "ins-btn"} onClick={onClick}>
      {children}
    </button>
  );
}

function saveStatus(card: SaveCardData, words: Words): string {
  const p = card.progress || {};
  switch (card.state) {
    case "open":
      return card.own ? say(words, "own", { own: card.own }) : say(words, "waiting");
    case "approved":
    case "running":
      return p.of ? `${say(words, "saving")}, ${say(words, "of", { done: p.done || 0, of: p.of })}` : say(words, "saving");
    case "done":
      return say(words, "saved");
    case "failed":
      return card.problem ? `${say(words, "failed")}: ${card.problem}` : say(words, "failed");
    default:
      return say(words, card.state);
  }
}

export const DefaultSaveCard: FC<SaveCardProps> = ({ card, words, review, stop }) => (
  <Card kind="save" state={card.state}>
    <h3 className="ins-title">{card.title}</h3>
    {card.subject ? <p className="ins-soft">{card.subject}</p> : null}
    {card.rows.length ? (
      <dl className="ins-rows">
        {card.rows.map((r, i) => (
          <div key={i}>
            <dt>{r.label}</dt>
            <dd>
              {r.before !== null && r.before !== r.after ? <s>{r.before}</s> : null} {r.after}
            </dd>
          </div>
        ))}
      </dl>
    ) : null}
    {card.table ? (
      <div className="ins-scroll">
        <table className="ins-table">
          <thead>
            <tr>
              {card.table.columns.map((c) => (
                <th key={c.key}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {card.table.rows.map((r, i) => (
              <tr key={i} data-state={r.state || undefined} title={r.error || undefined}>
                {r.cells.map((c, j) => (
                  <td key={j}>
                    {c.was !== null && c.was !== c.v ? <s>{c.was}</s> : null} {c.v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : null}
    <p className="ins-status" role="status">
      {saveStatus(card, words)}
    </p>
    {card.state === "open" && !card.own ? (
      <div className="ins-acts">
        <Button primary onClick={review}>
          {say(words, "review")}
        </Button>
      </div>
    ) : card.state === "running" && !card.stopping ? (
      <div className="ins-acts">
        <Button onClick={stop}>{say(words, "stop")}</Button>
      </div>
    ) : null}
  </Card>
);

export const DefaultOpenQuestion: FC<OpenQuestionProps> = ({ card, words, values, answer, answerAll }) => {
  // A new question is a new component (keyed by it), from what is suggested.
  const [given, setGiven] = useState<Record<string, string>>(values);
  const set = (k: string, v: string) => setGiven((g) => ({ ...g, [k]: v }));
  return (
    <Card kind="ask">
      <h3 className="ins-title">{card.title}</h3>
      {card.item ? <p className="ins-soft">{card.item}</p> : null}
      {card.why ? <p className="ins-soft">{card.why}</p> : null}
      {card.fields.map((f) => (
        <div className="ins-field" key={f.key}>
          <label htmlFor={`ins-${card.id}-${f.key}`}>{f.label}</label>
          {f.choices.length ? (
            <div className="ins-picks" role="radiogroup" aria-label={f.label}>
              {f.choices.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  role="radio"
                  aria-checked={given[f.key] === c.value}
                  className="ins-pick"
                  onClick={() => set(f.key, c.value)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          ) : null}
          {!f.choices.length || f.other ? (
            <span className="ins-input">
              <input
                id={`ins-${card.id}-${f.key}`}
                type={f.type === "number" ? "number" : "text"}
                inputMode={f.type === "number" ? "decimal" : undefined}
                value={given[f.key] ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
              />
              {f.unit ? <span className="ins-soft">{f.unit}</span> : null}
            </span>
          ) : null}
        </div>
      ))}
      <div className="ins-acts">
        <Button primary onClick={() => answer(given)}>
          {say(words, "answer")}
        </Button>
        {card.all > 1 ? <Button onClick={answerAll}>{say(words, "all", { n: card.all })}</Button> : null}
      </div>
    </Card>
  );
};

export const DefaultJobCard: FC<JobCardProps> = ({ card, words, mode, checkStep, stop }) => {
  const done = card.steps.filter((s) => s.state).length;
  const now = card.ended ? null : card.steps[card.at];
  return (
    <Card kind="job" state={card.ended ? "ended" : undefined}>
      <h3 className="ins-title">{card.title}</h3>
      <p className="ins-soft">{card.ended ? say(words, "all_done") : say(words, "of", { done, of: card.steps.length })}</p>
      <ol className="ins-steps">
        {card.steps.map((s, i) => (
          <li key={s.key} data-state={s.state || undefined} aria-current={!card.ended && i === card.at ? "step" : undefined}>
            {s.title}
            {s.came_to ? <span className="ins-soft"> ({s.came_to})</span> : null}
          </li>
        ))}
      </ol>
      {card.ended ? null : (
        <div className="ins-acts">
          {card.modes
            .filter((m) => m !== card.mode)
            .map((m) => (
              <Button key={m} onClick={() => mode(m)}>
                {say(words, m)}
              </Button>
            ))}
          {card.mode !== "do_it" && now && !now.waiting ? (
            <Button primary onClick={checkStep}>
              {say(words, "step_done")}
            </Button>
          ) : null}
          <Button onClick={stop}>{say(words, "stop")}</Button>
        </div>
      )}
    </Card>
  );
};

export const DefaultChoices: FC<ChoicesProps> = ({ card, choose }) => (
  <div className="ins-choices" role="group" aria-label={card.say || undefined}>
    {card.items.map((i) => (
      <Button key={i.id} primary={i.primary} onClick={() => choose(i.id)}>
        {i.label}
      </Button>
    ))}
  </div>
);

// One set of variables for A2UI's basic components and ours: set the --a2ui-*
// ones for both, or the --insurge-card-* ones for our cards alone.
const STYLES = `
.ins-card,.ins-choices{--_ink:var(--insurge-card-ink,var(--a2ui-color-on-surface,#1d2939));--_soft:var(--insurge-card-soft,#5d6b7c);--_bg:var(--insurge-card-background,var(--a2ui-color-surface,#fff));--_line:var(--insurge-card-line,var(--a2ui-color-border,#dde3ea));--_accent:var(--insurge-card-accent,var(--a2ui-color-primary,#1769e0));--_on-accent:var(--insurge-card-on-accent,var(--a2ui-color-on-primary,#fff));--_radius:var(--insurge-card-radius,var(--a2ui-border-radius,10px));font:inherit;color:var(--_ink)}
.ins-card{display:grid;gap:8px;padding:12px 14px;background:var(--_bg);border:1px solid var(--_line);border-radius:var(--_radius)}
.ins-title{margin:0;font-size:1em;font-weight:600}
.ins-soft{margin:0;color:var(--_soft);font-size:.92em}
.ins-status{margin:0;font-size:.92em}
.ins-card[data-state=failed] .ins-status{color:#b42318}
.ins-rows{display:grid;gap:4px;margin:0}.ins-rows>div{display:flex;justify-content:space-between;gap:12px}
.ins-rows dt{color:var(--_soft)}.ins-rows dd{margin:0;text-align:right}
.ins-scroll{overflow:auto;max-height:260px}.ins-table{border-collapse:collapse;width:100%;font-size:.92em}
.ins-table th,.ins-table td{padding:4px 6px;border-bottom:1px solid var(--_line);text-align:left}
.ins-table tr[data-state=failed]{color:#b42318}
.ins-steps{margin:0;padding-left:1.3em;display:grid;gap:2px}
.ins-steps li[data-state=done]{color:var(--_soft)}.ins-steps li[data-state=done]::marker{content:"✓  "}
.ins-steps li[aria-current=step]{font-weight:600}
.ins-field{display:grid;gap:4px}.ins-field label{font-size:.92em;color:var(--_soft)}
.ins-input{display:flex;align-items:center;gap:6px}
.ins-input input{flex:1;min-width:0;font:inherit;color:inherit;padding:6px 8px;border:1px solid var(--_line);border-radius:calc(var(--_radius) * .6);background:var(--_bg)}
.ins-picks,.ins-acts{display:flex;flex-wrap:wrap;gap:6px}
.ins-choices{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.ins-btn,.ins-pick{font:inherit;cursor:pointer;padding:6px 12px;border-radius:calc(var(--_radius) * .6);border:1px solid var(--_line);background:var(--_bg);color:var(--_ink)}
.ins-btn.ins-primary,.ins-pick[aria-checked=true]{background:var(--_accent);border-color:var(--_accent);color:var(--_on-accent)}
.ins-btn:hover,.ins-pick:hover{border-color:var(--_accent)}
.ins-btn:focus-visible,.ins-pick:focus-visible,.ins-input input:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
${BOARD_STYLES}`;

/** Our cards' default styles, added to the page once (the hook does it). */
export function injectInsurgeCardStyles(): void {
  if (typeof document === "undefined" || document.getElementById("insurge-a2ui-cards")) return;
  const el = document.createElement("style");
  el.id = "insurge-a2ui-cards";
  el.textContent = STYLES;
  document.head.appendChild(el);
}

// ── The catalog, with your components where you gave them ────────────────

// The binder hands each component its resolved props: the data at the paths
// it is bound to, a setter for each writable one, and an action as a function.
/* eslint-disable @typescript-eslint/no-explicit-any */
type Bound = Record<string, any>;
const words = (w: unknown): Words => (w && typeof w === "object" ? (w as Words) : {});
const press = (f: unknown) => () => {
  if (typeof f === "function") void (f as () => unknown)();
};

/** Our catalog for A2UI's React renderer, drawn by the defaults here or by
 *  your own component for any card you name. */
export function insurgeCatalog(own: OwnCards = {}): Catalog<ReactCatalogComponent> {
  // The layout components are A2UI's basic ones, which our catalog refers to:
  // their definitions and drawing come from the basic catalog.
  const comps = (doc as { components: Record<string, Record<string, unknown>> }).components;
  const layout = Object.keys(comps).filter((n) => "$ref" in comps[n]);
  const loaded = Catalog.fromJson({ ...doc, components: Object.fromEntries(Object.entries(comps).filter(([n]) => !layout.includes(n))) }, "1.0");
  const api = (name: string) => {
    const a = loaded.components.get(name);
    if (!a) throw new Error(`the Insurge catalog has no ${name}`);
    return a;
  };
  const Save = own.SaveCard ?? DefaultSaveCard;
  const Ask = own.OpenQuestion ?? DefaultOpenQuestion;
  const Job = own.JobCard ?? DefaultJobCard;
  const Pick = own.Choices ?? DefaultChoices;
  const impls = [
    createComponentImplementation(api("SaveCard"), ({ props }) => {
      const p = props as Bound;
      return <Save card={p.card as SaveCardData} words={words(p.words)} review={press(p.review)} stop={press(p.stop)} />;
    }),
    createComponentImplementation(api("OpenQuestion"), ({ props }) => {
      const p = props as Bound;
      // The values go into the data first: the answer's context reads them there.
      const answer = (v: Record<string, string>) => {
        p.setValues?.(v);
        press(p.answer)();
      };
      const card = p.card as OpenQuestionData;
      return <Ask key={`${card.key}/${card.id}`} card={card} words={words(p.words)} values={(p.values as Record<string, string>) || {}} answer={answer} answerAll={press(p.answerAll)} />;
    }),
    createComponentImplementation(api("JobCard"), ({ props }) => {
      const p = props as Bound;
      const mode = (m: Mode) => {
        p.setWant?.(m);
        press(p.mode)();
      };
      return <Job card={p.card as JobCardData} words={words(p.words)} mode={mode} checkStep={press(p.checkStep)} stop={press(p.stop)} />;
    }),
    createComponentImplementation(api("Choices"), ({ props }) => {
      const p = props as Bound;
      const choose = (id: string) => {
        p.setPicked?.(id);
        press(p.choose)();
      };
      return <Pick card={p.card as ChoicesData} choose={choose} />;
    }),
    ...([
      ["Chart", own.Chart ?? DefaultChart],
      ["Table", own.Table ?? DefaultTable],
      ["Figures", own.Figures ?? DefaultFigures],
    ] as [string, FC<{ block: ChartData & TableData & FiguresData; words: Words }>][]).map(([name, Draw]) =>
      createComponentImplementation(api(name), ({ props }) => {
        const p = props as Bound;
        return p.block ? <Draw block={p.block} words={words(p.words)} /> : null;
      }),
    ),
    ...layout.map((n) => {
      const basic = basicCatalog.components.get(n);
      if (!basic) throw new Error(`A2UI's basic catalog has no ${n}`);
      return basic;
    }),
  ];
  return new Catalog<ReactCatalogComponent>(CATALOG_ID, "1.0", impls as ReactCatalogComponent[]);
}
/* eslint-enable @typescript-eslint/no-explicit-any */

// ── The cards up now ──────────────────────────────────────────────────────

export interface InsurgeCardsOptions {
  /** Your component for any of our cards; the rest are drawn by the defaults. Read once, when mounted. */
  own?: OwnCards;
  /** false: no styles are added to the page (ours nor A2UI's basic ones). */
  styles?: boolean;
  /** An answer that doesn't fit, in words for the person: show it as a line
   *  of the assistant's. (A press on a card that has gone is dropped quietly.) */
  onWrong?(why: string): void;
}

// The refusals that are ours to know, not theirs to read.
const QUIET = new Set(["no_surface", "not_allowed", "no_answer", "off"]);

/** The cards up now, oldest first, while mounted. Draw each where it belongs
 *  in your chat: <A2uiSurface key={s.id} surface={s} />. Ask for them with
 *  chat({ ..., a2ui: "insurge" }) (or "basic"). */
export function useInsurgeCards(opts: InsurgeCardsOptions = {}): SurfaceModel<ReactCatalogComponent>[] {
  const on = useAssistant();
  const [cards, setCards] = useState<SurfaceModel<ReactCatalogComponent>[]>([]);
  const newest = useRef(opts);
  newest.current = opts;
  useEffect(() => {
    if (!on) return;
    if (newest.current.styles !== false) {
      injectBasicCatalogStyles();
      injectInsurgeCardStyles();
    }
    const back = (m: unknown) => on.a2ui(m as A2uiAction);
    const processor = new MessageProcessor<ReactCatalogComponent>(
      [basicCatalog as unknown as Catalog<ReactCatalogComponent>, insurgeCatalog(newest.current.own)],
      (action) => {
        void back(action).then((taken: A2uiTaken) => {
          if (!taken.ok && taken.why && !QUIET.has(taken.why)) newest.current.onWrong?.(taken.why);
        });
      },
    );
    const subs = [
      processor.onSurfaceCreated((s) => setCards((was) => [...was.filter((x) => x.id !== s.id), s])),
      processor.onSurfaceDeleted((id) => setCards((was) => was.filter((x) => x.id !== id))),
    ];
    const heard = on.on("a2ui", (m: A2uiMessage) => {
      for (const err of processor.processMessagesWithErrors([m])) void back(err);
    });
    return () => {
      takeAway(heard);
      for (const s of subs) s.unsubscribe();
      setCards([]);
    };
  }, [on]);
  return cards;
}

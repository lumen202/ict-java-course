"use client";

import { useMemo, useState } from "react";
import TaskText from "@/components/TaskText";
import type { QuestGame } from "@/lib/content/types";
import { shuffledChoices } from "@/lib/game/shuffle";
import { GameDoor, GameModal, GameModalHeader, GameModalBody } from "@/components/GameModal";
import { useTurnIn } from "@/lib/game/useTurnIn";

// A quest: real work broken into missions shown ONE at a time. Each mission is
// a couple of sentences — do the thing, then clear it with a quick check
// (retry until right) or by pasting your result. Built so a student who
// struggles with long instruction lists never sees one.
//
// The result (checks cleared + anything typed) auto-saves as a turn-in under
// the quest's id, and finishing signals the lesson flow.
//
// Like every game, the lesson shows a door card and the quest runs in the
// full-screen modal. Closing pauses — missions and typed inputs are kept, the
// card offers "Continue" — which matters here especially: missions send the
// student to Workbench or a file, and they close the modal while they work.
//
// `inline` quests skip the door and the modal and render straight onto the
// timeline. That is for REAL LABS, where the work happens in another window
// entirely: a modal that owns the viewport and locks page scroll is the wrong
// container for instructions you need to keep reading while typing in an
// editor. Same state machine, same turn-in — only the wrapper differs.

type Phase = "intro" | "mission" | "cleared" | "done";

export function Quest({
  weekSlug,
  dayNumber,
  game,
}: {
  weekSlug: string;
  dayNumber: number;
  game: QuestGame;
}) {
  const total = game.missions.length;
  // Check choices are shuffled (seeded, so stable across re-renders) —
  // authored checks had the right answer at index 0 consistently enough to
  // be cleared by pattern-matching the first button.
  const missions = useMemo(
    () =>
      game.missions.map((m, i) =>
        m.check
          ? {
              ...m,
              check: {
                ...m.check,
                ...shuffledChoices(m.check.choices, m.check.answer, `${game.id}:${i}`),
              },
            }
          : m,
      ),
    [game],
  );
  const [phase, setPhase] = useState<Phase>("intro");
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<Set<number>>(new Set());
  const [firstTry, setFirstTry] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  // The page can't see the student's machine to know they're stuck, so every
  // mission's hint opens by hand — or by itself after a wrong pick.
  const [hintOpen, setHintOpen] = useState(false);
  const { submit, saved, onPaste } = useTurnIn({ weekSlug, dayNumber, item: game.id });

  const mission = missions[idx];
  const checksTotal = missions.filter((m) => m.check).length;
  const playing = phase === "mission" || phase === "cleared";

  function start() {
    setPhase("mission");
    setIdx(0);
    setWrong(new Set());
    setFirstTry(0);
    setInputs({});
    setHintOpen(false);
    setOpen(true);
  }

  function pick(i: number) {
    if (!mission.check || phase !== "mission") return;
    if (i === mission.check.answer) {
      if (wrong.size === 0) setFirstTry((n) => n + 1);
      setPhase("cleared");
    } else {
      setWrong((w) => new Set(w).add(i));
    }
  }

  function clearManual() {
    if (mission.input && !(inputs[idx] ?? "").trim()) return;
    setPhase("cleared");
  }

  function next(finalFirstTry: number) {
    setWrong(new Set());
    setHintOpen(false);
    if (idx + 1 >= total) {
      setPhase("done");
      const typed = game.missions
        .map((m, i) => (m.input && inputs[i]?.trim() ? `[${m.input}]\n${inputs[i].trim()}` : null))
        .filter(Boolean)
        .join("\n\n");
      const summary =
        `${game.title} — all ${total} missions cleared` +
        (checksTotal > 0 ? `, ${finalFirstTry}/${checksTotal} checks right on the first try.` : ".") +
        (typed ? `\n\n${typed}` : "");
      void submit({ content: summary });
    } else {
      setIdx(idx + 1);
      setPhase("mission");
    }
  }

  const body = (
    <>
          {/* Progress bar — visible momentum is half the motivation. */}
          {phase !== "intro" && (
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-amber-200/60 dark:bg-amber-900/40">
              <div
                className="h-full rounded-full bg-linear-to-r from-amber-500 to-orange-500 transition-all duration-300"
                style={{
                  width: `${((phase === "done" ? total : idx + (phase === "cleared" ? 1 : 0)) / total) * 100}%`,
                }}
              />
            </div>
          )}

          {playing && mission && (
            <div>
              <TaskText text={mission.task} className="text-sm font-medium leading-relaxed" />
              {mission.code && (
                <pre className="mt-2 overflow-x-auto rounded-xl bg-zinc-900/[0.06] dark:bg-white/10 p-3 font-mono text-xs whitespace-pre-wrap break-words">
                  {mission.code}
                </pre>
              )}

              {phase === "mission" && mission.check && (
                <div className="mt-3">
                  <p className="text-sm font-medium">{mission.check.question}</p>
                  <div className="mt-2 grid gap-2">
                    {mission.check.choices.map((c, i) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => pick(i)}
                        className={`rounded-xl border p-3 text-left text-sm leading-relaxed transition-colors ${
                          wrong.has(i)
                            ? "border-red-400 bg-red-50 dark:bg-red-950/30 opacity-60"
                            : "border-zinc-300 bg-white/70 hover:border-amber-400 dark:border-zinc-700 dark:bg-zinc-900/40 dark:hover:border-amber-500"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  {wrong.size > 0 && (
                    <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
                      Not that one — look again at what you just did, then try another.
                    </p>
                  )}
                </div>
              )}

              {phase === "mission" && mission.hint && (
                <div className="mt-3">
                  {hintOpen || wrong.size > 0 ? (
                    <TaskText
                      text={mission.hint}
                      className="text-sm leading-relaxed"
                      prefix={
                        <>
                          💡 <span className="font-medium">Hint:</span>{" "}
                        </>
                      }
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setHintOpen(true)}
                      className="text-xs font-medium text-amber-700 underline underline-offset-2 hover:text-amber-600 dark:text-amber-400"
                    >
                      💡 Stuck? Show a hint
                    </button>
                  )}
                </div>
              )}

              {phase === "mission" && mission.input && (
                <div className="mt-3">
                  <label htmlFor={`quest-${game.id}-${idx}`} className="text-sm font-medium">
                    {mission.input}
                  </label>
                  <textarea
                    id={`quest-${game.id}-${idx}`}
                    value={inputs[idx] ?? ""}
                    onChange={(e) => setInputs((v) => ({ ...v, [idx]: e.target.value }))}
                    onPaste={onPaste}
                    rows={5}
                    maxLength={5000}
                    className="input mt-2 font-mono text-xs leading-relaxed"
                  />
                  <div className="mt-2 text-center">
                    <button
                      type="button"
                      onClick={clearManual}
                      disabled={!(inputs[idx] ?? "").trim()}
                      className="btn-primary"
                    >
                      Mission complete ✓
                    </button>
                  </div>
                </div>
              )}

              {phase === "mission" && !mission.check && !mission.input && (
                <div className="mt-3 text-center">
                  <button type="button" onClick={clearManual} className="btn-primary">
                    Mission complete ✓
                  </button>
                </div>
              )}

              {phase === "cleared" && (
                <div className="mt-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-zinc-900/40 p-3">
                  <p className="text-sm font-semibold">✅ Mission cleared!</p>
                  {mission.check && (
                    <p className="mt-1 text-sm leading-relaxed">{mission.check.explain}</p>
                  )}
                  <div className="mt-3 text-center">
                    <button
                      type="button"
                      onClick={() => next(firstTry)}
                      className="btn-primary"
                    >
                      {idx + 1 >= total ? "Finish the quest 🏁" : `Mission ${idx + 2} →`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {phase === "done" && (
            <div className="text-center">
              <p className="text-6xl" aria-hidden="true">
                🏆
              </p>
              <p className="mt-3 text-base font-semibold">Quest complete!</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                All {total} missions cleared
                {checksTotal > 0 ? ` — ${firstTry}/${checksTotal} checks right on the first try` : ""}.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {!game.inline && (
                  <button type="button" onClick={() => setOpen(false)} className="btn-primary">
                    Back to the lesson
                  </button>
                )}
                <button
                  type="button"
                  onClick={start}
                  className={game.inline ? "btn-primary" : "btn-ghost"}
                >
                  Replay quest
                </button>
              </div>
              <p className="mt-3 text-xs text-zinc-500" aria-live="polite">
                {saved
                  ? "✓ Result turned in — replaying updates it."
                  : "Result will be turned in automatically when saving succeeds."}
              </p>
            </div>
          )}
    </>
  );

  if (game.inline) {
    return (
      <section
        aria-label={game.title}
        className="rounded-2xl border border-amber-300/70 bg-amber-50/50 p-5 dark:border-amber-900/70 dark:bg-zinc-900/40"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">{game.title}</p>
          {playing && (
            <p className="text-xs font-medium text-zinc-500">
              Mission {idx + 1}/{total}
            </p>
          )}
        </div>

        {phase === "intro" && (
          <>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {game.intro}
            </p>
            <p className="mt-2 text-xs text-zinc-500">
              {total} missions · this one happens on your own machine, so it stays on the page
              while you work
            </p>
            <button type="button" onClick={start} className="btn-primary mt-4">
              ▶ Start mission 1
            </button>
          </>
        )}

        {phase !== "intro" && <div className="mt-4">{body}</div>}
      </section>
    );
  }

  return (
    <>
      <GameDoor
        tone="amber"
        emoji="🗺️"
        title={game.title}
        intro={game.intro}
        meta={`${total} missions · what you clear and paste turns in automatically`}
        status={
          playing && !open
            ? `⏸ Paused at mission ${idx + 1}/${total} — pick up where you left off.`
            : phase === "done"
              ? `🏆 Quest complete — all ${total} missions cleared.${saved ? " ✓ Turned in." : ""}`
              : null
        }
        buttonLabel={playing ? "▶ Continue the quest" : phase === "done" ? "Replay quest" : "▶ Start mission 1"}
        onEnter={() => (playing ? setOpen(true) : start())}
      />

      <GameModal open={open} onClose={() => setOpen(false)} label={game.title}>
        <GameModalHeader
          title={game.title}
          right={playing ? `Mission ${idx + 1}/${total}` : undefined}
        />
        <GameModalBody>
          {body}
        </GameModalBody>
      </GameModal>
    </>
  );
}

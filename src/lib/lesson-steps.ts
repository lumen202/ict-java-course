import type {
  DayActivity,
  DayGame,
  DayPlan,
  LessonPlan,
  Practice,
  VideoAssignment,
} from "@/lib/content/types";

// The ordered steps of one lesson day, derived from the day's content.
//
// This exists because two places need the same list and must not drift: the
// week page renders it as the gated timeline, and the teacher's unstuck panel
// names the parts of a day so one of them can be opened for one student. When
// those two disagree, a teacher unsticks a step that isn't the one the student
// is looking at.
//
// It carries structure, not markup: each step names its source object and the
// week page decides how to draw it. Adding a kind here means adding a branch
// there — deliberately, so a new kind can't be silently unrenderable.

export type LessonStep = {
  key: string;
  title: string;
  optional?: boolean;
  /** Set only on the first step of each lesson of a two-lesson day: "Lesson 5", "First lesson"… */
  lessonStart?: string;
} & (
  | { kind: "game"; game: DayGame }
  | { kind: "activity"; activity: DayActivity }
  | { kind: "video"; video: VideoAssignment; index: number; isLast: boolean }
  | { kind: "closing"; practice: Practice; hasVideos: boolean; lessonLabel: string }
  | { kind: "turn-in" }
);

/**
 * The turn-in box this step saves into (`submissions.item`), or null for the
 * steps with no server record — videos and text cards, which are cleared by a
 * button and exist only in the student's own browser.
 */
export function stepItem(step: LessonStep): string | null {
  if (step.kind === "game" || step.kind === "activity") return step.key;
  if (step.kind === "turn-in") return "day";
  return null;
}

/** Steps with no completion of their own get a "continue" button. */
export function stepIsManual(step: LessonStep): boolean {
  return step.kind === "video" || step.kind === "closing";
}

/** The day's lessons in order: the day itself, then its second lesson if any. */
export function dayLessons(day: DayPlan): LessonPlan[] {
  return day.secondLesson ? [day, day.secondLesson] : [day];
}

/** Every video of the day, across both lessons — the one place that counts them. */
export function dayVideos(day: DayPlan): VideoAssignment[] {
  return dayLessons(day).flatMap((l) => l.videos);
}

/** Does the lesson have any hands-on part besides its videos and closing task? */
export function lessonHasActivities(l: LessonPlan): boolean {
  return (
    Boolean(l.warmup) || Boolean(l.warmupGame) || Boolean(l.game) || (l.activities?.length ?? 0) > 0
  );
}

/** Every game and activity id of the day, across both lessons (the turn-in boxes). */
export function dayItemIds(day: DayPlan): string[] {
  return daySteps(day)
    .map((s) => stepItem(s))
    .filter((i): i is string => i !== null && i !== "day");
}

/**
 * One lesson's steps: warm-up game → warm-up activity → each video (with its
 * practice) → the activities → the lesson's game → its closing task.
 */
function lessonSteps(
  l: LessonPlan,
  opts: { closingKey: string; closingTitle: string; lessonLabel: string; lastVideoOfLesson: (i: number) => boolean; videoOffset: number },
): LessonStep[] {
  const steps: LessonStep[] = [];

  if (l.warmupGame) {
    steps.push({ kind: "game", key: l.warmupGame.id, title: l.warmupGame.title, game: l.warmupGame });
  }

  if (l.warmup) {
    steps.push({ kind: "activity", key: l.warmup.id, title: l.warmup.title, activity: l.warmup });
  }

  for (const [index, video] of l.videos.entries()) {
    steps.push({
      kind: "video",
      key: video.youtubeId,
      title: `Watch: ${video.title}`,
      video,
      index: opts.videoOffset + index,
      isLast: opts.lastVideoOfLesson(index),
    });
  }

  for (const a of l.activities ?? []) {
    steps.push(
      "kind" in a
        ? { kind: "game", key: a.id, title: a.title, optional: a.optional, game: a }
        : { kind: "activity", key: a.id, title: a.title, optional: a.optional, activity: a },
    );
  }

  if (l.game) {
    steps.push({ kind: "game", key: l.game.id, title: l.game.title, game: l.game });
  }

  if (l.practice) {
    steps.push({
      kind: "closing",
      key: opts.closingKey,
      title: opts.closingTitle,
      practice: l.practice,
      hasVideos: l.videos.length > 0,
      lessonLabel: opts.lessonLabel,
    });
  }

  return steps;
}

/**
 * The day in order: lesson 1 (warm-up game → warm-up activity → each video
 * with its practice → the activities → the game → the closing task), then, if
 * the day has a second lesson, lesson 2 in the same order, then ONE turn-in.
 *
 * Keys are what the student's local progress and the teacher's unlock grant are
 * both recorded against, so they must stay stable: games and activities are
 * keyed by their content `id`, videos by `youtubeId` (two identical ids in one
 * day would collide), lesson 1's closing task by the literal `"closing"`,
 * lesson 2's by `"closing-2"` and the final box by `"turn-in"`. Keys must be
 * unique within a day — `lesson-steps.test.ts` checks every week. The second
 * lesson's first step is titled "Lesson N · …" (N = its `number`, else "Second
 * lesson · …") and, on a two-lesson day, so is the first lesson's ("Lesson N · …",
 * else "First lesson · …"), so the timeline shows where each starts.
 */
export function daySteps(day: DayPlan): LessonStep[] {
  const two = Boolean(day.secondLesson);
  const lessons = dayLessons(day);

  let offset = 0;
  const steps: LessonStep[] = [];
  lessons.forEach((l, n) => {
    const label = l.number ? `lesson ${l.number}` : n === 0 ? "the first lesson" : "the second lesson";
    const own = lessonSteps(l, {
      closingKey: n === 0 ? "closing" : "closing-2",
      closingTitle: two ? `Finish ${label}` : "Finish the day",
      lessonLabel: label,
      videoOffset: offset,
      lastVideoOfLesson: (i) => i === l.videos.length - 1,
    });
    offset += l.videos.length;
    // on a two-lesson day each lesson's first step says which lesson begins there
    if (two && own.length > 0) {
      const start = l.number ? `Lesson ${l.number}` : n === 0 ? "First lesson" : "Second lesson";
      own[0] = { ...own[0], title: `${start} · ${own[0].title}`, lessonStart: start };
    }
    steps.push(...own);
  });

  steps.push({ kind: "turn-in", key: "turn-in", title: "📤 Turn in today's work" });

  return steps;
}

/**
 * How many turn-in boxes a day actually has — every step that records
 * something server-side, which is what the teacher's "3 of 11" count is
 * measured against.
 *
 * Derived from the day's own content rather than stored, for the same reason
 * `daySteps` exists: a hand-maintained number would drift the first time a day
 * gains an activity, and the drift would be invisible — a teacher would just
 * see a total that quietly stopped matching the lesson.
 *
 * Optional challenge steps are excluded: they're a ceiling for fast finishers,
 * not owed work, so a student who skips them must still read as complete.
 * (Their turn-ins still save and show — displays cap the fraction at the
 * total so a challenge-doer never reads as "12 of 11".)
 */
export function turnInCount(day: DayPlan): number {
  return daySteps(day).filter((s) => stepItem(s) !== null && !s.optional).length;
}

/**
 * How many steps a `day_unlocks` grant opens.
 *
 * `openPast` is the key of the step the student was stuck on, so the grant has
 * to reach one past it — the same arithmetic `LessonFlow.complete()` does when
 * a step finishes normally. A null key means the teacher opened the whole day.
 * An unrecognised key (content renamed since the grant) opens nothing rather
 * than guessing, and the teacher can re-grant against the current list.
 */
export function unlockedByGrant(steps: LessonStep[], openPast: string | null): number {
  if (openPast === null) return steps.length;
  const i = steps.findIndex((s) => s.key === openPast);
  return i === -1 ? 0 : i + 2;
}

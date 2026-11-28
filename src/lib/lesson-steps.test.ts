import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { weeks } from "@/lib/content";
import type { DayPlan, DayActivity, DayGame, VideoAssignment } from "@/lib/content/types";
import { dayItemIds, dayVideos, daySteps, turnInCount } from "@/lib/lesson-steps";

const act = (id: string): DayActivity => ({ id, title: `Activity ${id}`, steps: ["x"], submit: "y" });
const quiz = (id: string): DayGame => ({
  kind: "boss-battle",
  id,
  title: `Battle ${id}`,
  intro: "i",
  boss: { name: "b", emoji: "b" },
  questions: [],
});
const vid = (youtubeId: string): VideoAssignment => ({
  youtubeId,
  title: `Video ${youtubeId}`,
  length: "10:00",
  channel: "c",
  watchFrom: "0:00",
  watchTo: "10:00",
} as unknown as VideoAssignment);
const practice = { intro: "p" } as unknown as DayPlan["practice"];

const one: DayPlan = {
  day: "Day 1",
  focus: "f",
  warmup: act("w1"),
  videos: [vid("v1")],
  activities: [act("a1")],
  game: quiz("g1"),
  practice,
};

const two: DayPlan = {
  ...one,
  secondLesson: {
    focus: "f2",
    warmupGame: quiz("w2"),
    videos: [vid("v2"), vid("v3")],
    activities: [act("a2")],
    game: quiz("g2"),
    practice,
  },
};

describe("daySteps", () => {
  test("a one-lesson day keeps its order, closing title and a final turn-in", () => {
    const s = daySteps(one);
    assert.deepEqual(
      s.map((x) => x.key),
      ["w1", "v1", "a1", "g1", "closing", "turn-in"],
    );
    assert.equal(s.find((x) => x.key === "closing")?.title, "Finish the day");
    assert.equal(s.some((x) => x.title.startsWith("Lesson 2")), false);
    assert.equal(s[0].title, one.warmup!.title, "a one-lesson day has no prefix");
  });

  test("a two-lesson day runs lesson 1, lesson 2, then ONE turn-in", () => {
    const s = daySteps(two);
    assert.deepEqual(
      s.map((x) => x.key),
      ["w1", "v1", "a1", "g1", "closing", "w2", "v2", "v3", "a2", "g2", "closing-2", "turn-in"],
    );
    assert.equal(s.filter((x) => x.kind === "turn-in").length, 1);
    assert.equal(s[s.length - 1].kind, "turn-in");
  });

  test("each lesson's first step is prefixed on a two-lesson day; closings say which lesson they finish", () => {
    const s = daySteps(two);
    assert.equal(s[0].title, "First lesson · " + one.warmup!.title);
    assert.equal(s[5].title, "Second lesson · Battle w2");
    assert.equal(s.find((x) => x.key === "closing")?.title, "Finish the first lesson");
    assert.equal(s.find((x) => x.key === "closing-2")?.title, "Finish the second lesson");
  });

  test("a lesson's own number, when set, names it in the titles", () => {
    const numbered: DayPlan = { ...two, number: 5, secondLesson: { ...two.secondLesson!, number: 6 } };
    const s = daySteps(numbered);
    assert.equal(s[0].title, "Lesson 5 · " + one.warmup!.title);
    assert.equal(s[5].title, "Lesson 6 · Battle w2");
    assert.equal(s.find((x) => x.key === "closing")?.title, "Finish lesson 5");
    assert.equal(s.find((x) => x.key === "closing-2")?.title, "Finish lesson 6");
    const closing = s.find((x) => x.key === "closing-2");
    assert.ok(closing?.kind === "closing" && closing.lessonLabel === "lesson 6");
  });

  test("lessonStart marks exactly the first step of each lesson on a two-lesson day", () => {
    const s = daySteps(two);
    assert.deepEqual(
      s.filter((x) => x.lessonStart).map((x) => [x.key, x.lessonStart]),
      [["w1", "First lesson"], ["w2", "Second lesson"]],
    );
    const numbered: DayPlan = { ...two, number: 5, secondLesson: { ...two.secondLesson!, number: 6 } };
    assert.deepEqual(
      daySteps(numbered).filter((x) => x.lessonStart).map((x) => x.lessonStart),
      ["Lesson 5", "Lesson 6"],
    );
    assert.equal(daySteps(one).filter((x) => x.lessonStart).length, 0);
  });

  test("watch notes (isLast) attach to each lesson's last video", () => {
    const vids = daySteps(two).filter((x) => x.kind === "video");
    assert.deepEqual(
      vids.map((x) => x.kind === "video" && x.isLast),
      [true, false, true],
    );
  });

  test("videos and turn-in boxes are counted across both lessons", () => {
    assert.equal(dayVideos(two).length, 3);
    assert.equal(dayVideos(one).length, 1);
    assert.deepEqual(dayItemIds(two), ["w1", "a1", "g1", "w2", "a2", "g2"]);
    assert.equal(turnInCount(two), 7); // six boxes + the day's own
  });
});

describe("every week's step keys", () => {
  for (const w of weeks) {
    w.video.days.forEach((d, i) => {
      test(`${w.slug} day ${i + 1}: keys are unique`, () => {
        const keys = daySteps(d).map((s) => s.key);
        const dupes = keys.filter((k, n) => keys.indexOf(k) !== n);
        assert.deepEqual(dupes, [], `duplicate step keys in ${w.slug} ${d.day}`);
      });
    });
  }
});

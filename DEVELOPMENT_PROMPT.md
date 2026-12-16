# Development Prompt — Chinese Daily （每日中文 · 繁體）

Build **Chinese Daily**, a calm, locally run 10-minute-a-day interactive Traditional Chinese (繁體中文) learning web application designed to guide a learner from **HSK1** to **HSK6**.

Before writing code, read and follow the workspace skills in this repository:
- `.agents/skills/warm-editorial-ui/SKILL.md` (color palette, typography, layout, and UX rules)
- `.agents/skills/chinese-daily-tutor/SKILL.md` and `.agents/skills/chinese-daily-tutor/references/task-schema.md` (canonical task JSON schema & tutor workflow)
- `.agents/skills/chinese-daily-tutor/references/hsk1-to-hsk6-roadmap.md` (level milestones used to plan task progression)

---

## 1. Core Product Requirements

1. **Zero-Friction Local Run (No Docker)**
   - Stack: **React + TypeScript + Vite + Tailwind CSS** frontend, **Node.js (v22+) + Express** backend, and local **SQLite** database (`data/chinese.db`) using Node 22's built-in `node:sqlite` (`DatabaseSync`) so there are zero native build dependencies or external database services.
   - A single command (`npm run dev`) starts both the backend API server and the Vite frontend (with `/api` proxied cleanly to Express) and opens the browser.
   - Include helper scripts in `package.json`:
     - `npm run dev` — run backend + frontend concurrently and open the browser
     - `npm run db:sync` — validate and sync JSON task files from `data/tasks/*.json` into `data/chinese.db` (non-destructive: never deletes or resets existing submissions)
     - `npm run tutor:status` — print a concise CLI summary from `data/chinese.db` (current task status, latest score, recent mistakes, unreviewed writing answers, and current HSK progress) so the AI tutor can inspect learner state quickly when generating the next task.

2. **One Active Task at a Time (No Backlog Overhead)**
   - Seed **exactly 1 task** for initial launch (`data/tasks/task-001.json`) — a well-crafted **10-minute HSK1 diagnostic & starter session** (with a few gentle HSK2 stretch items supported by on-demand hints). Do not add extra placeholder tasks.
   - The main view loads the **single active uncompleted task**.
   - Once that task is completed (and until a new task is generated), the main view displays the completed task's graded review along with a calm, warm banner indicating the user is all caught up and ready to ask the tutor to generate the next 10-minute task.

3. **One 10-Minute Task = One Cohesive Web Page**
   - Render the entire 10-minute task on **one clean, smoothly scrollable web page** (not a multi-step wizard) with clearly separated section cards:
     1. **Warm-up** (~2 min)
     2. **Listening Comprehension** (~2.5 min)
     3. **Reading Micro-Text** (~2 min)
     4. **Grammar & Precision Drill** (~2 min)
     5. **Short Active Writing** (~1.5 min)
   - Support all 4 canonical question types from `task-schema.md`:
     - `multiple_choice` (clickable warm-styled option cards)
     - `fill_blank` (inline input inside sentence template, optional hint; supports `answerMode: "characters"` and `answerMode: "pinyin"`)
     - `sentence_order` (click word tiles from a bank to assemble/remove in sequence)
     - `short_writing` (textarea with live character count and target range)
   - Include an unobtrusive **Pinyin Tone-Mark Helper Bar** (`ā á ǎ à ē é ě è ī í ǐ ì ō ó ǒ ò ū ú ǔ ù ǖ ǘ ǚ ǜ ü`) that appears only for inputs with `answerMode: "pinyin"` and inserts characters at the cursor position of the currently focused input. Inputs expecting Chinese characters rely on the learner's own IME.
   - **Listening Section**: Custom audio player using the browser **Web Speech API** (`speechSynthesis`, prioritizing `zh-TW` Mandarin (Taiwan) voices, with graceful fallback to `zh-HK` / `zh-CN` and a gentle notice) with Play/Pause, Replay, and `0.75x Slow` / `1.0x Normal` speed toggle. The transcript is available on demand at any time via a collapsible `"Show Transcript 顯示文本"` panel: each sentence shows its pinyin and can be clicked to replay just that sentence (slow speed) for repeated listening; the English translation is revealed only after submission.
   - **Reading Section**: Clean editorial serif passage in Traditional characters with clickable highlighted glossary terms (inline popover/tooltip showing pinyin + English meaning).

4. **One-Shot Submission (No Reset) & Immediate Validation**
   - **Each task can be completed only once.** Do **not** build any reset, retry, or clear-submission functionality in the UI or API.
   - Enforce immutability in SQLite (`UNIQUE(task_id)` on `submissions`) and return `409 Conflict` from `POST /api/tasks/:id/submit` if already submitted.
   - Show a clean confirmation modal before final submission (notifying the user if any items are unanswered and confirming that submission is final).
   - **Immediate Post-Submission Feedback**:
     - Backend grades all objective questions (`multiple_choice`, `fill_blank`, `sentence_order`) deterministically:
       - Normalize leading/trailing whitespace and collapse repeated spaces; comparison is case-insensitive only for `pinyin` answers — character answers must match exactly.
       - For `fill_blank` with `answerMode: "pinyin"` and `strictTones: true`, distinguish between:
         - `correct` — exact match against any `acceptedAnswers`
         - `tone_error` — syllables match only when tone marks/numbers are stripped or normalized (counts as incorrect, explicitly flags the expected tone-marked pinyin)
         - `incorrect` — wrong answer
       - For `fill_blank` with `answerMode: "characters"`, only `correct` (exact match) or `incorrect`; the `explanation` should highlight the correct Traditional form when a simplified variant was entered.
       - `short_writing` is saved with status `submitted_for_review` (excluded from objective percentage score) and immediately reveals `modelAnswer` and `selfCheckCriteria`.
     - UI immediately transitions in-place to **Locked Review Mode**:
       - Scrolls smoothly to a **Score Summary Banner** (`X / Y correct`, percentage, breakdown by skill, elapsed time).
       - Locks every input permanently.
       - Marks every question inline with **Correct** (sage olive), **Incorrect** (warm rust), or **Tone Error** (warm ochre), displaying the user's answer, expected answer(s) when wrong, and the item's explanation.
       - Displays saved **Tutor Feedback** on the `short_writing` card whenever the tutor later writes feedback to SQLite.

5. **Level Progress Tracker (HSK1 → HSK6) & Completion Calendar**
   - Display both cleanly in a **calm sticky sidebar** beside the main 10-minute task page (collapsing gracefully on smaller viewports):
     - **Level Progress Tracker**:
       - Shows current HSK band (initial seed: `HSK1`, overall progress `10%`, target `HSK6`) with a smooth brownish progress bar and `HSK1 · HSK2 · HSK3 · HSK4 · HSK5 · HSK6` milestones.
       - Compact sub-skill bars for `Reading`, `Listening`, `Grammar`, `Vocabulary`, and `Writing`.
       - Displays the latest short tutor note and last-updated date (updated periodically by the AI tutor directly in SQLite when generating new tasks).
     - **Completion Calendar**:
       - Interactive monthly calendar (`< Month Year >`) showing warm brownish dot/pill marks on every date a task was completed.
       - Clicking a marked date opens that completed task in **read-only review mode**, with a subtle `"Back to Current Task"` button to return.

6. **Visual Design (White, Light-Beige & Brownish Accents)**
   - Strictly implement the palette, editorial typography (`Newsreader` / `Lora` + `Noto Serif TC` / `Songti TC` serif and `Plus Jakarta Sans` / `Inter` + `Noto Sans TC` sans), spacing, soft borders, and muted semantic feedback colors specified in `.agents/skills/warm-editorial-ui/SKILL.md`.
   - Smooth micro-transitions, generous whitespace, calm notebook aesthetic — zero clutter, zero gamified neon distractions.

---

## 2. SQLite Database Schema (`data/chinese.db`)

Create these tables automatically on startup / `db:sync`:

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,                 -- e.g., 'task-001'
  sequence INTEGER NOT NULL UNIQUE,    -- 1, 2, 3...
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  target_hsk TEXT NOT NULL,            -- e.g., 'HSK2'
  estimated_minutes INTEGER NOT NULL DEFAULT 10,
  focus_topics_json TEXT NOT NULL,     -- JSON string array
  payload_json TEXT NOT NULL,          -- full task JSON matching task-schema.md
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id TEXT NOT NULL UNIQUE REFERENCES tasks(id),
  completed_at TEXT NOT NULL,          -- ISO timestamp
  completed_date TEXT NOT NULL,        -- YYYY-MM-DD (local date for calendar marks)
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL,
  objective_total INTEGER NOT NULL,
  score_percent INTEGER NOT NULL,
  tutor_feedback TEXT                  -- optional overall/writing feedback added later by tutor
);

CREATE TABLE IF NOT EXISTS submission_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL REFERENCES submissions(id),
  question_id TEXT NOT NULL,
  skill_tag TEXT NOT NULL,
  kind TEXT NOT NULL,
  user_answer_json TEXT NOT NULL,
  expected_answer_json TEXT,
  status TEXT NOT NULL,                -- 'correct' | 'incorrect' | 'tone_error' | 'submitted_for_review'
  tutor_note TEXT,                     -- optional per-item tutor feedback (e.g. for short_writing)
  UNIQUE(submission_id, question_id)
);

CREATE TABLE IF NOT EXISTS level_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  updated_at TEXT NOT NULL,            -- ISO date/timestamp
  current_hsk TEXT NOT NULL,           -- 'HSK1' | 'HSK2' | 'HSK3' | 'HSK4' | 'HSK5' | 'HSK6'
  overall_progress INTEGER NOT NULL,   -- 0..100 from HSK1 baseline to HSK6 mastery
  reading_score INTEGER NOT NULL,      -- 0..100
  listening_score INTEGER NOT NULL,    -- 0..100
  grammar_score INTEGER NOT NULL,      -- 0..100
  vocabulary_score INTEGER NOT NULL,   -- 0..100
  writing_score INTEGER NOT NULL,      -- 0..100
  tutor_note TEXT NOT NULL
);
```

Seed `level_progress` with an initial HSK1 baseline row (if the table is empty):
- `current_hsk`: `'HSK1'`
- `overall_progress`: `10`
- Sub-skills initialized around `10–15` with a welcoming initial `tutor_note` explaining that the baseline will be calibrated as tasks are completed.

---

## 3. REST API Contract

- `GET /api/state`
  - Returns `{ currentTask, currentSubmission, latestProgress, calendarMarks }`
  - `currentTask`: the single uncompleted task if one exists; otherwise the most recently completed task (with `isAllCaughtUp: true`).
  - `calendarMarks`: array of `{ date: "YYYY-MM-DD", taskId, taskTitle, scorePercent }` for all completed submissions.
- `GET /api/tasks/:id`
  - Returns `{ task, submission, items }` so the user can inspect any completed task clicked from the calendar (read-only).
  - Security/hygiene: when a task is **unsubmitted**, strip all answer keys (`correctOptionId`, `acceptedAnswers`, `correctOrder`, `acceptedSentences`, `modelAnswer`, `explanation`) from the response so they are only revealed upon submission; pass the audio script for Web Speech synthesis — the UI reveals it on demand (with pinyin and per-sentence replay), while the English translation is only shown after submission.
- `POST /api/tasks/:id/submit`
  - Body: `{ answers: Record<string, unknown>, durationSeconds: number, localDate: "YYYY-MM-DD" }`
  - Checks if `submissions` already has `task_id`; if so, returns `409 Conflict`.
  - Grades every question server-side, writes `submissions` + `submission_items` inside a transaction, and returns the full graded review payload (`task` with answer keys & explanations + `submission` + `items` + updated `calendarMarks`).

---

## 4. Initial Seed Task (`data/tasks/task-001.json`)

Create **only one task** (`task-001.json`), carefully written in natural, accurate Traditional Chinese at **HSK1** level (with a couple of HSK2 stretch items softened by hints; ~10 minutes total, 11–12 objective questions + 1 short writing prompt). Include the English hint fields (`promptEn`, `options[].en`, `sentenceEn`, `hintEn`, `media.transcriptEn`) so the 提示 Hint panel works:
- **Theme**: Everyday life & recent past experiences (e.g., 《意外的週末早晨》)
- **Section 1 — Warm-up (2 items, ~2 min)**: Quick HSK1/HSK2 vocabulary & basic pattern check (是/有/在 sentences or measure words; `multiple_choice`, `fill_blank`).
- **Section 2 — Listening (3 items, ~2.5 min)**: ~85-character natural Mandarin monologue/story playable via Web Speech API (`zh-TW`), with 2 `multiple_choice` comprehension questions + 1 short `fill_blank` dictation detail (`answerMode: "pinyin"`).
- **Section 3 — Reading (3 items, ~2 min)**: ~120-character engaging Traditional Chinese micro-text with 4 helpful glossary terms (term + pinyin + English meaning) + 3 `multiple_choice` comprehension/inference questions.
- **Section 4 — Grammar Drill (3–4 items, ~2 min)**: Focused practice on **了 vs 過** aspect markers (`fill_blank` with strict character checking + 1 `sentence_order`).
- **Section 5 — Short Writing (1 item, ~1.5 min)**: 2–4 sentence prompt about a small unexpected moment from the past week, including a polished `modelAnswer` in Traditional characters and 3 `selfCheckCriteria`.

---

## Learner customization (2026-12)

The app was adapted for the actual learner (Eugen, studying via Russian, currently on *Elementary Spoken Chinese* Lesson 7 — see `.agents/skills/chinese-daily-tutor/references/learner-profile.md`):

1. **Russian UI & hints** — all interface strings and hint translations are Russian-first (`promptRu`, `options[].ru`, `sentenceRu`, `hintRu`, `transcriptRu`); English fields remain as optional fallbacks.
2. **"Слова дня" vocabulary cards** — top-level `vocabulary: [{zh, pinyin, ru}]` in the task JSON renders flip cards with audio at the top of the task page (known/again marks persist in localStorage).
3. **Learn-first `keyPhrases`** — `sections[].keyPhrases: [{zh, ru}]` renders a "Сначала послушайте" block with per-phrase TTS before the questions; in writing sections these act as sentence frames.
4. **On-demand transcript with pinyin** — the listening transcript is always available via a collapsible panel (Chinese + auto pinyin per sentence, click a sentence to replay it slowly); the translation is revealed only after submission.
5. **Repeat-aloud practice** — the listening section includes "Повторите вслух": the first transcript sentences can be replayed and repeated into the microphone (Web Speech Recognition, zh-TW), with a character-match score.
6. **拼音 ruby toggle** — a header switch shows pinyin above Chinese characters across prompts, options, sentences and the reading passage (pinyin-pro with polyphone overrides: 還→hái, 睡覺→shuì jiào).
7. **Writing is optional** — the writing section stays last and is labeled "по желанию"; blank submission is acceptable.
8. **Dictionary page （生詞）** — a separate "Словарь" tab with every learned word (pinyin, Russian gloss, example sentence with audio + auto pinyin). Words come from `data/vocabulary.json` (lesson seed) and from each task's `vocabulary` array (auto-imported on `db:sync`, examples backfilled without overwriting). The learner can add custom words via `POST /api/vocabulary` (duplicate → `409`) and delete only their own (`DELETE /api/vocabulary/:id`). Table: `vocab_words`.
9. **Games tab （遊戲）** — five character-training games in `src/games/`: «Одно лицо?» (lookalike discrimination, `data/confusables.json`), «Конструктор» (component assembly/decomposition, `data/components.json`), «Прописи» (hanzi-writer stroke animation + draw quiz, offline data in `public/hanzi-data/` for all vocabulary characters), «Пары» (memory pairs from the dictionary), «Угадай слово» (guess-the-word from simple Chinese hints, `data/riddles.json`). Finished sessions post to `POST /api/games/result`; accuracy ≥ 70% raises `vocabulary_score` by 1 (new `level_progress` row with an auto note).
10. **Internationalization (EN default + RU)** — `src/i18n.tsx` (LangProvider, `useT`, `pick`) + `src/strings.ts` (all UI chrome strings EN/RU); language toggle in the header persisted in localStorage (`app-lang`, default `en`). Content fields are language-aware with fallback: task JSON uses `subtitleEn`, `titleEn`/`instructionsEn` per section, `promptEn`/`options[].en`/`sentenceEn`/`hintEn`/`explanationEn`, `transcriptEn`, glossary `meaning` (EN) + `meaningRu`, `vocabulary[].en`, `keyPhrases[].en`; game data files carry `en`/`hintEn`/`partMeaningsEn`/`storyEn`/`hintsEn` alongside the Russian fields; `vocab_words` has `en` + `example_en` columns (auto-migrated), and the add-word form stores the translation in the current UI language with an optional second language.
11a. **Canvas 畫板 (tldraw)** — a fifth tab with an infinite whiteboard (`tldraw` SDK): native text/sticky/drawing tools plus a custom `cd-audio` shape (`src/canvas/AudioShape.tsx`) that embeds a full warm-styled player (play/pause, drag-to-seek progress bar, 0.75x/1.0x speed). Audio files upload through the shared notes pipeline; the whole canvas document persists via `GET/PUT /api/canvas` (SQLite `canvas_doc` table) or localStorage in demo mode. Interactive areas use `stopPropagation` so the player controls don't trigger canvas drags — drag the card by its header strip instead. **Licensing:** tldraw requires a production license key on public origins (localhost counts as development); therefore the Canvas tab is hidden in the demo build (`DEMO` flag in `Header.tsx`).
11. **Notes 筆記 (BlockNote)** — a fourth tab with a block editor (`@blocknote/core` + `@blocknote/mantine`): rich text, custom audio blocks (uploaded files served from `data/uploads/audio/` via `POST/GET /api/notes/audio`, IndexedDB blobs in demo mode) and TTS blocks (text spoken via Web Speech, no storage). Notes persist in the `notes` table (or localStorage in demo). **Share-by-link**: the note JSON is deflate-compressed into the URL hash (`#share=…`) and opens as a minimal read-only page (SharePage) — no server storage; the share modal reports the link length against the Telegram 4 096-char message limit and offers "Copy for Telegram" formatting.

---

## 5. Verification Checklist Before Finishing

1. Run `npm install` and verify clean installation without errors.
2. Run `npm run db:sync` and verify `data/chinese.db` contains exactly 1 task (`task-001`) and 1 initial `level_progress` row.
3. Run `npm run build` (TypeScript + Vite production build) and fix any type or lint issues.
4. Start the app locally and verify end-to-end:
   - Single-page 10-minute task renders cleanly in white/light-beige with brownish accents.
   - Listening audio player plays/pauses/changes speed; the transcript opens on demand with pinyin and per-sentence replay (voice `zh-TW` preferred).
   - Pinyin tone-mark helper inserts accented vowels smoothly into pinyin inputs; character inputs work with the learner's IME.
   - Submitting answers immediately locks the task, displays inline validation/errors/explanations, reveals the listening transcript and writing model answer, records the completion mark on the calendar, and rejects any duplicate submission (`409`).
   - Run `npm run tutor:status` and confirm it outputs a clean summary of database state.

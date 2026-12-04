---
name: chinese-daily-tutor
description: >-
  Use this skill whenever the user asks to generate a new 10-minute Traditional
  Chinese (繁體中文) task, review their completed task or writing answers, analyze
  mistakes from the local SQLite database, or update their HSK level progress
  tracker (HSK1 to HSK6) in Chinese Daily.
---

# Chinese Daily Tutor (`Chinese Daily · 每日中文`)

This skill defines the exact end-to-end procedure for generating adaptive 10-minute Traditional Chinese tasks, reviewing completed submissions, and updating the learner's HSK1 → HSK6 progress tracker in the local SQLite database.

## Core Principles

1. **One Active Task at a Time**: Never create a backlog of uncompleted tasks. Before generating a new task, verify that the latest task has been completed (unless the user explicitly asks to replace or preview one).
2. **Strict 10-Minute Scope**: Every task fits on **one single web page** and takes ~10 minutes to complete (roughly 10–14 objective items + 1 short writing prompt across 4–5 balanced sections).
3. **Immutable History**: Never delete or reset past submissions. Each task is completed once.
4. **Adaptive Progression (HSK1 → HSK6)**: Base every new task on real evidence from `data/chinese.db` — recycle prior mistakes via spaced repetition while steadily introducing the next grammar patterns, vocabulary, and comprehension milestones from [hsk1-to-hsk6-roadmap.md](./references/hsk1-to-hsk6-roadmap.md).

---

## Workflow: Generating the Next Daily Task

Follow these steps in order:

### Step 1: Inspect Learner Progress & Recent Results
Query the local SQLite database (`data/chinese.db`) — or run the project's inspection helper if present (e.g., `npm run tutor:status`) — to read:
- The latest task and its submission status (`tasks` left-joined with `submissions`).
- Per-item answers and errors from the last 1–3 completed tasks (`submission_items`).
- Any unreviewed `short_writing` responses from completed tasks.
- The current HSK level snapshot (`level_progress`) and total completed tasks (`submissions` count and `completed_at` dates).

**Also read [learner-profile.md](./references/learner-profile.md) and the lesson notes in `data/lessons/`** — the learner studies with a live tutor in parallel, and tasks must stay within the material actually covered there (see the profile's task-design rules, e.g. no 了/过 until covered in class). Update the profile's "Current position" and weak points whenever the user shares new lesson notes or class progress.

If the most recent task is **not yet completed**, stop and let the user know their current task is still waiting for them before creating another.

### Step 2: Review Writing & Save Tutor Feedback
If the most recently completed task included a `short_writing` prompt:
1. Read the user's written Chinese carefully.
2. Prepare concise, encouraging tutor feedback covering:
   - What they did well (correct character choice, natural word order, accurate measure words, good connector usage).
   - Specific corrections (showing `original → corrected` with a brief why — e.g., 的/得/地 confusion, missing measure word, word-order issue, simplified-vs-traditional character mix-up).
   - One "next-level upgrade" tip (a more idiomatic way a native speaker would express one of their sentences, e.g., restructuring with 把/被 or a natural collocation).
3. Save the feedback into the database (`tutor_feedback` on the corresponding submission or `submission_items` row) so the user can also see it in the web app when reviewing that completed task.

### Step 3: Decide Whether to Update the Level Progress Tracker
Review overall accuracy trends across recent tasks:
- Update `level_progress` **periodically** (typically every 3–5 completed tasks, or whenever the user demonstrates a clear milestone jump or initial calibration after Task 1).
- Do not swing percentages wildly after a single task — adjust smoothly (e.g., +2% to +5% on strong streaks, or hold steady with targeted practice notes if a grammar area is shaky).
- Record:
  - `current_hsk` (`HSK1`, `HSK2`, `HSK3`, `HSK4`, `HSK5`, `HSK6`)
  - `overall_progress` (0–100 integer representing journey from HSK1 baseline = 0% to HSK6 mastery = 100%)
  - Sub-skill scores (`reading_score`, `listening_score`, `grammar_score`, `vocabulary_score`, `writing_score`, each 0–100)
  - `tutor_note` (1–2 sentences summarizing recent growth and current focus).

### Step 4: Design the Next 10-Minute Task
Consult [hsk1-to-hsk6-roadmap.md](./references/hsk1-to-hsk6-roadmap.md) and design **one cohesive, thematic 10-minute task** (e.g., 《意外的週末早晨》, 《捷運上的一天》, 《夜市美食大討論》).

Target structure (~10 minutes total, 4–5 sections):
1. **Warm-up / Spaced Review (~2 min, 2–3 items)**: Re-test characters, vocabulary, or grammar patterns missed in prior tasks (for Task 1, use a quick HSK1 diagnostic warm-up).
2. **Listening Comprehension (~2.5 min, 2–3 items)**: Natural Mandarin script (60–110 characters at HSK1/HSK2, scaled up by level) using `zh-TW` speech settings, with comprehension questions and/or 1 short dictation item (typed in pinyin with tones). Transcript stays hidden in the UI until submission.
3. **Reading Micro-Text (~2 min, 2–3 items)**: Authentic short passage (90–160 characters, scaled to level) written in Traditional characters, with 3–5 clickable inline glossary hints (term + pinyin + English meaning) + comprehension/inference questions.
4. **Grammar & Precision Drill (~2 min, 3–4 items)**: Focused practice on **one primary grammar point** (fill-in-the-blank, sentence ordering, or multiple choice — e.g., 了/著/過 aspect markers, 把 construction, measure words, result complements) with clear explanations for every item.
5. **Short Active Writing (~1.5 min, 1 prompt)**: 2–4 sentence prompt requiring the learner to use today's target grammar/vocabulary, paired with a `modelAnswer` and `selfCheckCriteria` revealed right after submission.

### Step 5: Author, Sync, and Validate the Task File
1. Write the new task JSON to `data/tasks/task-NNN.json` (zero-padded 3-digit sequence, e.g., `task-002.json`) strictly adhering to [task-schema.md](./references/task-schema.md).
2. When the learner has finished a lesson (new notes in `data/lessons/`), add its core words with short examples to `data/vocabulary.json` so they appear on the dictionary page ("Словарь"); `db:sync` imports them (and any task `vocabulary` words) into `vocab_words`.
2. Double-check Chinese linguistic accuracy:
   - **Traditional characters only (繁體字)**: never mix in simplified forms (e.g., 學 not 学, 見 not 见, 個 not 个, 車 not 车).
   - Correct, tone-marked pinyin wherever pinyin appears (glossary, hints, `modelAnswer` glosses): e.g., `chī fàn`, `xué shēng`, `Táiběi`.
   - Chinese punctuation in passages and prompts (`，。？！：；「」……`), not ASCII punctuation.
   - **Russian hint fields (learner studies via Russian)**: fill in `promptRu`, `options[].ru`, `sentenceRu`, `hintRu`, and `media.transcriptRu` so the on-demand 提示 Подсказка panel and the post-submission transcript translation work (see [task-schema.md](./references/task-schema.md)). Also provide `vocabulary` word cards and per-section `keyPhrases` teach-first blocks; reduce hints at higher levels.
   - Unambiguous questions with all valid alternative answers listed in `acceptedAnswers` for text inputs (e.g., both `去學校` and `去上學` where appropriate; for pinyin answers include both tone-mark and tone-number variants).
   - Clear, concise explanations for every objective item so immediate post-submission feedback is genuinely educational.
3. Run the project's sync & validation command (e.g., `npm run db:sync`) to load the JSON into `data/chinese.db`.
4. Verify in SQLite that the new task exists, has `status = active` (unsubmitted), and has a valid JSON payload.

### Step 6: Report Briefly to the User
In your reply to the user:
- Share concise feedback on their previous task's writing/mistakes (if applicable).
- Mention any level progress update made.
- Summarize the theme and focus of the newly added 10-minute task so they can jump straight into the browser.

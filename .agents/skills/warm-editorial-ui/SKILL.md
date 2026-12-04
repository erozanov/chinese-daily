---
name: warm-editorial-ui
description: >-
  Use this skill when building, styling, or refining UI components and layouts
  for Chinese Daily (每日中文 · 繁體). Enforces the calm white/light-beige palette,
  brownish accent tokens, editorial typography with proper CJK font stacks,
  single-page 10-minute task ergonomics, and clear post-submission validation
  states.
---

# Warm Editorial UI Design System (`Chinese Daily · 每日中文`)

This skill defines the visual language and interaction patterns for *Chinese Daily*: a calm, tactile, distraction-free study notebook in white, light beige, and warm brown tones for learning Traditional Chinese (繁體中文).

## 1. Color Palette (CSS Custom Properties)

Use these exact semantic tokens (define in `src/index.css` / Tailwind theme) and avoid introducing off-palette saturated blues, purples, or neon feedback colors:

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas Background | `--bg-canvas` | `#FAF7F2` | Main app background (warm alabaster / cream paper) |
| Surface / Card | `--bg-surface` | `#FFFFFF` | Primary task section cards, calendar card, progress card |
| Subtle Surface | `--bg-subtle` | `#F3ECE2` | Audio player bar, pill tags, hovered rows, subtle callouts |
| Border Subtle | `--border-subtle` | `#E8DFD3` | Card dividers, input borders |
| Border Strong | `--border-strong` | `#D4C5B3` | Focused card outlines, secondary button borders |
| Text Primary | `--text-primary` | `#2B211B` | Headings, question prompts, reading passages (espresso ink) |
| Text Secondary | `--text-secondary` | `#6B5B50` | Subtitles, instructions, metadata (warm umber) |
| Text Muted | `--text-muted` | `#9A897D` | Timestamps, placeholders, empty calendar dates |
| Accent Primary | `--accent-primary` | `#8B5A3C` | Primary buttons, active borders, completion calendar marks (saddle brown) |
| Accent Hover | `--accent-hover` | `#6F452C` | Hover/pressed state for primary actions (deep roast) |
| Accent Soft | `--accent-soft` | `#F4EAE0` | Selected answer highlight, active pill background |
| Accent Warm | `--accent-warm` | `#C49A6C` | Progress bar gradient/fill, milestone dots (caramel) |

### Validation & Feedback Colors (Muted, Paper-Harmonious)
- **Correct**: Text `#2F5D40`, Background `#EDF5F0`, Border `#B8D4C2` (sage olive)
- **Incorrect / Error**: Text `#9B3B2E`, Background `#FBF0EE`, Border `#E3B8B2` (warm terracotta rust)
- **Accent Warning / Pending Review**: Text `#8C5E1A`, Background `#FBF5E8`, Border `#E5CE9E` (warm ochre/amber)

---

## 2. Typography & Spacing

- **Display / Editorial Serif**: `'Newsreader', 'Lora', 'Noto Serif TC', 'Songti TC', Georgia, serif` — use for app title, task title, section headers, and Chinese reading passages so reading feels like a refined print journal. The CJK fallbacks (`Noto Serif TC` / `Songti TC`) must render Traditional characters elegantly; Latin text still uses Newsreader/Lora.
- **UI Sans**: `'Plus Jakarta Sans', 'Inter', 'Noto Sans TC', system-ui, sans-serif` — use for navigation, buttons, form controls, options, validation banners, and any Chinese text inside UI controls.
- **Pinyin / Glosses**: `'Plus Jakarta Sans', 'Inter', system-ui, sans-serif` at `0.8125em`, in `--text-muted` — tone marks must render cleanly above vowels (verify `ǎ`, `ǖ` are not clipped).
- **Reading Comfort**:
  - Chinese reading passages: `1.0625rem`–`1.125rem` (`17px–18px`), line-height `1.8`–`2.0`, `letter-spacing: 0.02em`, max measure `38ch` (characters, not Latin words).
  - Latin/UI text: line-height `1.6`–`1.75`, max measure `65ch`.
  - Generous card padding (`24px–32px`), airy vertical rhythm (`24px` between section cards), soft radii (`12px–16px` cards, `8px–10px` inputs/buttons), feather-light warm shadows (`0 1px 3px rgba(43, 33, 27, 0.05)`).

---

## 3. Core Layout Structure

### Balanced Two-Column Desktop Layout (`max-w-6xl mx-auto`)
- **Minimal Header**: Clean top bar with the *Chinese Daily* wordmark (optionally paired with 每日中文), current HSK badge (e.g., `HSK1 → HSK6`), and a subtle indicator if viewing the active task vs. a past completed task from the calendar.
- **Primary Column (~68% width)**:
  - The **entire 10-minute task on one smooth scrollable page**.
  - Top task header card: Task number & title, target HSK tag, estimated `~10 min`, focus topic pills, and answered progress indicator (e.g., `7 / 12 answered`).
  - Stacked section cards (`1. Warm-up`, `2. Listening`, `3. Reading`, `4. Grammar`, `5. Short Writing`), each clearly labeled with section icon and estimated minutes. Section labels may be bilingual (`聽力 Listening`) at lower levels.
  - Sticky subtle bottom bar (or clean footer card) showing answered count + a single **"Submit All Answers"** primary button.
- **Sticky Right Sidebar (~32% width, collapses gracefully below/above on narrow screens)**:
  1. **HSK Level Progress Card (`HSK1 → HSK6`)**:
     - Prominent current band (`HSK1`, `HSK2`, etc.), smooth brownish progress bar with milestone markers (`HSK1`, `HSK2`, `HSK3`, `HSK4`, `HSK5`, `HSK6`).
     - Compact horizontal mini-bars for the 5 sub-skills (Reading, Listening, Grammar, Vocabulary, Writing).
     - Latest concise tutor note + "Updated" date.
  2. **Completion Calendar Card**:
     - Clean monthly calendar grid (`< Month Year >`).
     - Days with completed tasks display a warm brown dot/filled pill (`--accent-primary` / `--accent-soft`).
     - Clicking a marked day opens that completed task in **read-only review mode** (with a one-click "Back to Current Task" link when viewing history).

---

## 4. Interaction & Ergonomics Rules

1. **Pinyin Tone-Mark Helper Bar**: Provide a subtle, unobtrusive floating or inline toolbar (`ā á ǎ à ē é ě è ī í ǐ ì ō ó ǒ ò ū ú ǔ ù ǖ ǘ ǚ ǜ ü`) that appears whenever a text input with `answerMode: "pinyin"` (dictation items) is focused, inserting characters at the cursor position without stealing focus clumsily. Inputs expecting Chinese characters (`answerMode: "characters"`, `short_writing`) rely on the learner's own IME — no helper bar there; show a small hint instead ("Type Chinese with your input method").
2. **Listening Audio Player**:
   - Clean custom player bar (no raw ugly default controls) powered by Web Speech API (`speechSynthesis`) with:
     - Play / Pause / Replay button
     - Speed toggle (`0.75x Slow` / `1.0x Normal`)
     - Subtle animated playing state & graceful notice if no Mandarin (Taiwan, `zh-TW`) browser voice is detected (fall back to `zh-HK` / `zh-CN` voices and tell the user gently)
     - **On-demand transcript** (available before and after submission) via a collapsible `"Show Transcript 顯示文本"` block: per-sentence Chinese + pinyin, each sentence clickable to replay it slowly for repeated listening; the English translation appears only after submission.
3. **One-Shot Submission UX (No Reset)**:
   - Never render a "Reset", "Retake", or "Clear Submission" button.
   - Before submitting, show a clean confirmation modal: *"Submit your answers? Each task can be completed once, and you'll immediately see your results and explanations."* (Warn gently if any questions are blank so accidental clicks don't ruin a test.)
4. **Immediate Post-Submission Validation View**:
   - Smoothly scroll to a refined **Results Summary Card** at the top (Score %, `X / Y correct`, breakdown by skill, time spent).
   - Lock all inputs permanently into calm read-only styling.
   - Annotate every question inline:
     - **Correct**: Subtle sage olive left border/badge + brief explanation.
     - **Incorrect**: Subtle warm rust left border/badge + user's answer struck/flagged + clear **"Correct answer:"** callout (for character answers, show the exact Traditional form) + explanation.
     - **Tone Error**: Warm ochre badge (`Check tones`) showing the exact expected tone-marked pinyin + explanation.
     - **Short Writing**: Displays user's submitted text, immediately reveals the **Model Answer** and **Self-Check Checklist**, and displays the saved **Tutor Feedback** card once the agent has reviewed it.
5. **All-Caught-Up Empty State**:
   - When the latest task is already completed and no new active task exists yet, keep the completed task reviewable and show a calm warm banner at the top: *"You've completed your current 10-minute task. Ask your tutor to review your results and generate your next session."*

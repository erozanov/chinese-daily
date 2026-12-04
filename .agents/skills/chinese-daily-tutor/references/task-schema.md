# Canonical Task JSON Schema (`Chinese Daily · 每日中文`)

Every daily 10-minute task is stored as a JSON file in `data/tasks/task-NNN.json` and synced into the SQLite `tasks` table. Both the web application and the `chinese-daily-tutor` skill adhere to this contract.

## Top-Level Task Object

```json
{
  "id": "task-001",
  "sequence": 1,
  "title": "意外的週末早晨",
  "subtitle": "Aspect markers 了/過, listening for detail, and everyday vocabulary",
  "targetHsk": "HSK2",
  "estimatedMinutes": 10,
  "focusTopics": ["了/過 時態標記", "日常生活詞彙", "基本連接詞"],
  "createdAt": "2026-11-30",
  "sections": [ ... ]
}
```

## Section Object

Each task contains **4–5 sections** rendered sequentially on a single clean web page:

```json
{
  "id": "sec-listening",
  "type": "listening",
  "title": "聽力理解",
  "estimatedMinutes": 2.5,
  "instructions": "聽音檔（需要時可以用慢速）並回答問題。",
  "media": {
    "lang": "zh-TW",
    "rateDefault": 0.95,
    "rateSlow": 0.75,
    "transcript": "上個星期六我本來打算在家休息，結果朋友打電話來，說捷運站旁邊新開了一家夜市，我們就一直玩到半夜。",
    "speakerNotes": "日常敘述，自然台灣口音"
  },
  "readingPassage": null,
  "questions": [ ... ]
}
```

### Section `type` values
- `warmup` — Spaced repetition or quick diagnostic recall
- `listening` — Requires `media` object (transcript hidden in UI until task submission)
- `reading` — Requires `readingPassage` object with optional `glossary` terms
- `grammar` — Focused grammar/usage drill
- `writing` — Short free-response production prompt

### `readingPassage` Object (for `type: "reading"`)
Written in **Traditional characters only**. Each glossary term carries the term, tone-marked pinyin, and a concise English meaning shown in a clickable inline popover.

```json
{
  "title": "夜市裡的小驚喜",
  "paragraphs": [
    "台灣的夜市不只是吃東西的地方，也是朋友見面聊天的地方……",
    "上個週末我本來只想買一杯珍珠奶茶，結果遇到大學同學……"
  ],
  "glossary": [
    { "term": "便當", "pinyin": "biàndāng", "meaning": "boxed meal / bento" },
    { "term": "划算", "pinyin": "huàsuàn", "meaning": "worth the price, a good deal" }
  ]
}
```

## Question Types

Every question object has:
- `id` (string, unique within task, e.g., `"q1"`)
- `kind` (enum below)
- `skillTag` (`"reading" | "listening" | "grammar" | "vocabulary" | "writing"`)
- `prompt` (string, clear question/instruction)
- `promptEn` (optional string, English translation of the prompt — shown in the on-demand 提示 Hint panel; strongly encouraged at HSK1–HSK2)
- `explanation` (string, shown immediately after submission)

### Optional hint fields (on-demand 提示 Подсказка panel)
The UI offers a per-question **提示 Подсказка** toggle that reveals pinyin (auto-generated) plus translations authored in the task JSON. The learner studies via Russian, so Russian fields are primary (English fallbacks optional):
- `promptRu` / `promptEn` — translation of the prompt
- `options[].ru` / `options[].en` — translation of each multiple-choice option
- `sentenceRu` / `sentenceEn` — translation of a `fill_blank` `sentenceTemplate`
- `hintRu` / `hintEn` — gloss of the (Chinese) `hint`
- `media.transcriptRu` / `media.transcriptEn` — translation of the listening transcript, revealed together with the transcript after submission (the Chinese transcript + pinyin panel itself is available on demand at any time, with per-sentence replay)

### Learn-first blocks
- `vocabulary` (top-level, optional): array of `{ "zh", "pinyin", "ru" }` — daily word cards with audio, shown at the top of the task page ("Слова дня"). Use words from the learner's current lesson. On `db:sync` these words are also imported into the shared dictionary (`vocab_words` table, visible on the "Словарь" page); if the word already exists there (e.g. in `data/vocabulary.json`), only missing examples are backfilled.
- `sections[].keyPhrases` (optional): array of `{ "zh", "ru" }` — teach-first phrases shown before the section's questions with per-phrase audio ("Сначала послушайте"). In `writing` sections, use keyPhrases as sentence frames the learner can copy.

At HSK1–HSK2 always provide the Russian hint fields; reduce them at higher levels. Never put answer-revealing content anywhere except these on-demand hint fields and post-submission reveals.

### 1. `multiple_choice`
Single best answer from 3–4 options.
```json
{
  "id": "q1",
  "kind": "multiple_choice",
  "skillTag": "listening",
  "prompt": "說話的人上星期六原本打算做什麼？",
  "options": [
    { "id": "a", "text": "去夜市找朋友" },
    { "id": "b", "text": "在家休息" },
    { "id": "c", "text": "去捷運站接人" }
  ],
  "correctOptionId": "b",
  "explanation": "音檔裡說：「我本來打算在家休息」。「本來打算」表示原本的計畫。"
}
```

### 2. `fill_blank`
Inline text input, also used for listening dictation and grammar precision drills.
- Use `___` inside `sentenceTemplate` to mark the blank.
- `answerMode`: `"characters"` (default, learner types Traditional characters via their IME) or `"pinyin"` (learner types romanization; used mainly for dictation).
- `acceptedAnswers`: array of valid strings (trimmed whitespace; comparison is case-insensitive only for `pinyin` answers). For `pinyin` answers, list both tone-mark (`chēzhàn`) and tone-number (`che1zhan4`) variants when appropriate.
- `strictTones`: boolean (default `true`, only relevant when `answerMode: "pinyin"`). If the user's answer matches the syllables but with wrong or missing tone marks (`chezhàn` vs `chēzhàn`), the validator marks it as a **tone error** (counts as incorrect, explicitly flags the expected tone-marked form).
- Character answers are compared exactly: a simplified-form answer (车 instead of 車) counts as incorrect, and the `explanation` should point out the correct Traditional form.
```json
{
  "id": "q4",
  "kind": "fill_blank",
  "skillTag": "grammar",
  "prompt": "用「了」或「過」完成句子。",
  "sentenceTemplate": "我去年去___日本，所以這次想試試韓國。",
  "hint": "表示經驗",
  "answerMode": "characters",
  "acceptedAnswers": ["過"],
  "strictTones": true,
  "explanation": "「過」表示曾經有過的經驗；「了」表示動作完成。這裡談的是經驗，所以用「過」。"
}
```
```json
{
  "id": "q8",
  "kind": "fill_blank",
  "skillTag": "listening",
  "prompt": "聽寫：打出你聽到的地點（拼音，帶聲調）。",
  "sentenceTemplate": "音檔最後提到的地點是 ___",
  "answerMode": "pinyin",
  "acceptedAnswers": ["chēzhàn", "che1zhan4", "chē zhàn"],
  "strictTones": true,
  "explanation": "音檔最後說「車站 chēzhàn」。注意「車」是一聲、「站」是四聲。"
}
```

### 3. `sentence_order`
Click-to-assemble tiles into a grammatically correct Mandarin sentence. `tokens` are already segmented word/character units; `acceptedSentences` lists every valid concatenation (no punctuation required).
```json
{
  "id": "q6",
  "kind": "sentence_order",
  "skillTag": "grammar",
  "prompt": "把詞排成正確的句子。",
  "tokens": ["我", "明天", "打算", "跟", "朋友", "去", "夜市"],
  "correctOrder": ["我", "明天", "打算", "跟", "朋友", "去", "夜市"],
  "acceptedSentences": [
    "我明天打算跟朋友去夜市",
    "明天我打算跟朋友去夜市"
  ],
  "explanation": "時間詞「明天」可以放在主語後面或句首；介詞詞組「跟朋友」要放在動詞「去」之前。"
}
```

### 4. `short_writing`
Open-ended 2–4 sentence response. Excluded from automatic right/wrong percentage score (marked as `submitted_for_review`), immediately revealing `modelAnswer` and `selfCheckCriteria` upon submission so the user gets instant guidance while waiting for personalized tutor review on the next generation cycle. Length targets are measured in **Chinese characters** (`minChars`, `suggestedMaxChars`).
```json
{
  "id": "q10",
  "kind": "short_writing",
  "skillTag": "writing",
  "prompt": "寫 3 個句子，描述上週發生的一件意外小事。至少用一次「了」和一次「過」。",
  "minChars": 40,
  "suggestedMaxChars": 90,
  "modelAnswer": "上週三我本來打算早點回家，結果捷運突然停駛了。我以前沒遇過這種情況，只好跟朋友走路回去。雖然很累，但是一路聊天也滿好玩的。",
  "selfCheckCriteria": [
    "Did you use 了 for a completed event?",
    "Did you use 過 for a past experience?",
    "Did you write Traditional characters only (e.g., 個 not 个, 車 not 车)?"
  ],
  "explanation": "Your answer is saved for your tutor to review with personalized corrections when generating the next task."
}
```

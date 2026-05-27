---
name: Integration sync tag extraction
description: Lessons from building the URL/RSS sync and tag extraction pipeline
---

## Rules

1. **Never prepend raw HTML heading text directly into tags.** Headings are full sentences; pass them through `normalisePhrase()` (max 4 words, max 50 chars) before using them as tags.

2. **Require frequency ≥ 2 for body-text bigrams/words.** Single-occurrence terms from body text are noise; structured positions (headings, meta description) can be single-occurrence.

3. **Filter same-word bigrams** (e.g. "million million") explicitly before scoring.

4. **When re-sync fails, never overwrite existing tags.** Only update `lastSynced` and a `notes` error string. Only update `tags` when `syncResult.success && syncResult.tags.length > 0`.

**Why:** Web pages often rate-limit or return thin content on rapid successive fetches. Wiping good tags on a transient error is destructive and silent.

**How to apply:** In any route that calls `syncIntegration`, check `syncResult.success && syncResult.tags.length > 0` before updating the `tags` field.

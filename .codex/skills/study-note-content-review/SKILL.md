---
name: study-note-content-review
description: Review and edit this study_note project's educational MDR pages for factual accuracy, readability, dialogue quality, terminology, and useful diagrams.
---

# Study Note Content Review

Use this skill only for content review or revision in this study_note project.
The goal is a rigorous main text that a high-school student can follow, with a
short, natural conversation layer that helps rather than delays understanding.

## Review workflow

1. Read the entire target `.mdr` page and the relevant `tags.mdrdef` files before
   judging isolated sentences.
2. Separate claims into established facts, pedagogical choices, and claims that
   depend on a particular foundational viewpoint. Check non-obvious historical
   or mathematical claims against authoritative sources; do not present a
   teaching-order choice as a fact about mathematics.
3. Check the main prose independently of chat. If chat is hidden, headings,
   transitions, definitions, conclusions, and the summary must still make
   sense.
4. Check every `*term*` (`dfn`) placement. Define terms in main prose, not in
   chat. Explain scope and prerequisites when a definition uses other terms.
5. Check the level and density. Split paragraphs that introduce too many new
   terms at once, add a concrete example when it clarifies an abstraction, and
   avoid technically false shortcuts.
6. Check diagrams after understanding the prose. A diagram should expose a
   relationship, order, contrast, hierarchy, or spatial invariant; do not turn
   every sentence into a box.

## Conversation rules

- `.you` is a warm, reliable older sister; `.me` is energetic, curious, and
  direct about confusion or frustration. Preserve the contrast with formal
  prose.
- Keep chat concise. Use it for questions, intuition, emotional reactions, and
  changes in understanding. Delete routine acknowledgements and repeated
  explanations.
- Do not create character voice by appending「〜なの」or「〜だよ」to every
  sentence. End sentences naturally and express warmth through attentiveness
  and word choice.
- Chat may use relaxed familiar words such as「ルール」when that sounds natural.
  Do not force stiff formal vocabulary into a character's speech.
- If several short lines are one conceptual turn, use separate `.me`/`.you`
  blocks rather than hard-break `\` lines. Existing adjacent-speaker CSS keeps
  them visually grouped.

## Terminology and names

- Prefer a well-established descriptive Japanese term over a katakana loanword
  or eponym when both are genuinely standard (for example,「三平方の定理」).
- Do not invent awkward translations or replace a familiar technical term just
  to eliminate katakana;「モデル理論」is preferred when it is the natural
  established term in context.
- When a person is unavoidable, use the person's own-language spelling. Add an
  English form when it differs, and provide a Japanese pronunciation.
- For pointer devices, pronunciation may appear on hover/focus; for touch
  devices, make the ruby pronunciation visible. Keep common Japanese aliases
  searchable even when the displayed term follows the preferred naming policy.

## Diagram technology

Choose the simplest editable technology that matches the teaching need:

- semantic HTML/CSS for small definitions, comparisons, and short linear flows;
- Mermaid for larger relationship or dependency graphs;
- SVG or Canvas for custom interaction, animation, or state changes;
- GeoGebra for draggable mathematical objects, parameter changes, and geometry;
- TikZ or another math-oriented renderer for exact geometric constructions.

Do not add a heavier renderer merely for variety. Keep interactive or remote
embeds lazy-loaded where practical. If a diagram is static and text-like, keep
its labels accessible in the document structure.

## Editing and validation

Do not modify content when the user asks only for a review. When revision is
requested, preserve unrelated changes and use MDR syntax rather than literal
HTML. Review the diff and check formatting for prose-only edits. Follow the
project guide's validation requirements for changes that affect rendering,
routing, the compiler, or its integration. Report factual uncertainty instead
of silently inventing a confident statement.

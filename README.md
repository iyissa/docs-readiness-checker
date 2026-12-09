# Docs Readiness Checker

Flags documentation structure that breaks AI search and AI agents, and explains why each finding matters.

**Try it:** [docs-readiness-checker.lovable.app](https://docs-readiness-checker.lovable.app). It runs in your browser, and nothing is stored.

![The checker's report on a real API docs page: two findings, each with the line, why it matters and a fix, next to the source](docs/report-screenshot.png)

## The problem

Docs now have three readers: people skimming, retrieval systems that index pages in chunks, and agents that fetch a page and act on it. Vale and markdownlint check style and syntax. Neither checks whether a section still makes sense once it's cut loose from the page, or whether an agent can tell a terminal command from sample output.

## How to use it

1. Paste Markdown, or upload one or more `.md` or `.mdx` files.
2. Read the report. It opens with a summary count. Each finding gives the rule, the line, a level (error or suggestion), why it matters and a fix. Click a finding to jump to its line.
3. Switch off any rule that doesn't fit your docs.
4. Download the findings as JSON to use them in another tool.

## What it checks

| # | Rule | Group | What it prevents |
|---|------|-------|------------------|
| 1 | Steps are counted and kept together | Chunk safety | A chunk boundary silently dropping steps |
| 2 | Sections don't point outside themselves | Chunk safety | "As mentioned above" pointing to text the chunk doesn't have |
| 3 | Links stand alone | Chunk safety | "Click here" links that mean nothing once chunked |
| 4 | Headings say what the section answers | Chunk safety | Generic headings that give retrieval nothing to match |
| 5 | Code blocks have a language label | Agent readiness | Agents running or pasting the wrong kind of block |
| 6 | Images have useful alt text | Agent readiness | Alt text that's empty, generic or just a file name |

The chunk-safety rules come from the [Chunk-Safe Writing Checklist](https://github.com/iyissa/supportbrain/blob/main/docs/chunk-safe-writing-checklist.md) I wrote while building SupportBrain, a retrieval system for support docs. [RULES.md](RULES.md) defines each rule, including what it deliberately leaves alone.

## Design decisions

- **Precision over recall.** A checker that flags good writing gets switched off. I cut a rule ("conditions keep their outcomes") after it flagged correct sentences. I also narrowed the heading rule, because short headings like "Prerequisites" are fine.
- **Rules run on a neutral outline, not raw Markdown.** Each file is parsed into headings, paragraphs, lists, links, code blocks and images, and the rules check that. Adding reStructuredText means writing one new reader, with no changes to the rules.
- **Acceptance criteria before code.** I wrote six test pages and their expected findings before the build. One of them is a page of near-misses that must pass with no findings. The automated test suite checks every page against those expectations.
- **Private by default.** Everything runs in the browser. There are no accounts and no storage.
- **MDX-aware.** Text inside components like `<Note>` is checked. The component tags aren't.

## Field test

I ran a real page from my NBA API docs through the checker and then reviewed it by hand. The checker caught 2 of 12 issues, with no false alarms on that page. Half of the 10 it missed can be caught with patterns, and those are the v1.1 plan. The other half, such as a topic split from its example, need a model that understands the page. The full breakdown is in the [build log](BUILD-LOG.md).

## For agents

The JSON download has a `summary` (file, error and suggestion counts), the list of `rules` with their on/off state, and a `files` array. Each finding has `rule`, `line`, `level`, `message`, `why` and `fix`. An `llms.txt` for this repo is planned.

## For developers

- Each rule is one file in `src/checker/rules/`, registered in `index.ts`.
- Format readers live in `src/checker/readers/`.
- Test pages and expected findings are in [test-pages/](test-pages/).
- Run the tests with `bun run test`.

## Roadmap

- **v1.1:** a wider heading list, plus checks for empty sections, one-line code spans and platform-specific admonitions.
- **v2:** an optional AI review pass for structural issues, checking pages by URL (content hidden in tabs, `llms.txt`), and reStructuredText support.

## How it was built

I wrote the spec, the rules and the acceptance tests, and planned them with Claude. I built the app in Lovable on the free plan, which meant batching prompts and making small fixes directly in GitHub. [BUILD-LOG.md](BUILD-LOG.md) records each decision, including where I overruled the AI.

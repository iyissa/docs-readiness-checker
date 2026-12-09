# Build log

A record of how this checker was planned and built, including where AI helped and where I overruled it. Newest entries go at the bottom.

## How I use AI on this project

- **Planning:** I talked through the rules and design with Claude. The rules and their levels are mine. Claude drafted options, pushed back on weak ones and recommended the design defaults; I made the final calls.
- **Building:** the app is built in Lovable from my spec and prompts.
- **Writing:** the README and this log are mine. Where AI drafted text, I say so.

## 1 December 2026: Planning

**Starting point.** A Markdown checker based on the Chunk-Safe Writing Checklist I wrote for SupportBrain.

**Who the rules are for.** Docs now get read in three ways: by a person skimming, by AI search that splits pages into chunks, and by an agent that fetches the whole page. A rule stays only if it helps at least one of these readers without hurting the others.

**Why not just use Vale or markdownlint?** Those enforce style and syntax. This checker looks at whether a page's structure survives being read in pieces, and it explains why each finding matters.

**Rules: from 5 to 7 to 6.**
- First draft (Claude's): H1 plus summary, numbered steps, prerequisites before steps, paragraph length, vague links.
- My rewrite: 5 chunk-safety rules from my checklist plus 2 agent-readiness rules.
- After review, cut to 6:
  - Dropped "conditions keep their outcomes", because a text pattern flags good sentences like "If you're on a paid plan you can export".
  - Narrowed the headings rule to a list of generic headings, because short headings like "Prerequisites" are correct.
  - Made empty alt text a suggestion, because decorative images should have none.
  - Changed my reason for leaving out the H1 check. I'd written "markdownlint already checks it", but markdownlint also checks two of my own rules. The real reason is that many platforms put the title in front matter.

**Being honest about evidence.** SupportBrain tested section-level chunking. It didn't test each rule separately, and the agent-readiness rules are my own reasoning.

**Design decisions.** Claude recommended these, and I accepted them.
- **Input:** paste or upload Markdown files. URLs come later.
- **Output:** an on-screen report, plus a JSON download so agents can use the results.
- **Findings:** shown as a list. Clicking a finding jumps to its line.
- **Privacy:** nothing is stored and there are no accounts. Text never leaves the browser.
- **MDX:** text inside components is checked. The tags themselves are not.
- **Rules:** each one can be switched on or off.
- **Formats:** the checker reads each file into a neutral outline, and the rules check the outline, so reStructuredText can be added later without changing the rules.

**v1 is done when:** all 6 rules work, the 6 test pages give exactly the expected findings, and I've run my own NBA-API page through it.

**Test pages.** I wrote 6 test pages and their expected findings before building, including one page of near-misses that must pass without any findings.

**Building on a budget.** I'm building this on Lovable's free plan: 10 credits a day. That shapes how I work:
- Every prompt is planned before it's sent. I settle all my answers first, then send them in one message.
- After each build, I test all 6 pages and send the fixes as one batch.
- Small fixes, like a word list or a "why" line, go straight into the GitHub repo instead of costing credits.
- The build is spread over 3 days: plan and first build on 1 December, test and fix on 2 December, final fixes and the NBA-API run on 3 December.

## 1 December 2026: First build

**Credits used:** one plan round and one build round.

**Lovable's plan questions.** Lovable came back with four decisions and four smaller suggestions. I accepted most, with two changes:
- URLs typed into the text, like `http://localhost:3000`, became suggestions, not errors. Docs often need to show an address.
- Alt text ending in an image extension (`.png`, `.jpg` and so on) is always flagged.

**Result.** All 6 test pages gave exactly the expected findings on the first build: 8 errors and 7 suggestions, and nothing extra on the clean page or the near-miss page. Lovable's own test run and a separate check in the running app agreed.

**Extra checks in the running app.** These behaved as planned:
- A typed localhost URL gets a suggestion.
- `<img>` tags without alt text are caught. Alt text "Dashboard" is not flagged.
- "The first two steps are optional" isn't read as a step count. "Follow these 4 quick steps" is accepted.
- "As mentioned in [Roles](…)" is skipped because it contains a link.
- A file that isn't valid MDX is refused with the exact line and an option to read it as plain Markdown.

**One change Lovable made that wasn't in the plan.** A count of one ("one step at a time") is ignored, so it isn't flagged as a wrong count. I kept it: rule 1 only applies to lists of 3 or more steps, so a count of one is never a real step count.

**Fixed in GitHub, without credits:** two "why it matters" lines were reworded.
- Rule 2's line mentioned "this" even when the finding was "see below". It now covers every phrase the rule catches.
- Rule 1's line only explained step counts. It now covers split lists too.

The 26 automated tests still passed after both changes.

## Field test: a real docs page

*Drafted with Claude from my run and my review. Edited by me.*

**Why I ran it.** The six test pages prove the rules do what the spec says. They can't tell me whether the spec covers what actually goes wrong in real docs. So I ran a page I wrote before the checker existed: the Static Module page from my [nbaapi_docs](https://github.com/iyissa/nbaapi_docs) project. Then I reviewed the same page by hand and compared the two.

**Result: 2 of 12 issues caught, no false alarms on this page.**

The checker flagged:
1. The H1 "Introduction". Once the front matter is stripped, it's the only title the page has, and it says nothing about what the page covers.
2. A fenced code block with no language label. An agent can't tell if it's a command, a config file or a sample.

Both are real problems. I'd rather the checker miss things than flag good writing, because a checker that cries wolf gets switched off. So the 2 findings tell me the rules are precise. They don't tell me the rules have good coverage.

**The 10 it missed, grouped by why**

Fixable with a wider word list:
- `## Example` is as generic as "Overview", but it isn't on the list.

Fixable with a check on the outline or the raw text:
- `## Example` has no text of its own, only subheadings.
- Two output lines are wrapped in triple backticks on a single line. CommonMark reads that as an inline code span, not a code block, so rule 5 never sees them.
- `!!! success RESULT` is Retype admonition syntax. Other renderers and agents read it as plain text. Any line starting with `!!!` can be flagged.

Fixable with phrase matching, but risky:
- "All endpoints in **this package**" never names `nba_api`. Rule 2 only checks four fixed phrases and the pronoun a section opens with. Mid-sentence pointers could be added, but they may flag good sentences. That's why I dropped "conditions keep their outcomes".

Needs a model that understands the page:
- Each topic is split from its example. Finding a player ID is at lines 8–25, and its example is at lines 84–96. A chunk that answers "how do I get a player ID?" only gets half the answer.
- A list of methods like `.get_response()` has nothing in front of them, so a block labelled `python` won't run.
- The output looks like JSON, but it's a Python value (single quotes, `True`). An agent that parses it as JSON fails.
- `find_players_by_full_name('')` uses an empty placeholder, which matches every player.
- The page's real topic, "Static Module", only appears in the front matter.

**What I learned.** Half the misses can be caught with patterns, and half can't. The fast, precise rules should stay as the first pass. The structural problems need a second pass from a model that reads the page. That's the plan for v2.

**v1.1 plan**
1. Add "Example", "Examples" and "Usage" to the generic-heading list.
2. Add checks for empty sections, one-line triple-backtick spans and `!!!` lines. Keep each one only if `06-near-misses.md` still passes with no findings.
3. Prototype mid-sentence pointer phrases under the same test.
4. Fix the Static Module page and run it again for the before and after.

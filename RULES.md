# Docs Readiness Checker: Rules Plan

**What it checks:** structure that breaks when AI systems search or read your docs. None of the rules make a page worse for people, and most of them also help people who skim. The report groups six checks under two headings:
- **Chunk safety (4 rules):** for AI search that splits docs into chunks. These rules come from the Chunk-Safe Writing Checklist I wrote for SupportBrain. SupportBrain tested chunking at the section level, not each rule on its own.
- **Agent readiness (2 rules):** for AI agents that read the whole page. These rules are based on my own reasoning, not on testing.

**How it's built:** the checker first reads each file into a neutral outline (headings, paragraphs, lists, links, code blocks, images) and the rules check that outline, not the Markdown itself. v1 reads Markdown only. Adding another format means adding a reader for it, without changing the rules.

**Applies to all rules:** skip front matter and inline code. Skip text inside code blocks, except where rule 5 checks the block's opening line.

## v1 scope

- **Input:** paste Markdown, or upload one or more `.md` or `.mdx` files.
- **Output:** an on-screen report per file with a summary count at the top, plus a JSON download of the findings.
- **Findings:** a list showing rule, line number, level, why it matters and the fix. Clicking a finding jumps to its line.
- **Rule switches:** each rule can be turned on or off.
- **MDX:** text inside components (like `<Note>` or `<Tabs>`) is checked; the component tags are not.
- **Privacy:** everything runs in the browser. Nothing is stored and there are no accounts.
- **Done when:** all 6 rules work, the 6 test pages give exactly the expected findings, and the NBA-API page has been run through it.

## Group 1: Chunk safety

### 1. Steps are counted and kept together
- **Flags:** a numbered list of 3 or more steps with no step count just before it, a count that doesn't match the list, or a list split by a heading (a numbered list that starts at a number other than 1).
- **Level:** error if the count is wrong or the list is split; suggestion if the count is missing.
- **Why it matters:** if chunking cuts the list, the stated count shows that steps are missing.
- **Fix:** Add "There are N steps" before the list.
- **Counts as a step count:** the sentence directly before the list contains a number, as digits or a word ("4", "four"), followed by "step" or "steps". For example: "There are 4 steps", "Follow these three steps".

### 2. Sections don't point outside themselves
- **Flags:** "the above", "as mentioned", "previous section"; "see below" when nothing follows it in the same section; a section whose first sentence starts with "This", "That", "These" or "It".
- **Level:** error for the phrases; suggestion for the opening pronoun.
- **Why it matters:** the chunk may not include what "this" refers to.
- **Fix:** Name the thing directly instead of pointing to it.

### 3. Links stand alone
- **Flags:** vague link text ("click here", "here", "this", "link", "read more", "this article") and bare URLs used as link text.
- **Level:** error.
- **Why it matters:** in a chunk, the link text is all the reader gets to tell them where it goes.
- **Fix:** Use the target article's title as the link text.

### 4. Headings say what the section answers
- **Flags:** generic headings: "Overview", "Introduction", "Details", "Notes", "More information", "Other", "Misc".
- **Level:** suggestion.
- **Why it matters:** the heading is often the strongest clue a chunk has about what it covers, so a generic heading tells search very little.
- **Fix:** Rewrite as the question or task the section covers.

## Group 2: Agent readiness

markdownlint also checks for both of these (rules MD040 and MD045). This checker adds the reason each one matters for agents.

### 5. Code blocks have a language label
- **Flags:** a fenced code block with no language after the opening fence (a bare ``` with nothing after it).
- **Level:** error.
- **Why it matters:** an agent can't tell a terminal command from a config file or a code sample, so it may run or paste the wrong thing.
- **Fix:** Add the language after the opening fence (`bash`, `python`, `json`), or `text` for plain output.

### 6. Images have useful alt text
- **Flags:** images with empty alt text; images whose alt text is generic ("image", "screenshot", "diagram") or just a file name.
- **Level:** suggestion. Empty alt text is correct for decorative images, so the checker asks rather than marks it wrong.
- **Why it matters:** agents can't see images, so the alt text is all they get.
- **Fix:** If the image carries information, describe what it shows. If it shows a command or setting, also put that in the text.

## Left out on purpose
- **One H1 and a summary line:** many docs platforms set the page title in front matter, so checking for a `#` heading gives unreliable results.
- **Paragraph length:** chunk sizes vary from system to system, so any limit is arbitrary.
- **Conditions keep their outcomes:** a text pattern can't reliably tell whether an "If" sentence has its outcome. "If you're on a paid plan you can export" has no comma and no "then", but it's complete. The check would flag good writing.
- **Generic one- or two-word headings:** headings like "Prerequisites", "Installation" and "Parameters" are short but correct, especially in reference docs, so only the generic list in rule 4 is flagged.

## What's next (README section)
Agent readiness is a starting point. Some problems for agents can't be seen in a Markdown file, because they come from the website:
- Content hidden in tabs or accordions that only load with JavaScript
- Instructions that only appear inside screenshots
- No `llms.txt` or plain Markdown version of the site

**Other formats.** v1 checks Markdown only. reStructuredText (Sphinx and Read the Docs) is next, then possibly AsciiDoc. Each needs its own reader and a few format-specific details: in reST, a `.. code-block:: python` directive has a language but the `::` shortcut never does, and `:ref:` and `:doc:` links pull in the target's title, so they aren't vague. Checking the published HTML page is another option that would cover any format, at the cost of line numbers.

The README is written for three readers: non-technical users, developers and AI agents.

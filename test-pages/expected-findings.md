# Expected findings for the test pages

Write these down before building. A test page passes when the checker reports exactly these findings: nothing missing, nothing extra.

| Page | What it tests | Expected findings |
|---|---|---|
| `01-clean.md` | A well-structured page, with front matter | None |
| `02-steps.md` | Rule 1: step counts and split lists | 3 |
| `03-references.md` | Rule 2: sections pointing outside themselves | 4 |
| `04-links-headings.md` | Rules 3 and 4: link text and generic headings | 4 |
| `05-agent.md` | Rules 5 and 6: code block labels and alt text | 4 |
| `06-near-misses.md` | Things that look like problems but aren't | None |

## 01-clean.md

No findings. The front matter is skipped, the 4-step list has a matching count, the code block is labelled `bash`, the image has descriptive alt text, and the link text is the target's title.

## 02-steps.md

| Line | Rule | Level | Why |
|---|---|---|---|
| 7 | 1. Steps are counted | Suggestion | A 3-step list with no step count before it |
| 13 | 1. Steps are counted | Error | The count says 5 steps but the list has 4 |
| 27 | 1. Steps are kept together | Error | A numbered list that starts at 3, so it was split by the heading above it |

Not flagged: the 2-step lists in "Schedule an export" (before the split) and "Cancel an export", because rule 1 only applies to lists of 3 or more steps.

## 03-references.md

| Line | Rule | Level | Why |
|---|---|---|---|
| 11 | 2. Sections stand alone | Error | "As mentioned" |
| 15 | 2. Sections stand alone | Suggestion | The section's first sentence starts with "This" |
| 19 | 2. Sections stand alone | Error | "previous section" |
| 23 | 2. Sections stand alone | Error | "see below" with nothing after it in the section |

## 04-links-headings.md

| Line | Rule | Level | Why |
|---|---|---|---|
| 5 | 4. Headings say what the section answers | Suggestion | Generic heading: "Overview" |
| 7 | 3. Links stand alone | Error | Vague link text: "click here" |
| 11 | 3. Links stand alone | Error | A bare URL used as link text |
| 13 | 4. Headings say what the section answers | Suggestion | Generic heading: "Notes" |

## 05-agent.md

| Line | Rule | Level | Why |
|---|---|---|---|
| 9 | 5. Code blocks have a language label | Error | Opening fence with no language |
| 21 | 6. Images have useful alt text | Suggestion | Empty alt text |
| 27 | 6. Images have useful alt text | Suggestion | Generic alt text: "screenshot" |
| 33 | 6. Images have useful alt text | Suggestion | Alt text is just a file name |

## 06-near-misses.md

No findings. Each of these should pass:

- **No H1, title in front matter:** the H1 isn't checked.
- **"Prerequisites" and "Installation" headings:** short but not generic.
- **"Overview of sharing options":** only the exact generic headings are flagged.
- **"If you're on a paid plan you can also share…":** the conditions rule was left out on purpose.
- **"Follow these three steps":** an accepted count phrasing, written as a word, and it matches the 3-step list.
- **"Its invite list…":** starts with "Its", not "It".
- **"check the table below":** the table follows in the same section.
- **The 2-step list in "Turn off sharing":** under the 3-step minimum.
- **"sharing permissions guide" link:** descriptive. Starting a sentence with "Read" isn't "read more".
- **`click here` in inline code:** inline code is skipped.
- **"as mentioned above" inside the code block:** code blocks are skipped.

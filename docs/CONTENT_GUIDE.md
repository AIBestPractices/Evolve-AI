# Content guide: writing and updating Evolve AI

This guide is for anyone who edits the site's text: the rules, guidelines, risks, sources, checklist, the rules file and the coach's prompt.

## Who we write for

The main reader is a scientist who is not a software engineer: a PhD student, postdoc or faculty member who wants to use AI to write research code. We also write for students, programmers and engineers, other researchers, and educators.

The goal is that readers follow the practices, not only agree with them. So every piece of advice should be relevant to research, honest about the evidence, and small enough to start today.

## Voice

- **Confident, plain English, respectful.** Say what to do and why. Don't lecture.
- **Never fear-mongering.** AI is a powerful tool. The point is to use it well, not to avoid it.
- **Define jargon the first time** it appears on the page, in a short clause: "A unit test is…", "version control, a tool that saves…". Assume the reader has never heard of unit tests, version control, dependencies, CI or prompt injection.
- **Short sentences.** One idea per sentence. Lists for steps.
- **Concrete research scenarios** beat abstract warnings: "your analysis script runs without errors and returns the wrong number."
- **British or American spelling:** the site mixes both today. Keep to whichever a section already uses.

## Structure of each item

**A rule** (in `index.html`, inside `<details class="item" id="R…">`) has:
1. a title that is an instruction ("Plan before prompting.");
2. a one-line summary;
3. **Why**: the reason, with what the sources say;
4. **Do this**: two to four concrete actions;
5. **Research example (illustrative)**: a realistic scenario, labelled as illustrative;
6. **Sources**: links to the source list (`#S1` and so on).

**A risk** has **Evidence**, **Limits** (what the evidence does not show), **Newer** when there is a later update, and **Rules** that address it.

## Evidence and sources

These rules are strict, because the site's credibility depends on them.

1. **Never invent** a citation, statistic, quote, URL, package name or API detail. Not in examples either.
2. **Check every claim against the source itself**, not a summary of it. Open the source, find the wording, and record it in [SOURCES_AUDIT.md](SOURCES_AUDIT.md) with the date you checked it.
3. **Quote exactly** when you use quotation marks. Copy numbers exactly as the source states them.
4. **Say what the evidence does not show.** For example, the tool and year a study used, the sample size, or that a survey found a correlation, not a cause.
5. **Prefer the newest version** of living documents (guidelines, top-10 lists) and mention when an older result has been superseded.
6. **If you can't verify something, leave it out** and note it in the audit file, or ask.
7. **Label our own advice.** Where a rule or action goes beyond what the sources say, mark it with `<span class="tag tag-own">Our advice</span>`.
8. **Say the sources don't endorse us.** Never use a cited organization's logo, and never write as if they recommend Evolve AI.
9. **No invented testimonials, user counts or endorsements.**
10. **Mark examples as illustrative.** Research examples are scenarios we wrote, not reports of real events.

### Adding a source

1. Add it to the **Sources** list in `index.html` with the next id (`<li id="S17">`): authors, year, linked title, venue, and a "Used in" note.
2. Add a section to `docs/SOURCES_AUDIT.md` with the link, what you confirmed, the claims the site may make, and caveats. Add it to the summary table there.
3. Cite it where it is used, with `<a class="tag" href="#S17">S17</a>`.
4. Run `node --test tests/`. The tests check that every source is cited, every citation has a source, and every source and link is in the audit file.

## Page conventions

- **No inline styles or scripts.** The Content-Security-Policy blocks them. Use the classes in `style.css`; colour helpers are `c-indigo`, `c-teal`, `c-coral`, `c-sky` and `c-violet`.
- **Section colours:** rules indigo, guidelines teal, risks coral, sources sky, chat violet.
- **Long detail goes inside `<details>`,** with the summary first. Links to an id inside a `<details>` open it automatically.
- **Relative links only** (`index.html#R4`, `chat.html`), because the site is served from a subfolder.
- **No fill-in placeholders** anywhere: no bracketed slots for a name or a source, and no to-do or "to be decided" markers. Write the real text, or leave the section out. The tests check for these.
- **Everything must read without JavaScript,** except the chat.

## Keeping it current

- Re-check the sources at least every six months, and whenever a living document (the EU guidelines, the OWASP list) or a preprint is updated.
- After a review, update the **Last reviewed** date in the footer of both `index.html` and `chat.html`, and the date in `docs/SOURCES_AUDIT.md`.
- When a rule changes, follow the "Add, remove or rename a rule" steps in [CHAT_GUIDE.md](CHAT_GUIDE.md). A rule appears in the homepage, the coach's prompt, the chat page, the rules file and the tests.
- Record what you checked in [TESTING.md](../TESTING.md).

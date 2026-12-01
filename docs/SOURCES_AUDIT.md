# Sources audit

This file records how each source cited on the Evolve AI site was checked: the link, what was confirmed on the source itself, the exact claims the site may make from it, and caveats. **Checked on 2026-12-01.** Rules for editors are in [CONTENT_GUIDE.md](CONTENT_GUIDE.md).

**Endorsement:** none of these organizations or authors endorse Evolve AI. The site cites their published work; it does not speak for them, and their logos are not used.

**How claims were checked:** each source was opened at the link below (the publisher's page, the official PDF, or the arXiv record), and each claim was matched to wording in that source. Numbers are copied as the source states them. Where a primary page could not be read, the row says which copy was used instead.

**Status key:** ✅ verified on the primary source · ⚠️ verified with a caveat (see notes).

## Summary

| ID | Source | Year | Status | Used by |
|---|---|---|---|---|
| S1 | UNESCO, Recommendation on the Ethics of Artificial Intelligence | 2021 | ✅ | R2, R9 |
| S2 | UNESCO, Guidance for generative AI in education and research | 2023 | ✅ | R8 |
| S3 | European Commission (ERA Forum), Living guidelines on the responsible use of generative AI in research, fourth version | 2026 | ✅ | R2, R8, R9, R10, R11; risks |
| S4 | Bridgeford et al., Ten Simple Rules for AI-Assisted Coding in Science | 2025 | ⚠️ | R1, R3, R4, R5 |
| S5 | Wilson et al., Good enough practices in scientific computing | 2017 | ✅ | R3, R10; headline principle |
| S6 | DORA (Google Cloud), 2025 State of AI-assisted Software Development Report | 2025 | ✅ | R3; "AI is an amplifier" |
| S7 | Pearce et al., Asleep at the Keyboard? | 2022 | ✅ | Risk: insecure code |
| S8 | Perry et al., Do Users Write More Insecure Code with AI Assistants? | 2023 | ✅ | R5, R6; risks |
| S9 | Spracklen et al., We Have a Package for You! | 2025 | ✅ | R6; risk: fake packages |
| S10 | NIST AI 600-1, Generative AI Profile | 2024 | ✅ | R6; risks |
| S11 | NIST SP 800-218, SSDF Version 1.1 | 2022 | ✅ | R7; risks |
| S12 | OWASP GenAI LLM Top 10 2026 | 2026 | ⚠️ | R7, R8; risks |
| S13 | Barker et al., Introducing the FAIR Principles for research software | 2022 | ✅ | R10 |
| S14 | Shen & Tamkin, How AI Impacts Skill Formation | 2026 | ⚠️ | R11; risk: weaker learning |
| S15 | Bastani et al., Generative AI without guardrails can harm learning | 2025 | ⚠️ | R11; risk: weaker learning |
| S16 | METR, early-2025 developer study and February 2026 update | 2025, 2026 | ⚠️ | Risk: false speed |

## Changes from the brief

- **R6 (check packages and citations):** the brief maps it to S9 and S8. S8 (Perry) is about insecure code and overconfidence, not citations. The citation half of R6 is supported by S10 (confabulation) and S3 (hallucinations). The site uses **S9, S10, S3** for R6, and S8 for the overconfidence point.
- **R8 and R9:** the brief listed R2 twice and repeated "Protect private data". As agreed, R8 = Protect private data (S2, S3, S12). R9 = Keep a human in charge of decisions and claims (S1, S3). R9 is labelled as our own advice built on those sources.
- **S3 year:** the brief says 2026. Confirmed: the fourth version is dated October 2026.

## Details

### S1. UNESCO, Recommendation on the Ethics of Artificial Intelligence (2021) ✅
- Link: https://www.unesco.org/en/artificial-intelligence/recommendation-ethics. News of the adoption: https://news.un.org/en/story/2021/11/1106612
- Confirmed: UNESCO says "In November 2021, UNESCO's 193 Member States adopted the first global standard on AI ethics". UN News (25 November 2021) reports the 193 member states adopted it.
- Claims the site may make:
  - The Recommendation was adopted by UNESCO's 193 member states in November 2021.
  - Principle "Human oversight and determination": "Member States should ensure that AI systems do not displace ultimate human responsibility and accountability."
- Caveat: the UNESDOC full text (pf0000381137) returned 403 to the checker, so the site cites UNESCO's own page. The exact adoption day is not stated on the site.
- Caveat: this is addressed to member states, not individual researchers. The site uses it only for the general principle that responsibility stays with people.

### S2. UNESCO, Guidance for generative AI in education and research (2023) ✅
- Link: https://www.unesco.org/en/articles/guidance-generative-ai-education-and-research
- Confirmed: dated 7 September 2023 (page last updated 16 January 2026). Creators listed: Fengchun Miao and Wayne Holmes.
- Claim the site may make: UNESCO warns that, without regulation, "the data privacy of users" is left unprotected, and it proposes "mandating the protection of data privacy".
- Caveat: UNESDOC (pf0000386693) returned 403. The site links the UNESCO article page.

### S3. European Commission, Living guidelines on the responsible use of generative AI in research, fourth version (October 2026) ✅
- Link (PDF): https://research-and-innovation.ec.europa.eu/document/download/2b6cf7e5-36ac-41cb-aab5-0d32050143dc_en?filename=ec_rtd_ai-guidelines.pdf
- News of the earlier 2026 update: https://research-and-innovation.ec.europa.eu/news/all-research-and-innovation-news/updated-era-living-guidelines-responsible-use-generative-ai-research-2026-05-08_en
- Confirmed: the title page reads "ERA Forum Stakeholders' document, Fourth version, October 2026" and "Manuscript completed in October 2026". The document is licensed CC BY 4.0.
- Recommendations for researchers that the site may quote:
  1. "Understand that they remain ultimately responsible for scientific output." This includes "AI systems are neither authors nor co-authors nor owners" and "The use of AI agents may never be considered a delegation of control or responsibility."
  2. "Use generative AI transparently." Researchers disclose tools "used substantially". They also "assess how this may affect the reproducibility and robustness of their work" and decide whether "prompts, logs, model versions, parameters" should be kept or shared.
  3. "Pay particular attention to issues related to privacy, confidentiality and intellectual property rights when sharing sensitive or protected information with AI tools." That includes protecting "unpublished or sensitive work … by taking care not to upload it into an external AI system unless there are assurances".
  4. "Continuously learn how to use generative AI tools properly to maximise their benefits, including by undertaking training."
- Also confirmed (May 2026 news page): the update warns organisations about "'hidden prompts' - instructions for AI systems hidden from human oversight". The site uses this for the prompt injection risk.
- Caveat: the May 2026 news page calls that update "limited and technical". The site cites the October 2026 fourth version as the current text.

### S4. Bridgeford et al., Ten Simple Rules for AI-Assisted Coding in Science (2025) ⚠️
- Link: https://arxiv.org/abs/2510.22254. Listed journal version: https://doi.org/10.1371/journal.pcbi.1014428
- Confirmed (arXiv): authors Eric W. Bridgeford, Iain Campbell, Zijiao Chen, Zhicheng Lin, Harrison Ritz, Joachim Vandekerckhove and Russell A. Poldrack. Submitted 25 October 2025, revised 31 October 2025. arXiv lists the journal reference "PLOS Computational Biology, 22(7): e1014428 (published July 27, 2026)".
- The ten rule titles, from the arXiv v2 PDF:
  1. Gather Domain Knowledge Before Implementation
  2. Distinguish Problem Framing from Coding
  3. Choose Appropriate AI Interaction Models
  4. Start by Thinking Through a Potential Solution
  5. Manage Context Strategically
  6. Implement Test-Driven Development with AI
  7. Leverage AI for Test Planning and Refinement
  8. Monitor Progress and Know When to Restart
  9. Critically Review Generated Code
  10. Refine Code Incrementally with Focused Objectives
- Claims the site may make: the abstract's four themes ("problem preparation and understanding, managing context and interaction, testing and validation, and code quality assurance and iterative improvement"), the emphasis on "maintaining human agency in coding decisions", and Rule 9's advice to "Be skeptical about AI's claims of success".
- Caveat: the PLOS version was not opened. The site cites the paper as Bridgeford et al. 2025 (arXiv) and gives the PLOS DOI as the published version that arXiv lists.

### S5. Wilson et al., Good enough practices in scientific computing (2017) ✅
- Link: https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005510 (DOI 10.1371/journal.pcbi.1005510). Preprint: https://arxiv.org/abs/1609.00037
- Confirmed: Greg Wilson, Jennifer Bryan, Karen Cranston, Justin Kitzes, Lex Nederbragt and Tracy K. Teal. PLoS Comput Biol 13(6): e1005510, published 22 June 2017.
- Claims the site may make:
  - The recommendations "are aimed specifically at people who are new to research computing" (arXiv abstract).
  - Box 1 recommends "Use a version control system."
- Used for the headline principle that even simple research code benefits from basic software practices.

### S6. DORA, 2025 State of AI-assisted Software Development Report ✅
- Links: https://research.google/pubs/dora-2025-state-of-ai-assisted-software-development-report/ and https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report (23 September 2025)
- Claims the site may make:
  - "AI's primary role in software development is that of an amplifier."
  - The blog says "AI doesn't fix a team; it amplifies what's already there."
  - "90% of survey respondents report using AI at work."
  - AI adoption has a positive relationship with delivery throughput but "continue[s] to have a negative relationship with software delivery stability."
  - The survey covered "nearly 5,000 technology professionals".
- Caveat: these are survey correlations from technology professionals, not researchers. The site says so.

### S7. Pearce et al., Asleep at the Keyboard? Assessing the Security of GitHub Copilot's Code Contributions (2022) ✅
- Link: https://arxiv.org/abs/2108.09293 (IEEE Symposium on Security and Privacy 2022)
- Claim the site may make: in "89 different scenarios" Copilot produced "1,689 programs", of which "approximately 40%" were vulnerable.
- Caveat: this tested a 2021 technical preview on security-relevant scenarios. The site states the year and does not apply the number to today's tools.

### S8. Perry et al., Do Users Write More Insecure Code with AI Assistants? (2023) ✅
- Link: https://arxiv.org/abs/2211.03622 (ACM CCS '23, pages 2785–2799, DOI 10.1145/3576915.3623157)
- Claims the site may make:
  - Participants with an AI assistant "wrote significantly less secure code than those without access".
  - They were "more likely to believe they wrote secure code".
  - Participants who "trusted the AI less" and engaged more with their prompts had fewer vulnerabilities.
- Caveat: this was a user study with a 2022 model (codex-davinci-002).

### S9. Spracklen et al., We Have a Package for You! (2025) ✅
- Link: https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen (34th USENIX Security Symposium, August 2025)
- Claims the site may make:
  - Across 16 LLMs and "576,000 code samples", "the average percentage of hallucinated packages is at least 5.2% for commercial models and 21.7% for open-source models".
  - The study found "205,474 unique examples of hallucinated package names".
  - An attacker can publish a real package under a hallucinated name.

### S10. NIST AI 600-1, Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (2024) ✅
- Link: https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence (DOI 10.6028/NIST.AI.600-1). Published 26 July 2024; the PDF is dated July 2024.
- Confirmed: the PDF lists 12 risks: CBRN Information or Capabilities; Confabulation; Dangerous, Violent, or Hateful Content; Data Privacy; Environmental Impacts; Harmful Bias or Homogenization; Human-AI Configuration; Information Integrity; Information Security; Intellectual Property; Obscene, Degrading, and/or Abusive Content; Value Chain and Component Integration.
- Claims the site may make:
  - Confabulation is "The production of confidently stated but erroneous or false content".
  - Human-AI Configuration includes "automation bias, over-reliance".
- Caveat: this is voluntary guidance.

### S11. NIST SP 800-218, Secure Software Development Framework (SSDF) Version 1.1 (2022) ✅
- Link: https://csrc.nist.gov/pubs/sp/800/218/final (February 2022; authors Souppaya, Scarfone and Dodson)
- Newer: SP 800-218 Rev. 1 (SSDF Version 1.2) Initial Public Draft, 17 December 2025: https://csrc.nist.gov/pubs/sp/800/218/r1/ipd. Its comment period closed on 30 January 2026. It is still a draft, so v1.1 is cited and the draft is mentioned as the newer update.
- Claim the site may make: NIST publishes a framework of secure development practices. The site uses it as the reference for "shared software" security practices; it does not quote specific practices it has not checked.

### S12. OWASP GenAI LLM Top 10 2026 ⚠️
- Links: https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/ and the list at https://genai.owasp.org/top-10-for-llm-applications-2026/
- Confirmed list:
  1. LLM01:2026 Prompt Injection
  2. LLM02:2026 Sensitive Information Disclosure
  3. LLM03:2026 Excessive Agency
  4. LLM04:2026 Supply Chain
  5. LLM05:2026 Data and Model Poisoning
  6. LLM06:2026 Unbounded Consumption
  7. LLM07:2026 Misinformation
  8. LLM08:2026 Hidden Context Exposure
  9. LLM09:2026 Vector and Embedding Weaknesses
  10. LLM10:2026 Improper Output Handling
- Caveat: the date differs between pages. The resource page says 3 August 2026; the legacy project page says 4 August 2026. The site says "August 2026".

### S13. Barker et al., Introducing the FAIR Principles for research software (2022) ✅
- Links: https://doi.org/10.1038/s41597-022-01710-x (Nature asks for login; checked at https://opus.lib.uts.edu.au/handle/10453/170830)
- Confirmed: M. Barker, N. P. Chue Hong, D. S. Katz and others. Scientific Data 9, 622 (2022).
- Claims the site may make:
  - "Research software is a fundamental and vital part of research".
  - The FAIR4RS principles make research software Findable, Accessible, Interoperable and Reusable.

### S14. Shen & Tamkin, How AI Impacts Skill Formation (2026) ⚠️
- Links: https://arxiv.org/abs/2601.20245 and https://www.anthropic.com/research/AI-assistance-coding-skills (29 January 2026)
- Confirmed: a randomized controlled trial with 52 mostly junior software engineers learning a new Python library (Trio).
- Claims the site may make:
  - The AI group scored lower on a follow-up quiz.
  - The time saving "was not statistically significant".
  - Participants who asked conceptual questions or asked for explanations kept more of what they learned than those who delegated the code to AI.
- Caveat: the quiz numbers differ between the post's text (50% vs 67%), its intro ("17% lower") and a figure caption (about 50% vs 65%). arXiv v3 (23 November 2026) notes "Corrected numerical issues". **The site states the direction of the finding without a percentage.** It also notes the small sample and that the quiz measured short-term comprehension.
- Caveat: the authors work at Anthropic, which makes the AI models this site's chatbot uses. The site says so where it cites this study.

### S15. Bastani et al., Generative AI without guardrails can harm learning: Evidence from high school mathematics (2025) ⚠️
- Link: https://doi.org/10.1073/pnas.2422633122 (PNAS 122(26): e2422633122, 2025)
- Checked via: https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html (abstract) and https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education/. PNAS and SSRN returned 403 to the checker.
- Claims the site may make:
  - A field experiment with "nearly a thousand high school math students".
  - Practice grades rose 48% with a plain ChatGPT-style tutor (GPT Base) and 127% with a tutor with learning safeguards (GPT Tutor).
  - When access was removed, the GPT Base group did 17% worse on the exam than the control group.
  - "These negative learning effects are largely mitigated by the safeguards in GPT Tutor."
- Caveat: the setting was high school mathematics. The site uses it as evidence about learning, not about research code.

### S16. METR, Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity (2025) and February 2026 update ⚠️
- Links: https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ (10 July 2025) and https://metr.substack.com/p/2026-02-24-uplift-update (24 February 2026)
- 2025 claims the site may make:
  - 16 experienced developers, 246 real issues.
  - With AI allowed they took 19% longer.
  - They expected a 24% speedup and afterwards "still believed AI had sped them up by 20%".
- 2026 claims the site may make:
  - METR itself marks the 2025 results "out of date".
  - A larger follow-up (57 developers, 800+ tasks) is called "an unreliable signal" because of selection effects.
  - METR thinks developers are likely faster with current tools, but the data is "only very weak evidence" of how much.
- How the site uses it: the lesson is that **felt speed and measured speed can differ**, so measure. The site does not claim AI makes people slower.

## Re-checking

Re-check every source when the "last reviewed" date in the site footer changes, and at least every six months. Living documents (S3, S12) and preprints (S4, S14) change most often.

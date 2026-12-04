# Spike: remaining CCDV-F question-quality fixes

Status: open · Written 2026-12-04 · Bank: `scripts/sources/ccdvf_practice_questions.json`
(548 questions, 95 study sections)

## Where things stand

The full accuracy and relevance audit (2026-12-04) re-answered all 538 questions
then in the bank blind against current Anthropic docs. Every answer matched its
key. 15 questions were reworded to current behaviour, with no rekeys and no
disputes. Since then, 10 questions were added for thin topics and the Eval,
Testing, and Debugging domain was strengthened.

| Rating   | Count |
| -------- | ----- |
| 🟢 green | 398   |
| 🟠 amber | 150   |
| 🔴 red   | 0     |

**What amber means here.** Almost every amber is a correct question that the
blind reviewer answered with high confidence, but on reasoning rather than a
cited Anthropic source. The Eval domain pass showed what that hides:

- 10 of its 16 ambers turned out to test facts Anthropic states directly. Once
  their explanations cited those facts, a blind re-review confirmed them and
  they went green.
- The other 6 test engineering judgement that no page states. Those are valid
  ambers.

## Issues that can still be fixed

### 1. Strengthen the remaining high-confidence ambers (143 questions)

These are amber only because no source was cited. Expect roughly half to be
backed by a doc or Anthropic engineering post. The rest will stay as valid
judgement ambers.

| Domain                           | Ambers                 |
| -------------------------------- | ---------------------- |
| Applications and Integration     | 45                     |
| Prompt and Context Engineering   | 24                     |
| Security and Safety              | 24                     |
| Tools and MCPs                   | 18                     |
| Model Selection and Optimization | 17                     |
| Agents and Workflows             | 15                     |
| Eval, Testing, and Debugging     | 6 (done: valid ambers) |
| Claude Code                      | 1                      |

**Method** (the same as the Eval pass):

1. Per domain, have research agents check which tested facts Anthropic states.
   Likely sources:
   - platform.claude.com docs: errors, rate limits, prompting best practices,
     reduce hallucinations, mitigate jailbreaks, structured outputs, tool use,
     batch, caching.
   - code.claude.com docs.
   - The anthropic.com engineering posts: building effective agents, writing
     tools for agents, context engineering, demystifying evals, and the
     multi-agent research system.
2. For each question with support, rewrite the explanation to cite the fact.
   Where a question tests a judgement point next to a documented one, consider
   re-anchoring it to the documented fact, as was done for #500 and #502.
3. Re-review the changed questions blind with
   `npm run questions -- prepare --base HEAD`. Tell reviewers to look for a
   source before settling on `reasoning`.
4. Apply, then run the derived-data steps: `keywords --write`, `parse`,
   `check-data`, `ci`.

Leave judgement-only questions amber. Don't hand-edit `confidence`.

### 2. Re-review the medium-confidence ambers (7 questions)

These are #38, #293, #319, #325, #354, #418 and #466.

- **#293, #319 and #418** were reworded during the audit. They are rated medium
  because they went through adjudication, not because they are weak. A fresh
  blind review of the current wording could lift them.
- **#325**: the reviewer called the "one quality dial" framing interpretive.
  Reword it to the documented point that model choice, thinking and effort are
  separate controls.
- **#466**: literal instruction following on newer models. The reviewer found
  only third-party sources. The prompting guide's "trained for precise
  instruction following" can now anchor it (see #500).
- **#38 and #354** were kept on adjudication. Check whether tighter wording
  removes the doubt:
  - #38: batch results are available when all requests end or after 24 hours.
  - #354: the system prompt survives compaction.

### 3. Minor wording notes from the audit (5 questions)

None of these changes an answer. Each is a quick `fix`.

| Question | Note                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| #147     | A wrong answer still says "extended thinking", which current models reject in its manual form. Say "thinking".                       |
| #315     | Says text after tool results "trains" Claude. The docs describe Claude following a pattern in the conversation.                      |
| #351     | Says "prefix caching". Anthropic's term is prompt caching.                                                                           |
| #180     | The tool-use docs say untrusted third-party content belongs in `tool_result` blocks. Check that the user-upload framing still holds. |
| #205     | Calls computer use a built-in tool. It is an Anthropic-schema _client_ tool that runs in your app.                                   |

### 4. Rebalance to the new blueprint (domain mix)

The bank's `domain_weights` still hold the previous blueprint, so the coverage
report warns on Applications and Integration and on Claude Code. The new exam
guide (effective 7 Dec 2026) gives different weights. Those come from the
vkorost guide repo; the official PDF returned 403, so confirm them before
relying on them.

| Domain                           | Now | Share | New weight | Target (at 548) | Gap |
| -------------------------------- | --- | ----- | ---------- | --------------- | --- |
| Agents and Workflows             | 63  | 11.5% | 17%        | 93              | +30 |
| Eval, Testing, and Debugging     | 30  | 5.5%  | 10%        | 55              | +25 |
| Prompt and Context Engineering   | 63  | 11.5% | 15%        | 82              | +19 |
| Security and Safety              | 48  | 8.8%  | 8%         | 44              | −4  |
| Tools and MCPs                   | 63  | 11.5% | 10%        | 55              | −8  |
| Claude Code                      | 56  | 10.2% | 8%         | 44              | −12 |
| Model Selection and Optimization | 88  | 16.1% | 12%        | 66              | −22 |
| Applications and Integration     | 137 | 25.0% | 20%        | 110             | −27 |

**Options:**

- (a) Update `domain_weights` and add about 75 questions to the three
  under-covered domains. Don't delete good questions from over-covered ones.
- (b) Update the weights only and accept the warnings until new questions land.

Added questions go through the normal validate-questions flow.

### 5. Thin topics (19 topics at exactly 3 questions)

Every topic now has at least 3 questions, so the report no longer warns. These
topics are still the thinnest:

- **Agents:** Context/Memory Management, Custom Agent Loops, Context Drift &
  Long Conversations.
- **Prompting:** Chain-of-Thought Prompting, Few-Shot Prompting, Role
  Prompting, Structured Output Reliability.
- **Tools:** Large Tool Sets & Tool Search, Parallel Tool Use, Third-Party MCP
  Trust Boundaries, `tool_choice` Parameter.
- **Security:** General Security and Safety, Human-in-the-Loop Approval, Least
  Privilege, Logging & Audit Trails, Output Validation.
- **Eval:** Debugging Tool-Call Failures, General Eval, Testing, and Debugging,
  Model-as-Judge Evaluation.

Fold new questions here into the rebalance in §4. Most of these topics sit in
the under-covered domains.

### 6. Few Analysis-level questions

Only 45 of 548 questions (8%) are Analysis, the multi-select "Select the TWO"
format. The Eval domain has one. New questions for §4 and §5 should include
more Analysis items, keeping the length-tell rule: the keyed option may be the
longest in no more than 40% of questions.

### 7. Time-sensitive questions (22)

22 questions depend on behaviour that changed in the last year, for example:

- the message-threads beta
- prefill and `budget_tokens` returning 400 errors
- sampling parameters being rejected
- forced `tool_choice` on the newest models
- MCP tool search being on by default
- the new tokenizer

Re-check them when the docs change, and at least once before the exam date.
`timeSensitive` is set on each one in the bank.

### 8. Verification gaps

- **MCP spec.** modelcontextprotocol.io is blocked by this environment's network
  policy. Questions #389, #405, #450, #528 and #534 rest on search-result
  excerpts of the spec. Allowing that host and re-reviewing them would give a
  direct check.
- **Official exam guide PDF.** It returned 403. The weights in §4 and the skill
  list should be confirmed against it.

## Out of scope here

- **CCAO-F has 173 unrated questions**, flagged by the report. That is a
  separate bank. It needs its own validate-questions pass.
- **AWS banks** come from read-only upstream submodules.

## Suggested order

1. **§3 wording notes and §2 medium re-reviews.** Small, and each is one
   re-review batch.
2. **§1 amber strengthening, one domain at a time.** Start with Applications and
   Integration (45). It is mostly API behaviour, so the most likely to be backed
   by the docs.
3. **§4 rebalance.** First confirm the weights. Then add questions to Agents,
   Eval and Prompt, covering the §5 topics and §6 Analysis mix along the way.
4. **§8.** Re-review the MCP questions if the spec host is allowed.

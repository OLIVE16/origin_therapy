# Referral Inbox Triage Agent

## How to Run

Install dependencies:

```bash
npm install
```

Run the triage agent:

```bash
npm run triage
```

Validate the generated output:

```bash
npm run validate
```

Optional custom paths:

```bash
npm run triage -- --input data/inbox.json --output output.json --trace .trace/tool-calls.jsonl
npm run validate -- --input data/inbox.json --output output.json --trace .trace/tool-calls.jsonl
```

---

## Stack and Runtime

* TypeScript
* Node.js (LTS)
* npm
* Provided tool framework (`search_patient`, `verify_insurance`, `lookup_policy`, `find_slots`, `hold_slot`, `create_task`, `draft_message`, `escalate`)

I implemented a deterministic, rule-based triage workflow rather than an LLM-based agent. For an operational healthcare workflow, I prioritized auditability, predictable behavior, and policy adherence.

---

## Architecture

The agent processes each inbox item independently and produces a structured output.

### Workflow

1. Read inbox item
2. Classify request type
3. Assign urgency level (P0–P3)
4. Extract intake information when available
5. Call relevant operational tools
6. Generate recommended next action
7. Return structured output with audit trail

### Routing Examples

* New referrals → patient search, insurance verification, scheduling lookup
* Safeguarding concerns → policy lookup and escalation
* Clinical questions → policy lookup and clinician task creation
* Scheduling requests → scheduling policy review and follow-up task creation
* Missing paperwork → intake task creation

All tool calls are executed within the provided item context and included in the final audit trail.

---

## Failure Modes and Production Eval

### Failure Modes

**Missed safeguarding signals**

* Unusual wording may fail to trigger escalation.

**Incorrect urgency assignment**

* Requests could be under- or over-prioritized.

**Incomplete information extraction**

* Referral information may be missing or formatted differently than expected.

**Duplicate patient matching**

* Existing patients may not be identified correctly.

**External tool failures**

* Insurance verification or scheduling lookups may fail or return incomplete results.

### Production Evaluation

I would evaluate:

* Classification accuracy
* Urgency accuracy
* Safeguarding recall
* Duplicate patient match rate
* Tool success rate
* Human override frequency
* Time saved compared to manual triage

---

## What I Chose Not to Build, and Why

Given the suggested two-hour time box, I intentionally did not build:

* LLM-based extraction and classification
* Multi-agent orchestration
* Confidence scoring
* Retry and recovery logic
* Human review interfaces
* Long-term workflow state management

These features could improve performance but would add significant complexity beyond the scope of the assignment. I focused on producing a deterministic, auditable solution that processes every inbox item and uses the provided tools appropriately.

---

## What I Would Do With Another 4 Hours

### Improve Extraction

Build more robust parsing for names, contact information, insurance data, and referral details.

### Confidence Scoring

Add confidence scores to classifications and urgency decisions to identify cases requiring additional review.

### Evaluation Framework

Create a labeled test dataset and automated evaluation suite to measure classification and routing accuracy.

### Better Patient Matching

Implement fuzzy matching and duplicate referral detection.

### Safety Improvements

Add a dedicated safeguarding classifier optimized for high recall.

### Observability

Add structured metrics, logging, and monitoring for tool failures and triage outcomes.

### LLM-Assisted Review

Introduce an LLM-based review layer while retaining deterministic guardrails for safety and urgency decisions.

---

## Assumptions

* The provided synthetic inbox data is representative of expected inputs.
* Tool outputs are considered authoritative.
* Human review remains required for safeguarding concerns, clinical questions, and operational exceptions.
* Draft replies are suggestions only and are never automatically sent.

This implementation prioritizes safety, auditability, and predictable operational behavior while demonstrating tool orchestration across referral intake, scheduling, billing, clinical review, and safeguarding workflows.

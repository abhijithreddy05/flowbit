# Flowbit AI Memory Layer: Learned Memory for Invoice Automation

## Overview
A TypeScript/Node.js memory layer for intelligent invoice processing. Sits atop extracted data; learns from human corrections/vendor patterns via heuristics (no ML). Persists via SQLite (`./memory.db`). Phases: **Recall** (broad SQL LIKE for flexible keys), **Apply** (vendor/correction rules w/ conf>0.6), **Decide** (auto if conf>=0.7, else escalate w/ reasoning), **Learn** (store new at conf=0.7, +0.05/use, -0.2/reject, -0.01/30d decay).

Key: Explainable (audit trails every step), auditable (JSON logs), prevents bad learnings (weaken/reject).

## Tech Stack
- TypeScript (strict), Node.js.
- SQLite3 for persistence (cross-run).
- UUID for mem IDs.

## Memory Types Implemented
| Type | Description | Example |
|------|-------------|---------|
| Vendor | Vendor-tied patterns (e.g., Leistungsdatum=serviceDate). | Supplier GmbH: Map German dates. |
| Correction | Repeated fixes (e.g., VAT incl. recompute, PO match). | Parts AG: Gross → net/tax adjust. |
| Resolution | Track approve/reject (reinforce/weaken). | 'approved' → conf+0.1; dup sig for flags. |

## Decision Logic
- Pre-decision: Recall/apply only high-conf mem (>0.6).
- Threshold: Conf >=0.7 → auto-accept/correct; else escalate.
- Reasoning: Always explains applied mem/actions (e.g., "Reinforced VAT...").
- Evolution: Usage reinforces; decay prevents dominance; rejects weaken.

## Expected Outcomes (Demo-Proven)
- **Supplier GmbH**: INV-A-001 flags null serviceDate → learns → INV-A-002/003 auto-maps from Leistungsdatum (conf 0.7+).
- **PO Match**: INV-A-003 auto-suggests PO-A-051 (single + item overlap post-learn).
- **Parts AG**: INV-B-001 wrong tax/currency → learns → recomputes gross→net/tax (190), recovers EUR (conf 0.72).
- **Freight & Co**: INV-C-001 unknown SKU/Skonto → learns → maps "Seefracht"→FREIGHT, auto-handles Skonto (less flags, conf 0.75).
- **Duplicates**: INV-A-004/B-004 flagged (same vendor/# + 0d diff); no contradictory mem.

## Setup & Run
npm i
npm run build  # tsc
npm run demo   # Sequential runs show learning
- Restart Node post-demo: Tests persistence (memories stick).
- Single invoice: `node dist/processor.js` (uses invoices.json[0]).

## Files
- `src/memory/*`: Types, SQLite store, engine logic.
- `src/processor.ts`: Core processInvoice fn.
- `src/demo-runner.ts`: Sequential demo w/ simulated corrections.
- `src/data/invoices.json`: Sample data (expanded from appendix).

## Extensibility/Bonus
- UI Viz: Add Express `/memories` endpoint to query DB (console.table for demo).
- Wrong Mem: Reject → conf-0.2; 3 rejects → delete.
- Decay: Cron-like in learn phase.

<!-- Video Demo: [Loom Link] – Shows before/after, persistence, all outcomes. -->
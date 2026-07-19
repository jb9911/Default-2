# CFB Market-Anchored Betting Model

Market-anchored model for FBS college football: devigged closing (spread, total)
in → joint discrete score distribution out → fair prices for the derivative menu
(moneyline, team totals, 1H, alt spreads/totals, margin bands).

- **Spec:** `cfb-betting-model-prompt.md` — architecture and non-negotiable rules.
- **Execution guide:** `cfb-backtest-claude-code-guide.md` — the phased backtest plan.
- **Session rules:** `../CLAUDE.md` — distilled rules every session must follow.

## Locked split

**Train = 2014–2024. Holdout = 2025 (all games), blind.** 2025 never touches
fitting, feature scaling, hyperparameter selection, or calibration. The split
lives in `cfb/config.py`. 2013 exists in the data solely for the Phase 5 audit
shift test.

## Setup

```bash
cd cfb-model
pip install -r requirements.txt
cp .env.example .env   # then put your real CFBD key in .env (never commit it)
```

The CFBD API key is read from `CFBD_API_KEY` in `.env` (gitignored) — get one
free at https://collegefootballdata.com/key. It is never hardcoded.

## Refresh the data (one command)

```bash
./refresh.sh              # full pull from CFBD + rebuild + gate report
./refresh.sh --skip-pull  # rebuild processed tables from committed raw files
```

Raw pulls are exact API payloads under `data/raw/<endpoint>/<year>.json.gz`;
processed tables are parquet under `data/processed/` (see
`cfb/pipeline/build.py` docstring for the schema and the closing-line
consolidation rule). `reports/phase1-gate.md` holds the pipeline evidence:
row counts, line coverage by season, 2025 completeness, sample rows.

## Data rules (short version)

- FCS-opponent games are excluded entirely.
- Every feature must be knowable strictly before kickoff; season-to-date
  aggregates only use games that started earlier.
- Closing spread/total = median across quoting sportsbooks; moneylines are
  devigged per book (proportional), then the median no-vig probability is taken.

## Project phases

1. **Data pipeline** (this directory) — gated on row counts + line coverage.
2. Locked split + feature leakage audit.
3. Conditional score model (trained on 2014–2024 only).
4. 2025 blind backtest → `reports/validation-2025.md`.
5. Adversarial audit → `reports/audit-2025.md`.

Weekly live workflow (price sheet → scan → manual overlay → fire → capture
closers) gets built after the model passes Phases 4–5.

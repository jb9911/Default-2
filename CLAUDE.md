# CFB Market-Anchored Betting Model — Non-Negotiable Rules

The CFB betting model lives in `cfb-model/`. Its spec is `cfb-model/cfb-betting-model-prompt.md` and its execution guide is `cfb-model/cfb-backtest-claude-code-guide.md` — read both before substantive work on it. The rules below are distilled from the spec and are **non-negotiable in every session**. (The rest of this repo — the Next.js app at the root — is a separate project; leave it alone when working on the model.)

## Architecture (do not deviate)

1. **Anchor to the market.** The devigged closing (spread, total) pair is the model's input. The market is assumed sharper than any power rating on the headline; benchmark against closing lines to prove it and *expect the market to win*.
2. **The edge lives in conditional structure.** The model is the joint discrete distribution of (home score, away score) conditioned on (spread, total). It must be discrete, key-number aware (3, 7, 10 — weaker than NFL but real), and capture CFB-specific deviations: blowout/garbage-time dynamics, pace extremes, backup time in large spreads.
3. **One distribution, many prices.** Every derivative — moneyline, team totals, 1H lines, alt spreads/totals, margin bands — is a marginal of that single distribution. No side models that can disagree with it.

## Locked split — never violate

- **TRAIN = 2014–2024. HOLDOUT = 2025 (all games), blind.**
- 2025 data must NEVER touch fitting, feature scaling, hyperparameter selection, or calibration. No peeking, not even "just to check."
- The split is written as constants in `cfb-model/cfb/config.py`. Do not add code paths that read holdout seasons during training. (2013 exists in the dataset solely for the audit's shift test — it is not part of the official train window either.)

## Data rules

- Source: CollegeFootballData.com API. The key comes from `CFBD_API_KEY` in `cfb-model/.env` (gitignored). **Never hardcode the key, never commit it, never print it in logs or reports.**
- **FCS-opponent games are excluded entirely** — from training AND from scanning.
- Refresh is one command: `./refresh.sh` from `cfb-model/`.
- **Every feature must be computable strictly before kickoff.** Season-to-date aggregates may only use games whose start date is strictly earlier than the game being predicted. Every feature carries a written leakage-audit note explaining why it is knowable pre-kickoff.
- Classic CFB leaks to guard against: full-season stats used for early-season games, returning-production figures published mid-season, line data timestamped after close.

## Validation rules

- Time-based holdout only. Never random splits.
- Report log loss vs. naive base rate for every sub-model, plus calibration tables (predicted vs. actual by bin, with bin counts). If a sub-model doesn't beat base rate out-of-sample, **say so plainly and drop or fix it**.
- **No calibration on in-sample predictions.** If post-calibration is needed, use out-of-fold predictions and verify it helps on the holdout.
- If the model "beats" closing lines outright on the headline market, treat it as a bug (leakage) until proven otherwise — be suspicious, not excited.
- Paper P&L at closing prices is a LOWER BOUND and must be labeled as such.

## Betting discipline (bake into the tools)

- **Market tiering is mandatory:** marquee P5 / standard P5 / G5 / midweek G5. A large flagged edge in a sharp-tier game means the model is wrong, not the market.
- **Roster continuity is a first-class veto feature:** transfer-portal turnover, returning production, new HC/coordinator, QB changes → explicit confidence discount in weeks 1–3.
- Bowl/CFP games require a manual opt-out check note before any flag.
- A data-depth check runs **before** any scan and refuses to flag bets built on thin entities. Fuzzy name-matching fails loudly, never silently substitutes.
- EV thresholds: ~5% minimum on well-populated markets, ~10%+ on thin data. Quarter-Kelly default; half-size anything with a confidence discount. Tail props (<5% prob) need outsized EV or a pass.
- Correlated same-game bets are sized as one position. **"No bet" is a first-class output** — most of a Saturday slate should be passes.
- The model does not know about injuries, QB status, weather, suspensions, mid-week coaching changes, lookahead/letdown spots, or opt-outs. Every flagged bet gets a manual-overlay note listing exactly what to check by hand.
- **Average CLV (vs. closing) is the primary KPI, not P&L.** Capture closing lines before kickoff.

## Honesty

- Do not soften bad numbers. Failures are reported as failures, with the evidence.
- Small-sample entities (low returning production, new coaches, transfer QBs, early season) are the #1 source of false edges — treat their outputs with suspicion.

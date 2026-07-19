# Backtesting the CFB Model with Claude Code — Full Guide

Goal: validate the market-anchored CFB model against the **2025 season** as a blind holdout before a dollar goes down in 2026. This guide covers setup, the exact prompts to run, the acceptance criteria the backtest must hit, and how to audit the results so Claude Code can't accidentally hand you a leaky model.

---

## Part 1 — One-time setup (~15 minutes)

### 1. Install Claude Code

macOS / Linux / WSL:
```bash
curl -fsSL https://claude.ai/install.sh | bash
```
Windows PowerShell:
```powershell
irm https://claude.ai/install.ps1 | iex
```
Then verify and launch:
```bash
claude --version
claude
```
First run opens your browser to log in with your Claude account (Pro/Max/Team subscription or Console API credits — the free plan doesn't include Claude Code). Docs: https://code.claude.com/docs/en/quickstart

### 2. Get a CollegeFootballData API key (free)

- Go to https://collegefootballdata.com/key and register — the key is emailed to you.
- This is the backbone: games, historical betting lines (spread/total/ML by book), team stats, returning production, coaching changes, back ~20 seasons.
- Free tier is rate-limited but fine for a full historical pull done once.

### 3. Create the project

```bash
mkdir cfb-model && cd cfb-model
export CFBD_API_KEY="your_key_here"   # or put it in a .env file
claude
```

### 4. Seed the project with your spec

Drop the CFB model prompt (the one we built: `cfb-betting-model-prompt.md`) into the folder. Then, inside Claude Code, run `/init` and tell it:

> Read cfb-betting-model-prompt.md. That document is the project spec — its architecture and non-negotiable rules govern everything you build here. Summarize it back to me in CLAUDE.md so every future session inherits the rules.

This is the important trick: **CLAUDE.md is loaded automatically every session**, so the validation discipline (no leakage, time-based holdout, no in-sample calibration, closing-line benchmark) travels with the project instead of living in your head.

---

## Part 2 — The backtest, phase by phase

Run these as separate prompts, in order. Don't let it skip ahead — each phase has an acceptance gate.

### Phase 1: Data pipeline

> Build the data pipeline from the CFBD API (key in CFBD_API_KEY). Pull 2014–2025: games, closing betting lines, team-season stats, returning production, and coaching changes. Exclude FCS-opponent games entirely. Store as versioned parquet/CSV with a one-command refresh script. Then show me: row counts by season, % of games with closing spread AND total, and a sample of 10 rows so I can sanity-check.

**Gate:** line coverage should be high (90%+) for recent seasons and 2025 must be complete — all regular season + bowls + CFP. If 2025 is partial, stop and fix before modeling.

### Phase 2: Train / holdout split — lock it before modeling

> Freeze the split now, before any model exists: train = 2014–2024, holdout = 2025 (all games). Write the split into the code as a constant, and write a leakage audit: for every feature, document why it's knowable before kickoff. Season-to-date stats must only use games played BEFORE the game being predicted. Show me the feature list with the audit.

**Gate:** read the feature audit yourself. The classic CFB leaks: full-season stats used for early-season games, returning-production figures that were published mid-season, line movement data timestamped after close.

### Phase 3: Build the score model

> Build the conditional score model per the spec: input = devigged closing (spread, total); output = joint discrete distribution of both team scores, key-number aware. Train on 2014–2024 only. Derive from it: moneyline, team totals, 1H lines, alt spreads/totals, margin bands.

### Phase 4: The actual 2025 backtest

This is the money prompt:

> Run the full 2025 backtest and produce a written validation report with these sections, no omissions:
> 1. **Calibration** — for each derived market (ML, team totals, 1H, alts, margin bands): predicted vs. actual by probability bin, 2025 only. Include bin counts.
> 2. **Log loss vs. base rate** — every sub-model, 2025 out-of-sample. Flag any that don't beat base rate.
> 3. **Closing-line benchmark** — the model's implied ML vs. the market's devigged ML on 2025 games. I expect the market to win on the headline; show me by how much.
> 4. **Tier breakdown** — all metrics split by market tier (marquee P5 / standard P5 / G5 / midweek G5).
> 5. **Early vs. late season** — weeks 1–4 vs. 5+, since the roster-continuity discount lives or dies here.
> 6. **Simulated paper P&L on 2025 derivatives** — using CFBD's archived closing lines as the "quoted price," scan for +EV bets under the spec's thresholds, apply quarter-Kelly, and report: bet count, hit rate, ROI, max drawdown, and average CLV. Label this clearly as closing-line P&L, i.e. a LOWER BOUND — real edges come from beating pre-close prices.
> 7. **The failures** — the 10 worst-calibrated spots and what they have in common.

### Phase 5: Adversarial audit (do not skip)

Claude Code, like any modeler, can fool itself. Run these as a fresh session so it audits with clean eyes:

> Act as a skeptical reviewer of this repo. Answer with evidence, not reassurance:
> 1. Re-derive the 2025 predictions from scratch via the refresh script — do the report numbers reproduce exactly?
> 2. Grep the training code for any path where 2025 data touches fitting or calibration. Show the proof.
> 3. Shift test: retrain on 2013–2023, test on 2024. Are the metrics similar? If 2025 looks much better than 2024, explain why or call it luck.
> 4. Randomization test: shuffle the 2025 outcomes and re-run the EV scan. The "edge" should vanish. If it doesn't, something is leaking.
> 5. Check the paper P&L for concentration: is the ROI driven by a handful of longshots hitting? Report P&L with the top 5 winning bets removed.

**Gate:** all five pass, or you're not done.

---

## Part 3 — Reading the results honestly

What a *passing* 2025 backtest looks like:

- **Market beats the model on the headline spread/ML.** Good — that's the architecture working. If your model "beats" closing lines outright, be suspicious, not excited.
- **Calibration on derivatives is tight** (predicted 60% buckets land ~58–62% actual) with real bin counts, not 12-game bins.
- **Sub-models beat base rates** modestly. Log loss improvements are usually small; that's normal.
- **Paper P&L is modest or roughly flat at closing prices.** Expected — a model that's only fair *at close* makes money by beating pre-close numbers and lazy derivative pricing that CFBD doesn't archive. Positive CLV in live 2026 tracking is the real verdict.
- **Tier pattern makes sense:** tighter calibration on P5, wider variance on G5 — matching where you'd bet bigger vs. smaller.

What *failing* looks like: derivative calibration off by 5+ points systematically, early-season metrics collapsing, ROI concentrated in a few tail hits, or 2024 and 2025 telling different stories.

### The structural limits (repeat from our earlier discussion)

- CFBD archives **main-market closing lines only**. Historical alt-line, team-total, and prop quotes from BetUS aren't backtestable without buying archived odds data (e.g., an odds-history API). The backtest proves the *model's prices* are accurate; it can't fully prove the *2025 menu* was mispriced.
- BetUS-specific pricing and Polymarket order books from 2025 weren't captured. That's why the CLV tracker starts on day one of 2026.

---

## Part 4 — Ongoing workflow once live

- Weekly: `refresh` command → regenerate price sheet → scan → manual overlay (QB status, weather, injuries, spots) → fire → **capture closing lines before kickoff**.
- Monthly: append the month's games to the holdout and re-run the calibration report. Drift in the transfer-portal era is real; a model trained through 2024 will age.
- Each offseason: full retrain with the completed season, re-run the adversarial audit.

---

## Quick reference — the whole thing in one session-opener prompt

If you want Claude Code to drive end-to-end, paste this after setup:

> Read cfb-betting-model-prompt.md (the spec) and cfb-backtest-claude-code-guide.md (this guide). Execute Phases 1–5 in order, stopping at each gate to show me the gate evidence before proceeding. The 2025 season is a locked blind holdout — it must never touch training or calibration. Deliver the Phase 4 validation report and the Phase 5 audit results as markdown files in /reports.

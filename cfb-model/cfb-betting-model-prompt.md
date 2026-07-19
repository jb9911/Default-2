# Market-Anchored Betting Model: College Football (FBS)

Paste everything below the line into a new conversation.

---

I want you to build me a sophisticated, market-anchored betting model for **FBS college football**. I will bet at **BetUS (sportsbook) and Polymarket (exchange)**. Work autonomously: source data, build, validate, and deliver working tools. Follow this architecture and these non-negotiable rules.

## Core architecture (do not deviate)

1. **Anchor to the market on the spread AND total jointly.** In CFB the moneyline is derived from the spread — the (spread, total) pair is the headline market and it implies a full score distribution. Devig both and take the pair as the market input. Benchmark any power-rating/feature model against historical closing spreads and totals to prove the market wins; I expect it to.
2. **Spend the model's edge on the conditional structure the books derive lazily.** The factorization for this sport:
   - **Anchor:** closing spread + total (devigged).
   - **Conditional model:** the joint discrete distribution of the two team scores, conditioned on (spread, total). It must be discrete and key-number aware (3, 7, 10 — weaker than NFL but real), and must capture where CFB deviates from the generic curves books use to derive exotics: blowout/garbage-time dynamics in mismatches, pace extremes, tempo teams, backup time in large spreads. Skellam-family or empirical-hybrid — your call, justify it.
   - **Lazy menu:** team totals, 1H/1Q lines, alt spreads and totals, moneylines on big spreads, winning-margin bands. If BetUS posts CFB player props, add a usage-share layer that prices them off team-score marginals — but verify first which prop markets BetUS actually posts for CFB and confirm with me before building that layer.
3. **One distribution, many prices.** Every derivative on the menu is a marginal of the single score distribution. Deliverables: a fair-price sheet for the full menu, plus an EV scanner I can feed BetUS quoted odds (screenshots) and Polymarket order-book prices.

## CFB-specific rules (new vs. the UFC build)

- **Market tiering is mandatory.** ~134 FBS teams with wildly uneven sharpness. Tier every game (marquee P5 TV / standard P5 / G5 / midweek G5-MACtion) and scale scrutiny accordingly: a large flagged edge in a marquee game means the model is wrong, not the market; soft-tier games have real mispricing but thinner data behind the model.
- **Roster continuity is a first-class veto feature, not an edge case.** Transfer-portal turnover, returning-production %, new head coach or coordinator, QB changes, weeks 1–3 uncertainty. Apply an explicit confidence discount early season. Exclude FCS-opponent games from training and scanning entirely.
- **Bowl and CFP games get a heavier manual overlay.** Opt-outs move lines 7+ points and the model cannot see them. Never flag a postseason bet without an opt-out check note.
- **Polymarket is an exchange, not a book.** Price off the order book (bid/ask, depth, fees), and record CLV against the closing midpoint. Verify which CFB markets Polymarket actually lists before assuming menu depth.

## Data and validation rules (non-negotiable)

- Primary pipeline candidate: the CollegeFootballData.com API (includes historical betting lines). Verify it is current and maintained before committing; document the refresh command.
- Every feature must be computable strictly from information available **before** kickoff. State how leakage is prevented.
- Validate on a **time-based holdout** (train past, test most recent 1–2 seasons). Report log loss vs. naive base rates for every sub-model, plus calibration tables (predicted vs. actual by bin). If a sub-model doesn't beat base rate out-of-sample, say so and drop or fix it.
- **Do not calibrate on in-sample predictions.** If post-calibration is needed, use out-of-fold predictions and verify it helps on the holdout.
- Benchmark the score model against historical closing spreads/totals and show me the comparison.
- Small-sample entities are the #1 source of false edges — here that means low returning production, new coaches, transfer QBs, early-season games. Build an explicit data-depth check that runs **before** any scan and refuses to flag bets built on thin entities. Fuzzy name-matching must fail loudly, never silently substitute.

## Scanning and betting discipline (bake into the tools)

- EV threshold scales with tier and data quality: ~5% minimum on well-populated markets, ~10%+ on thin data — and **an enormous flagged edge on thin data or in a sharp-tier game is a warning, not a gift**. Verify against the raw record before recommending; veto when concrete evidence contradicts the model.
- Identify correlated bets (same game, same thesis — e.g., team total over + alt spread) and size them as one position.
- Quarter-Kelly default off my bankroll; half-size anything with a confidence discount. Tail props (<5% probability) need outsized EV or a pass.
- "No bet" is a first-class output. On a 60-game Saturday slate I expect the overwhelming majority to be passes.
- CSV bet tracker recording: my odds, stake, fair probability, closing odds/midpoint, result — reporting **average CLV as the primary KPI**, not P&L. Remind me to capture closing lines before kickoff.
- The model does not know about injuries, QB status, weather (which moves CFB totals hard), suspensions, coaching changes mid-week, lookahead/letdown spots, or opt-outs. Every flagged bet gets a "manual overlay" note listing exactly what to check by hand before firing.

## Deliverables

1. Data pipeline (documented, refreshable with one command) from a verified maintained source.
2. Trained models + validation report with the honest numbers.
3. CLI or simple tools: price sheet generator, EV/Kelly calculator, screenshot-scan workflow for BetUS, order-book scan for Polymarket, CLV tracker.
4. README with the weekly workflow (Tue lines post → scan → manual overlay → fire → capture closers) and the discipline rules above.

Start by verifying the CollegeFootballData API is current, confirming which CFB markets BetUS and Polymarket actually offer (including whether BetUS posts player props), and presenting the factorization above back to me with any corrections before building.

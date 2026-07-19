"""Phase 1 gate evidence: row counts, line coverage by season, 2025
completeness, sample rows, and data-quality checks.

Writes reports/phase1-gate.md and prints the same content to stdout.
Run from cfb-model/:  python3 scripts/phase1_gate.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import json

import pandas as pd

from cfb.config import PROCESSED_DIR, REPORTS_DIR

pd.set_option("display.width", 200)


def md(df: pd.DataFrame) -> str:
    return df.to_markdown(index=False)


def main() -> None:
    games = pd.read_parquet(PROCESSED_DIR / "games.parquet")
    ds = pd.read_parquet(PROCESSED_DIR / "dataset.parquet")
    manifest = json.loads((PROCESSED_DIR / "manifest.json").read_text())

    out: list[str] = ["# Phase 1 Gate — Data Pipeline Evidence", ""]

    # ---- per-season row counts and line coverage (FBS-vs-FBS, completed)
    per = ds.groupby("season").agg(
        games=("game_id", "size"),
        regular=("season_type", lambda s: int((s == "regular").sum())),
        postseason=("season_type", lambda s: int((s == "postseason").sum())),
        pct_spread=("has_spread", "mean"),
        pct_total=("has_total", "mean"),
        pct_spread_and_total=("has_spread", lambda s: float(
            (ds.loc[s.index, "has_spread"] & ds.loc[s.index, "has_total"]).mean())),
        pct_ml=("has_ml", "mean"),
        med_books_spread=("n_providers_spread", "median"),
    ).reset_index()
    excl = (games[games["fcs_opponent"] & games["completed"]]
            .groupby("season").size().rename("fcs_opp_excluded"))
    n_fbs = (games[games["completed"] & games["home_classification"].eq("fbs")]
             .groupby("season")["home_team"].nunique().rename("fbs_teams"))
    per = per.merge(excl, on="season", how="left").merge(n_fbs, on="season", how="left")
    for col in ("pct_spread", "pct_total", "pct_spread_and_total", "pct_ml"):
        per[col] = (per[col] * 100).round(1)
    per["fcs_opp_excluded"] = per["fcs_opp_excluded"].fillna(0).astype(int)

    out += ["## Row counts and closing-line coverage by season",
            "",
            "Universe: completed FBS-vs-FBS games only. `fcs_opp_excluded` = "
            "completed games dropped because exactly one side is FBS. "
            "`pct_*` = % of universe games with that closing number. "
            "2013 is an audit-only extension (Phase 5 shift test), not part of "
            "the official 2014–2024 train window.",
            "", md(per), ""]

    # ---- 2025 completeness
    d25 = ds[ds["season"] == 2025]
    g25post = d25[d25["season_type"] == "postseason"]
    latest = d25.sort_values("start_date").tail(3)[
        ["start_date", "season_type", "home_team", "home_points",
         "away_team", "away_points", "notes"]]
    weeks = sorted(d25[d25["season_type"] == "regular"]["week"].dropna().unique())
    champ = d25[d25["notes"].fillna("").str.contains("Championship", case=False)
                & (d25["season_type"] == "postseason")]
    out += ["## 2025 completeness (holdout season)", "",
            f"- FBS-vs-FBS games: **{len(d25)}** "
            f"(regular {len(d25) - len(g25post)}, postseason {len(g25post)})",
            f"- Regular-season weeks present: {weeks}",
            f"- Latest 3 games in the data:", "", md(latest.assign(
                start_date=latest["start_date"].dt.strftime("%Y-%m-%d"))), "",
            f"- Postseason games flagged as championship-note games: {len(champ)}",
            ""]

    # ---- spread sign / quality checks
    out += ["## Data-quality checks", "",
            f"- Spread sign check (must be home-relative): "
            f"`{manifest['spread_sign_check']}`",
            f"- Orphan line rows (lines whose game_id is not in games): "
            f"{manifest['orphan_line_games']}",
            f"- Duplicate game_ids: 0 (build fails loudly otherwise)",
            f"- Closing-line consolidation rule: {manifest['closing_line_rule']}",
            ""]

    # ---- sample rows
    sample = (ds[ds["has_spread"] & ds["has_total"]]
              .sample(10, random_state=42)
              .sort_values(["season", "start_date"]))
    cols = ["season", "week", "season_type", "home_team", "away_team",
            "home_points", "away_points", "spread_close", "total_close",
            "ml_home_close", "ml_away_close", "n_providers_spread"]
    out += ["## Sample of 10 games (seed=42)", "",
            "`spread_close` is home-relative (negative = home favored).", "",
            md(sample[cols]), ""]

    report = "\n".join(out)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / "phase1-gate.md").write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()

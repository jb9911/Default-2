"""Build processed tables from raw CFBD payloads.

Outputs (data/processed/):
  games.parquet            all pulled games, all classifications, flagged
  games_fbs.parquet        completed FBS-vs-FBS games only (the modeling universe)
  lines_providers.parquet  one row per (game, sportsbook) closing/open quote
  lines_closing.parquet    one row per game: consolidated closing numbers
  team_season_stats.parquet         wide per (season, team) basic stats
  team_season_advanced.parquet      wide per (season, team) advanced stats
  returning_production.parquet      per (season, team) returning production
  coaches.parquet          per (season, school) primary head coach + new-HC flag
  dataset.parquet (+ .csv.gz)       games_fbs joined with lines_closing
  manifest.json            row counts + coverage summary for this build

Consolidation rule for closing lines (documented for the audit): for each
game, spread/total close = MEDIAN across all sportsbooks quoting that market
(robust to a single stale book; CFBD's own "consensus" provider participates
as one vote). Moneylines: each book with BOTH sides is devigged
proportionally, then the no-vig home probability is the median across books.

FCS rule: a game enters the modeling universe only if BOTH teams are FBS.
Games with exactly one FBS side are counted (for the exclusion report) and
dropped. Loud validation: spread sign convention is checked against realized
margins and the build fails if the data contradicts SPREAD_IS_HOME_RELATIVE.
"""
import gzip
import json
import re
from datetime import datetime, timezone

import numpy as np
import pandas as pd

from cfb.config import (GAME_SEASONS, PROCESSED_DIR, RAW_DIR,
                        SPREAD_IS_HOME_RELATIVE, STAT_SEASONS)

_CAMEL_RE = re.compile(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])")


def _snake(key: str) -> str:
    return _CAMEL_RE.sub("_", key).lower()


def _normalize(obj):
    """Recursively snake_case dict keys (new API is camelCase, old was snake)."""
    if isinstance(obj, dict):
        return {_snake(k): _normalize(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_normalize(v) for v in obj]
    return obj


def _load_raw(endpoint: str, year: int):
    path = RAW_DIR / endpoint / f"{year}.json.gz"
    if not path.exists():
        return None
    with gzip.open(path, "rt", encoding="utf-8") as fh:
        return _normalize(json.load(fh))


def _load_years(endpoint: str, years):
    out = []
    for year in years:
        data = _load_raw(endpoint, year)
        if data:
            out.extend(data)
    return out


def _num(series) -> pd.Series:
    return pd.to_numeric(series, errors="coerce")


def _coalesce(df: pd.DataFrame, *names):
    """First existing column among names (as Series of NaN if none exist)."""
    out = pd.Series(np.nan, index=df.index, dtype=object)
    for name in names:
        if name in df.columns:
            out = out.where(out.notna(), df[name])
    return out


# ---------------------------------------------------------------- games

def build_games() -> pd.DataFrame:
    rows = _load_years("games_regular", GAME_SEASONS) + \
        _load_years("games_postseason", GAME_SEASONS)
    if not rows:
        raise RuntimeError("no raw game files found — run the pull first")
    df = pd.DataFrame(rows)
    df["game_id"] = _num(_coalesce(df, "id", "game_id")).astype("Int64")
    df["home_classification"] = _coalesce(df, "home_classification", "home_division")
    df["away_classification"] = _coalesce(df, "away_classification", "away_division")
    df["home_points"] = _num(df.get("home_points"))
    df["away_points"] = _num(df.get("away_points"))
    if "completed" in df.columns:
        df["completed"] = df["completed"].fillna(False).astype(bool)
    else:
        df["completed"] = df["home_points"].notna() & df["away_points"].notna()
    df["start_date"] = pd.to_datetime(df["start_date"], utc=True, format="mixed")
    df["is_fbs_matchup"] = (df["home_classification"].eq("fbs")
                            & df["away_classification"].eq("fbs"))
    df["fcs_opponent"] = (df["home_classification"].eq("fbs")
                          ^ df["away_classification"].eq("fbs"))
    keep = ["game_id", "season", "week", "season_type", "start_date", "completed",
            "neutral_site", "conference_game", "venue", "home_team",
            "home_conference", "home_classification", "home_points", "away_team",
            "away_conference", "away_classification", "away_points",
            "is_fbs_matchup", "fcs_opponent", "notes"]
    df = df[[c for c in keep if c in df.columns]].copy()

    dupes = df["game_id"].duplicated().sum()
    if dupes:
        raise RuntimeError(f"{dupes} duplicate game_ids in raw games — investigate")
    return df.sort_values(["season", "start_date", "game_id"]).reset_index(drop=True)


# ---------------------------------------------------------------- lines

def _american_to_prob(odds: float) -> float:
    if pd.isna(odds) or odds == 0:
        return np.nan
    odds = float(odds)
    return 100.0 / (odds + 100.0) if odds > 0 else -odds / (-odds + 100.0)


def build_lines() -> tuple[pd.DataFrame, pd.DataFrame]:
    rows = _load_years("lines_regular", GAME_SEASONS) + \
        _load_years("lines_postseason", GAME_SEASONS)
    if not rows:
        raise RuntimeError("no raw line files found — run the pull first")
    recs = []
    for game in rows:
        gid = game.get("id") or game.get("game_id")
        for ln in game.get("lines") or []:
            recs.append({
                "game_id": gid,
                "season": game.get("season"),
                "week": game.get("week"),
                "season_type": game.get("season_type"),
                "provider": ln.get("provider"),
                "spread": ln.get("spread"),
                "spread_open": ln.get("spread_open"),
                "over_under": ln.get("over_under"),
                "over_under_open": ln.get("over_under_open"),
                "home_moneyline": ln.get("home_moneyline"),
                "away_moneyline": ln.get("away_moneyline"),
                "formatted_spread": ln.get("formatted_spread"),
            })
    prov = pd.DataFrame(recs)
    prov["game_id"] = _num(prov["game_id"]).astype("Int64")
    for col in ("spread", "spread_open", "over_under", "over_under_open",
                "home_moneyline", "away_moneyline"):
        prov[col] = _num(prov[col])
    prov = prov.sort_values(["game_id", "provider"]).reset_index(drop=True)

    prov["ml_home_prob_novig"] = np.nan
    both = prov["home_moneyline"].notna() & prov["away_moneyline"].notna()
    ph = prov.loc[both, "home_moneyline"].map(_american_to_prob)
    pa = prov.loc[both, "away_moneyline"].map(_american_to_prob)
    prov.loc[both, "ml_home_prob_novig"] = ph / (ph + pa)

    grp = prov.groupby("game_id")
    closing = pd.DataFrame({
        "spread_close": grp["spread"].median(),
        "total_close": grp["over_under"].median(),
        "spread_open": grp["spread_open"].median(),
        "total_open": grp["over_under_open"].median(),
        "ml_home_close": grp["home_moneyline"].median(),
        "ml_away_close": grp["away_moneyline"].median(),
        "ml_home_prob_novig": grp["ml_home_prob_novig"].median(),
        "n_providers_spread": grp["spread"].count(),
        "n_providers_total": grp["over_under"].count(),
        "n_providers_ml": grp["ml_home_prob_novig"].count(),
    }).reset_index()
    return prov, closing


# ------------------------------------------------------- team-season tables

def build_team_season_stats() -> pd.DataFrame:
    rows = _load_years("stats_season", STAT_SEASONS)
    df = pd.DataFrame(rows)
    df["stat_value"] = _num(df["stat_value"])
    wide = (df.pivot_table(index=["season", "team", "conference"],
                           columns="stat_name", values="stat_value",
                           aggfunc="first")
              .add_prefix("stat_").reset_index())
    wide.columns.name = None
    return wide.sort_values(["season", "team"]).reset_index(drop=True)


def build_team_season_advanced() -> pd.DataFrame:
    rows = _load_years("stats_season_advanced", STAT_SEASONS)
    df = pd.json_normalize(rows, sep="_")
    df.columns = [_snake(c.replace(".", "_")) for c in df.columns]
    for col in df.columns:
        if col not in ("season", "team", "conference"):
            df[col] = _num(df[col])
    return df.sort_values(["season", "team"]).reset_index(drop=True)


def build_returning_production() -> pd.DataFrame:
    rows = _load_years("returning_production", STAT_SEASONS)
    df = pd.DataFrame(rows)
    for col in df.columns:
        if col not in ("season", "team", "conference"):
            df[col] = _num(df[col])
    return df.sort_values(["season", "team"]).reset_index(drop=True)


def build_coaches() -> pd.DataFrame:
    recs = []
    for year in STAT_SEASONS:
        for coach in _load_raw("coaches", year) or []:
            name = f"{coach.get('first_name', '')} {coach.get('last_name', '')}".strip()
            for season in coach.get("seasons") or []:
                if season.get("year") == year:
                    recs.append({"season": year, "school": season.get("school"),
                                 "coach": name, "games": season.get("games") or 0})
    df = pd.DataFrame(recs)
    # primary coach = most games coached that season (deterministic tie-break)
    df = (df.sort_values(["season", "school", "games", "coach"],
                         ascending=[True, True, False, True])
            .groupby(["season", "school"], as_index=False).first()
            .rename(columns={"coach": "head_coach", "games": "hc_games"}))
    prev = df[["season", "school", "head_coach"]].copy()
    prev["season"] += 1
    prev = prev.rename(columns={"head_coach": "prev_head_coach"})
    df = df.merge(prev, on=["season", "school"], how="left")
    df["new_head_coach"] = np.where(
        df["prev_head_coach"].isna(), np.nan,
        (df["head_coach"] != df["prev_head_coach"]).astype(float))
    return df.sort_values(["season", "school"]).reset_index(drop=True)


# ---------------------------------------------------------------- dataset

def _validate_spread_sign(dataset: pd.DataFrame) -> dict:
    done = dataset[dataset["spread_close"].notna() & dataset["home_margin"].notna()]
    corr = float(np.corrcoef(-done["spread_close"], done["home_margin"])[0, 1])
    big_fav = done[done["spread_close"] <= -14.0]
    mean_margin_big_home_fav = float(big_fav["home_margin"].mean())
    ok = corr > 0.4 and mean_margin_big_home_fav > 7.0
    if SPREAD_IS_HOME_RELATIVE and not ok:
        raise RuntimeError(
            "Spread sign-convention check FAILED: expected CFBD spread to be "
            f"home-relative (negative = home favored) but corr(-spread, margin)="
            f"{corr:.3f}, mean margin when spread<=-14 is "
            f"{mean_margin_big_home_fav:.2f}. Do not proceed — fix the convention."
        )
    return {"corr_neg_spread_vs_margin": round(corr, 4),
            "mean_home_margin_when_home_fav_14plus": round(mean_margin_big_home_fav, 2)}


def build_all(quiet: bool = False) -> dict:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    games = build_games()
    prov, closing = build_lines()
    stats = build_team_season_stats()
    adv = build_team_season_advanced()
    ret = build_returning_production()
    coaches = build_coaches()

    games_fbs = games[games["is_fbs_matchup"] & games["completed"]].copy()
    dataset = games_fbs.merge(closing, on="game_id", how="left")
    dataset["home_margin"] = dataset["home_points"] - dataset["away_points"]
    dataset["total_points"] = dataset["home_points"] + dataset["away_points"]
    dataset["has_spread"] = dataset["spread_close"].notna()
    dataset["has_total"] = dataset["total_close"].notna()
    dataset["has_ml"] = dataset["ml_home_prob_novig"].notna()
    dataset = dataset.sort_values(["season", "start_date", "game_id"]).reset_index(drop=True)

    sign_check = _validate_spread_sign(dataset)

    orphan_lines = int((~closing["game_id"].isin(games["game_id"])).sum())

    tables = {
        "games": games, "games_fbs": games_fbs, "lines_providers": prov,
        "lines_closing": closing, "team_season_stats": stats,
        "team_season_advanced": adv, "returning_production": ret,
        "coaches": coaches, "dataset": dataset,
    }
    for name, df in tables.items():
        df.to_parquet(PROCESSED_DIR / f"{name}.parquet", index=False)
    dataset.to_csv(PROCESSED_DIR / "dataset.csv.gz", index=False, compression="gzip")

    manifest = {
        "built_at_utc": datetime.now(timezone.utc).isoformat(),
        "row_counts": {name: int(len(df)) for name, df in tables.items()},
        "spread_sign_check": sign_check,
        "orphan_line_games": orphan_lines,
        "closing_line_rule": "median across quoting books; ML devigged "
                             "proportionally per book then median no-vig prob",
    }
    with open(PROCESSED_DIR / "manifest.json", "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
    if not quiet:
        for name, n in manifest["row_counts"].items():
            print(f"  {name}: {n} rows")
        print(f"  spread sign check: {sign_check}")
    return manifest

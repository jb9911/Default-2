"""Pull raw CFBD payloads to data/raw/<endpoint>/<year>.json.gz.

Raw files are the EXACT API responses (no transformation) so the audit can
always trace processed tables back to what the API returned. Normalization
happens in build.py.
"""
import gzip
import json
from datetime import datetime, timezone

from cfb.config import GAME_SEASONS, RAW_DIR, STAT_SEASONS
from cfb.cfbd_client import CfbdClient

# endpoint name -> (path, params builder, seasons)
_SEASON_TYPES = ("regular", "postseason")


def _write_gz(path, payload) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    with gzip.open(path, "wt", encoding="utf-8") as fh:
        json.dump(payload, fh)
    return len(payload) if isinstance(payload, list) else 1


def pull_all(client: CfbdClient | None = None, game_seasons=None,
             stat_seasons=None, quiet: bool = False) -> dict:
    """Pull every raw dataset. Returns a manifest dict (also written to disk)."""
    client = client or CfbdClient()
    game_seasons = list(game_seasons or GAME_SEASONS)
    stat_seasons = list(stat_seasons or STAT_SEASONS)
    counts: dict[str, int] = {}

    def fetch(endpoint: str, path: str, year: int, **params):
        data = client.get(path, year=year, **params)
        n = _write_gz(RAW_DIR / endpoint / f"{year}.json.gz", data)
        counts[f"{endpoint}/{year}"] = n
        if not quiet:
            print(f"  {endpoint} {year}: {n} records")

    for year in game_seasons:
        for st in _SEASON_TYPES:
            fetch(f"games_{st}", "/games", year, seasonType=st)
            fetch(f"lines_{st}", "/lines", year, seasonType=st)
    for year in stat_seasons:
        fetch("stats_season", "/stats/season", year)
        fetch("stats_season_advanced", "/stats/season/advanced", year)
        fetch("returning_production", "/player/returning", year)
        fetch("coaches", "/coaches", year)

    manifest = {
        "pulled_at_utc": datetime.now(timezone.utc).isoformat(),
        "game_seasons": game_seasons,
        "stat_seasons": stat_seasons,
        "record_counts": counts,
    }
    with open(RAW_DIR / "manifest.json", "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
    return manifest

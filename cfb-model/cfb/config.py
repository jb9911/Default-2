"""Central configuration for the CFB market-anchored model.

The train/holdout split is LOCKED here. See CLAUDE.md at the repo root:
2025 must never touch fitting, feature scaling, hyperparameter selection,
or calibration.
"""
import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]  # cfb-model/
DATA_DIR = PROJECT_ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
REPORTS_DIR = PROJECT_ROOT / "reports"

# Seasons pulled from CFBD.
#  - 2013 games are an AUDIT-ONLY extension, used by the Phase 5 shift test
#    (train 2013-2023 / test 2024). 2013 is NOT part of the official train window.
#  - Stat endpoints reach one season further back so prior-season features
#    exist for the earliest game season.
GAME_SEASONS = list(range(2013, 2026))
STAT_SEASONS = list(range(2012, 2026))

# ---------------------------------------------------------------
# LOCKED SPLIT — do not modify, do not special-case (see CLAUDE.md)
TRAIN_SEASONS = list(range(2014, 2025))  # 2014..2024 inclusive
HOLDOUT_SEASONS = [2025]                 # blind holdout, never in fit/calibration
# ---------------------------------------------------------------

# CFBD `spread` is quoted relative to the HOME team (negative = home favored).
# build.py validates this empirically against realized margins and fails
# loudly if the data disagrees.
SPREAD_IS_HOME_RELATIVE = True


def load_env() -> None:
    """Load cfb-model/.env if python-dotenv is available (no-op otherwise)."""
    try:
        from dotenv import load_dotenv
    except ImportError:  # dotenv is in requirements; tolerate its absence
        return
    load_dotenv(PROJECT_ROOT / ".env")


def api_key() -> str:
    """CFBD API key from the environment. Never hardcode, log, or commit it."""
    load_env()
    key = os.environ.get("CFBD_API_KEY")
    if not key:
        raise RuntimeError(
            "CFBD_API_KEY is not set. Put it in cfb-model/.env "
            "(see .env.example) or export it. Never hardcode the key."
        )
    return key

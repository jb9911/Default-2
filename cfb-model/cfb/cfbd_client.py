"""Minimal CollegeFootballData.com API client.

Auth via bearer token from CFBD_API_KEY (see config.api_key). Throttled and
retried so a full historical pull stays inside the free-tier rate limits.
"""
import time

import requests

from cfb.config import api_key

BASE_URL = "https://api.collegefootballdata.com"
RETRYABLE = {429, 500, 502, 503, 504}


class CfbdClient:
    def __init__(self, key: str | None = None, min_interval: float = 0.35,
                 max_attempts: int = 6):
        self._session = requests.Session()
        self._session.headers.update({
            "Authorization": f"Bearer {key or api_key()}",
            "Accept": "application/json",
        })
        self.min_interval = min_interval
        self.max_attempts = max_attempts
        self._last_call = 0.0

    def get(self, path: str, **params):
        """GET a CFBD endpoint, returning parsed JSON. Raises on hard errors."""
        for attempt in range(self.max_attempts):
            wait = self.min_interval - (time.monotonic() - self._last_call)
            if wait > 0:
                time.sleep(wait)
            resp = self._session.get(BASE_URL + path, params=params, timeout=90)
            self._last_call = time.monotonic()
            if resp.status_code == 200:
                return resp.json()
            if resp.status_code in RETRYABLE:
                backoff = min(float(resp.headers.get("Retry-After", 2 ** attempt)), 60.0)
                time.sleep(backoff)
                continue
            if resp.status_code == 401:
                raise RuntimeError(
                    "CFBD returned 401 Unauthorized — the CFBD_API_KEY in .env "
                    "is missing, wrong, or expired."
                )
            raise RuntimeError(
                f"CFBD GET {path} {params} failed: "
                f"{resp.status_code} {resp.text[:300]}"
            )
        raise RuntimeError(f"CFBD GET {path} {params}: retries exhausted")

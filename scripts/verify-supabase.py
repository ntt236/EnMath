#!/usr/bin/env python3
"""
Verifies live Supabase database counts, Storage uploads, and RLS anti-cheat rules.
"""

import json
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_env():
    env = {}
    for line in (ROOT / ".env.local").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k] = v
    return env


def api_get(base_url: str, key: str, path: str, count_exact: bool = False):
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    if count_exact:
        headers["Prefer"] = "count=exact"
    req = urllib.request.Request(base_url + path, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode("utf-8")
            cr = resp.headers.get("Content-Range", "")
            return resp.status, body, cr
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8"), ""


def main():
    env = load_env()
    url = env["NEXT_PUBLIC_SUPABASE_URL"]
    secret = env["SUPABASE_SECRET_KEY"]
    pub = env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]

    print("=== 1. DATABASE ROW COUNTS (via service_role) ===")
    tables = [
        "chapters",
        "lessons",
        "lesson_units",
        "vocabulary_items",
        "exercise_questions",
        "lesson_games",
    ]
    for tbl in tables:
        st, body, cr = api_get(url, secret, f"/rest/v1/{tbl}?select=id&limit=1", count_exact=True)
        total = cr.split("/")[-1] if "/" in cr else f"HTTP {st}"
        print(f"  {tbl:20s}: {total}")

    print("\n=== 2. ANTI-CHEAT & RLS CHECK (via anon / publishable key) ===")
    for tbl, expected in [
        ("chapters", "ALLOW"),
        ("vocabulary_items", "ALLOW"),
        ("exercise_questions", "BLOCK (0 rows or 401/403)"),
        ("students", "BLOCK (0 rows or 401/403)"),
    ]:
        st, body, _ = api_get(url, pub, f"/rest/v1/{tbl}?select=id&limit=2")
        try:
            parsed = json.loads(body)
            summary = f"HTTP {st}, rows={len(parsed)}" if isinstance(parsed, list) else f"HTTP {st}, {parsed.get('message', body[:80])}"
        except Exception:
            summary = f"HTTP {st}"
        print(f"  anon -> {tbl:20s}: {summary}  [expected: {expected}]")

    print("\n=== 3. STORAGE BUCKETS CHECK ===")
    st, body, _ = api_get(url, secret, "/storage/v1/bucket")
    buckets = json.loads(body) if st == 200 else []
    for b in buckets:
        print(f"  bucket={b['id']} | public={b['public']}")


if __name__ == "__main__":
    main()

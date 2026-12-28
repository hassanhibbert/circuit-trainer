#!/usr/bin/env python3
"""Add workout JSON files to your account.

    python3 scripts/import-workouts.py --api https://your-api --user you scripts/workouts/*.json

Asks for your password. Skips any workout whose title you already have,
or replaces it with the file's version if you pass --update (history is kept).
"""
import argparse
import getpass
import json
import sys
import urllib.error
import urllib.request


def call(api, path, body=None, token=None, method=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(api + path, data=data, headers=headers, method=method or ("POST" if data else "GET"))
    try:
        with urllib.request.urlopen(req) as res:
            return json.loads(res.read() or b"null")
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")
        sys.exit(f"{e.code} on {path}: {detail[:500]}")


def main():
    p = argparse.ArgumentParser(description="Add workout JSON files to your account")
    p.add_argument("--api", required=True, help="API address, e.g. http://localhost:8080")
    p.add_argument("--user", required=True)
    p.add_argument("--update", action="store_true", help="replace workouts you already have")
    p.add_argument("files", nargs="+")
    args = p.parse_args()
    api = args.api.rstrip("/")

    workouts = []
    for f in args.files:
        with open(f) as fh:
            workouts.append(json.load(fh))

    password = getpass.getpass(f"Password for {args.user}: ")
    token = call(api, "/api/v1/auth/login", {"username": args.user, "password": password})["accessToken"]
    have = {w["title"]: w["id"] for w in call(api, "/api/v1/workouts", token=token) if not w["builtIn"]}

    for w in workouts:
        existing = have.get(w["title"])
        if existing and not args.update:
            print(f"{'skip':<8}{w['title']} (already there)")
            continue
        if existing:
            saved = call(api, f"/api/v1/workouts/{existing}", w, token, "PUT")
        else:
            saved = call(api, "/api/v1/workouts", w, token)
        done = "updated" if existing else "added"
        if w.get("levels") and (saved.get("levelsGenerated") is not False or len(saved.get("levels", [])) != len(w["levels"])):
            # an older server drops fields it doesn't know about
            sys.exit(f"{w['title']} was {done} but its levels didn't save. Deploy the levels update first, then run this again with --update.")
        print(f"{done:<8}{w['title']} ({len(saved.get('levels', []))} levels)")


if __name__ == "__main__":
    main()

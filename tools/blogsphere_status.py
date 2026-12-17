#!/usr/bin/env python3
"""Set BlogSphere Mag posts to draft (or back to published) by article _id.

Uses the same API as the editor: PUT /api/v1/articles/<_id> with {"status": "..."}.
The server only changes the status; title, slug, content and publishedAt stay as they are,
so re-publishing later restores the same URL.

Usage (dry run by default; add --yes only after Sairanjan approves that exact action)
  python tools/blogsphere_status.py draft   tools/adsense/off-niche-posts-2026-12.json            # dry run
  python tools/blogsphere_status.py draft   tools/adsense/off-niche-posts-2026-12.json --yes      # set the "draft" list to draft
  python tools/blogsphere_status.py draft   tools/adsense/off-niche-posts-2026-12.json --borderline --yes   # also the borderline list (only ones you pick, see --only)
  python tools/blogsphere_status.py publish tools/adsense/off-niche-posts-2026-12.json --yes      # REVERSE: publish them again
  --only slug1,slug2   limit to these slugs (works with either group)

Why ids, not slugs: GET /articles/<slug> only returns PUBLISHED posts, so after drafting
the slug lookup 404s. The ids are saved in the list file, which makes the reverse work.
Credentials: env vars BLOGSPHERE_EMAIL / BLOGSPHERE_PASSWORD (never print them).
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(__file__))
from blogsphere_publish import call, login, url_ok  # noqa: E402


def main():
    if len(sys.argv) < 3 or sys.argv[1] not in ("draft", "publish"):
        sys.exit(__doc__)
    mode, path = sys.argv[1], sys.argv[2]
    target = "draft" if mode == "draft" else "published"
    data = json.load(open(path, encoding="utf-8"))
    posts = list(data["draft"])
    if "--borderline" in sys.argv:
        posts += data.get("borderline", [])
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
        posts = [p for p in posts + data.get("borderline", []) if p["slug"] in only]
        posts = list({p["slug"]: p for p in posts}.values())
    print(f"{len(posts)} posts -> status={target}")
    for p in posts:
        print(f"  {p['id']}  {p['slug']}")
    if "--yes" not in sys.argv:
        print("Dry run. Add --yes only after Sairanjan approves this exact action.")
        return
    token = login()
    ok = 0
    for p in posts:
        s, r = call("PUT", f"/articles/{p['id']}", {"status": target}, token)
        a = (r.get("data") or {}).get("article") or {}
        if s == 200 and a.get("status") == target:
            ok += 1
            # verify from the public side: drafts must 404, published must 200
            api = call("GET", f"/articles/{p['slug']}")[0]
            print(f"OK   {p['slug']}: status={a['status']} public API -> {api}")
        else:
            print(f"FAIL {p['slug']}: {s} {r.get('message')}")
    print(f"{ok}/{len(posts)} changed. Sitemap and listings update at once on the API; the site's sitemap is edge-cached ~1 hour.")


if __name__ == "__main__":
    main()

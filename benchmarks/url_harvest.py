import csv
import time
import random
import pathlib
import requests
from typing import Optional, Dict, List

ENDPOINT = "https://query.wikidata.org/sparql"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:52.0) Gecko/20100101 Firefox/52.0"
}


# -------- SPARQL utility with retry/backoff --------
def run_sparql(query: str, timeout=120, max_retries=4) -> dict:
    last_err = None
    for attempt in range(max_retries):
        try:
            r = requests.get(
                ENDPOINT,
                params={"query": query, "format": "json"},
                headers=HEADERS,
                timeout=timeout,
            )
            if r.status_code == 429:
                # too many requests - linear backoff + jitter
                time.sleep(2.0 * (attempt + 1) + random.random())
                continue
            r.raise_for_status()
            return r.json()
        except requests.RequestException as e:
            last_err = e
            # exponential backoff + jitter
            time.sleep((attempt + 1) ** 2 + random.random())
    raise RuntimeError(f"SPARQL failed after retries: {last_err}")


# -------- Discovery: ExternalId properties with P1630 --------
def discover_properties(limit: Optional[int] = None) -> List[Dict]:
    q = """
    SELECT ?prop ?p ?fmt WHERE {
      ?prop wikibase:propertyType wikibase:ExternalId ;
            wikibase:directClaim ?p ;
            wdt:P1630 ?fmt .
    }
    """
    if limit:
        q += f"LIMIT {int(limit)}"
    data = run_sparql(q)
    props = []
    for b in data["results"]["bindings"]:
        pid = b["prop"]["value"].rsplit("/", 1)[-1]  # P345
        wdt_path = "wdt:" + b["p"]["value"].rsplit("/", 1)[-1]  # wdt:P345
        fmt = b["fmt"]["value"]  # https://.../$1
        props.append({"pid": pid, "p": wdt_path, "fmt": fmt})
    return props


# -------- Batch builders (cursor over ?item) --------
def batch_query(
    fmt: str, wdt_path: str, after_item_iri: Optional[str], batch_size: int
) -> str:
    after = f'FILTER(STR(?item) > "{after_item_iri}")' if after_item_iri else ""
    return f"""
    SELECT ?item ?id (IRI(REPLACE("{fmt}", "\\\\$1", ENCODE_FOR_URI(?id))) AS ?url)
    WHERE {{
      ?item {wdt_path} ?id .
      {after}
    }}
    ORDER BY ?item
    LIMIT {batch_size}
    """


# -------- Harvest one property until cap or data ends --------
def harvest_property(
    pid: str,
    fmt: str,
    wdt_path: str,
    writer: csv.writer,
    max_rows_remaining: int,
    ckpt_dir: pathlib.Path,
    batch_size: int = 600,
    sleep_between: float = 0.7,
) -> int:
    ckpt_dir.mkdir(parents=True, exist_ok=True)
    ckpt_path = ckpt_dir / f"{pid}.ckpt"

    cursor = (
        ckpt_path.read_text(encoding="utf-8").strip() if ckpt_path.exists() else None
    )
    written = 0

    while max_rows_remaining - written > 0:
        q = batch_query(
            fmt, wdt_path, cursor, min(batch_size, max_rows_remaining - written)
        )
        data = run_sparql(q)
        rows = data["results"]["bindings"]
        if not rows:
            break

        last_item_iri = None
        seen = set()
        for b in rows:
            item = b["item"]["value"]
            idv = b["id"]["value"]
            url = b["url"]["value"]
            key = (item, idv)
            if key in seen:
                continue
            seen.add(key)
            writer.writerow([pid, item, idv, url])
            written += 1
            last_item_iri = item
            if written >= max_rows_remaining:
                break

        if last_item_iri:
            ckpt_path.write_text(last_item_iri, encoding="utf-8")

        # flush politely and pause
        time.sleep(sleep_between)

        # If the last batch didn’t advance the cursor (very unlikely), stop to avoid loops
        if last_item_iri == cursor:
            break
        cursor = last_item_iri

    return written


# -------- Orchestrator --------
def main():
    TARGET = 10  # stop after this many URLs (across all properties)
    PROP_LIMIT = 200  # discover up to this many properties
    OUT_CSV = pathlib.Path("urls_dataset.csv")
    CKPT_DIR = pathlib.Path("ckpt")

    # Optional: prioritize some high-yield properties by PID
    PRIORITY = {
        "P345",
        "P214",
        "P213",
        "P227",
        "P496",
        "P244",
        "P535",
    }  # IMDb, VIAF, GND, ORCID, etc.

    new_file = not OUT_CSV.exists()
    f = OUT_CSV.open("a", newline="", encoding="utf-8")
    w = csv.writer(f)
    if new_file:
        w.writerow(["property", "item", "id", "url"])

    props = discover_properties(limit=PROP_LIMIT)
    # Stable sort: prioritized PIDs first
    props.sort(key=lambda d: (d["pid"] not in PRIORITY, d["pid"]))

    remaining = TARGET
    for p in props:
        if remaining <= 0:
            break
        wrote = harvest_property(
            pid=p["pid"],
            fmt=p["fmt"],
            wdt_path=p["p"],
            writer=w,
            max_rows_remaining=remaining,
            ckpt_dir=CKPT_DIR,
            batch_size=600,
            sleep_between=0.7,
        )
        remaining -= wrote
        print(f"{p['pid']}: +{wrote} rows → {TARGET - remaining}/{TARGET}")
    f.close()
    print(f"Done. Wrote {TARGET - remaining} rows to {OUT_CSV}")


if __name__ == "__main__":
    main()

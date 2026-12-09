"""Build the small lineup lookup from the club artwork and official card catalogs."""
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "src/data/portraits"


def read(name):
    return json.loads((DATA / name).read_text())


def key(name):
    text = re.sub(r"['’]\d{2}$", "", name)
    return "".join(c for c in unicodedata.normalize("NFKD", text).casefold() if c.isalnum())


def main():
    subjects = defaultdict(set)
    positions = defaultdict(set)
    for row in read("portraitIndex.json"):
        if any(g.startswith("WBC") for g in row["grades"]):
            continue
        subject = f'{row["team"]}/{row["pid"]}'
        for name in row["names"]:
            subjects[row["team"], key(name)].add(subject)
    for row in read("clubPortraits.json"):
        positions[f'{row["team"]}/{row["pid"]}'].update(row["pos"].split("/"))
    signature_years = defaultdict(set)
    for row in read("portraitRoster.json")["cards"]:
        if not row.get("positions") or row["grade"] not in ("Signature", "Supreme Moment", "Moment"):
            continue
        for team in row["teams"]:
            matches = subjects[team, key(row["en"])] & subjects[team, key(row["ko"])]
            if len(matches) == 1:
                subject = next(iter(matches))
                positions[subject].update(row["positions"])
                season = re.search(r"['’](\d{2})$", row["en"])
                if season and row["grade"] == "Signature":
                    signature_years[subject].add(int(season[1]))
    for row in read("clubPortraits.json"):
        if row.get("historicalSeasons"):
            signature_years[f'{row["team"]}/{row["pid"]}'].update(year % 100 for year in row["historicalSeasons"])
    years = {k: sorted(v) for k, v in sorted(signature_years.items())}
    (DATA / "signaturePortraitYears.json").write_text(json.dumps(years, separators=(",", ":")) + "\n")
    data = {k: "/".join(sorted(v - {""})) for k, v in sorted(positions.items()) if v - {""}}
    (DATA / "momentPortraitPositions.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()

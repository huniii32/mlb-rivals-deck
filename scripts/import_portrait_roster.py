"""Import candidate cards from the two draw pools and cross-check their eligible clubs."""
import argparse
from collections import Counter, defaultdict
import hashlib
from html import unescape
import json
from pathlib import Path
import re
from urllib.parse import urljoin
from urllib.request import urlopen

from import_skill_probabilities import Rows
from import_combination_roster import canonical_team, TEAMS

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = 'https://futuremlb-fn.qpyou.cn/futuremlb/push/IndividualRates/261202/RV1202LD_1.htm'
POOLS = {'Normal Scout': {'Season', 'Live'}, 'SIGNATURE PACK': {'Signature'}}
CLUB_SHEETS = {'TEAM SELECTIVE SIGNATURE PACK': 'Signature', 'TEAM SELECTIVE LIVE PACK': 'Live',
               'TEAM SELECTIVE SEASON PACK': 'Season'}


def fetch(url):
    with urlopen(url, timeout=75) as response:
        return response.read().decode('cp949')


def sheet_urls(book, page):
    links = re.findall(r'<link\s+id="shLink"\s+href="([^"]+)"', page, re.I)
    return {unescape(name).replace('\xa0', ' '): urljoin(book, links[int(index)])
            for index, name in re.findall(r'c_rgszSh\[(\d+)\]\s*=\s*"([^"]+)"', page)}


def read_cards(page, types, by_club):
    rows = Rows()
    rows.feed(page)
    team = None
    seen = set()
    for row in rows.rows:
        if by_club and 0 < len(row) <= 2 and re.fullmatch('[A-Z]{2,3}', row[0]):
            team = canonical_team(row[0])
            seen.add(team)
        if len(row) < 5 or not row[4].endswith('%'):
            continue
        if row[0] not in types or not row[1] or not row[2] or (by_club and not team):
            raise ValueError(f'Unexpected card row: {row}')
        yield tuple(row[:3]), team
    if by_club and seen != TEAMS:
        raise ValueError('Team-selective sheet is incomplete')


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--book', default=DEFAULT_SOURCE)
    ap.add_argument('--output', type=Path, default=ROOT/'src/data/portraitRoster.json')
    args = ap.parse_args()
    sheets = sheet_urls(args.book, fetch(args.book))
    counts = Counter()
    teams = defaultdict(set)
    sources = {}
    for title in [*POOLS, *CLUB_SHEETS]:
        url = sources[title] = sheets[title]
        if title in POOLS:
            records = list(read_cards(fetch(url), POOLS[title], False))
            counts.update(key for key, _ in records)
        else:
            records = list(read_cards(fetch(url), {CLUB_SHEETS[title]}, True))
            for key, team in records:
                teams[key].add(team)
        if not records:
            raise ValueError(f'Empty sheet: {title}')
    cards = []
    for (kind, english, korean), count in sorted(counts.items()):
        key = (kind, english, korean)
        ident = hashlib.sha256('\t'.join(key).encode()).hexdigest()[:16]
        cards.append(dict(id=ident, grade=kind, en=english, ko=korean, count=count, teams=sorted(teams[key])))
    if len({c['id'] for c in cards}) != len(cards):
        raise ValueError('Card identifiers collided')
    data = dict(source=args.book, sheets=sources, total=sum(counts.values()), cards=cards)
    dest = args.output
    temp = dest.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
    temp.replace(dest)
    print(f"{data['total']} rows, {len(cards)} card labels; {sum(len(c['teams'])!=1 for c in cards)} require club verification")


if __name__ == '__main__':
    main()

"""Build the portrait roster from official draw pools, combinations and recruitment notices."""
import argparse
from collections import Counter, defaultdict
import hashlib
from html import unescape
import json
from pathlib import Path
import re
from urllib.parse import urljoin
from urllib.request import urlopen

from import_skill_probabilities import Rows, POSITIONS
from import_combination_roster import canonical_team, TEAMS, moment_rows, abbreviated, normalized

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SOURCE = 'https://futuremlb-fn.qpyou.cn/futuremlb/push/IndividualRates/261202/RV1202LD_1.htm'
POOLS = {
    'Normal Scout': {'Season', 'Live'}, 'LIVE PACK': {'Live'}, 'SEASON PACK': {'Season'},
    'SIGNATURE PACK': {'Signature'}, 'PRIME PACK': {'Prime'}, 'IMPACT PACK': {'Impact'},
    'FA SIGNATURE PACK': {'FA Signature'}, 'FA PRIME PACK': {'FA Prime'}, 'FA IMPACT PACK': {'FA Impact'},
    'WORLD BASEBALL CLASSIC SIGNATU': {'WBC Signature'}, 'WORLD BASEBALL CLASSIC PRIME P': {'WBC Prime'},
}
CLUB_SHEETS = {
    'TEAM SELECTIVE SIGNATURE PACK': 'Signature', 'TEAM SELECTIVE PRIME PACK': 'Prime',
    'TEAM SELECTIVE IMPACT PACK': 'Impact', 'TEAM SELECTIVE LIVE PACK': 'Live',
    'TEAM SELECTIVE SEASON PACK': 'Season', 'TEAM SELECTIVE WORLD BASEBALL': 'WBC Signature',
}
BLACK_NOTICES = {
    'SP·DH 개방 및 복수 포지션 조건':'https://community.withhive.com/MLB9IRIVALS/ko/board/9/13358',
    '외야 개방':'https://community.withhive.com/MLB9IRIVALS/ko/board/9/13946',
    '유격수 개방':'https://community.withhive.com/MLB9IRIVALS/ko/board/9/15811',
    '중계 개방':'https://community.withhive.com/MLB9IRIVALS/ko/board/9/17590',
    'WBC 영입':'https://community.withhive.com/MLB9IRIVALS/ko/board/9/14338',
}
OPEN_POSITIONS = {'SP','DH','LF','CF','RF','SS','RP'}


def parse_table(page):
    parser = Rows()
    parser.feed(page)
    return parser.rows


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
    ap.add_argument('--output', type=Path, default=ROOT/'src/data/portraits/portraitRoster.json')
    args = ap.parse_args()
    sheets = sheet_urls(args.book, fetch(args.book))
    counts = Counter()
    teams = defaultdict(set)
    sources = {}
    for title in [*POOLS, *CLUB_SHEETS]:
        url = sources[title] = sheets[title]
        if title in POOLS:
            records = list(read_cards(fetch(url), POOLS[title], False))
            counts |= Counter(key for key, _ in records)
        else:
            records = list(read_cards(fetch(url), {CLUB_SHEETS[title]}, True))
            for key, team in records:
                teams[key].add(team)
        if not records:
            raise ValueError(f'Empty sheet: {title}')
    def table(title):
        sources[title] = sheets[title]
        return parse_table(fetch(sheets[title]))

    positions = defaultdict(set)
    position_sheets = {'Signature':'POSITION SELECTIVE SIGNATUREP', 'WBC Signature':'POSITION SELECTIVE WORLD BASEB'}
    for grade, title in position_sheets.items():
        pos = None
        for row in table(title):
            if row and row[0] in POSITIONS:
                pos = POSITIONS[row[0]]
            elif row and row[0] == grade:
                if pos is None: raise ValueError('Missing position header')
                positions[tuple(row[:3])].add(pos)

    grade_sources = {g: [sheets[t]] for t, grades in POOLS.items() for g in grades}
    catalog = {}
    def add(grade, english, korean, clubs, count=1, theme='', pos=(), candidate=False):
        identity = [grade, english, korean]
        if theme: identity.extend([theme, *sorted(clubs)])
        ident = hashlib.sha256('\t'.join(identity).encode()).hexdigest()[:16]
        if ident in catalog:
            old = catalog[ident]
            if (grade, english, korean, theme, sorted(clubs)) != (old['grade'], old['en'], old['ko'], old.get('theme',''), old['teams']):
                raise ValueError('Card identifier collision')
            old['count'] += count
            if pos: old['positions'] = sorted(set(old.get('positions',[])) | set(pos))
            return
        catalog[ident] = dict(id=ident, grade=grade, en=english, ko=korean, count=count, teams=sorted(clubs),
                          **({'theme':theme} if theme else {}), **({'positions':sorted(pos)} if pos else {}),
                          **({'candidate':True} if candidate else {}))

    for (kind, english, korean), count in sorted(counts.items()):
        key = (kind, english, korean)
        base = kind.removeprefix('FA ')
        if kind == 'WBC Prime': base = 'WBC Signature'
        base_key = (base, english, korean)
        clubs = teams[key] or teams.get(base_key, set())
        pos = positions.get(base_key, set())
        add(kind, english, korean, clubs, count, pos=pos)
        if base in position_sheets and kind != 'WBC Prime' and pos and pos <= OPEN_POSITIONS and count == 1:
            black = kind+' Black'
            add(black, english, korean, clubs, pos=pos, candidate=True)
            grade_sources[black] = [sheets[position_sheets[base]], *BLACK_NOTICES.values()]

    combo_title = 'Combination'
    eligibility = table(combo_title)
    theme_title = 'TEAM  EMBLEM SELECTIVE MOMENT'
    moments = moment_rows(table(theme_title))
    expected = Counter(tuple(row[1:3]) for row in eligibility if row and row[0]=='Moment')
    if Counter((p['enName'],p['name']) for p in moments) != expected:
        raise ValueError('Moment themes do not match combination roster')
    grade_sources['Moment'] = [sheets[theme_title], sheets[combo_title]]
    for p in moments:
        add('Moment',p['enName'],p['name'],[p['team']],theme=p['theme'])

    archive = json.loads((ROOT/'src/data/decks/combinationPlayers.json').read_text())
    supreme = [p for p in archive['players'] if p['grade']=='supreme']
    if Counter(abbreviated(p['enName']) for p in supreme) != Counter(
            normalized(r[1]) for r in eligibility if r and r[0]=='Supreme Moment'):
        raise ValueError('Refresh the official Supreme theme roster before importing')
    grade_sources['Supreme Moment'] = [sheets[combo_title], *[s['url'] for s in archive['sources'] if s['key'].startswith('MSL')]]
    for p in supreme:
        add('Supreme Moment',p['enName'],p['name'],[p['team']],theme=p['theme'],pos=[p['position']])

    hof = json.loads((ROOT/'src/data/portraits/hofClubs.json').read_text())
    grade_sources['HOF'] = list(hof['sources'].values())
    for p in hof['players']:
        add('HOF',p['enName'],p['name'],p['teams'])
    team_sources = {grade: sheets[t] for t,grade in CLUB_SHEETS.items()}
    for grade in list(grade_sources):
        base = grade.removesuffix(' Black').removeprefix('FA ')
        if base == 'WBC Prime': base = 'WBC Signature'
        if base in team_sources:
            grade_sources[grade].append(team_sources[base])
    cards = list(catalog.values())
    data = dict(source=args.book, sheets=sources, total=sum(c["count"] for c in cards if not c.get("candidate")), gradeSources=grade_sources, cards=cards)
    dest = args.output
    temp = dest.with_suffix('.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
    temp.replace(dest)
    print(f"{data['total']} rows, {len(cards)} card labels; {sum(len(c['teams'])!=1 for c in cards)} require club verification")


if __name__ == '__main__':
    main()

"""Collect reusable Commons photo candidates and prepare selected references for illustration."""
import argparse
from contextlib import contextmanager
import fcntl
import hashlib
from html import unescape
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from time import sleep
from urllib.parse import urlencode, urlsplit

from PIL import Image
from portrait_workshop import card_record, prepare, render, write_json

AGENT = 'RivalsDeckPortraitWorkshop/1.0 (https://github.com/huniii32/mlb-rivals-deck)'
API = 'https://commons.wikimedia.org/w/api.php'
LICENSES = re.compile(r'Public domain|CC0(?: 1\.0)?|CC BY(?:-SA)? [1-4]\.0', re.I)


def plain(value):
    return ' '.join(unescape(re.sub('<[^>]+>', ' ', str(value))).split())


def fetch(url, path):
    # Keep jobs resumable if a connection drops or the process is stopped.
    subprocess.run(['curl', '--fail', '--silent', '--show-error', '--location',
                    '--proto', '=https', '--proto-redir', '=https', '--user-agent', AGENT,
                    '--retry', '2', '--max-time', '45', '--max-filesize', '16777216',
                    '--output', str(path), url], check=True)


def search(subject, club, directory):
    params = dict(action='query', format='json', generator='search', gsrnamespace=6,
                  gsrsearch=f'"{subject}" "{club}"', gsrlimit=8, prop='imageinfo',
                  iiprop='url|extmetadata|mime', iiurlwidth=800)
    with tempfile.NamedTemporaryFile(dir=directory) as temp:
        fetch(API+'?'+urlencode(params), temp.name)
        data = json.loads(Path(temp.name).read_text())
    if 'error' in data:
        raise ValueError(data['error'].get('info', 'Commons search failed'))
    results = []
    for page in sorted(data.get('query', {}).get('pages', {}).values(), key=lambda p: p['index']):
        info = page['imageinfo'][0]
        meta = {k: plain(v['value']) for k, v in info.get('extmetadata', {}).items()}
        license_name = meta.get('LicenseShortName', '')
        if info['mime'] not in ('image/jpeg', 'image/png', 'image/webp') or not LICENSES.fullmatch(license_name):
            continue
        urls = [info[k] for k in ('thumburl', 'url') if k in info]
        results.append(dict(title=page['title'], source=info['descriptionurl'], urls=urls,
                            credit=meta.get('Artist') or meta.get('Credit') or '',
                            license=license_name, licenseUrl=meta.get('LicenseUrl',''),
                            description=meta.get('ImageDescription',''), file=f"{page['pageid']}.img"))
    return results


def obtain(candidate, directory):
    dest = directory/candidate['file']
    if dest.exists():
        return dest
    for url in candidate['urls']:
        if urlsplit(url).hostname not in ('upload.wikimedia.org', 'thumb.wikimedia.org'):
            continue
        with tempfile.NamedTemporaryFile(dir=directory) as temp:
            try:
                fetch(url, temp.name)
                with Image.open(temp.name) as img:
                    if img.format not in ('JPEG','PNG','WEBP') or img.width*img.height > 40000000:
                        raise ValueError('Unsupported reference image')
                    img.verify()
                # Copy the verified bytes atomically into place.
                os.link(temp.name, dest)
                return dest
            except (ValueError, OSError, subprocess.CalledProcessError) as error:
                print(f"{candidate['title']}: {error}", file=sys.stderr)
    raise ValueError(f"Could not download {candidate['title']}")


def process(row, directory, draw):
    card = card_record(row['card'], row['team'])
    subject, club = row['subject'].strip(), row['club'].strip()
    if not subject or not club:
        raise ValueError('Provide a full player name and an English club search term')
    digest = hashlib.sha256((subject+'\n'+club).encode()).hexdigest()[:12]
    folder = directory/(card['id']+'-'+row['team']+'-'+digest)
    folder.mkdir(exist_ok=True)
    manifest = folder/'photos.json'
    if manifest.exists():
        candidates = json.loads(manifest.read_text())
    else:
        candidates = search(subject, club, folder)
        tmp = folder/'photos.tmp'
        write_json(tmp, candidates)
        tmp.replace(manifest)
        sleep(1)
    choice = row.get('photo')
    selected = None
    for candidate in candidates:
        if candidate['title'] == choice:
            selected = candidate
    if choice and not selected:
        raise ValueError(f'Selected photo missing from {manifest}')
    # Download a small shortlist plus the selected file even if it ranks lower.
    shortlist = candidates[:3]
    if selected and selected not in shortlist:
        shortlist.append(selected)
    for candidate in shortlist:
        obtain(candidate, folder)
    print(f"{subject} ({row['team']}): {len(candidates)} candidates, {len(shortlist)} photos · {manifest}", flush=True)
    if not selected:
        return False
    if not selected['credit'] and selected['license'].lower() != 'public domain':
        raise ValueError('The selected reference needs a creator credit')
    job = prepare(argparse.Namespace(card=row['card'], team=row['team'], subject=subject, mlbam=row.get('mlbam'),
                  pose=row['pose'], source=selected['source'], credit=selected['credit'] or 'Unknown',
                  license=' '.join(filter(None, [selected['license'], selected['licenseUrl']])),
                  reference=folder/selected['file'], directory=directory))
    if draw and not (job/'candidate.png').exists():
        render(job)
        return True
    return False


@contextmanager
def worker_lock(directory):
    with (directory/'.worker.lock').open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SystemExit('A worker already uses this directory')
        yield


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('queue', type=Path, help='JSON list of card, team, subject, club, optional photo and pose')
    parser.add_argument('--directory', type=Path, required=True)
    parser.add_argument('--max-renders', type=int, default=0, help='Maximum paid Images API attempts this run')
    args = parser.parse_args()
    if args.max_renders < 0 or (args.max_renders and not os.getenv('OPENAI_API_KEY')):
        parser.error('Paid rendering requires a nonnegative limit and OPENAI_API_KEY')
    args.directory.mkdir(parents=True, exist_ok=True)
    remaining, failures = args.max_renders, 0
    with worker_lock(args.directory):
        for row in json.loads(args.queue.read_text()):
            try:
                remaining -= int(process(row, args.directory, remaining > 0))
            except (KeyError, ValueError, OSError, subprocess.CalledProcessError) as error:
                # Disable further paid calls after any ambiguous failure.
                remaining = 0
                failures += 1
                print(f"{row.get('card')}: {error}", file=sys.stderr)
    return int(failures > 0)


if __name__ == '__main__':
    sys.exit(main())

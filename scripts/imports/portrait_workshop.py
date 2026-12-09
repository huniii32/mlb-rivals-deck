"""Prepare photo-backed jobs, render with OpenAI Images, and publish individually reviewed cards."""
import argparse
import base64
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from urllib.parse import urlencode, urlsplit
import unicodedata

from PIL import Image
from import_portrait_roster import ROOT


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n')


def card_record(ident, team):
    data = json.loads((ROOT/'src/data/portraits/portraitRoster.json').read_text())
    card = next((c for c in data['cards'] if c['id'] == ident), None)
    if not card or team not in card['teams']:
        raise ValueError('Choose a card ID and a club confirmed by a team-selective pack')
    return card


def name_key(name):
    return ''.join(c for c in unicodedata.normalize('NFKD', name.casefold()) if c.isalnum())


def mlb_handedness(subject, mlbam=None):
    base = 'https://statsapi.mlb.com/api/v1/people'
    if mlbam is not None and (not str(mlbam).isdigit() or int(mlbam) <= 0):
        raise ValueError('Invalid MLB player ID')
    url = f'{base}/{mlbam}' if mlbam else base+'/search?'+urlencode({'names': subject})
    output = subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                      '--max-time', '20', '--retry', '2', url])
    matches = [p for p in json.loads(output)['people']
               if any(name_key(p.get(k, '')) == name_key(subject)
                      for k in ('fullName', 'fullFMLName', 'fullFameName', 'fullLFMName'))]
    if len(matches) != 1:
        raise ValueError(f'Confirm the MLB full name and ID for {subject} before rendering')
    p = matches[0]
    throws, bats = p.get('pitchHand', {}).get('code'), p.get('batSide', {}).get('code')
    if throws not in ('R', 'L', 'S') or bats not in ('R', 'L', 'S'):
        raise ValueError(f'Missing MLB handedness for {subject}')
    return dict(mlbam=p['id'], throws=throws, bats=bats)


def hand_instructions(hands):
    sides = {'R': 'right', 'L': 'left'}
    throwing = hands['throws']
    if throwing in sides:
        glove = 'left' if throwing == 'R' else 'right'
        arm = f"Throws with anatomical {sides[throwing]} hand; fielding glove on anatomical {glove} hand."
    else:
        arm = 'Switch pitcher: use the documented throwing arm for the referenced play.'
    stance = sides.get(hands['bats'])
    bat = f"Bat from the {stance} side." if stance else 'Switch hitter: use the batting side in the reference play.'
    return f"{arm} {bat} Keep a focused, serious game expression and readable uniform lettering."


def prepare(args):
    card = card_record(args.card, args.team)
    if urlsplit(args.source).scheme != 'https':
        raise ValueError('Photo requires an HTTPS source')
    with Image.open(args.reference) as image:
        image.verify()
    hands = mlb_handedness(args.subject, args.mlbam)
    meta = dict(**hands, cardId=card['id'], team=args.team, subject=args.subject, pose=args.pose,
                source=args.source, credit=args.credit, license=args.license,
                referenceHash=hashlib.sha256(args.reference.read_bytes()).hexdigest())
    if card['grade'] == 'HOF' or card['grade'].startswith('WBC'):
        prompt = (f"Create an original detailed sports manga full-body baseball card of {args.subject}, "
                  f"{args.team}, for {card['en']} ({card['grade']}). Use the supplied photograph for "
                  f"identity, era, anatomy and uniform. Pose: {args.pose}. {hand_instructions(hands)} "
                  "Compose a new full-length action pose with cap, bat, feet and all "
                  "equipment inside a square with 8% margin. Elegant dark ink, warm cel shading, "
                  "premium abstract collectible card FX behind the isolated player, an ink-dark navy field with "
                  + ("fine gold prismatic foil shards and narrow diagonal amber energy ribbons" if card['grade'] in ('Signature', 'HOF')
                     else "cool icy cyan light trails, tiny silver sparks and thin crystalline facets")
                  + ". No scenery whatsoever: no stadium, crowd, ground, dirt, architecture or field. No captions, panels, "
                  "card frame, scores, signatures or watermark.")
    else:
        meta['framing'] = 'upper-body'
        prompt = (f"Illustrate {args.subject} in the {args.team} uniform for {card['en']}. "
                  "Use the photograph for identity, era, uniform and individual build. "
                  "Draw the entire cap, both shoulders, face, and torso down to the waist "
                  "as a single naturally proportioned athlete in a square frame. Use a focused "
                  "expression, subtle sports illustration shading and a transparent background. "
                  "Keep the thighs, legs, card frame, lettering outside the uniform and effects out of view.")
    job_id = hashlib.sha256((json.dumps(meta, sort_keys=True)+prompt).encode()).hexdigest()[:12]
    job = args.directory/(card['id']+'-'+args.team+'-'+job_id)
    job.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(args.reference, job/'reference')
    write_json(job/'job.json', meta)
    (job/'prompt.txt').write_text(prompt)
    print(job)
    return job


def render(job):
    key = os.environ.get('OPENAI_API_KEY')
    if not key:
        raise ValueError('Set OPENAI_API_KEY or render prompt.txt with the attached reference in ImageGen')
    meta = json.loads((job/'job.json').read_text())
    ref = job/'reference'
    if hashlib.sha256(ref.read_bytes()).hexdigest() != meta['referenceHash']:
        raise ValueError('The job reference has changed')
    with Image.open(ref) as im:
        fmt = im.format
    if fmt not in ('PNG','JPEG','WEBP'):
        raise ValueError('Use a PNG, JPEG or WebP reference for rendering')
    response = subprocess.run(['curl', '--fail-with-body', '--silent', '--show-error', '--max-time','300',
        'https://api.openai.com/v1/images/edits', '-H','@-', '-F','model=gpt-image-1',
        '-F',f'image=@{ref};filename=reference.{fmt.lower()};type={Image.MIME[fmt]}',
        '-F',f'prompt=<{job/"prompt.txt"}', '-F','size=1024x1024',
        *(['-F','background=transparent'] if meta.get('framing') == 'upper-body' else [])],
        input=('Authorization: Bearer '+key+'\n').encode(), stdout=subprocess.PIPE, check=True)
    image = base64.b64decode(json.loads(response.stdout)['data'][0]['b64_json'], validate=True)
    with tempfile.NamedTemporaryFile(dir=job, delete=False) as f:
        f.write(image)
    Path(f.name).replace(job/'candidate.png')
    print(job/'candidate.png')


def approve(args):
    meta = json.loads((args.job/'job.json').read_text())
    card = card_record(meta['cardId'], meta['team'])
    ident = card['id']+'-'+meta['team']
    if hashlib.sha256((args.job/'reference').read_bytes()).hexdigest()!=meta['referenceHash']:
        raise ValueError('The reference has changed since preparation')
    public = ROOT/'public/media/scout'
    public.mkdir(parents=True, exist_ok=True)
    with Image.open(args.image or args.job/'candidate.png') as im:
        if im.width != im.height or im.width < 384:
            raise ValueError('Reviewed illustration must be square and at least 384 px')
        im.thumbnail((650,650))
        with tempfile.NamedTemporaryFile(dir=public, suffix='.webp', delete=False) as f:
            im.save(f, 'WEBP', quality=88)
    art = Path(f.name)
    name = ident+'-'+hashlib.sha256(art.read_bytes()).hexdigest()[:10]+'.webp'
    art.replace(public/name)
    meta.update(file=name, reviewed=date.today().isoformat(), review=args.note)
    folder = ROOT/'src/data/portraits/reviewedPortraits'
    folder.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=folder, suffix='.tmp', delete=False) as f:
        temp = Path(f.name)
    write_json(temp, meta)
    temp.replace(folder/(ident+'.json'))
    print(name)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    subs = ap.add_subparsers(dest='action', required=True)
    prep = subs.add_parser('prepare')
    for name in ['card','team','subject','pose','source','credit','license']:
        prep.add_argument('--'+name, required=True)
    prep.add_argument('--mlbam', type=int, help='MLB player ID for disambiguation')
    prep.add_argument('--reference', type=Path, required=True)
    prep.add_argument('--directory', type=Path, required=True)
    draw = subs.add_parser('render')
    draw.add_argument('job', type=Path)
    accept = subs.add_parser('approve')
    accept.add_argument('job', type=Path)
    accept.add_argument('--image', type=Path)
    accept.add_argument('--note', required=True, help='Record your visual review of identity, uniform, handedness and cropping')
    args = ap.parse_args()
    if args.action == 'prepare': prepare(args)
    elif args.action == 'render': render(args.job)
    else: approve(args)


if __name__ == '__main__':
    main()

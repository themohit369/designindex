#!/usr/bin/env python3
"""Fill missing tool taglines from each tool site's own meta description."""
import concurrent.futures
import html
import os
import re
import urllib.request

TOOLS_DIR = os.path.join(os.path.dirname(__file__), '..', '.v0-cms', 'tools')


def parse(path):
    s = open(path).read()
    m = re.match(r'---\n(.*?)\n---', s, re.S)
    d = {}
    for line in m.group(1).splitlines():
        if ':' in line:
            k, v = line.split(':', 1)
            d[k.strip()] = v.strip().strip("'\"")
    return s, d


def clean(desc, name):
    desc = re.sub(r'\s+', ' ', html.unescape(desc)).strip()
    # Drop leading "Name - " / "Name | " prefixes.
    desc = re.sub(rf'^{re.escape(name)}\s*[-|–—:]\s*', '', desc, flags=re.I)
    # First sentence, capped.
    first = re.split(r'(?<=[.!?])\s', desc)[0].strip()
    if len(first) < 25:
        first = desc
    if len(first) > 96:
        first = first[:96].rsplit(' ', 1)[0].rstrip(' ,;:') + '…'
    first = first.rstrip('.')
    if len(first) < 20:
        return None
    return first[0].upper() + first[1:]


def fetch(item):
    slug, name, url = item
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; DesignIndex/1.0)'})
        with urllib.request.urlopen(req, timeout=10) as r:
            body = r.read(250000).decode('utf-8', 'ignore')
        m = re.search(r'<meta[^>]+(?:name="description"|property="og:description")[^>]+content="([^"]+)"', body, re.I) or \
            re.search(r'<meta[^>]+content="([^"]+)"[^>]+(?:name="description"|property="og:description")', body, re.I)
        if not m:
            return slug, None
        return slug, clean(m.group(1), name)
    except Exception:
        return slug, None


def main():
    items = []
    for f in sorted(os.listdir(TOOLS_DIR)):
        if not f.endswith('.md'):
            continue
        _, d = parse(os.path.join(TOOLS_DIR, f))
        if not d.get('tagline') and d.get('url', '').startswith('http'):
            items.append((f[:-3], d['name'], d['url']))
    print(f'{len(items)} tools missing taglines', flush=True)
    done = filled = 0
    with concurrent.futures.ThreadPoolExecutor(16) as ex:
        for slug, tagline in ex.map(fetch, items):
            done += 1
            if tagline:
                path = os.path.join(TOOLS_DIR, slug + '.md')
                s, _ = parse(path)
                safe = tagline.replace("'", "''")
                s = s.replace('\n---', f"\ntagline: '{safe}'\n---", 1)
                open(path, 'w').write(s)
                filled += 1
            if done % 200 == 0:
                print(f'{done}/{len(items)} checked, {filled} filled', flush=True)
    print(f'DONE filled={filled} of {len(items)}', flush=True)


if __name__ == '__main__':
    main()

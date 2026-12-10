#!/usr/bin/env python3
"""Build store packages from this folder.

  python3 extension/build.py

dist/cadcraft-extension-v<version>.zip          -> Chrome Web Store (manifest.json as is)
dist/cadcraft-extension-firefox-v<version>.zip  -> addons.mozilla.org (adds gecko settings)
"""
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FILES = ['popup.html', 'popup.css', 'popup.js', 'data.js']
DIRS = ['icons', '_locales']

GECKO = {
    'gecko': {
        'id': '{2e5819ae-ce4c-48c2-be64-5001e0fd5ef2}',
        # data_collection_permissions is supported from Firefox 140 (desktop) / 142 (Android)
        'strict_min_version': '140.0',
        'data_collection_permissions': {'required': ['none']},
    },
    'gecko_android': {'strict_min_version': '142.0'},
}


def build(target: str) -> Path:
    manifest = json.loads((ROOT / 'manifest.json').read_text())
    version = manifest['version']
    if target == 'firefox':
        manifest['browser_specific_settings'] = GECKO
        out = ROOT / 'dist' / f'cadcraft-extension-firefox-v{version}.zip'
    else:
        out = ROOT / 'dist' / f'cadcraft-extension-v{version}.zip'
    out.parent.mkdir(exist_ok=True)
    out.unlink(missing_ok=True)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('manifest.json', json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
        for f in FILES:
            z.write(ROOT / f, f)
        for d in DIRS:
            for p in sorted((ROOT / d).rglob('*')):
                if p.is_file() and p.name != '.DS_Store':
                    z.write(p, p.relative_to(ROOT).as_posix())
    return out


if __name__ == '__main__':
    for t in ('chrome', 'firefox'):
        print(build(t))

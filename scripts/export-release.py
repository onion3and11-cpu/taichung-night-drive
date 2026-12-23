"""Create the requested portable release ZIP from tracked, non-secret project files."""
from pathlib import Path
import subprocess
import sys
import zipfile
import json

root = Path(__file__).resolve().parents[1]
destination = Path(sys.argv[1]).resolve()
version = sys.argv[2] if len(sys.argv) > 2 else 'v3.10'
assert all(c.isalnum() or c in '._-' for c in version)
prefix = f'taichung-night-drive-{version}/'
destination.parent.mkdir(parents=True, exist_ok=True)
files = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for relative in sorted(files):
        if not relative or relative.startswith(('.git', '.openai/', 'node_modules/')):
            continue
        path = root / relative
        if path.is_file() and path != destination:
            archive.write(path, prefix + relative)
    commit = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root).decode().strip()
    archive.writestr(prefix + 'RELEASE.json', json.dumps({'version': version, 'commit': commit, 'website': 'https://taichung-night-drive.onion3and11.chatgpt.site'}, ensure_ascii=False, indent=2) + '\n')
with zipfile.ZipFile(destination) as archive:
    assert archive.testzip() is None
    assert prefix + 'dist/index.html' in archive.namelist()
    print(f'{destination}\n{len(archive.namelist())} files; {destination.stat().st_size} bytes')

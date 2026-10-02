from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
entries=json.loads((root/'docs/inventory/source-manifest.json').read_text())
missing=[]; changed=[]
for e in entries:
 p=root/e['path']
 if not p.is_file(): missing.append(e['path'])
 elif hashlib.sha256(p.read_bytes()).hexdigest()!=e['sha256']: changed.append(e['path'])
print(json.dumps({'tracked_files':len(entries),'missing':missing,'modified_since_packaging':changed},indent=2))
if missing: raise SystemExit(1)
# Changed hashes are expected during development; missing tracked source is not.

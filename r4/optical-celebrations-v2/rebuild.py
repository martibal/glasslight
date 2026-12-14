from pathlib import Path
import hashlib, json, sys
root = Path(__file__).resolve().parent
m = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
out = Path(sys.argv[1]) if len(sys.argv)>1 else root / m["filename"]
tmp = out.with_name(out.name + ".tmp")
digest = hashlib.sha256()
size = 0
try:
    with tmp.open("wb") as f:
        for part in m["parts"]:
            b = (root / part["path"]).read_bytes()
            sha = hashlib.sha1(b"blob " + str(len(b)).encode() + b"\0" + b).hexdigest()
            if sha != part["git_blob_sha"]:
                raise ValueError("Blob mismatch: " + part["path"])
            f.write(b)
            digest.update(b)
            size += len(b)
    if size != m["size"] or digest.hexdigest() != m["sha256"]:
        raise ValueError("HTML checksum mismatch")
    tmp.replace(out)
    print("Verified:", out, digest.hexdigest())
finally:
    if tmp.exists():
        tmp.unlink()

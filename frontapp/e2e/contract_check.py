"""Static check: every API call in the frontend must match a route in the backend controllers.
Run from the SKP-Shopping-Frontend folder (the backend folder must sit beside it, as in the ZIP)."""
import re, glob, pathlib, sys

backend = {}
for f in glob.glob("../SKP-Shopping-Backend/src/main/java/**/controller/*.java", recursive=True):
    src = pathlib.Path(f).read_text(encoding="utf-8")
    base = re.search(r'@RequestMapping\(\s*(?:value\s*=\s*)?"([^"]*)"', src)
    base = base.group(1) if base else ""
    for m in re.finditer(r'@(Get|Post|Put|Patch|Delete)Mapping(?:\(\s*(?:value\s*=\s*|path\s*=\s*)?(?:"([^"]*)")?[^)]*\))?', src):
        backend.setdefault(m.group(1).upper(), set()).add((base + (m.group(2) or "")).rstrip("/") or "/")

calls = set()
for f in glob.glob("src/**/*.js*", recursive=True):
    for m in re.finditer(r'API\.(get|post|put|patch|delete)\(\s*[`"]([^`"]+)[`"]', pathlib.Path(f).read_text(encoding="utf-8")):
        path = re.sub(r"\$\{[^}]*\}", "{x}", m.group(2).split("?")[0])
        calls.add((m.group(1).upper(), "/api" + (path if path.startswith("/") else "/" + path)))

def matches(verb, path):
    for c in backend.get(verb, set()):
        if c == path or re.fullmatch(re.sub(r"\\\{[^}]*\\\}", "[^/]+", re.escape(c)), path):
            return True
    return False

missing = sorted(c for c in calls if not matches(*c))
print(f"frontend API calls: {len(calls)}; backend routes: {sum(len(v) for v in backend.values())}")
print("calls without a backend route:", len(missing))
for m in missing:
    print("  ", m)
sys.exit(1 if missing else 0)

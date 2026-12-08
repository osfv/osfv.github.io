"""Check the two public pages against the site's single /* header rule."""
import sys
from pathlib import Path
from urllib.request import urlopen


def main():
    origin = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "https://iqad.me"
    config = Path(__file__).resolve().parent.parent / "_headers"
    rule, *lines = config.read_text(encoding="utf-8").splitlines()
    if rule != "/*" or not lines:
        raise SystemExit("Expected a site-wide /* rule in _headers")
    expected = dict(line.strip().split(": ", 1) for line in lines)
    failures = []
    for path in ("/", "/now"):
        url = origin + path
        with urlopen(url, timeout=15) as response:
            for name, value in expected.items():
                actual = response.headers.get_all(name, [])
                if actual != [value]:
                    failures.append(f"{url}  {name}: {actual or 'missing'} (expected {value})")
    if failures:
        raise SystemExit("\n".join(failures))
    print(f"{origin}/ and /now match _headers")


if __name__ == "__main__":
    main()

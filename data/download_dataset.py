"""Download the dataset into data/raw. Run: uv run python -m data.download_dataset"""

import hashlib
import io
import urllib.request
import zipfile
from pathlib import Path

URL = "https://d2ufls9ug2ki79.cloudfront.net/uploaded/1797832421911-twiggy_genie_v1.zip"
# The exact file we inspected. A changed file must be looked at again before use.
SHA256 = "c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f"
FILES = ("restaurants.json", "dishes.json", "intents.json")
RAW_DIR = Path(__file__).parent / "raw"


def download() -> None:
    with urllib.request.urlopen(URL, timeout=60) as response:
        content = response.read()
    if hashlib.sha256(content).hexdigest() != SHA256:
        raise SystemExit("The dataset has changed since we inspected it. Not using it.")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(content)) as archive:
        # Read only the files we expect, by name, rather than unpacking everything.
        for name in FILES:
            (RAW_DIR / name).write_bytes(archive.read(f"twiggy_genie_v1/{name}"))
    print(f"Saved {', '.join(FILES)} to {RAW_DIR}")


if __name__ == "__main__":
    download()

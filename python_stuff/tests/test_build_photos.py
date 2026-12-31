import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path

from PIL import Image

SCRIPT = Path(__file__).resolve().parents[1] / "build_photos.py"


class BuildPhotosTest(unittest.TestCase):
    def test_builds_folder_and_skips_existing_outputs(self):
        with tempfile.TemporaryDirectory() as tmp:
            source = Path(tmp) / "source"
            output = Path(tmp) / "photos"
            source.mkdir()

            image_path = source / "puppy.jpg"
            Image.new("RGB", (1200, 800), color=(220, 38, 38)).save(image_path)
            timestamp = datetime(2020, 5, 15, 12, 0, 0).timestamp()
            os.utime(image_path, (timestamp, timestamp))

            result = subprocess.run(
                [sys.executable, str(SCRIPT), "--dir", str(source), "--out", str(output)],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr + result.stdout)

            manifest_path = output / "manifest.json"
            self.assertTrue(manifest_path.exists())
            manifest = json.loads(manifest_path.read_text())

            self.assertEqual(set(manifest), {"photos", "timeline", "generated_at", "total_photos"})
            self.assertEqual(manifest["total_photos"], 1)
            self.assertEqual(manifest["timeline"], [{"year": 2020, "count": 1}])

            photo = manifest["photos"][0]
            self.assertEqual(
                set(photo),
                {
                    "id", "year", "month", "filename", "path", "sizes",
                    "dimensions", "timestamp", "blur_hash", "size",
                },
            )
            self.assertEqual(photo["year"], 2020)
            self.assertEqual(photo["month"], 5)
            self.assertEqual(photo["id"], "media/2020/05/" + photo["id"].rsplit("/", 1)[1])
            self.assertEqual(photo["path"], f"media/2020/05/{photo['id'].rsplit('/', 1)[1]}_large.webp")
            self.assertEqual(set(photo["sizes"]), {"small", "medium", "large"})
            self.assertTrue(photo["blur_hash"])
            self.assertIsNotNone(photo["timestamp"])

            total_size = 0
            for path in photo["sizes"].values():
                file_path = output / path
                self.assertTrue(file_path.exists(), path)
                total_size += file_path.stat().st_size
            self.assertEqual(photo["size"], total_size)
            self.assertEqual(set(photo["dimensions"]), {"small", "medium", "large"})

            base_name = photo["id"].rsplit("/", 1)[1]
            thumbnail = output / "thumbnails/2020/05" / f"{base_name}.webp"
            self.assertTrue(thumbnail.exists())

            metadata = json.loads((output / "metadata.json").read_text())
            self.assertIn(photo["path"], metadata["files"])
            self.assertEqual(metadata["files"][photo["path"]]["year"], 2020)

            mtimes = {
                path: path.stat().st_mtime_ns
                for path in output.rglob("*")
                if path.is_file() and path.name != "manifest.json"
            }

            rerun = subprocess.run(
                [sys.executable, str(SCRIPT), "--dir", str(source), "--out", str(output)],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(rerun.returncode, 0, rerun.stderr + rerun.stdout)
            self.assertIn("Skipping existing output", rerun.stdout)

            for path, mtime in mtimes.items():
                self.assertEqual(path.stat().st_mtime_ns, mtime, path)

            rerun_manifest = json.loads(manifest_path.read_text())
            self.assertEqual(rerun_manifest["photos"], manifest["photos"])
            self.assertEqual(rerun_manifest["timeline"], manifest["timeline"])


if __name__ == "__main__":
    unittest.main()

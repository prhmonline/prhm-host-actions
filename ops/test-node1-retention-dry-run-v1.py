import datetime as dt
import hashlib
import importlib.util
import pathlib
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("retention", str(pathlib.Path(__file__).with_name("node1-retention-dry-run-v1.py")))
r = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r)

class Tests(unittest.TestCase):
    def setUp(self):
        self.names = [(dt.datetime(2026, 11, 30) - dt.timedelta(days=i)).strftime("%Y%m%dT000000Z") for i in range(80)]
        self.pin = self.names[-1]

    def test_partition(self):
        keep, candidates = r.plan(self.names, [self.pin])
        self.assertEqual(set(keep) | set(candidates), set(self.names))
        self.assertFalse(set(keep) & set(candidates))
        self.assertIn(self.pin, keep)
        for label, count in (("DAILY",14),("WEEKLY",6),("MONTHLY",3)):
            self.assertEqual(sum(label in v for v in keep.values()),count)

    def test_duplicate_day_floor(self):
        with self.assertRaisesRegex(ValueError,"DAILY_FLOOR"):
            r.plan(["20261130T%06dZ" % i for i in range(14)], ["20261130T000000Z"])

    def test_pin_missing(self):
        with self.assertRaisesRegex(ValueError,"PIN_MISSING"):
            r.plan(self.names, ["20200101T000000Z"])

    def test_invalid_date(self):
        with self.assertRaises(ValueError):
            r.parse_name("20260230T000000Z")

    def test_path_escape(self):
        with self.assertRaisesRegex(ValueError,"BAD_NAME"):
            r.parse_name("../x")

    def fixture(self, path):
        p = path / self.names[0]
        (p/"db").mkdir(parents=True)
        (p/"files").mkdir()
        for f in r.FILES:
            (p/f).write_bytes(b"fixture")
        (p/"MANIFEST").write_text("schema=prhm.node1-hostdata-snapshot.v1\nhost=server1.prhm.ir\ncreated_utc="+p.name+"\ncoverage=host_db_and_site_files_only\n")
        (p/"COMPLETE").touch()
        (p/"SHA256SUMS").write_text("".join(hashlib.sha256((p/f).read_bytes()).hexdigest()+"  "+f+"\n" for f in r.FILES))
        return p

    def test_checksum(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(pathlib.Path(d))
            with patch.object(r,"trusted"):
                r.verify(p)
                (p/"db/all-databases.sql.gz").write_bytes(b"broken")
                with self.assertRaisesRegex(ValueError,"CHECKSUM_MISMATCH"):
                    r.verify(p)

    def test_checksum_path_escape(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(pathlib.Path(d))
            with (p/"SHA256SUMS").open("a") as f:
                f.write("0"*64+"  ../../outside\n")
            with patch.object(r,"trusted"):
                with self.assertRaisesRegex(ValueError,"CHECKSUM_PATH"):
                    r.verify(p)

    def test_missing_checksum_entry(self):
        with tempfile.TemporaryDirectory() as d:
            p = self.fixture(pathlib.Path(d))
            f=p/"SHA256SUMS"
            f.write_text("\n".join(f.read_text().splitlines()[:-1])+"\n")
            with patch.object(r,"trusted"):
                with self.assertRaisesRegex(ValueError,"CHECKSUM_INVENTORY"):
                    r.verify(p)

    def test_mount_guard(self):
        with patch.object(pathlib.Path,"read_text",return_value="1 0 0:1 / /fixture/snapshot rw - xfs /dev/x rw"):
            with self.assertRaisesRegex(ValueError,"NESTED_MOUNT"):
                r.mount_guard(pathlib.Path("/fixture"))

    def test_symlink(self):
        with tempfile.TemporaryDirectory() as d:
            p=pathlib.Path(d).resolve()
            (p/"target").touch()
            (p/"link").symlink_to(p/"target")
            with self.assertRaisesRegex(ValueError,"UNTRUSTED_PATH"):
                r.trusted(p/"link")

if __name__ == "__main__":
    unittest.main(verbosity=2)

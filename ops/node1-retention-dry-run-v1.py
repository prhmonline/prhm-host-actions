#!/usr/bin/env python3
"""Node1 retention planner. Python 3.6; strictly read-only, no apply mode."""
import argparse
import datetime as dt
import fcntl
import hashlib
import json
import os
import pathlib
import re
import socket
import stat
import subprocess
import sys

ROOT = pathlib.Path("/var/backups/prhm-node1-hostdata-v1")
LAST = pathlib.Path("/var/log/prhm-backup-assurance/node1-hostdata-v1/last.json")
LOCK = pathlib.Path("/run/lock/prhm-node1-hostdata-v1.lock")
SUP = pathlib.Path("/usr/local/sbin/prhm-node1-hostdata-supervisor")
NAME = re.compile(r"20[0-9]{6}T[0-9]{6}Z")
FILES = ("MANIFEST", "db/database_names.txt", "db/all-databases.sql.gz",
         "files/node1-hostdata.tar.zst", "files/coverage-proof.json")
UNITS = ("prhm-node1-hostdata-backup.service", "prhm-node1-hostdata-health.service")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def parse_name(name):
    require(bool(NAME.fullmatch(name)), "BAD_NAME")
    return dt.datetime.strptime(name, "%Y%m%dT%H%M%SZ")


def plan(names, pins):
    items = sorted([(parse_name(n), n) for n in names], reverse=True)
    require(len({d.date() for d, n in items}) >= 14, "DAILY_FLOOR")
    require(bool(pins) and set(pins).issubset(names), "PIN_MISSING")
    keep = {}
    def select(rows, limit, key, label):
        seen = set()
        for d, n in rows:
            k = key(d)
            if k in seen:
                continue
            if len(seen) == limit:
                break
            seen.add(k)
            keep.setdefault(n, []).append(label)
    select(items, 14, lambda d: d.date(), "DAILY")
    select([x for x in items if x[1] not in keep], 6,
           lambda d: d.isocalendar()[:2], "WEEKLY")
    select(items, 3, lambda d: (d.year, d.month), "MONTHLY")
    for n in pins:
        keep.setdefault(n, []).append("PINNED")
    return keep, sorted(set(names) - set(keep))


def trusted(p, directory=False):
    st = p.lstat()
    require(p.resolve() == p and st.st_uid == 0 and not st.st_mode & 0o022,
            "UNTRUSTED_PATH")
    require(stat.S_ISDIR(st.st_mode) if directory else stat.S_ISREG(st.st_mode),
            "UNEXPECTED_FILE_TYPE")


def sha(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def verify(p):
    trusted(p, True)
    trusted(p / "db", True)
    trusted(p / "files", True)
    trusted(p / "COMPLETE")
    trusted(p / "SHA256SUMS")
    entries = {}
    for line in (p / "SHA256SUMS").read_text(encoding="ascii").splitlines():
        m = re.fullmatch(r"([0-9a-f]{64}) [ *](.+)", line)
        require(m is not None, "CHECKSUM_FORMAT")
        digest, name = m.groups()
        require(name in FILES and name not in entries, "CHECKSUM_PATH")
        entries[name] = digest
    require(set(entries) == set(FILES), "CHECKSUM_INVENTORY")
    for name in FILES:
        trusted(p / name)
        require(sha(p / name) == entries[name], "CHECKSUM_MISMATCH")
    manifest = {}
    for line in (p / "MANIFEST").read_text(encoding="utf8").splitlines():
        k, v = line.split("=", 1)
        require(k not in manifest, "MANIFEST_DUPLICATE")
        manifest[k] = v
    require(manifest.get("schema") == "prhm.node1-hostdata-snapshot.v1"
            and manifest.get("host") == "server1.prhm.ir"
            and manifest.get("created_utc") == p.name
            and manifest.get("coverage") == "host_db_and_site_files_only",
            "MANIFEST_BINDING")


def idle():
    for unit in UNITS:
        state = subprocess.check_output(
            ["/usr/bin/systemctl", "show", unit, "-p", "ActiveState", "--value"],
            universal_newlines=True, timeout=10).strip()
        require(state in ("inactive", "failed"), "SERVICE_BUSY")


def mount_guard(root):
    for line in pathlib.Path("/proc/self/mountinfo").read_text().splitlines():
        path = line.split()[4]
        require(not path.startswith(str(root) + "/"), "NESTED_MOUNT")


def inventory(root):
    names, excluded = [], []
    for p in sorted(root.iterdir()):
        if not NAME.fullmatch(p.name):
            excluded.append(p.name)
            continue
        parse_name(p.name)
        trusted(p, True)
        for sub in ("db", "files"):
            trusted(p / sub, True)
        for f in FILES + ("COMPLETE", "SHA256SUMS"):
            trusted(p / f)
        names.append(p.name)
    return names, excluded


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", required=True)
    parser.add_argument("--pin", action="append", required=True)
    parser.add_argument("--supervisor-sha256", required=True)
    args = parser.parse_args()
    require(os.geteuid() == 0 and socket.gethostname() == "server1.prhm.ir",
            "IDENTITY")
    trusted(ROOT, True)
    trusted(SUP)
    require(re.fullmatch(r"[0-9a-f]{64}", args.supervisor_sha256)
            and sha(SUP) == args.supervisor_sha256, "SUPERVISOR_PIN")
    trusted(LAST.parent, True)
    trusted(LAST)
    trusted(LOCK)
    with LOCK.open("rb") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        idle()
        mount_guard(ROOT)
        before = LAST.read_bytes()
        proof = json.loads(before.decode("utf8"))
        require(proof.get("schema") == "prhm.node1-hostdata-supervisor.v1"
                and proof.get("status") == "PASS"
                and proof.get("runner_exit_code") == 0
                and proof.get("snapshot_sha256_verified") is True,
                "SUPERVISOR_PROOF")
        checked = subprocess.check_output([str(SUP), "--check"], timeout=180)
        health = json.loads(checked.decode("utf8"))
        require(health.get("status") == "PASS" and health.get("ok") is True
                and health.get("checks", {}).get("snapshot_reverified_sha256") is True,
                "HEALTH_PROOF")
        names, excluded = inventory(ROOT)
        require(proof.get("snapshot") == max(names), "LATEST_BINDING")
        keep, candidates = plan(names, args.pin)
        for n in sorted(keep):
            verify(ROOT / n)
        idle()
        mount_guard(ROOT)
        require(before == LAST.read_bytes() and names == inventory(ROOT)[0],
                "STATE_CHANGED")
        v = os.statvfs(str(ROOT))
        free = v.f_bavail * v.f_frsize
        print(json.dumps({"schema":"prhm.node1-retention-dry-run.v1",
            "status":"PASS", "mode":"DRY_RUN", "keep":keep,
            "candidates":candidates, "excluded":excluded,
            "verified_keep":len(keep), "free_bytes":free,
            "disk_warning":free < 96*1024**3,
            "disk_critical":free < 64*1024**3,
            "offsite_proven":proof.get("independent_physical_offsite") is True,
            "deletion_enabled":False, "deleted":0}, sort_keys=True))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        # Do not include arbitrary path, SQL or subprocess output.
        print(json.dumps({"status":"BLOCKED","mode":"DRY_RUN",
            "reason":str(exc) if type(exc) is ValueError and
            re.fullmatch(r"[A-Z_]+",str(exc)) else type(exc).__name__,
            "deleted":0}, sort_keys=True))
        sys.exit(3)

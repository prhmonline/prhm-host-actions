#!/usr/bin/python3
"""Node1 rolling 168-hour retention; explicit dry-run or apply."""
import argparse
import datetime as dt
import fcntl
import importlib.util
import json
import os
import pathlib
import shutil
import socket
import subprocess
import sys
import time

ENGINE = pathlib.Path("/usr/local/libexec/prhm-node1-retention-dry-run-v1.py")
ENGINE_SHA = "fb878f984b52e69026fe12a845720c3514586dbf5224e3ac2b86da2a74353075"
SUP_SHA = "7fe1232379cef1435e765cc6f03a02585a8e511c844648dee309d094c07c4df9"
PREFIX = ".retention-delete-"

def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)

def plan(names, now):
    parsed = [(dt.datetime.strptime(n, "%Y%m%dT%H%M%SZ"), n) for n in names]
    require(bool(parsed), "NO_SNAPSHOTS")
    require(all(t <= now for t, n in parsed), "FUTURE_SNAPSHOT")
    cutoff = now - dt.timedelta(hours=168)
    keep = sorted(n for t,n in parsed if t >= cutoff)
    old = sorted(n for t,n in parsed if t < cutoff)
    require(max(names) in keep, "NO_FRESH_SNAPSHOT")
    require(len({t.date() for t,n in parsed if n in keep}) >= 3, "MINIMUM_DATES")
    return keep, old

def cmd(*args):
    return subprocess.check_output(args, universal_newlines=True, timeout=15).strip()

def idle(r):
    for unit in r.UNITS:
        require(cmd("/usr/bin/systemctl","show",unit,"-p","ActiveState","--value") == "inactive", "SERVICE_BUSY")
        require(cmd("/usr/bin/systemctl","show",unit,"-p","Result","--value") == "success", "SERVICE_FAILED")
    value = cmd("/usr/bin/systemctl","show","prhm-node1-hostdata-backup.timer","-p","NextElapseUSecRealtime","--value")
    epoch = int(cmd("/usr/bin/date","-d",value,"+%s"))
    require(epoch-time.time() > 900, "BACKUP_TIMER_TOO_CLOSE")

def emit(**data):
    print(json.dumps(data, sort_keys=True), flush=True)

def main():
    p = argparse.ArgumentParser()
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--apply", action="store_true")
    a = p.parse_args()
    require(os.geteuid()==0 and socket.gethostname()=="server1.prhm.ir", "IDENTITY")
    import hashlib
    st = ENGINE.lstat()
    require(ENGINE.resolve()==ENGINE and st.st_uid==0 and not st.st_mode & 0o022 and ENGINE.is_file(), "ENGINE_TRUST")
    require(hashlib.sha256(ENGINE.read_bytes()).hexdigest()==ENGINE_SHA, "ENGINE_PIN")
    spec = importlib.util.spec_from_file_location("retention_base", str(ENGINE))
    r = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(r)
    for path in (r.ROOT, r.LAST.parent):
        r.trusted(path, True)
    for path in (r.LOCK, r.SUP, r.LAST):
        r.trusted(path)
    require(r.sha(r.SUP)==SUP_SHA,"SUPERVISOR_PIN")
    with r.LOCK.open("rb") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        idle(r)
        r.mount_guard(r.ROOT)
        before=r.LAST.read_bytes()
        proof=json.loads(before.decode("utf8"))
        require(proof.get("schema")=="prhm.node1-hostdata-supervisor.v1" and proof.get("status")=="PASS" and proof.get("runner_exit_code")==0 and proof.get("snapshot_sha256_verified") is True,"BACKUP_PROOF")
        health=json.loads(subprocess.check_output([str(r.SUP),"--check"],timeout=180).decode("utf8"))
        require(health.get("ok") is True and health.get("status")=="PASS" and health.get("checks",{}).get("snapshot_reverified_sha256") is True,"HEALTH_PROOF")
        names, excluded=r.inventory(r.ROOT)
        require(not any(n.startswith(PREFIX) for n in excluded), "UNFINISHED_DELETE")
        require(bool(names) and proof.get("snapshot")==max(names),"LATEST_BINDING")
        keep, old=plan(names,dt.datetime.utcnow())
        for n in keep:
            r.verify(r.ROOT/n)
        idle(r)
        r.mount_guard(r.ROOT)
        require(before==r.LAST.read_bytes() and (names,excluded)==r.inventory(r.ROOT),"STATE_CHANGED")
        require(shutil.rmtree.avoids_symlink_attacks,"RMTREE_UNSAFE")
        emit(status="VERIFIED",mode="APPLY" if a.apply else "DRY_RUN",keep=keep,candidates=old,excluded=excluded,verified_keep=len(keep))
        deleted=[]
        if a.apply:
            for n in old:
                idle(r)
                r.mount_guard(r.ROOT)
                require(before==r.LAST.read_bytes(),"PROOF_CHANGED")
                require(r.inventory(r.ROOT)==([x for x in names if x not in deleted],excluded),"INVENTORY_CHANGED")
                target=r.ROOT/n
                tomb=r.ROOT/(PREFIX+n)
                r.trusted(target,True)
                require(not os.path.lexists(str(tomb)),"TOMBSTONE_EXISTS")
                emit(status="DELETE_BEGIN",snapshot=n)
                target.rename(tomb)
                shutil.rmtree(str(tomb))
                deleted.append(n)
                emit(status="DELETED",snapshot=n)
        v=os.statvfs(str(r.ROOT))
        emit(status="PASS",mode="APPLY" if a.apply else "DRY_RUN",deleted=len(deleted),free_gib=round(v.f_bavail*v.f_frsize/1024**3,2),offsite_proven=False)
    return 0

if __name__=="__main__":
    try:
        sys.exit(main())
    except Exception as e:
        emit(status="BLOCKED",reason=str(e) if type(e) is RuntimeError else type(e).__name__)
        sys.exit(3)

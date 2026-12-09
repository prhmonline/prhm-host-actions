# PRHM Permanent Execution Platform — reusable operation standard (design only)

This proposal extends the existing Registrar / Agent 3 / Approval Center / Universal Installer. It creates no alternate installer or privilege boundary. It is not approval, registration or installation.

## Bootstrap prerequisites (one-time, separate from project onboarding)

- Immutable bootstrap source and evidence inventory; independent review of exact final code and private owner diffs.
- Provider-console trust anchor and supported initial authorization binding, not the downstream project manifest (which intentionally forbids self-registration). No fabricated approval or bypass.
- Re-attest four live owners and metadata, privately derive candidate files; stage exact sources and manifest with verified SHA256. Historical owner pins are not fresh attestations.
- Isolated actual service clone with authenticated Approval Center and MCP discovery, no production routes or secrets copied into public CI; negative/replay/expiry and rollback evidence.
- Explicit fresh approved critical L4, existing journaled transaction, verified rollback and health; install only through official trust path. Until all pass, NO-GO.

## Reusable bounded operation families

| Family | Input and scope | Required evidence | Authorization |
| --- | --- | --- | --- |
| Development | registered project, reviewed dev repository/branch, isolated worktree; no live owner writes | diff, commit, tests | existing dev policy |
| CI | registered project and immutable candidate SHA, named suite and bounded resources; no arbitrary commands | run ID, results, cleanup | existing CI policy |
| Backup | fixed project profile and destination, retention and resource bounds | checksum, restore readiness, timestamp | existing backup policy; new/critical scope separate |
| Deploy | registered release profile, immutable reviewed commit+manifest, preimages, backup | preflight, health, data checks, rollback | exact existing signed L4 when required |
| Rollback | same release transaction and recorded preimage, scoped recovery | restored hash and health, audit | existing rollback policy; no unrelated mutation |
| Monitoring | fixed read-only profile, bounded metrics and redacted logs | freshness, status, alerts | existing read-only policy |

Each family is a contract for separately reviewed, registered fixed actions, not a generic command runner. Project and operation parameters must be validated against installed allowlists; authorization is determined by trusted policy, not caller fields. No arbitrary command/path/SQL/host/service, no unbounded write access. Existing approvals must remain scope-bound, expiring, single-use where required; no blanket permanent L4.

## Acceptance

After the official registrar is actually installed, register a separately reviewed fixed inactive-slot acceptance action for sshagent PR #55 at ae4da2538ab9f83265c504ae61996243ed8909e3. Verify isolated identity, read-only tests and real audit, no active routing/state change, cleanup. Then pilot each family on a non-production registered project. Do not mark the platform operational until actual registration and acceptance evidence exists.

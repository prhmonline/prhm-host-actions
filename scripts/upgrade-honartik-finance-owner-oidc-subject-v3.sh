#!/usr/bin/env bash
# Finance owner identity-only v3: exact GitHub OIDC subject compatibility.
# Explicit ticket-print-security upgrade from the verified installed v3.
# Both modes remain identity-only; neither supplies deployment admission.
# Never executes a finance release, changes sudo, alters the wallet or
# deletes a pending/inbox/consumed proof.
set -Eeuo pipefail
umask 077
[[ "$EUID" -eq 0 && "$(hostname -f)" == 'prhm-production.prhm.ir' ]] || {
 echo 'FINANCE_SUBJECT_UPGRADE=BLOCKED root_host';exit 11;
}
PIN="${INSTALL_SOURCE_SHA:?reviewed merged main SHA required}"
PROFILE="${1:-historical-finance}"
[[ $# -le 1 ]] || exit 12
case "$PROFILE" in
 historical-finance)
  PREV=133d51f0b9a4d6cb2c8385414a3b5f400ba26003
  OLD_WORKFLOW=10efc3fd5ca274ca718204dc821ccae8531a8599
  OLD_IDENTITY_HASH=552f1d5bbedf298308ff217764235d273d3b66af799986861ae40646fb82f601
  LIVE_BASE=4ac602e874a128c3328f27f3dab473857512cdbf
  ;;
 ticket-print-security)
  PREV=4410fc559c15690e7cdaa68884f9bda642e68dbe
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=dd84608760c374ad95f1056ac9f2dd27e22b52c46f4943fbfc567e7196bb556c
  LIVE_BASE=d9993843ed27a78975d4d04be541f9b9e59cb92f
  ;;
 one-native-checkout)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=8283e83b453947fa7cc1a94f1b70772ecb0b1eb0
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=1bd0ead21b604274f6c01cacf45aafdf20fdfad26583383518788bfe04d4baf0
  LIVE_BASE=7b1d93013baae09c442fc0a74a8a7d54fff3c317
  ;;
 v16-codec)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=fb3b9a54be0a294948c38f8be840e85719bb33f1
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=633d86ded1aa0cbe2cb6c5787fa26dd838ab137bfd5df846161025c0d8e6de0a
  LIVE_BASE=6bca1ec06f93ef29dc11eb690d844ddac2019cd0
  ;;
 event-index-v3)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=ceb9dd543e1f1b861c982a9f4c2e09a76e3bd0c9
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=13f4b2a95c81efe28048aef7d070680b0afca987094c36310493725d5804a79f
  LIVE_BASE=b44b064eb6947773697d99555f9880bfb8c36bca
  ;;
 anti-crash-v4)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=63e66ff2eaa26557e454e9c7faadbe6754afdbf2
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=8a3bc4bfd4d69ab571808257de1c9ab8af165da3f857720f20cdc962da8f46cc
  LIVE_BASE=6b519c66d5a0c22c4147ca00395232d9cc3f0d62
  ;;
 p127-native-coupon-payment)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=adb50590cd680225c303abf0cd42b9791feafd84
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=bca16a7c07ac93812488aebcd85348149f802d11d2ef1509b3d854e0b8b6eb86
  LIVE_BASE=a869acbfb8488a3d3c76c7d04e2fe3147915ca9e
  ;;
 p129-reservation-checkout)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=a3ca9238531b92529c433c97a10d64088b2be4eb
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=de179f4ad0f9e566bbdf22fd5c4df61d5e740bc6ba6db2b1b4f6e8ba77798a06
  LIVE_BASE=ae08f349d793134de569c225f84554d95705ac3c
  ;;
 p125-native-theater-scope)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=ec3f99136bc5774acb291048fdec6fdf850af284
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=f1bcc44f818333b9ba8b5799c6afbf38f1582534efdb08c136a8748a87b53ce6
  LIVE_BASE=fa199d941a6e033ef1ee40f5d732d2902bf85bc0
  ;;
 v4-p076-integrated)
  [[ -z "${SUDO_USER:-}${SUDO_UID:-}${SUDO_GID:-}" ]] || exit 12
  PREV=b288b6d627bd5fefdec0457417a8d693420bb5ad
  OLD_WORKFLOW="$PREV"
  OLD_IDENTITY_HASH=3f9c6144e62a932cc5a363a2fce3fa743b65a181631725cae1e28c0ea2c75c5d
  LIVE_BASE=b3810bc6eba951d048248e5e7ab2b2f1051862ca
  ;;
 *) echo 'FINANCE_SUBJECT_UPGRADE=BLOCKED unknown_profile'; exit 12 ;;
esac
[[ "$PIN" =~ ^[a-f0-9]{40}$ && "$PIN" != "$PREV" ]] || exit 12
ROOT="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
[[ -d "$ROOT/.git" &&
   "$(git -c safe.directory="$ROOT" -C "$ROOT" rev-parse HEAD)" == "$PIN" &&
   -z "$(git -c safe.directory="$ROOT" -C "$ROOT" status --porcelain --untracked-files=all)" ]] || exit 13
# Never install the new security profile from a PR checkout.
if [[ "$PROFILE" == ticket-print-security || "$PROFILE" == one-native-checkout || "$PROFILE" == v16-codec || "$PROFILE" == event-index-v3 || "$PROFILE" == p127-native-coupon-payment || "$PROFILE" == p129-reservation-checkout || "$PROFILE" == p125-native-theater-scope || "$PROFILE" == v4-p076-integrated || "$PROFILE" == anti-crash-v4 ]]; then
  MAIN_PIN="$(git ls-remote --exit-code https://github.com/prhmonline/prhm-host-actions.git refs/heads/main | cut -f1)"
  [[ "$MAIN_PIN" == "$PIN" ]] || { echo 'FINANCE_SUBJECT_UPGRADE=BLOCKED not_official_main'; exit 13; }
fi
STATE=/var/lib/prhm-honartik-finance-owner
CFG=/etc/prhm-honartik-finance-owner/identity.json
PARENT=/opt/prhm-honartik-finance-owner/releases
OLD="$PARENT/$PREV"
TARGET="$PARENT/$PIN"
[[ -d "$OLD" && ! -e "$TARGET" && ! -L "$TARGET" &&
   -f "$CFG" && ! -L "$CFG" ]] || exit 14
test "$(sha256sum "$OLD/honartik-finance-owner-oidc-identity-v1.cjs" | awk '{print $1}')" = "$OLD_IDENTITY_HASH"
if [[ "$PROFILE" == one-native-checkout || "$PROFILE" == v16-codec || "$PROFILE" == event-index-v3 || "$PROFILE" == p127-native-coupon-payment || "$PROFILE" == p129-reservation-checkout || "$PROFILE" == p125-native-theater-scope || "$PROFILE" == v4-p076-integrated || "$PROFILE" == anti-crash-v4 ]]; then
  test "$(sha256sum "$OLD/honartik-finance-owner-host-verifier-v1.cjs" | awk '{print $1}')" = 5292bb8729d43fe349296339a8de029690b758300c58d68a3a8f2be4132eaa8d
  test "$(sha256sum "$OLD/honartik-finance-owner-once-fence-v1.cjs" | awk '{print $1}')" = 1f9c80c8e8c9331e4881a60cfb3f8b9ea02e0918edb2f9f4425cc5e51535c014
  test "$(sha256sum "$OLD/universal-owner-oidc-sealed-transport-v1.cjs" | awk '{print $1}')" = 19cf410329fa8e8e67c77a615eeb581c02104ef6e1bedb70dacc0aff00ea1f51
  test "$(sha256sum "$OLD/universal-owner-oidc-recovery-gate-v1.cjs" | awk '{print $1}')" = cc920357a7190cae1e4e6f77527e0519e440ea3b83dd686c531fadffba08eb5f
  test "$(sha256sum "$OLD/universal-installer-backup-only-native-contract-v1.cjs" | awk '{print $1}')" = 7cc9f6ca9c5ed9ddb327b85eec4a8f5b5552add066393bf06bba4c3c713aaa4e
else
  test "$(sha256sum "$OLD/honartik-finance-owner-host-verifier-v1.cjs" | awk '{print $1}')" = 335cc47140dd7b417551c3a6a49866df04d07eef9a0524309456cd0d9d08efb0
fi
if [[ "$PROFILE" == ticket-print-security ]]; then
  test "$(sha256sum "$OLD/honartik-finance-owner-once-fence-v1.cjs" | awk '{print $1}')" = 299246620d8e4c0029a46faaf90ae49d76b9a70f2a2e11d16669b8f50aaeed4d
  test "$(sha256sum "$OLD/universal-owner-oidc-sealed-transport-v1.cjs" | awk '{print $1}')" = 19cf410329fa8e8e67c77a615eeb581c02104ef6e1bedb70dacc0aff00ea1f51
  test "$(sha256sum "$OLD/universal-owner-oidc-recovery-gate-v1.cjs" | awk '{print $1}')" = cc920357a7190cae1e4e6f77527e0519e440ea3b83dd686c531fadffba08eb5f
  test "$(sha256sum "$OLD/universal-installer-backup-only-native-contract-v1.cjs" | awk '{print $1}')" = 7cc9f6ca9c5ed9ddb327b85eec4a8f5b5552add066393bf06bba4c3c713aaa4e
fi
for d in "$STATE" "$STATE/pending" "$STATE/inbox" "$STATE/consumed" /etc/prhm-honartik-finance-owner;do
 [[ -d "$d" && ! -L "$d" ]] || exit 15
 test "$(stat -Lc '%u:%g:%a' "$d")" = '0:0:700'
done
test "$(stat -Lc '%u:%g:%a' "$CFG")" = '0:0:600'
# Do not rotate expected SHA while any issued challenge may still be valid.
python3 - "$STATE/pending" <<'PY'
import json, pathlib,sys,time
now=int(time.time())
for f in pathlib.Path(sys.argv[1]).iterdir():
 if not f.is_file() or f.is_symlink(): raise SystemExit('BLOCKED:pending_path')
 try:
  v=json.loads(f.read_text())
  if v.get('expires_at',now+1)>now:raise SystemExit('BLOCKED:unexpired_pending_challenge')
 except (ValueError,UnicodeDecodeError):
  raise SystemExit('BLOCKED:unreadable_pending_challenge')
print('ACTIVE_OWNER_CHALLENGES=0')
PY
RECEIPTS_BEFORE=$(find "$STATE/consumed" -maxdepth 1 -type f | wc -l)
FILES='honartik-finance-owner-host-verifier-v1.cjs
honartik-finance-owner-oidc-identity-v1.cjs
honartik-finance-owner-once-fence-v1.cjs
universal-owner-oidc-sealed-transport-v1.cjs
universal-owner-oidc-recovery-gate-v1.cjs
universal-installer-backup-only-native-contract-v1.cjs'
for rel in $FILES;do
 [[ -f "$ROOT/$rel" && ! -L "$ROOT/$rel" ]] || exit 16
 /usr/bin/node --check "$ROOT/$rel" >/dev/null
done
if [[ "$PROFILE" == anti-crash-v4 ]]; then
  /usr/bin/node --test --test-name-pattern='^anti-crash-v4 exact identity' "$ROOT/test-honartik-finance-owner-oidc-v1.cjs" >/dev/null
elif [[ "$PROFILE" == v4-p076-integrated ]]; then
  /usr/bin/node --test --test-name-pattern='^v4-p076-integrated exact identity' "$ROOT/test-honartik-finance-owner-oidc-v1.cjs" >/dev/null
else
  /usr/bin/node --test "$ROOT/test-honartik-finance-owner-oidc-v1.cjs" >/dev/null
  /usr/bin/node --test "$ROOT/test-honartik-finance-owner-host-verifier-v1.cjs" >/dev/null
fi
# Verify prior immutable scope, then atomically repin AFTER source tests.
node - "$CFG" "$PREV" "$OLD_WORKFLOW" "$PROFILE" <<'NODE'
const fs=require('fs');
const c=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const native=process.argv[5]==='one-native-checkout';
const codec=process.argv[5]==='v16-codec';
const v3=process.argv[5]==='event-index-v3';
const v4=process.argv[5]==='anti-crash-v4';
const quote=process.argv[5]==='p127-native-coupon-payment';
const newLane=process.argv[5]==='p129-reservation-checkout';
const cb=process.argv[5]==='p125-native-theater-scope';
const p076=process.argv[5]==='v4-p076-integrated';
if(Object.keys(c).sort().join(',')!=='expected_workflow_sha,installed_source_sha,operation,production_base_sha,source_sha' ||
 c.installed_source_sha!==process.argv[3] ||
 c.expected_workflow_sha!==process.argv[4] ||
 c.operation!==(newLane?'honartik_back.production.p127_native_coupon_payment_release':quote?'honartik_back.production.p126_native_quote_payment_release':cb?'honartik_back.production.v4_p076_integrated_release':p076?'honartik_back.production.anti_crash_v4_release':v4?'honartik_back.production.event_index_v3_release':v3?'honartik_back.production.codec_release':'honartik_back.production.finance_release') ||
 c.production_base_sha!==(newLane?'a869acbfb8488a3d3c76c7d04e2fe3147915ca9e':quote?'9b75a77cfac6cbb0d2f963ffe7c20c94bf584bdd':cb?'b3810bc6eba951d048248e5e7ab2b2f1051862ca':p076?'6b519c66d5a0c22c4147ca00395232d9cc3f0d62':v4?'b44b064eb6947773697d99555f9880bfb8c36bca':v3?'6bca1ec06f93ef29dc11eb690d844ddac2019cd0':codec?'7b1d93013baae09c442fc0a74a8a7d54fff3c317':native?'d9993843ed27a78975d4d04be541f9b9e59cb92f':'4ac602e874a128c3328f27f3dab473857512cdbf') ||
 c.source_sha!==(newLane?'ae08f349d793134de569c225f84554d95705ac3c':quote?'a869acbfb8488a3d3c76c7d04e2fe3147915ca9e':cb?'a9b282f078349c3a3124583678a085b570b1d9d8':p076?'b3810bc6eba951d048248e5e7ab2b2f1051862ca':v4?'6b519c66d5a0c22c4147ca00395232d9cc3f0d62':v3?'b44b064eb6947773697d99555f9880bfb8c36bca':codec?'6bca1ec06f93ef29dc11eb690d844ddac2019cd0':native?'89cd0b36fb4e73f90c7a7de34279d76c60348cf5':'d1a64e640c9c2cf4788d55566c17728be5813941'))
 process.exit(23);
NODE
test "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html rev-parse HEAD)" = "$LIVE_BASE"
if [[ "$PROFILE" == ticket-print-security ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.TICKET_SECURITY_INTENT;
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
   i.operation!=='honartik_back.production.finance_release' ||
   i.production_base_sha!=='d9993843ed27a78975d4d04be541f9b9e59cb92f' ||
   i.source_sha!=='89cd0b36fb4e73f90c7a7de34279d76c60348cf5' ||
   i.paired_frontend_sha!=='b9aa33cc4c997513e614b2a030427baef16ba9e5' ||
   i.source_review_gate_sha!=='3dcf4bb7c867d15d4bd6581d6ecfc39f5c4dd332' ||
   i.allowed_schema_migrations!==0 || !i.isolated_restore_required ||
   !i.signed_release_attestation_required || !i.rollback_required)
  process.exit(24);
NODE
fi
if [[ "$PROFILE" == one-native-checkout ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.NATIVE_CHECKOUT_INTENT;
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
   i.operation!=='honartik_back.production.finance_release' ||
   i.production_base_sha!=='7b1d93013baae09c442fc0a74a8a7d54fff3c317' ||
   i.source_sha!=='6bca1ec06f93ef29dc11eb690d844ddac2019cd0' ||
   i.paired_frontend_base_sha!=='8a43bc490f1742692bdaaa5cc36cf8737e903f61' ||
   i.paired_frontend_sha!=='ef826993c153e645ad9b364dbb3466910681dabb' ||
   i.source_review_gate_sha!=='f050ce4497bf7cbaebd886b7bac9b0cbf8fea38b' ||
   i.allowed_schema_migrations!==0 || !i.isolated_restore_required ||
   !i.signed_release_attestation_required || !i.rollback_required)
  process.exit(24);
NODE
fi
if [[ "$PROFILE" == v16-codec ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.V16_CODEC_INTENT;
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
   i.operation!=='honartik_back.production.codec_release' ||
   i.production_base_sha!=='6bca1ec06f93ef29dc11eb690d844ddac2019cd0' ||
   i.source_sha!=='b44b064eb6947773697d99555f9880bfb8c36bca' ||
   i.source_review_gate_sha!=='961fa0b45fbd0ef1975c826c05d9665364fc81e1' ||
   i.reviewed_delta_file_count!==5 || i.allowed_schema_migrations!==0 ||
   !i.isolated_restore_required || !i.signed_release_attestation_required || !i.rollback_required)
  process.exit(24);
NODE
fi
if [[ "$PROFILE" == event-index-v3 ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.EVENT_INDEX_V3_INTENT;
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
   i.operation!=='honartik_back.production.event_index_v3_release' ||
   i.production_base_sha!=='b44b064eb6947773697d99555f9880bfb8c36bca' ||
   i.source_sha!=='6b519c66d5a0c22c4147ca00395232d9cc3f0d62' ||
   i.source_review_gate_sha!=='805c8c6aaec35aee64c48c32cb197ca1bf19e7f5' ||
   i.reviewed_delta_file_count!==7 || i.allowed_schema_migrations!==0 ||
   i.full_bootstrap_fpm_required!==true || !i.isolated_restore_required ||
   !i.signed_release_attestation_required || !i.rollback_required)
  process.exit(24);
NODE
fi
if [[ "$PROFILE" == p127-native-coupon-payment ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  test "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html rev-parse 'HEAD^{tree}')" = 0bf77f33fd070e4e0f4f375abbbf0dba2d5cb3c3
  for pair in 230f7e7fa5588c6475487dee459453ad69d0236c:honartik-finance-owner-host-verifier-v1.cjs 95921b6d7d3ac28344cd6bb8838f7f5429530d63:honartik-finance-owner-oidc-identity-v1.cjs fdff68ab7b469e8e72e7fbb0fe1056c233e5d3c1:honartik-finance-owner-once-fence-v1.cjs 4a37280972582b1a8038c5a9c0e8ee542c97e9c6:universal-owner-oidc-sealed-transport-v1.cjs bf33ec0332e62486c6c66ce597b49c276f617570:universal-owner-oidc-recovery-gate-v1.cjs f53d4b924ba7e4c4d6b46f52d069ea19ba9f4238:universal-installer-backup-only-native-contract-v1.cjs; do
    test "$(git hash-object "$ROOT/${pair#*:}")" = "${pair%%:*}"
  done
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.intentForProfile('p127-native-coupon-payment');
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
 gate.profileForBinding(i)!=='p127-native-coupon-payment'||i.operation!=='honartik_back.production.p127_native_coupon_payment_release'||
 i.production_base_sha!=='a869acbfb8488a3d3c76c7d04e2fe3147915ca9e'||i.source_sha!=='ae08f349d793134de569c225f84554d95705ac3c'||
 !i.isolated_restore_required||!i.signed_release_attestation_required||!i.rollback_required||
 i.allowed_schema_migrations!==0||Object.keys(i.blobs).length!==2||i.blobs['app/modules/api/controllers/ReserveController.php']!=='80c627885ffc17b90632ce9c7d27ef432131f97a'||i.blobs['app/modules/finance/services/CouponService.php']!=='bd7252a9b848c32bbce370b6581a1edf0bf06d57')process.exit(24);
NODE
fi
if [[ "$PROFILE" == p129-reservation-checkout ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  test "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html rev-parse 'HEAD^{tree}')" = db1fc46058d317ce0bea4a9868f5e580781501e9
  for pair in 230f7e7fa5588c6475487dee459453ad69d0236c:honartik-finance-owner-host-verifier-v1.cjs 5b6a48b320664e76bcd554b863acd1b59b867a96:honartik-finance-owner-oidc-identity-v1.cjs fdff68ab7b469e8e72e7fbb0fe1056c233e5d3c1:honartik-finance-owner-once-fence-v1.cjs 4a37280972582b1a8038c5a9c0e8ee542c97e9c6:universal-owner-oidc-sealed-transport-v1.cjs bf33ec0332e62486c6c66ce597b49c276f617570:universal-owner-oidc-recovery-gate-v1.cjs f53d4b924ba7e4c4d6b46f52d069ea19ba9f4238:universal-installer-backup-only-native-contract-v1.cjs; do
    test "$(git hash-object "$ROOT/${pair#*:}")" = "${pair%%:*}"
  done
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.intentForProfile('p129-reservation-checkout');
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
 gate.profileForBinding(i)!=='p129-reservation-checkout'||i.operation!=='honartik_back.production.p129_reservation_checkout_release'||
 i.production_base_sha!=='ae08f349d793134de569c225f84554d95705ac3c'||i.source_sha!=='d375da6ee8b1b9d7404cb2ebc05db6288892b386'||
 !i.isolated_restore_required||!i.signed_release_attestation_required||!i.rollback_required||
 i.allowed_schema_migrations!==0||Object.keys(i.blobs).length!==12||i.blobs[".github/workflows/native-theater-scope.yml"]!=="2be8f27461c1d881f488328670ee5e2bd0d1fb05"||i.blobs["app/controllers/AdminReserveController.php"]!=="a7edc5e68fd0b716553cd25e3286663cbc1e4562"||i.blobs["app/modules/api/controllers/ReserveController.php"]!=="9a217c3f043063b10f37554f77f3c975a4ea6a26"||i.blobs["app/modules/api/controllers/TransactionController.php"]!=="f40da0b3cf0264e97c5a133b002fd3a7fe08a6c2"||i.blobs["app/modules/finance/services/CouponService.php"]!=="d1a4c5516c3efa5bd0592666ad16e659a73dc6df"||i.blobs["app/modules/finance/services/ReservePaymentFinalizer.php"]!=="700b0eaf56d754d1fd56da96b31ef84c9d6fa487"||i.blobs["app/modules/finance/services/SeatLockCleanupService.php"]!=="fd9eab2eac0cd5ba53857ca87b113888dac751d1"||i.blobs["app/modules/finance/services/UnpaidReservationReleaseService.php"]!=="a09db13b07d6723228bc4038bc90508ab43ed66b"||i.blobs["app/views/admin-reserve/_columns.php"]!=="95608e8b89e72bb1184dc539e085f5b436fa4465"||i.blobs["tests/p125-native-theater-scope.php"]!=="5037c04f58ded31080afd83290588606cef872e1"||i.blobs["tests/p129-finalizer-ownership.php"]!=="ac4211be2cda655bfa066d2af8aa5257c377e585"||i.blobs["tests/p129-unpaid-hold-contract.php"]!=="2b27d5bda29a4570657e35d859cb183b0a6c3933")process.exit(24);
NODE
fi
if [[ "$PROFILE" == p125-native-theater-scope ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  test "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html rev-parse 'HEAD^{tree}')" = 489c0b2a1f6d9e39542c370bdf4fa212df93d1fe
  for pair in 230f7e7fa5588c6475487dee459453ad69d0236c:honartik-finance-owner-host-verifier-v1.cjs e54980c8599586eca28cbdacdf24e2e3642dc23d:honartik-finance-owner-oidc-identity-v1.cjs fdff68ab7b469e8e72e7fbb0fe1056c233e5d3c1:honartik-finance-owner-once-fence-v1.cjs 4a37280972582b1a8038c5a9c0e8ee542c97e9c6:universal-owner-oidc-sealed-transport-v1.cjs bf33ec0332e62486c6c66ce597b49c276f617570:universal-owner-oidc-recovery-gate-v1.cjs f53d4b924ba7e4c4d6b46f52d069ea19ba9f4238:universal-installer-backup-only-native-contract-v1.cjs; do
    test "$(git hash-object "$ROOT/${pair#*:}")" = "${pair%%:*}"
  done
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.intentForProfile('p125-native-theater-scope');
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
 gate.profileForBinding(i)!=='p125-native-theater-scope'||i.operation!=='honartik_back.production.p125_native_theater_scope_release'||
 i.production_base_sha!=='fa199d941a6e033ef1ee40f5d732d2902bf85bc0'||i.source_sha!=='9b75a77cfac6cbb0d2f963ffe7c20c94bf584bdd'||
 !i.isolated_restore_required||!i.signed_release_attestation_required||!i.rollback_required||
 i.allowed_schema_migrations!==0||Object.keys(i.blobs).length!==4)process.exit(24);
NODE
fi
if [[ "$PROFILE" == v4-p076-integrated ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  test "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html rev-parse 'HEAD^{tree}')" = 97641883e6f46750ff13f57d8a001e51d20cb5d6
  for pair in 230f7e7fa5588c6475487dee459453ad69d0236c:honartik-finance-owner-host-verifier-v1.cjs f594d8480c0ff6630da16e52f9be77c2dac5e318:honartik-finance-owner-oidc-identity-v1.cjs fdff68ab7b469e8e72e7fbb0fe1056c233e5d3c1:honartik-finance-owner-once-fence-v1.cjs 4a37280972582b1a8038c5a9c0e8ee542c97e9c6:universal-owner-oidc-sealed-transport-v1.cjs bf33ec0332e62486c6c66ce597b49c276f617570:universal-owner-oidc-recovery-gate-v1.cjs f53d4b924ba7e4c4d6b46f52d069ea19ba9f4238:universal-installer-backup-only-native-contract-v1.cjs; do
    test "$(git hash-object "$ROOT/${pair#*:}")" = "${pair%%:*}"
  done
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.V4_P076_INTENT;
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
   i.operation!=='honartik_back.production.v4_p076_integrated_release' ||
   i.production_base_sha!=='b3810bc6eba951d048248e5e7ab2b2f1051862ca' ||
   i.source_sha!=='a9b282f078349c3a3124583678a085b570b1d9d8' ||
   i.source_review_gate_sha!=='48c66310117a14317ed6cda8403ce3c86dddfbe0' ||
   i.reviewed_delta_file_count!==20 || i.allowed_schema_migrations!==3 ||
   Object.keys(i.exact_schema_migrations).length!==3 ||
   i.fixed_fpm_total!==40 || i.general_fpm_max!==32 || i.callback_fpm_max!==8 ||
   !i.post_fence_backup_required || !i.isolated_restore_required ||
   !i.signed_release_attestation_required || !i.rollback_required ||
   !i.coordinated_database_source_rollback_required)process.exit(24);
NODE
fi
if [[ "$PROFILE" == anti-crash-v4 ]]; then
  test -z "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html status --porcelain --untracked-files=no)"
  test "$(git -C /home/honartik/domains/dashboard.honartik.ir/public_html rev-parse 'HEAD^{tree}')" = f1c520e08078e4fb970656a7401b70466c06cf1a
  for pair in 230f7e7fa5588c6475487dee459453ad69d0236c:honartik-finance-owner-host-verifier-v1.cjs 885823d7159cb752855ada63f51fd88641f4208b:honartik-finance-owner-oidc-identity-v1.cjs fdff68ab7b469e8e72e7fbb0fe1056c233e5d3c1:honartik-finance-owner-once-fence-v1.cjs 4a37280972582b1a8038c5a9c0e8ee542c97e9c6:universal-owner-oidc-sealed-transport-v1.cjs bf33ec0332e62486c6c66ce597b49c276f617570:universal-owner-oidc-recovery-gate-v1.cjs f53d4b924ba7e4c4d6b46f52d069ea19ba9f4238:universal-installer-backup-only-native-contract-v1.cjs; do
    test "$(git hash-object "$ROOT/${pair#*:}")" = "${pair%%:*}"
  done
  node - "$ROOT" <<'NODE'
const gate=require(process.argv[2]+'/honartik-finance-owner-oidc-identity-v1.cjs');
const i=gate.ANTI_CRASH_V4_INTENT;
if(gate.PRODUCTION_AUTHORIZED!==false || gate.ROOT_EXECUTION_EXPORTED!==false ||
   i.operation!=='honartik_back.production.anti_crash_v4_release' ||
   i.production_base_sha!=='6b519c66d5a0c22c4147ca00395232d9cc3f0d62' ||
   i.source_sha!=='b3810bc6eba951d048248e5e7ab2b2f1051862ca' ||
   i.source_review_gate_sha!=='87f733d400861c05bf69243ea271e350174ec8a7' ||
   i.reviewed_delta_file_count!==8 || i.allowed_schema_migrations!==0 ||
   !i.isolated_restore_required || !i.signed_release_attestation_required || !i.rollback_required)process.exit(24);
NODE
fi
test ! -e /etc/honartik/iticket-wallet.enabled
test ! -e /etc/honartik/iticket-auto-compensation.enabled
install -d -m 0755 -o root -g root "$TARGET"
for rel in $FILES;do
 install -m 0644 -o root -g root "$ROOT/$rel" "$TARGET/$rel"
 cmp -s "$ROOT/$rel" "$TARGET/$rel" || exit 17
done
# Backup existing config for exact-audit rollback; never modify receipts.
AUDIT=/root/prhm-dev/audit
[[ -d "$AUDIT" && "$(stat -Lc '%u' "$AUDIT")" == 0 ]] || exit 18
BACKUP=$(mktemp "$AUDIT/honartik-finance-subject-config.XXXXXXXX")
chmod 0600 "$BACKUP"
cp -p "$CFG" "$BACKUP"
node - "$CFG" "$PIN" "$PROFILE" "$TARGET" "$BACKUP" "$STATE" <<'NODE'
const fs=require('fs'),path=require('path');
const [file,pin,profile,target,backup,state]=process.argv.slice(2);
const before=fs.readFileSync(file);
if(!before.equals(fs.readFileSync(backup)))process.exit(25);
const c=JSON.parse(before);
if(profile==='ticket-print-security'||profile==='one-native-checkout'||profile==='v16-codec'||profile==='event-index-v3'||profile==='p127-native-coupon-payment'||profile==='p129-reservation-checkout'||profile==='p125-native-theater-scope'||profile==='v4-p076-integrated'||profile==='anti-crash-v4'){
 const pending=path.join(state,'pending');
 const now=Math.floor(Date.now()/1000);
 for(const entry of fs.readdirSync(pending)){
  const p=path.join(pending,entry),st=fs.lstatSync(p);
  if(!st.isFile()||st.isSymbolicLink()||st.uid!==0||(st.mode&0o777)!==0o600)process.exit(26);
  const rec=JSON.parse(fs.readFileSync(p,'utf8'));
  if(!Number.isSafeInteger(rec.expires_at)||rec.expires_at>now)process.exit(26);
 }
 if(profile==='anti-crash-v4'){
  if(c.installed_source_sha!=='63e66ff2eaa26557e454e9c7faadbe6754afdbf2'||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=='honartik_back.production.event_index_v3_release'||c.production_base_sha!=='b44b064eb6947773697d99555f9880bfb8c36bca'||c.source_sha!=='6b519c66d5a0c22c4147ca00395232d9cc3f0d62')process.exit(26);
  c.operation='honartik_back.production.anti_crash_v4_release';
  c.production_base_sha='6b519c66d5a0c22c4147ca00395232d9cc3f0d62';
  c.source_sha='b3810bc6eba951d048248e5e7ab2b2f1051862ca';
 }else if(profile==='p127-native-coupon-payment'){
  if(c.installed_source_sha!=='adb50590cd680225c303abf0cd42b9791feafd84'||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=='honartik_back.production.p126_native_quote_payment_release'||c.production_base_sha!=='9b75a77cfac6cbb0d2f963ffe7c20c94bf584bdd'||c.source_sha!=='a869acbfb8488a3d3c76c7d04e2fe3147915ca9e')process.exit(26);
  c.operation='honartik_back.production.p127_native_coupon_payment_release'; c.production_base_sha='a869acbfb8488a3d3c76c7d04e2fe3147915ca9e'; c.source_sha='ae08f349d793134de569c225f84554d95705ac3c';
 }else if(profile==='p129-reservation-checkout'){
  if(c.installed_source_sha!=="a3ca9238531b92529c433c97a10d64088b2be4eb"||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=="honartik_back.production.p127_native_coupon_payment_release"||c.production_base_sha!=="a869acbfb8488a3d3c76c7d04e2fe3147915ca9e"||c.source_sha!=="ae08f349d793134de569c225f84554d95705ac3c")process.exit(26);
  c.operation='honartik_back.production.p129_reservation_checkout_release'; c.production_base_sha='ae08f349d793134de569c225f84554d95705ac3c'; c.source_sha='d375da6ee8b1b9d7404cb2ebc05db6288892b386';
 }else if(profile==='p125-native-theater-scope'){
  if(c.installed_source_sha!=='ec3f99136bc5774acb291048fdec6fdf850af284'||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=='honartik_back.production.v4_p076_integrated_release'||c.production_base_sha!=='b3810bc6eba951d048248e5e7ab2b2f1051862ca'||c.source_sha!=='a9b282f078349c3a3124583678a085b570b1d9d8')process.exit(26);
  c.operation='honartik_back.production.p125_native_theater_scope_release'; c.production_base_sha='fa199d941a6e033ef1ee40f5d732d2902bf85bc0'; c.source_sha='9b75a77cfac6cbb0d2f963ffe7c20c94bf584bdd';
 }else if(profile==='v4-p076-integrated'){
  if(c.installed_source_sha!=='b288b6d627bd5fefdec0457417a8d693420bb5ad'||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=='honartik_back.production.anti_crash_v4_release'||c.production_base_sha!=='6b519c66d5a0c22c4147ca00395232d9cc3f0d62'||c.source_sha!=='b3810bc6eba951d048248e5e7ab2b2f1051862ca')process.exit(26);
  c.operation='honartik_back.production.v4_p076_integrated_release';
  c.production_base_sha='b3810bc6eba951d048248e5e7ab2b2f1051862ca';
  c.source_sha='a9b282f078349c3a3124583678a085b570b1d9d8';
 }else if(profile==='event-index-v3'){
  if(c.installed_source_sha!=='ceb9dd543e1f1b861c982a9f4c2e09a76e3bd0c9'||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=='honartik_back.production.codec_release'||c.production_base_sha!=='6bca1ec06f93ef29dc11eb690d844ddac2019cd0'||c.source_sha!=='b44b064eb6947773697d99555f9880bfb8c36bca')process.exit(26);
  c.operation='honartik_back.production.event_index_v3_release';
  c.production_base_sha='b44b064eb6947773697d99555f9880bfb8c36bca';
  c.source_sha='6b519c66d5a0c22c4147ca00395232d9cc3f0d62';
 }else if(profile==='v16-codec'){
  if(c.installed_source_sha!=='fb3b9a54be0a294948c38f8be840e85719bb33f1'||c.expected_workflow_sha!==c.installed_source_sha||c.operation!=='honartik_back.production.finance_release'||c.production_base_sha!=='7b1d93013baae09c442fc0a74a8a7d54fff3c317'||c.source_sha!=='6bca1ec06f93ef29dc11eb690d844ddac2019cd0')process.exit(26);
  c.operation='honartik_back.production.codec_release';
  c.production_base_sha='6bca1ec06f93ef29dc11eb690d844ddac2019cd0';
  c.source_sha='b44b064eb6947773697d99555f9880bfb8c36bca';
 }else if(profile==='one-native-checkout'){
  if(c.installed_source_sha!=='8283e83b453947fa7cc1a94f1b70772ecb0b1eb0'||c.expected_workflow_sha!==c.installed_source_sha||c.production_base_sha!=='d9993843ed27a78975d4d04be541f9b9e59cb92f'||c.source_sha!=='89cd0b36fb4e73f90c7a7de34279d76c60348cf5')process.exit(26);
  c.production_base_sha='7b1d93013baae09c442fc0a74a8a7d54fff3c317';
  c.source_sha='6bca1ec06f93ef29dc11eb690d844ddac2019cd0';
 }else{
  c.production_base_sha='d9993843ed27a78975d4d04be541f9b9e59cb92f';
  c.source_sha='89cd0b36fb4e73f90c7a7de34279d76c60348cf5';
 }
}
c.installed_source_sha=pin;
c.expected_workflow_sha=pin;
if(profile==='ticket-print-security'||profile==='one-native-checkout'||profile==='v16-codec'||profile==='event-index-v3'||profile==='p127-native-coupon-payment'||profile==='p129-reservation-checkout'||profile==='p125-native-theater-scope'||profile==='v4-p076-integrated'||profile==='anti-crash-v4'){
 const v=require(target+'/honartik-finance-owner-host-verifier-v1.cjs');
 if(v.DEPLOY_AUTHORIZED!==false||v.ROOT_RELEASE_EXPORTED!==false||
    v.validateConfigBinding(c).profile!==profile)process.exit(27);
}
const temp=file+'.subject-next';
const fd=fs.openSync(temp,fs.constants.O_CREAT|fs.constants.O_EXCL|
  fs.constants.O_WRONLY|fs.constants.O_NOFOLLOW,0o600);
try{fs.writeFileSync(fd,JSON.stringify(c)+'\n');fs.fsyncSync(fd)}
finally{fs.closeSync(fd)}
fs.renameSync(temp,file);
const d=fs.openSync(path.dirname(file),fs.constants.O_DIRECTORY|fs.constants.O_RDONLY);
try{fs.fsyncSync(d)}finally{fs.closeSync(d)}
NODE
test "$(stat -Lc '%u:%g:%a' "$CFG")" = '0:0:600'
test "$(find "$STATE/consumed" -maxdepth 1 -type f | wc -l)" = "$RECEIPTS_BEFORE"
echo "FINANCE_OWNER_SUBJECT_VERIFIER_UPGRADE=PASS sha=$PIN profile=$PROFILE"
echo "PREVIOUS_CONFIG_BACKUP=$BACKUP"
echo 'OWNER_PROOFS_IN_LEDGER_PRESERVED=TRUE'
echo 'FINANCE_RELEASE_AUTHORIZED=FALSE'
echo 'PAYMENT_OR_APP_MUTATED=FALSE'

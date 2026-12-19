'use strict';
/**
 * Owner OIDC identity evidence for ONE pinned Honartik finance release.
 *
 * SOURCE ONLY: NO root authority, deploy dispatch, database access or policy
 * change. An independently reviewed host verifier must authenticate, consume
 * and bind this evidence to its immutable release operation before cutover.
 */
const crypto=require('node:crypto');
const https=require('node:https');
const {G,parseToken}=require('./universal-owner-oidc-recovery-gate-v1.cjs');

const INTENT=Object.freeze({
  schema:'prhm.honartik.finance-owner-intent.v1',
  operation:'honartik_back.production.finance_release',
  project:'honartik_back',
  host:'prhm-production.prhm.ir',
  production_base_sha:'4ac602e874a128c3328f27f3dab473857512cdbf',
  source_sha:'d1a64e640c9c2cf4788d55566c17728be5813941',
  reviewed_delta_file_count:15,
  finance_flags_initially_enabled:false,
  allowed_schema_migrations:0,
  isolated_restore_required:true,
  signed_release_attestation_required:true,
  rollback_required:true,
  owner_funded_real_payment_test_included:false
});
// Preserve the historical intent byte-for-byte; the additional profile has
// its own immutable audience digest. Neither profile grants cutover authority.
const TICKET_SECURITY_INTENT=Object.freeze({
  ...INTENT,
  production_base_sha:'d9993843ed27a78975d4d04be541f9b9e59cb92f',
  source_sha:'89cd0b36fb4e73f90c7a7de34279d76c60348cf5',
  reviewed_delta_file_count:20,
  paired_frontend_sha:'b9aa33cc4c997513e614b2a030427baef16ba9e5',
  release_scope:'ticket_print_owner_privacy',
  source_review_gate_sha:'3dcf4bb7c867d15d4bd6581d6ecfc39f5c4dd332'
});
// Exact native /1 checkout identity intent only; no release authority.
const NATIVE_CHECKOUT_INTENT=Object.freeze({
  ...INTENT,
  production_base_sha:'7b1d93013baae09c442fc0a74a8a7d54fff3c317',
  source_sha:'6bca1ec06f93ef29dc11eb690d844ddac2019cd0',
  reviewed_delta_file_count:5,
  paired_frontend_base_sha:'8a43bc490f1742692bdaaa5cc36cf8737e903f61',
  paired_frontend_sha:'ef826993c153e645ad9b364dbb3466910681dabb',
  release_scope:'one_native_checkout',
  source_review_gate_sha:'f050ce4497bf7cbaebd886b7bac9b0cbf8fea38b'
});
// Exact codec intent, distinct operation and digest; never a cutover permit.
const V16_CODEC_INTENT=Object.freeze({
  ...INTENT,
  operation:'honartik_back.production.codec_release',
  production_base_sha:'6bca1ec06f93ef29dc11eb690d844ddac2019cd0',
  source_sha:'b44b064eb6947773697d99555f9880bfb8c36bca',
  reviewed_delta_file_count:5,
  release_scope:'v16_codec',
  source_review_gate_sha:'961fa0b45fbd0ef1975c826c05d9665364fc81e1'
});
// Exact non-financial V3 identity intent; identity is not cutover authorization.
const EVENT_INDEX_V3_INTENT=Object.freeze({
  ...INTENT,
  operation:'honartik_back.production.event_index_v3_release',
  production_base_sha:'b44b064eb6947773697d99555f9880bfb8c36bca',
  source_sha:'6b519c66d5a0c22c4147ca00395232d9cc3f0d62',
  reviewed_delta_file_count:7,
  release_scope:'event_index_v3',
  source_review_gate_sha:'805c8c6aaec35aee64c48c32cb197ca1bf19e7f5',
  full_bootstrap_fpm_required:true
});
const ANTI_CRASH_V4_INTENT=Object.freeze({
  ...INTENT,
  operation:'honartik_back.production.anti_crash_v4_release',
  production_base_sha:'6b519c66d5a0c22c4147ca00395232d9cc3f0d62',
  source_sha:'b3810bc6eba951d048248e5e7ab2b2f1051862ca',
  reviewed_delta_file_count:8,
  release_scope:'anti_crash_v4_code_only',
  source_review_gate_sha:'87f733d400861c05bf69243ea271e350174ec8a7',
  full_bootstrap_fpm_required:true
});
const V4_P076_INTENT=Object.freeze({
  ...INTENT,
  operation:'honartik_back.production.v4_p076_integrated_release',
  production_base_sha:'b3810bc6eba951d048248e5e7ab2b2f1051862ca',
  source_sha:'a9b282f078349c3a3124583678a085b570b1d9d8',
  reviewed_delta_file_count:20,
  release_scope:'v4_p076_integrated',
  source_review_gate_sha:'48c66310117a14317ed6cda8403ce3c86dddfbe0',
  allowed_schema_migrations:3,
  exact_schema_migrations:Object.freeze({
    'app/migrations/db/m261206_000001_add_reservation_allocation_owner.php':'c5e14a4d3379f23dcd32b04053a1483d85b6255b',
    'app/migrations/db/m261206_000002_reservation_reconciliation.php':'eced6e920ff0d9a8fd1bb83c7db16a2a54012bfb',
    'app/migrations/db/m261206_000003_reservation_refund.php':'5ff68b4e3c8e6e564fcb7e891a2e33618ff922bc'
  }),
  fingerprint_transition:Object.freeze({
    'app/modules/finance/addons/SamanGateway.php':Object.freeze(['a252d708c1d7639b49974286d9507b578be6fdc2','fdb724edfa9ebb6d3aa45b02f5cedb3025ee67ce']),
    'app/modules/api/controllers/ReserveController.php':Object.freeze(['927bbcf558528e25904f7293efdfb909642ab9a4','a6da49b2a291c237f168cb5410f09017f1e34435'])
  }),
  fixed_fpm_total:40,
  general_fpm_max:32,
  callback_fpm_max:8,
  post_fence_backup_required:true,
  coordinated_database_source_rollback_required:true,
  sales_callback_worker_quiescence_required:true
});
const W=Object.freeze({
  environment:'honartik-finance-production',
  workflowPath:'.github/workflows/honartik-finance-owner-approval-oidc-v1.yml',
  workflowRef:'prhmonline/prhm-host-actions/.github/workflows/honartik-finance-owner-approval-oidc-v1.yml@refs/heads/main',
  repositoryId:G.repositoryId,
  ownerId:G.ownerId,
  actorId:G.invokingActorId,
  branch:'main'
});
const HEX64=/^[a-f0-9]{64}$/;
const HEX40=/^[a-f0-9]{40}$/;
const verifiedProofs=new WeakSet();
const fail=(s)=>{throw Error('honartik_finance_owner_oidc_'+s)};
const need=(ok,s)=>{if(!ok)fail(s)};
const str=(x)=>String(x);
const CALLBACK_INTENT=Object.freeze({
  ...INTENT,operation:'honartik_back.production.p125_native_theater_scope_release',
  production_base_sha:'fa199d941a6e033ef1ee40f5d732d2902bf85bc0',source_sha:'9b75a77cfac6cbb0d2f963ffe7c20c94bf584bdd',
  production_tree:'489c0b2a1f6d9e39542c370bdf4fa212df93d1fe',source_tree:'b38f5ec19e5bc4da95b72ad05d20853814308348',
  release_scope:'p125-native-theater-scope-code-only',reviewed_delta_file_count:4,
  post_fence_backup_required:true,
  paired_frontend_base_sha:'bbf5ad5fedbca2fb8d249c3115029d102b0ff3d8',paired_frontend_sha:'e8cf21a2c49ad1856f68a7cd5193351ec5e4a876',
  blobs:Object.freeze({
  "tests/p125-native-theater-scope.php": "9c683f122317e2813821f66ee7997c1211461607",
  "app/modules/api/controllers/ReserveController.php": "142a3f9672671128b8c9acef05e0afeefd8c9c3b",
  ".github/workflows/native-theater-scope.yml": "75497a6eeae919b5facff4c78cbc104aaa121471",
  "common/models/Reserve.php": "d107189cbdb3c170f324a4d4ef38280eac56f1ad"
})
});
const P126_NATIVE_QUOTE_INTENT=Object.freeze({
  ...INTENT,operation:'honartik_back.production.p126_native_quote_payment_release',
  production_base_sha:'9b75a77cfac6cbb0d2f963ffe7c20c94bf584bdd',source_sha:'a869acbfb8488a3d3c76c7d04e2fe3147915ca9e',
  production_tree:'b38f5ec19e5bc4da95b72ad05d20853814308348',source_tree:'0bf77f33fd070e4e0f4f375abbbf0dba2d5cb3c3',
  release_scope:'p126-native-quote-payment-code-only',reviewed_delta_file_count:1,
  post_fence_backup_required:true,
  blobs:Object.freeze({
    'app/modules/finance/services/CouponService.php':'0812f389c6d0cc050e79b23952e87d19a3606141'
  })
});
const P127_NATIVE_COUPON_INTENT=Object.freeze({
  ...INTENT,operation:'honartik_back.production.p127_native_coupon_payment_release',
  production_base_sha:'a869acbfb8488a3d3c76c7d04e2fe3147915ca9e',source_sha:'ae08f349d793134de569c225f84554d95705ac3c',
  production_tree:'0bf77f33fd070e4e0f4f375abbbf0dba2d5cb3c3',source_tree:'db1fc46058d317ce0bea4a9868f5e580781501e9',
  release_scope:'p127-native-coupon-payment-code-only',reviewed_delta_file_count:2,
  post_fence_backup_required:true,
  paired_frontend_base_sha:'cdb95882123f84f1d04e4931841f71eee54bea50',paired_frontend_sha:'5fa7274939366721a5c0520abb6cab0d3d05eb04',
  blobs:Object.freeze({
    'app/modules/api/controllers/ReserveController.php':'80c627885ffc17b90632ce9c7d27ef432131f97a',
    'app/modules/finance/services/CouponService.php':'bd7252a9b848c32bbce370b6581a1edf0bf06d57'
  })
});
const P129_RESERVATION_CHECKOUT_INTENT=Object.freeze({
  ...INTENT,operation:'honartik_back.production.p129_reservation_checkout_release',
  production_base_sha:'ae08f349d793134de569c225f84554d95705ac3c',source_sha:'d375da6ee8b1b9d7404cb2ebc05db6288892b386',
  production_tree:'db1fc46058d317ce0bea4a9868f5e580781501e9',source_tree:'9b994e5ec0bd731fbee27ff69b44517ba1357d36',
  release_scope:'p129-reservation-checkout-code-only',reviewed_delta_file_count:12,
  post_fence_backup_required:true,
  paired_frontend_base_sha:'749e86f92c87395d196f59637af06e8a59ac99a3',paired_frontend_sha:'46503aa2da9ed8ee4b17ca137f448a218454ddb5',
  blobs:Object.freeze({
    ".github/workflows/native-theater-scope.yml":"2be8f27461c1d881f488328670ee5e2bd0d1fb05",
    "app/controllers/AdminReserveController.php":"a7edc5e68fd0b716553cd25e3286663cbc1e4562",
    "app/modules/api/controllers/ReserveController.php":"9a217c3f043063b10f37554f77f3c975a4ea6a26",
    "app/modules/api/controllers/TransactionController.php":"f40da0b3cf0264e97c5a133b002fd3a7fe08a6c2",
    "app/modules/finance/services/CouponService.php":"d1a4c5516c3efa5bd0592666ad16e659a73dc6df",
    "app/modules/finance/services/ReservePaymentFinalizer.php":"700b0eaf56d754d1fd56da96b31ef84c9d6fa487",
    "app/modules/finance/services/SeatLockCleanupService.php":"fd9eab2eac0cd5ba53857ca87b113888dac751d1",
    "app/modules/finance/services/UnpaidReservationReleaseService.php":"a09db13b07d6723228bc4038bc90508ab43ed66b",
    "app/views/admin-reserve/_columns.php":"95608e8b89e72bb1184dc539e085f5b436fa4465",
    "tests/p125-native-theater-scope.php":"5037c04f58ded31080afd83290588606cef872e1",
    "tests/p129-finalizer-ownership.php":"ac4211be2cda655bfa066d2af8aa5257c377e585",
    "tests/p129-unpaid-hold-contract.php":"2b27d5bda29a4570657e35d859cb183b0a6c3933"
  })
});
function intentForProfile(profile='historical-finance'){
  if(profile==='historical-finance')return INTENT;
  if(profile==='ticket-print-security')return TICKET_SECURITY_INTENT;
  if(profile==='one-native-checkout')return NATIVE_CHECKOUT_INTENT;
  if(profile==='v16-codec')return V16_CODEC_INTENT;
  if(profile==='event-index-v3')return EVENT_INDEX_V3_INTENT;
  if(profile==='p125-native-theater-scope')return CALLBACK_INTENT;
  if(profile==='anti-crash-v4')return ANTI_CRASH_V4_INTENT;
  if(profile==='v4-p076-integrated')return V4_P076_INTENT;
  if(profile==='p126-native-quote-payment')return P126_NATIVE_QUOTE_INTENT;
  if(profile==='p127-native-coupon-payment')return P127_NATIVE_COUPON_INTENT;
  if(profile==='p129-reservation-checkout')return P129_RESERVATION_CHECKOUT_INTENT;
  fail('unknown_release_profile');
}
function profileForBinding(binding){
  for(const name of ['historical-finance','ticket-print-security','one-native-checkout','v16-codec','event-index-v3','anti-crash-v4','v4-p076-integrated','p125-native-theater-scope','p126-native-quote-payment','p127-native-coupon-payment','p129-reservation-checkout']){
    const i=intentForProfile(name);
    if(binding?.operation===i.operation&&
       binding.production_base_sha===i.production_base_sha&&
       binding.source_sha===i.source_sha)return name;
  }
  fail('wrong_release_binding');
}
const intentDigest=(profile='historical-finance')=>crypto.createHash('sha256')
  .update(JSON.stringify(intentForProfile(profile))).digest('hex');
function audience(challenge,profile='historical-finance') {
  need(typeof challenge==='string'&&HEX64.test(challenge),'invalid_challenge');
  return 'urn:prhm:honartik:finance-owner:v1:'+challenge+':'+intentDigest(profile);
}
function verifyProtectedEnvironment(environment,branches){
  need(environment?.name===W.environment,'environment_name');
  need(environment.can_admins_bypass===false,'environment_admin_bypass_enabled');
  need(environment?.deployment_branch_policy?.custom_branch_policies===true&&
       environment?.deployment_branch_policy?.protected_branches===false,
       'environment_branch_policy_missing');
  const policies=Array.isArray(branches)?branches:branches?.branch_policies;
  need(Array.isArray(policies)&&policies.length===1&&
       policies[0].type==='branch'&&policies[0].name===W.branch,
       'environment_main_only_policy_missing');
  need(Array.isArray(environment.protection_rules),'environment_protection_metadata_missing');
  // Owner is the sole permitted initiator. Environment branch policy is
  // verified, but no separate reviewer approval is represented by this proof.
  return true;
}
function verifyFinanceOwnerIdentity({
  token,jwks,environment,branches,run,challenge,expectedWorkflowSha,
  nowSec=Math.floor(Date.now()/1000),profile='historical-finance'
}){
  const intent=intentForProfile(profile);
  need(typeof expectedWorkflowSha==='string'&&HEX40.test(expectedWorkflowSha),
       'workflow_sha_unpinned');
  need(Number.isSafeInteger(nowSec)&&nowSec>0,'invalid_clock');
  const {header,claims,signed,signature}=parseToken(token);
  need(jwks&&Array.isArray(jwks.keys),'jwks_missing');
  const jwk=jwks.keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&
    (k.use===undefined||k.use==='sig')&&(k.alg===undefined||k.alg==='RS256'));
  need(jwk,'github_issuer_key_missing');
  let key;try{key=crypto.createPublicKey({key:jwk,format:'jwk'})}
  catch{fail('invalid_rsa_jwk')}
  need(key.asymmetricKeyType==='rsa'&&
    crypto.verify('RSA-SHA256',signed,key,signature),
    'jwt_signature_invalid');
  need(claims.iss===G.issuer&&claims.aud===audience(challenge,profile),
    'wrong_issuer_or_release_intent');
  need(claims.repository===G.owner+'/'+G.repo&&
    str(claims.repository_id)===W.repositoryId&&
    str(claims.repository_owner_id)===W.ownerId&&
    str(claims.actor_id)===W.actorId&&
    claims.workflow_ref===W.workflowRef&&
    claims.workflow_sha===expectedWorkflowSha&&
    claims.environment===W.environment&&
    claims.ref==='refs/heads/main'&&
    claims.event_name==='workflow_dispatch'&&
    claims.runner_environment==='github-hosted',
    'workflow_claims_mismatch');
  // GitHub may issue either legacy slug-scoped or immutable numeric-ID
  // scoped subject. Both are bound to exact owner/repo/environment;
  // never accept a wildcard or a subject from another project.
  const allowedSubjects=[
    'repo:'+G.owner+'/'+G.repo+':environment:'+W.environment,
    'repo:'+G.owner+'@'+W.ownerId+'/'+G.repo+'@'+W.repositoryId+
      ':environment:'+W.environment
  ];
  need(allowedSubjects.includes(claims.sub),
       'wrong_protected_environment_subject');
  need([claims.iat,claims.nbf,claims.exp].every(Number.isSafeInteger)&&
       claims.exp>claims.iat&&claims.exp-claims.iat<=600&&
       claims.iat<=nowSec+30&&claims.nbf<=nowSec+30&&
       claims.exp>=nowSec&&nowSec-claims.iat<=300,
       'expired_or_stale');
  need(typeof claims.jti==='string'&&claims.jti.length>=12&&
       claims.jti.length<256,'missing_jti');
  verifyProtectedEnvironment(environment,branches);
  need(run&&str(run.id)===str(claims.run_id)&&
    str(run.actor?.id)===W.actorId&&
    run.event==='workflow_dispatch'&&
    run.head_branch===W.branch&&
    run.head_sha===expectedWorkflowSha&&
    run.run_attempt===1&&run.conclusion==='success'&&
    run.path===W.workflowPath&&str(claims.run_attempt)==='1',
    'official_run_not_pinned');
  const result=Object.freeze({
    schema:'prhm.honartik.finance-owner-identity-evidence.v1',
    intent_digest:intentDigest(profile),
    operation:intent.operation,project:intent.project,
    production_base_sha:intent.production_base_sha,
    source_sha:intent.source_sha,
    github_signature_verified:true,
    owner_identity_verified:true,
    environment_main_only_verified:true,
    protected_environment_reviewer_approved:false,
    workflow_sha:expectedWorkflowSha,
    run_id:str(run.id),
    jti_sha256:crypto.createHash('sha256').update(claims.jti).digest('hex'),
    challenge_sha256:crypto.createHash('sha256').update(challenge).digest('hex'),
    one_use_consumed:false,
    root_verifier_installed:false,
    protected_restore_verified:false,
    finance_release_authorized:false,
    production_mutated:false
  });
  verifiedProofs.add(result);
  return result;
}
function httpsJson(url,max=350000){
  need(url===G.jwks||url.startsWith(G.api+'/repos/'+G.owner+'/'+G.repo+'/'),
       'url_not_allowlisted');
  return new Promise((resolve,reject)=>{
    const req=https.get(url,{headers:{
      'User-Agent':'prhm-honartik-finance-owner-oidc-v1',
      'Accept':'application/vnd.github+json'
    },timeout:8000},res=>{
      if(res.statusCode!==200){res.resume();reject(Error('github_api_http_'+res.statusCode));return}
      let len=0,chunks=[];
      res.on('data',chunk=>{
        len+=chunk.length;
        if(len>max)req.destroy(Error('github_api_response_too_large'));
        else chunks.push(chunk);
      });
      res.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}
        catch(e){reject(e)}});
      res.on('error',reject);
    });
    req.on('timeout',()=>req.destroy(Error('github_api_timeout')));
    req.on('error',reject);
  });
}
async function verifyFromOfficialGitHub({token,challenge,expectedWorkflowSha,nowSec,profile='historical-finance'}){
  const raw=parseToken(token).claims;
  need((Number.isSafeInteger(raw.run_id)||
       typeof raw.run_id==='string'&&/^[0-9]{1,20}$/.test(raw.run_id))&&
       str(raw.run_id).length<=20,'invalid_run_id');
  const base=G.api+'/repos/'+G.owner+'/'+G.repo;
  const id=str(raw.run_id);
  const [jwks,run,environment,branches]=await Promise.all([
    httpsJson(G.jwks,250000),
    httpsJson(base+'/actions/runs/'+id),
    httpsJson(base+'/environments/'+W.environment),
    httpsJson(base+'/environments/'+W.environment+'/deployment-branch-policies')
  ]);
  return verifyFinanceOwnerIdentity({
    token,jwks,run,environment,branches,challenge,expectedWorkflowSha,nowSec,profile
  });
}
module.exports=Object.freeze({
  INTENT,TICKET_SECURITY_INTENT,NATIVE_CHECKOUT_INTENT,V16_CODEC_INTENT,EVENT_INDEX_V3_INTENT,ANTI_CRASH_V4_INTENT,V4_P076_INTENT,W,intentForProfile,profileForBinding,intentDigest,audience,verifyProtectedEnvironment,
  verifyFinanceOwnerIdentity,verifyFromOfficialGitHub,
  proofVerifiedInProcess:(proof)=>verifiedProofs.has(proof),
  ROOT_EXECUTION_EXPORTED:false,
  PRODUCTION_AUTHORIZED:false
});

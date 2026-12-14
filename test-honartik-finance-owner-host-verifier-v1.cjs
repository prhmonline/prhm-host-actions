'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const c=require('./honartik-finance-owner-host-verifier-v1.cjs');
const gate=require('./honartik-finance-owner-oidc-identity-v1.cjs');

test('host verifier pins privileged paths, never exports application cutover',()=>{
  assert.equal(c.STATE,'/var/lib/prhm-honartik-finance-owner');
  assert.equal(c.CONFIG,'/etc/prhm-honartik-finance-owner/identity.json');
  assert.equal(c.API_TOKEN,undefined);
  assert.equal(c.ROOT_RELEASE_EXPORTED,false);
  assert.equal(c.DEPLOY_AUTHORIZED,false);
  for(const name of ['deploy','installRoot','executeRelease','apply','creditWallet','migrate','reset'])
    assert.equal(c[name],undefined,name);
});
test('host verifier rejects unapproved network endpoints before fetch',()=>{
  assert.throws(
    ()=>c.githubJSON('https://attacker.example/api/run'),
    /endpoint_not_allowlisted/
  );
  assert.throws(
    ()=>c.githubJSON('http://api.github.com/repos/prhmonline/prhm-host-actions/actions/runs/1'),
    /endpoint_not_allowlisted/
  );
});
test('public GitHub API allowlist refuses arbitrary run subpaths and lookalike domains',()=>{
  const base='https://api.github.com/repos/prhmonline/prhm-host-actions';
  for(const url of [
    base+'/actions/runs/1/attempts',
    base+'/actions/runs/1/approvals',
    base+'/actions/runs/1/../secrets',
    base+'/actions/runs/1?x=1',
    'https://api.github.com.evil.invalid/repos/prhmonline/prhm-host-actions/actions/runs/1',
    base+'/environments/honartik-finance-production/secrets',
    'https://api.github.com/repos/other/repo/actions/runs/1'
  ]) assert.throws(()=>c.githubJSON(url),/endpoint_not_allowlisted/,url);
});
test('public GitHub verifier does not require or send an API credential',()=>{
  const src=fs.readFileSync(path.join(__dirname,
    'honartik-finance-owner-host-verifier-v1.cjs'),'utf8');
  assert.equal(c.API_TOKEN,undefined);
  assert.doesNotMatch(src,/github-api-read\.token|headers\.Authorization|Bearer\s*\+/);
  assert.match(src,/githubJSON\(G\.jwks,250000\)/);
  assert.match(src,/verifyFinanceOwnerIdentity/);
});
test('root-owned directory guard refuses mode, UID and symlink drift',()=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'honartik-finance-host-unit-'));
  const alias=tmp+'-alias';
  try{
    fs.chmodSync(tmp,0o700);
    // This test runs on an unprivileged GitHub-hosted runner.
    if(process.getuid()!==0)
      assert.throws(()=>c.rootDir(tmp),/untrusted_directory/);
    fs.chmodSync(tmp,0o755);
    assert.throws(()=>c.rootDir(tmp),/untrusted_directory/);
    fs.symlinkSync(tmp,alias);
    assert.throws(()=>c.rootDir(alias),/untrusted_directory/);
  }finally{
    fs.rmSync(alias,{force:true});
    fs.rmSync(tmp,{recursive:true,force:true});
  }
});
test('root-owned token/file guard rejects absent secret and symlink',()=>{
  assert.throws(()=>c.rootFile('/etc/prhm-honartik-finance-owner/does-not-exist'),
    /ENOENT/);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'honartik-finance-host-file-'));
  const f=path.join(tmp,'a'),link=path.join(tmp,'link');
  try{
    fs.writeFileSync(f,'synthetic identity evidence',{mode:0o600});
    fs.symlinkSync(f,link);
    assert.throws(()=>c.rootFile(link),/untrusted_file/);
    fs.chmodSync(f,0o644);
    assert.throws(()=>c.rootFile(f),/untrusted_file/);
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('no root key derivation or manual token input in source',()=>{
  const src=fs.readFileSync(path.join(__dirname,
    'honartik-finance-owner-host-verifier-v1.cjs'),'utf8');
  assert.match(src,/private_pkcs8_der_b64/);
  assert.match(src,/randomBytes\(32\)/);
  assert.match(src,/fence\.consumeVerifiedFinanceIdentity/);
  assert.match(src,/verifyFinanceOwnerIdentity/);
  assert.match(src,/can_admins_bypass=true/);
  assert.doesNotMatch(src,/(?:sudo\s+-S|git\s+reset|git\s+push|migrate\/up|deploy-project|child_process|execSync|spawnSync)/);
});
test('existing protected-environment gate STILL refuses admin bypass',()=>{
  const env={
    name:gate.W.environment,can_admins_bypass:true,
    deployment_branch_policy:{custom_branch_policies:true,protected_branches:false},
    protection_rules:[{type:'branch_policy'}]
  };
  const branches={branch_policies:[{name:'main',type:'branch'}]};
  assert.throws(()=>gate.verifyProtectedEnvironment(env,branches),
    /environment_admin_bypass_enabled/);
  assert.equal(gate.INTENT.source_sha,
    'd1a64e640c9c2cf4788d55566c17728be5813941');
});
test('command line is restricted to issue / consume; no deployment verbs',()=>{
  const src=fs.readFileSync(path.join(__dirname,
    'honartik-finance-owner-host-verifier-v1.cjs'),'utf8');
  assert.match(src,/cmd==='issue'/);
  assert.match(src,/cmd==='consume'/);
  assert.match(src,/unsupported_operator_command/);
});

test('root configuration admits only immutable exact binding pairs, not caller-supplied profile or SHA',()=>{
  const config=i=>({operation:i.operation,production_base_sha:i.production_base_sha,source_sha:i.source_sha,expected_workflow_sha:'a'.repeat(40),installed_source_sha:'b'.repeat(40)});
  assert.equal(c.validateConfigBinding(config(gate.INTENT)).profile,'historical-finance');
  const cfg=config(gate.TICKET_SECURITY_INTENT);
  assert.equal(c.validateConfigBinding(cfg).profile,'ticket-print-security');
  assert.throws(()=>c.validateConfigBinding({...cfg,production_base_sha:gate.INTENT.production_base_sha}),/wrong_release_binding/);
  assert.throws(()=>c.validateConfigBinding({...cfg,profile:'historical-finance'}),/unrecognized_config/);
  assert.throws(()=>c.validateConfigBinding({...cfg,source_sha:'f'.repeat(40)}),/wrong_release_binding/);
  assert.throws(()=>c.validateConfigBinding({...cfg,expected_workflow_sha:'bad'}),/wrong_release_binding/);
});

test('native checkout root binding requires the exact pair and still has no deployment authority',()=>{
  const i=gate.NATIVE_CHECKOUT_INTENT;
  const cfg={operation:i.operation,production_base_sha:i.production_base_sha,source_sha:i.source_sha,expected_workflow_sha:'a'.repeat(40),installed_source_sha:'b'.repeat(40)};
  assert.equal(c.validateConfigBinding(cfg).profile,'one-native-checkout');
  assert.throws(()=>c.validateConfigBinding({...cfg,source_sha:'f'.repeat(40)}),/wrong_release_binding/);
  assert.throws(()=>c.validateConfigBinding({...cfg,production_base_sha:gate.INTENT.production_base_sha}),/wrong_release_binding/);
  assert.throws(()=>c.validateConfigBinding({...cfg,profile:'one-native-checkout'}),/unrecognized_config/);
  assert.equal(c.DEPLOY_AUTHORIZED,false);
  assert.equal(c.ROOT_RELEASE_EXPORTED,false);
});

test('native identity upgrade stays on official main and preserves the replay ledger',()=>{
  const path=require('node:path');
  const fs=require('node:fs');
  const {execFileSync}=require('node:child_process');
  const file=path.join(__dirname,'scripts/upgrade-honartik-finance-owner-oidc-subject-v3.sh');
  execFileSync('bash',['-n',file]);
  const s=fs.readFileSync(file,'utf8');
  assert.match(s,/one-native-checkout\)/);
  assert.match(s,/8283e83b453947fa7cc1a94f1b70772ecb0b1eb0/);
  assert.match(s,/MAIN_PIN/);
  assert.match(s,/ACTIVE_OWNER_CHALLENGES=0/);
  assert.match(s,/OWNER_PROOFS_IN_LEDGER_PRESERVED=TRUE/);
  assert.match(s,/FINANCE_RELEASE_AUTHORIZED=FALSE/);
});

test('codec verifier binds only distinct exact operation and source pair',()=>{
  const i=gate.V16_CODEC_INTENT;
  const cfg={operation:i.operation,production_base_sha:i.production_base_sha,source_sha:i.source_sha,expected_workflow_sha:'a'.repeat(40),installed_source_sha:'b'.repeat(40)};
  assert.equal(c.validateConfigBinding(cfg).profile,'v16-codec');
  for(const change of [{operation:gate.INTENT.operation},{source_sha:gate.NATIVE_CHECKOUT_INTENT.source_sha},{production_base_sha:gate.NATIVE_CHECKOUT_INTENT.production_base_sha}]){
    assert.throws(()=>c.validateConfigBinding({...cfg,...change}),/wrong_release_binding/);
  }
  assert.equal(c.DEPLOY_AUTHORIZED,false);
  assert.equal(c.ROOT_RELEASE_EXPORTED,false);
});

test('theater verifier binds only distinct exact operation and source pair',()=>{
  const i=gate.THEATER_RESERVATION_INTENT;
  const cfg={operation:i.operation,production_base_sha:i.production_base_sha,source_sha:i.source_sha,expected_workflow_sha:'a'.repeat(40),installed_source_sha:'b'.repeat(40)};
  assert.equal(c.validateConfigBinding(cfg).profile,'theater-reservation');
  for(const change of [{operation:gate.V16_CODEC_INTENT.operation},{source_sha:gate.V16_CODEC_INTENT.source_sha},{production_base_sha:gate.V16_CODEC_INTENT.production_base_sha}]){
    assert.throws(()=>c.validateConfigBinding({...cfg,...change}),/wrong_release_binding/);
  }
  assert.equal(c.DEPLOY_AUTHORIZED,false);
  assert.equal(c.ROOT_RELEASE_EXPORTED,false);
});

test('theater identity upgrade preserves exact prior codec binding and official main fence',()=>{
  const path=require('node:path');
  const fs=require('node:fs');
  const {execFileSync}=require('node:child_process');
  const file=path.join(__dirname,'scripts/upgrade-honartik-finance-owner-oidc-subject-v3.sh');
  execFileSync('bash',['-n',file]);
  const s=fs.readFileSync(file,'utf8');
  assert.match(s,/theater-reservation\)/);
  assert.match(s,/ceb9dd543e1f1b861c982a9f4c2e09a76e3bd0c9/);
  assert.match(s,/13f4b2a95c81efe28048aef7d070680b0afca987094c36310493725d5804a79f/);
  assert.match(s,/honartik_back\.production\.theater_reservation_release/);
  assert.match(s,/0f7935ad6b4eae66692ef23d224f5624cd8be769/);
  assert.match(s,/MAIN_PIN/);
  assert.match(s,/ACTIVE_OWNER_CHALLENGES=0/);
  assert.match(s,/OWNER_PROOFS_IN_LEDGER_PRESERVED=TRUE/);
  assert.match(s,/FINANCE_RELEASE_AUTHORIZED=FALSE/);
});

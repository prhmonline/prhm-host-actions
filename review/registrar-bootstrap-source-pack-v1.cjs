'use strict';
// Development-only, deterministic source evidence pack. Not an installer.
// No source module is imported or executed, no network or production paths.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const cp=require('node:child_process');
const assert=require('node:assert/strict');
const SOURCE='c561d0ec13a6cb45b0b997d6945689f451617ff7';
const MANIFEST_SHA='91688b28c3fed3fc0d11d16c0fb07ed6c25e1d3590bd6d3411375c4713790ad8';
const NAMES=Object.freeze([
'prhm-action-registry-gateway-v1.cjs',
'prhm-action-registry-host-actions-v2-bridge-v1.cjs',
'shared-registrar-approval-center-bridge-v1.cjs',
'shared-registrar-mcp-discovery-probe-v1.cjs',
'shared-registrar-native-dispatcher-v1.cjs',
'shared-registrar-native-filesystem-v1.cjs',
'shared-registrar-native-host-hooks-v1.cjs',
'shared-registrar-native-root-adapter-v1.cjs',
'shared-registrar-pending-store-v1.cjs',
'shared-registrar-policy-candidate-builder-v1.cjs',
'shared-registrar-root-trust-preflight-v1.cjs',
'shared-registrar-three-owner-candidate-builder-v1.cjs']);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=b=>crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
function exact(o,keys){assert(o&&typeof o==='object'&&!Array.isArray(o));assert.deepEqual(Object.keys(o).sort(),keys.slice().sort());}
function manifest(bytes){
 assert(Buffer.isBuffer(bytes));assert.equal(sha(bytes),MANIFEST_SHA,'source evidence manifest drift');
 const m=JSON.parse(bytes.toString('utf8'));
 exact(m,['schema_version','source_commit','scope','install_authorized','assets']);
 assert.equal(m.schema_version,'prhm.registrar.bootstrap.source-evidence.v1');
 assert.equal(m.source_commit,SOURCE);assert.equal(m.scope,'development-source-only');assert.equal(m.install_authorized,false);
 assert(Array.isArray(m.assets));assert.deepEqual(m.assets.map(a=>a.path),NAMES);
 for(const a of m.assets){exact(a,['path','git_blob_sha1','bytes','sha256']);assert(/^[a-f0-9]{40}$/.test(a.git_blob_sha1));assert(/^[a-f0-9]{64}$/.test(a.sha256));assert(Number.isSafeInteger(a.bytes)&&a.bytes>0&&a.bytes<1048576);}
 return m;
}
function asset(a,b){assert(Buffer.isBuffer(b));assert.equal(b.length,a.bytes,'asset size drift');assert.equal(sha(b),a.sha256,'asset SHA256 drift');assert.equal(blob(b),a.git_blob_sha1,'asset Git object drift');}
function pack(bytes,readBlob){
 const m=manifest(bytes);
 const assets=m.assets.map(a=>{const b=readBlob(a.path);asset(a,b);return {...a,content_base64:b.toString('base64')};});
 return Buffer.from(JSON.stringify({schema_version:'prhm.registrar.bootstrap.source-pack.v1',source_commit:SOURCE,evidence_sha256:MANIFEST_SHA,install_authorized:false,assets},null,2)+'\n');
}
function gitRead(name){
 assert(NAMES.includes(name));
 // Fixed immutable ref and fixed source paths, read-only Git blob operation.
 return cp.execFileSync('git',['cat-file','blob',SOURCE+':'+name],{cwd:path.resolve(__dirname,'..'),maxBuffer:1048576,stdio:['ignore','pipe','pipe']});
}
function main(){
 assert(process.argv.length===2,'no CLI arguments accepted');
 const m=fs.readFileSync(path.join(__dirname,'registrar-bootstrap-source-evidence-v1.json'));
 const p=pack(m,gitRead);process.stdout.write(p);
}
if(require.main===module)main();
module.exports=Object.freeze({manifest,asset,pack,gitRead,sha,blob});

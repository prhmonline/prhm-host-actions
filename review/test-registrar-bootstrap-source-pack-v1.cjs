'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const p=require('./registrar-bootstrap-source-pack-v1.cjs');
const bytes=fs.readFileSync(path.join(__dirname,'registrar-bootstrap-source-evidence-v1.json'));
test('exact manifest and all 12 Git blobs produce deterministic source pack',()=>{
 const a=p.pack(bytes,p.gitRead), b=p.pack(bytes,p.gitRead);
 assert(a.equals(b));
 const result=JSON.parse(a);assert.equal(result.install_authorized,false);
 assert.equal(result.assets.length,12);
 for(const a of result.assets)p.asset(a,Buffer.from(a.content_base64,'base64'));
});
test('modified manifest, extra fields, and source commit substitution fail closed',()=>{
 for(const patch of [{install_authorized:true},{source_commit:'0'.repeat(40)},{unexpected:true}]){
 const obj={...JSON.parse(bytes),...patch};
 assert.throws(()=>p.pack(Buffer.from(JSON.stringify(obj)),()=>{throw Error('must not read source');}),/manifest drift/);
 }
});
test('asset tampering and truncated blobs fail closed',()=>{
 assert.throws(()=>p.pack(bytes,n=>{const b=p.gitRead(n);b[0]^=1;return b;}),/asset SHA256 drift/);
 assert.throws(()=>p.pack(bytes,n=>p.gitRead(n).subarray(1)),/asset size drift/);
});
test('arbitrary source path refused',()=>{assert.throws(()=>p.gitRead('../arbitrary'));});

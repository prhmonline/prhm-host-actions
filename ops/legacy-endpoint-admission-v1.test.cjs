'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const c=require('./legacy-endpoint-admission-v1.cjs');
const complete=()=>Object.fromEntries(c.REQUIREMENTS.map(key=>[key,true]));
test('complete evidence is diagnostic, never permission',()=>{
  const result=c.assessEvidence(complete());
  assert.equal(result.evidence_complete,true);
  assert.equal(result.registration_authorized,false);
  assert.equal(result.execution_authorized,false);
  assert.equal(result.production_mutated,false);
});
for(const key of c.REQUIREMENTS)test('fail closed without '+key,()=>{
  const result=c.assessEvidence({...complete(),[key]:false});
  assert.equal(result.evidence_complete,false);
  assert.deepEqual(result.missing,[key]);
  assert.equal(result.execution_authorized,false);
});
test('reject incomplete, extra or nonboolean evidence',()=>{
  assert.throws(()=>c.assessEvidence({}));
  assert.throws(()=>c.assessEvidence({...complete(),extra:true}));
  assert.throws(()=>c.assessEvidence({...complete(),loopback_only:'true'}));
});
test('only fixed typed operations, no caller paths, commands or authorization',()=>{
  for(const operation of Object.keys(c.OPERATIONS)){
    const result=c.operationSpec({operation});
    assert.equal(result.execution_authorized,false);
    assert.equal(result.source_only,true);
  }
  for(const operation of ['shell','exec','__proto__','constructor'])
    assert.throws(()=>c.operationSpec({operation}));
  assert.throws(()=>c.operationSpec({operation:'status',command:'x'}));
  assert.throws(()=>c.operationSpec({operation:'probe_write',path:'x'}));
});

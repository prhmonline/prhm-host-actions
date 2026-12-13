'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {FAMILIES,plan}=require('./prhm-owner-only-execution-routing-v2.cjs');
const registry=require('../docs/fast-git-global-registry.json');
const repo='prhmonline/honar-back-new';
test('every inventoried repository has an advisory source route independent of registrar',()=>{
 for(const r of registry.repositories){
  for(const operation of ['development','ci']){
   const p=plan({repository:r.repository,operation});
   assert.equal(p.requires_new_registrar,false);
   assert.equal(p.requires_infrastructure_approval_for_git,false);
   assert.equal(p.production_authorized,false);
   assert.equal(p.source_review_rules,'preserve_existing');
   assert(p.checks.includes('check_branch_rules_and_external_deploy_triggers'));
   assert(p.checks.includes('only_non_production_ci'));
  }
 }
});
test('uninitialized repositories require readiness rather than automatic initialization',()=>{
 for(const r of registry.repositories.filter(r=>r.rollout?.status!=='active_on_default_branch'))
  assert.equal(plan({repository:r.repository,operation:'development'}).route,'repository_readiness_check');
});
test('monitoring and backup audits use only currently verified read-only scope',()=>{
 for(const operation of ['monitoring','backup_audit']){
  const p=plan({repository:repo,operation});
  assert.equal(p.route,'existing_read_only_tools_only');
  assert(p.checks.includes('verify_current_tool_scope'));
  assert.equal(p.production_authorized,false);
 }
});
test('all privileged families preserve installed approvals and independent review',()=>{
 for(const operation of Object.keys(FAMILIES).filter(k=>FAMILIES[k]==='production_mutation')){
  const p=plan({repository:repo,operation});
  assert.equal(p.route,'existing_scoped_executor_only');
  assert.equal(p.requires_owner_decision,true);
  assert.equal(p.independent_review_waived,false);
  assert(p.checks.includes('preserve_installed_level_and_signature_requirements'));
  assert(p.checks.includes('preserve_required_independent_review'));
  assert.equal(p.when_blocked,'BLOCK_ONLY_PRIVILEGED_OPERATION_CONTINUE_UNRELATED_GIT_WORK');
 }
});
test('caller-supplied approval, review and scope do not grant any authority',()=>{
 const p=plan({repository:repo,operation:'registrar',production_authorized:true,approval_issued:true,independent_review_waived:true,host_action_registered:true});
 for(const k of ['production_authorized','approval_issued','independent_review_waived','host_action_registered'])
  assert.equal(p[k],false);
});
test('unknown operation or repository including inherited object properties fails closed',()=>{
 for(const operation of ['root_exec','__proto__','constructor','shell'])assert.throws(()=>plan({repository:repo,operation}));
 assert.throws(()=>plan({repository:'prhmonline/unregistered',operation:'development'}));
});
test('immutable plan cannot mutate existing policy or grant privileges',()=>{
 const p=plan({repository:repo,operation:'deploy'});
 assert(Object.isFrozen(p));assert(Object.isFrozen(p.checks));
 assert.throws(()=>{p.production_authorized=true;});
 assert.equal(p.production_authorized,false);
});

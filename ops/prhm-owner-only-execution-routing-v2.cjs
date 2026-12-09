'use strict';
// Advisory operation routing for the existing Owner-Controlled Delivery policy.
// This module has NO execution, approval, credential, or policy-mutation capability.
const {classify}=require('./prhm-owner-controlled-delivery-policy-v1.cjs');
const registry=require('../docs/fast-git-global-registry.json');
const VERSION='prhm.delivery.owner-only-routing.v2';
const FAMILIES=Object.freeze({
 development:'git_change',ci:'git_change',
 monitoring:'read_only_host_audit',backup_audit:'read_only_host_audit',
 backup:'production_mutation',deploy:'production_mutation',rollback:'production_mutation',
 finance:'production_mutation',security:'production_mutation',registrar:'production_mutation'
});
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function plan({repository,operation}={}){
 if(typeof repository!=='string'||typeof operation!=='string'||!has(FAMILIES,operation))
  throw Error('unknown_operation_or_repository');
 const record=registry.repositories.find(r=>r.repository===repository);
 if(!record)throw Error('repository_not_in_existing_inventory');
 const kind=FAMILIES[operation],existing=classify(kind);
 const active=record.rollout?.status==='active_on_default_branch';
 const common={version:VERSION,repository,operation,kind,
  production_authorized:false,host_action_registered:false,approval_issued:false,
  independent_review_waived:false,existing_policy_preserved:true,
  inventory_verified_date:registry.rollout_last_verified_date,
  registrar_is_prerequisite_for_routine_git:false};
 if(kind==='git_change'){
  return Object.freeze({...common,route:active?'existing_github_task_branch':'repository_readiness_check',
   disposition:active?'CHECK_EXISTING_GIT_ACCESS_AND_PROCEED':'CHECK_REPOSITORY_BEFORE_SOURCE_WORK',
   checks:Object.freeze(['verify_current_repository_access','read_repository_instructions',
    'verify_current_base_sha','use_task_branch','check_branch_rules_and_external_deploy_triggers',
    'exclude_secrets_and_unrelated_changes','only_non_production_ci','report_exact_commit_and_ci']),
   requires_new_registrar:false,requires_infrastructure_approval_for_git:false,
   source_review_rules:'preserve_existing'});
 }
 if(kind==='read_only_host_audit'){
  const aliases=Object.entries(registry.agent_primary_project_routes||{})
   .filter(([,r])=>r.repository===repository).map(([name])=>name);
  return Object.freeze({...common,route:'existing_read_only_tools_only',
   disposition:aliases.length?'VERIFY_CURRENT_REGISTERED_READ_ONLY_SCOPE':'CHECK_EXISTING_READ_ONLY_SOURCE',
   historical_route_candidates:Object.freeze(aliases),
   checks:Object.freeze(['verify_current_tool_scope','no_production_mutation','redact_sensitive_results']),
   requires_new_registrar:false});
 }
 return Object.freeze({...common,route:'existing_scoped_executor_only',
  disposition:'REQUIRE_CURRENT_AUTHORIZATION_AND_RUNTIME_GATE',
  checks:Object.freeze([...existing.review_checks,'preserve_required_independent_review',
    'preserve_installed_level_and_signature_requirements','verify_registered_action_scope']),
  when_blocked:'BLOCK_ONLY_PRIVILEGED_OPERATION_CONTINUE_UNRELATED_GIT_WORK',
  requires_owner_decision:true});
}
module.exports=Object.freeze({VERSION,FAMILIES,plan});

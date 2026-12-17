'use strict';
// SOURCE ONLY. This contract does not grant authorization or perform host I/O.
// Evidence must be independently measured by the existing trusted executor.
// Never accept caller-supplied booleans as an approval or attestation.
const ACTION='legacy_endpoint_admission_v1';
const REQUIREMENTS=Object.freeze([
  'dedicated_nonprivileged_principal','public_key_only','pinned_ssh_host_key',
  'remote_forward_only','loopback_only','fixed_listen_port','no_shell_or_subsystems',
  'no_agent_x11_or_pty','no_new_public_port','client_private_key_acl',
  'winrm_https_only','winrm_tls_identity_verified','winrm_least_privilege',
  'endpoint_supported_crypto','fixed_operation_dispatch','no_arbitrary_command_or_path',
  'audit_metadata_only','revocation_terminates_active_session',
  'backup_restore_verified','rollback_verified','existing_services_healthy'
]);
const OPERATIONS=Object.freeze({
  status:Object.freeze({access:'read',scope:'endpoint_health'}),
  log_tail:Object.freeze({access:'read',scope:'approved_application_log'}),
  probe_read:Object.freeze({access:'read',scope:'isolated_probe_file'}),
  probe_write:Object.freeze({access:'write',scope:'isolated_probe_file'})
});
function exactKeys(obj,expected) {
  return obj!==null && typeof obj==='object' && !Array.isArray(obj) &&
    Object.keys(obj).sort().join('\u0000')===expected.slice().sort().join('\u0000');
}
function fail(code){throw new Error(code);}
function operationSpec(request){
  if(!exactKeys(request,['operation']))fail('invalid_request_schema');
  if(typeof request.operation!=='string' || !Object.hasOwn(OPERATIONS,request.operation))
    fail('operation_not_allowlisted');
  return Object.freeze({...OPERATIONS[request.operation],operation:request.operation,
    execution_authorized:false,source_only:true});
}
function assessEvidence(evidence){
  if(!exactKeys(evidence,REQUIREMENTS))fail('invalid_evidence_schema');
  for(const key of REQUIREMENTS)if(typeof evidence[key]!=='boolean')fail('invalid_evidence_type');
  const missing=REQUIREMENTS.filter(key=>!evidence[key]);
  return Object.freeze({action:ACTION,source_only:true,missing:Object.freeze(missing),
    evidence_complete:missing.length===0,registration_authorized:false,
    execution_authorized:false,production_mutated:false});
}
module.exports=Object.freeze({ACTION,REQUIREMENTS,OPERATIONS,operationSpec,assessEvidence});

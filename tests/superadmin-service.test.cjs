const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/services/superAdmin.service.ts'),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});const m={exports:{}};vm.runInNewContext(compiled.outputText,{module:m,exports:m.exports,encodeURIComponent});
const {createSuperAdminService}=m.exports;
test('administrative profile operations use authenticated scoped endpoints',async()=>{
 let call;const api=createSuperAdminService(async request=>{call=request;return {status:200,data:{}};},()=> 'synthetic-token');
 await api.getUserProfile(8);assert.equal(call.path,'/api/superadmin/users/8/profile');assert.equal(call.method,'GET');
 await api.updateUserProfile(8,'Synthetic','User');assert.equal(call.method,'PUT');assert.equal(call.body.first_name,'Synthetic');assert.equal(call.body.last_name,'User');assert.equal(call.headers.Authorization,'synthetic-token');
});
test('campaign creation is sent through the authenticated transport',async()=>{
 let call;const api=createSuperAdminService(async request=>{call=request;return {status:201,data:{campaign_id:3}};},()=> 'synthetic-token');
 await api.createCampaign('Synthetic');assert.equal(call.path,'/api/superadmin/campaigns');assert.equal(call.method,'POST');assert.equal(call.body.name,'Synthetic');assert.equal(call.headers.Authorization,'synthetic-token');
 await api.updateCampaign(3,'Updated');assert.equal(call.path,'/api/superadmin/campaigns/3');assert.equal(call.method,'PUT');assert.equal(call.body.name,'Updated');await assert.rejects(api.updateCampaign(0,'Invalid'));
});
test('injected transport receives authenticated tenant-scoped request and cancellation',async()=>{
  const calls=[],signal={aborted:false};const api=createSuperAdminService(async request=>{calls.push(request);return {status:200,data:[]};},()=> 'synthetic-token');
  await api.listUsers({clientId:8,roleId:3},signal);
  assert.equal(calls[0].path,'/api/superadmin/users?client_id=8&role_id=3');assert.equal(calls[0].headers.Authorization,'synthetic-token');assert.equal(calls[0].signal,signal);
  await api.setBlocked(5,true);assert.equal(calls[1].path,'/api/superadmin/users/5/block');assert.equal(calls[1].body.is_blocked,true);
  await api.listCampaigns(signal);assert.equal(calls[2].path,'/api/superadmin/campaigns');assert.equal(calls[2].signal,signal);
  await api.getModule(2,signal);assert.equal(calls[3].path,'/api/superadmin/modules/2');assert.equal(calls[3].signal,signal);
  await api.listFlashcards(signal);assert.equal(calls[4].path,'/api/superadmin/flashcards');
  await api.listEvaluations(signal);assert.equal(calls[5].path,'/api/superadmin/evaluations');
  await api.getIdentity(signal);assert.equal(calls[6].path,'/api/superadmin/identity');
  await api.listAssignableRoles(signal);assert.equal(calls[7].path,'/api/superadmin/identity/roles');
  await assert.rejects(api.getClient(0));assert.equal(calls.length,8);
});
test('missing identity or transport cannot send a request',async()=>{
  let writes=0;const api=createSuperAdminService(async()=>{writes++;return {status:200,data:null};},()=>null);
  await assert.rejects(api.listClients());assert.equal(writes,0);
});
test('non-success and malformed responses cannot be treated as successful actions',async()=>{
  const denied=createSuperAdminService(async()=>({status:403,data:{}}),()=> 'synthetic-token');
  const malformed=createSuperAdminService(async()=>({data:{}}),()=> 'synthetic-token');
  await assert.rejects(denied.createClient('Synthetic'));await assert.rejects(malformed.listClients());
});

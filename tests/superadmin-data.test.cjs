const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/navigation/superAdminData.ts'),'utf8');const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});const m={exports:{}};vm.runInNewContext(compiled.outputText,{module:m,exports:m.exports});const {readClients,readUsers,readRoles,usersMatchScope,clientsInScope,clientActionMatchesScope,runScopedClientAction}=m.exports;
test('campaign list validates global metadata and strips unrelated fields',()=>{
 const {readCampaigns}=m.exports;const rows=readCampaigns([{campaign_id:3,name:'Synthetic',description:null,private:'hidden'}]);
 assert.equal(rows[0].campaign_id,3);assert.equal(rows[0].private,undefined);assert.throws(()=>readCampaigns([{campaign_id:'3',name:'Bad'}]));
});
test('administrative data rejects malformed records and strips unrequested fields',()=>{
  assert.equal(readClients([{client_id:1,name:'Test',secret:'hidden'}])[0].secret,undefined);
  assert.equal(readUsers([{user_id:1,email:'a@example.test',role_id:1,client_id:2,is_blocked:false,password:'hidden'}])[0].password,undefined);
  assert.equal(readRoles([{id:1,name:'student'},{id:2,name:'admin'},{id:3,name:'useradmin'}])[0].name,'student');
  assert.throws(()=>readRoles([{id:1,name:'student'}]));
  assert.throws(()=>readRoles([{id:37,name:'superadmin'}]));assert.throws(()=>readClients([{client_id:'1',name:'Invalid'}]));assert.throws(()=>readUsers([{user_id:1}]));
});
test('scoped user results must not contain another client or role',()=>{
  const users=readUsers([{user_id:1,email:'a@example.test',role_id:1,client_id:2,is_blocked:false}]);
  assert.equal(usersMatchScope(users,2,1),true);assert.equal(usersMatchScope(users,3,1),false);assert.equal(usersMatchScope(users,2,2),false);
  assert.equal(usersMatchScope(users,null,null),true);
});
test('client list and selection follow the current scope without altering the global catalog',()=>{
  const clients=readClients([{client_id:1,name:'A'},{client_id:2,name:'B'}]);
  assert.equal(clientsInScope(clients,null).length,2);assert.equal(clientsInScope(clients,1).length,1);assert.equal(clientsInScope(clients,1)[0].client_id,1);assert.equal(clientsInScope(clients,99).length,0);assert.equal(clients.length,2);
});
test('client-specific submissions reject a different or missing client',()=>{
  const clients=readClients([{client_id:1,name:'A'},{client_id:2,name:'B'}]);
  assert.equal(clientActionMatchesScope(clients,null,1),true);assert.equal(clientActionMatchesScope(clients,null,2),true);
  assert.equal(clientActionMatchesScope(clients,1,1),true);assert.equal(clientActionMatchesScope(clients,1,2),false);
  assert.equal(clientActionMatchesScope(clients,1,null),false);assert.equal(clientActionMatchesScope(clients,null,99),false);
  let writes=0;assert.equal(runScopedClientAction(clients,1,2,()=>writes++),false);assert.equal(writes,0);assert.equal(runScopedClientAction(clients,1,1,()=>writes++),true);assert.equal(writes,1);
});

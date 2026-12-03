const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/navigation/superAdminAccess.ts'),'utf8');const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});const m={exports:{}};vm.runInNewContext(compiled.outputText,{module:m,exports:m.exports});const {isGlobalIdentity}=m.exports;
test('global access requires matching identity from an authorized backend response',()=>{
  assert.equal(isGlobalIdentity({id:7,role:'superadmin',global:true},7),true);
  for(const value of [null,{}, {id:8,role:'superadmin',global:true},{id:7,role:'admin',global:true},{id:7,role:'superadmin',global:false},{id:7,role:'superadmin',global:'true'}])assert.equal(isGlobalIdentity(value,7),false);
  assert.equal(isGlobalIdentity({id:7,role:'superadmin',global:true},0),false);
});
test('a previously verified identity cannot cross token or account changes',()=>{
  const {isVerifiedGlobalSession}=m.exports;const verified={token:'token-a',id:7};
  assert.equal(isVerifiedGlobalSession(verified,'token-a',7),true);
  assert.equal(isVerifiedGlobalSession(verified,'token-b',7),false);
  assert.equal(isVerifiedGlobalSession(verified,'token-a',8),false);
  assert.equal(isVerifiedGlobalSession(null,'token-a',7),false);
  assert.equal(isVerifiedGlobalSession(verified,null,7),false);
});

'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const ts=require('typescript');const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../src/navigation/navigationRole.ts'),'utf8');const moduleRef={exports:{}};
vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module:moduleRef,exports:moduleRef.exports});
test('only known roles select an existing navigation; unknown roles never fall back to student',()=>{
 const {navigationForRole}=moduleRef.exports;
 assert.equal(navigationForRole(1),'student');assert.equal(navigationForRole(2),'admin');assert.equal(navigationForRole(3),'useradmin');
 for(const role of [4,37,0,null,undefined,'1'])assert.equal(navigationForRole(role),'unverified');
});

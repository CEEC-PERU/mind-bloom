const { test }=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/navigation/superAdminScope.ts'),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});
const m={exports:{}};vm.runInNewContext(compiled.outputText,{module:m,exports:m.exports});
const {selectScoped,filterUsers}=m.exports;
test('fixture selector isolates clients and users without changing original data',()=>{
  const snapshot={clients:[{id:1,name:'A'},{id:2,name:'B'}],users:[{id:1,clientId:1},{id:2,clientId:2}]};
  assert.equal(selectScoped(snapshot,null).users.length,2);
  assert.equal(selectScoped(snapshot,1).users.length,1);
  assert.equal(selectScoped(snapshot,1).users[0].id,1);
  assert.equal(selectScoped(snapshot,2).users[0].id,2);
  assert.equal(selectScoped(snapshot,99).users.length,0);
  assert.equal(snapshot.users.length,2);
});

test('role and search filters apply only within the selected client',()=>{
  const data={clients:[{id:1,name:'A'},{id:2,name:'B'}],users:[{id:1,email:'one@example.test',clientId:1,role:'student'},{id:2,email:'other@example.test',clientId:2,role:'student'},{id:3,email:'admin@example.test',clientId:1,role:'admin'}]};
  const scoped=selectScoped(data,1);
  assert.equal(filterUsers(scoped.users,'student','example').length,1);
  assert.equal(filterUsers(scoped.users,'admin','ADMIN')[0].id,3);
  assert.equal(filterUsers(scoped.users,'all','other').length,0);
});

test('normal navigation does not connect the fixture-only prototype',()=>{
  const app=fs.readFileSync(path.join(__dirname,'../src/navigation/AppNav.tsx'),'utf8');
  assert.doesNotMatch(app,/FixtureSuperAdminNav|superAdminFixture/);
  assert.match(app,/navigationForRole/);assert.match(app,/role === 'student'/);assert.match(app,/role === 'admin'/);assert.match(app,/role === 'useradmin'/);
});

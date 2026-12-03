const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/navigation/superAdminConfirmation.ts'),'utf8');const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});const m={exports:{}};vm.runInNewContext(compiled.outputText,{module:m,exports:m.exports});
test('sensitive administrative actions require confirmation and run at most once',()=>{
  let buttons,writes=0;const show=(_title,_message,items)=>{buttons=items;};
  m.exports.requestAdminConfirmation(show,'Confirm','Change role?',()=>true,()=>writes++);
  assert.equal(writes,0);assert.equal(buttons[0].style,'cancel');assert.equal(writes,0);
  buttons[1].onPress();buttons[1].onPress();assert.equal(writes,1);
  m.exports.requestAdminConfirmation(show,'Confirm','Change role?',()=>true,()=>writes++);buttons[0].onPress();buttons[1].onPress();assert.equal(writes,1);
});
test('confirmation does not execute after its client context becomes stale',()=>{
  let buttons,writes=0,current=true;
  m.exports.requestAdminConfirmation((_title,_message,items)=>{buttons=items;},'Confirm','Block user?',()=>current,()=>writes++);
  current=false;buttons[1].onPress();assert.equal(writes,0);
});

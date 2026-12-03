const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const ts=require('typescript');const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/navigation/latestRequest.ts'),'utf8');const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS}});const m={exports:{}};vm.runInNewContext(compiled.outputText,{module:m,exports:m.exports});
test('stale results are rejected after a client context change',()=>{
  const gate=m.exports.createLatestRequestGate();const old=gate.begin();assert.equal(old(),true);
  gate.invalidate();assert.equal(old(),false);const current=gate.begin();assert.equal(current(),true);assert.equal(old(),false);
  const later=gate.begin();assert.equal(current(),false);assert.equal(later(),true);
  const snapshot=gate.snapshot();assert.equal(snapshot(),true);gate.invalidate();assert.equal(snapshot(),false);
});

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/utils/profileFirstName.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const moduleContext = { exports: {} };
vm.runInNewContext(compiled.outputText, { module: moduleContext, exports: moduleContext.exports });
const { getProfileFirstName } = moduleContext.exports;

test('returns first_name for a profile', () => {
  assert.equal(getProfileFirstName({ first_name: 'Alex', last_name: 'Smith' }), 'Alex');
});

test('returns undefined when a user or null has no first_name', () => {
  assert.equal(getProfileFirstName({ email: 'test@example.invalid', role_id: 1, client_id: 1 }), undefined);
  assert.equal(getProfileFirstName(null), undefined);
  assert.equal(getProfileFirstName(undefined), undefined);
});

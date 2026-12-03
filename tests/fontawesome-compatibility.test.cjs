const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name));
const hash = (name) => crypto.createHash('sha256').update(read(name)).digest('hex');

test('Expo and original FontAwesome assets contain identical font and used glyphs', () => {
  const original = 'node_modules/react-native-vector-icons/';
  const expo = 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/';
  assert.equal(hash(original + 'Fonts/FontAwesome.ttf'), hash(expo + 'Fonts/FontAwesome.ttf'));
  const originalMap = JSON.parse(read(original + 'glyphmaps/FontAwesome.json'));
  const expoMap = JSON.parse(read(expo + 'glyphmaps/FontAwesome.json'));
  for (const glyph of ['envelope', 'download', 'file-text-o', 'book']) {
    assert.equal(originalMap[glyph], expoMap[glyph]);
    assert.equal(typeof expoMap[glyph], 'number');
  }
});

test('affected screens use the Expo-compatible FontAwesome component', () => {
  for (const file of [
    'src/components/CustomDrawer/index.tsx',
    'src/screens/auth/admin/RequerimientoList/index.tsx',
    'src/screens/auth/adminuser/DescargaDatos/index.tsx',
    'src/screens/auth/adminuser/NotaPromedioScreen/index.tsx',
  ]) {
    const source = read(file).toString('utf8');
    assert.match(source, /from ['"]@expo\/vector-icons\/FontAwesome['"]/);
  }
});

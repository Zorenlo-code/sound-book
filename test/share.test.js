import test from 'node:test';
import assert from 'node:assert/strict';
import {BUILTINS, complete, blank} from '../src/core/presets.js';
import {encodeSound, decodeSound, shareLink, sameSound} from '../src/core/share.js';

const cabs = ['celestion', 'eminence', 'mesa', 'none'];
const mine = () => {
  const p = complete(structuredClone(BUILTINS[0]));
  Object.assign(p, {name: 'Mon crunch été', inputDb: 5.4});
  p.rat = {on: true, amount: 0.73, tone: 0.2, level: -3};
  p.tape = {on: true, time: 500, feedback: 0.5, mix: 0.4};
  p.stomp.active = 'ts9'; p.stomp.ts9 = {pos: 1, input: 3, tone: 0.8, level: -2};
  return p;
};
const raw = o => Buffer.from(JSON.stringify(o)).toString('base64url');

test('a shared sound arrives with every pedal setting, its name and its guitarist', () => {
  const sent = mine();
  const {preset, missing} = decodeSound(encodeSound(sent), {cabs});
  for (const key of ['name', 'page', 'amp', 'cab', 'inputDb', 'rat', 'tape', 'stomp', 'wah', 'drive', 'eq', 'mod', 'delay', 'reverb', 'fuzz', 'trim', 'compOn'])
    assert.deepEqual(preset[key], sent[key], key);
  assert.deepEqual(missing, []);
});

test('every built-in sound survives the trip', () => {
  for (const b of BUILTINS) {
    const sent = complete(structuredClone(b));
    assert.ok(sameSound(decodeSound(encodeSound(sent), {cabs}).preset, sent), b.id);
  }
});

test('the whole link or a message around it can be pasted', () => {
  const link = shareLink(mine());
  assert.match(link, /^https:\/\/zorenlo-code\.github\.io\/sound-book\/#son=[A-Za-z0-9_-]+$/);
  assert.equal(decodeSound(`Essaie ça : ${link}\nbisous`, {cabs}).preset.name, 'Mon crunch été');
  assert.ok(link.length < 1500, `lien de ${link.length} caractères`);
});

test('what arrives from someone else is kept within the dials', () => {
  const {preset} = decodeSound(raw({v: 1, n: 'x'.repeat(500), p: 'nulle part', s: {inputDb: 900, volume: 1e9, trim: 500, amp: '<script>',
    rat: {on: 'oui', amount: 40, level: 999}, drive: {type: 'boum'}, stomp: {active: 'zzz', ts9: {pos: 12}}, inconnu: 1, __proto__: {a: 1}}}), {cabs});
  assert.ok(preset.inputDb <= 18 && preset.volume <= 18 && preset.trim <= 14);
  assert.ok(preset.rat.amount <= 1 && preset.rat.level <= 12 && preset.rat.on === false);
  assert.equal(preset.drive.type, 'off');
  assert.equal(preset.stomp.active, null);
  assert.ok(preset.stomp.ts9.pos <= 1);
  assert.equal(preset.name.length, 60);
  assert.equal(preset.page, 'money');
  assert.equal(preset.inconnu, undefined);
});

test('a personal amp or cabinet file cannot travel, and the sound says so', () => {
  const sent = mine(); sent.amp = 'file-123'; sent.cab = 'file-456';
  const {preset, missing} = decodeSound(encodeSound(sent), {cabs});
  assert.deepEqual(missing, ['ampli', 'baffle']);
  assert.equal(preset.amp, 'jcm');
});

test('text that is not a sound is refused', () => {
  for (const bad of ['', 'bonjour', 'https://example.com', raw({v: 9}), raw([1, 2]), 'son=' + 'A'.repeat(30000)])
    assert.throws(() => decodeSound(bad, {cabs}), bad.slice(0, 20));
});

test('a sound of one’s own starts from nothing, and stays one’s own once sent', () => {
  const b = blank('money');
  for (const key of ['fuzz', 'wah', 'delay', 'reverb']) assert.equal(b[key].on, false, key);
  assert.equal(b.drive.type, 'off');
  assert.equal(b.mod.type, 'off');
  assert.equal(b.compOn, false);
  assert.equal(b.stomp.active, null);
  const got = decodeSound(encodeSound({...b, name: 'À moi'}), {cabs}).preset;
  assert.equal(got.own, true);
  assert.ok(sameSound(got, b));
  assert.ok(!sameSound(got, {...b, own: false}));
  assert.equal(decodeSound(encodeSound(complete(structuredClone(BUILTINS[0]))), {cabs}).preset.own, undefined);
});

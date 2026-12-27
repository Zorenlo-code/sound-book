import test from 'node:test';
import assert from 'node:assert/strict';
import {mixTake, levelAt, videoType, videoName, wrapText} from '../src/core/postcard.js';

test('the guitar alone leaves the backing out', () => {
  assert.deepEqual([...mixTake(Float32Array.of(0.25, 0.5), Float32Array.of(0.25, 0.25), 0, false)], [0.25, 0.5]);
});
test('the backing is put back where the player heard it', () => {
  const out = mixTake(Float32Array.of(0, 0, 0.25, 0), Float32Array.of(0.5, 0, 0, 0), 2, true);
  assert.deepEqual([...out], [0, 0, 0.75, 0]);
});
test('a loud mix is rounded off under full scale', () => {
  assert.ok(mixTake(Float32Array.of(0.9), Float32Array.of(0.9), 0, true)[0] < 1);
});
test('level at a moment of the take', () => {
  const s = new Float32Array(1000).fill(0.5, 500);
  assert.equal(levelAt(s, 1000, 0.4, 100), 0);
  assert.equal(levelAt(s, 1000, 0.8, 100), 0.5);
  assert.equal(levelAt(s, 1000, 0, 100), 0);
});
test('MP4 when the browser can, WebM otherwise', () => {
  assert.match(videoType(() => true), /avc1.*mp4a/);
  assert.equal(videoType(t => t === 'video/mp4' || t === 'video/webm'), 'video/webm');
  assert.equal(videoType(t => t === 'video/webm'), 'video/webm');
  assert.equal(videoName('Stevie Ray Vaughan', 'video/mp4'), 'carte-postale-stevie-ray-vaughan.mp4');
});
test('a message is broken into lines that fit, and no more than asked', () => {
  const width = t => t.length;
  assert.deepEqual(wrapText('un petit mot pour toi', width, 9), ['un petit', 'mot pour', 'toi']);
  assert.deepEqual(wrapText('abcdefghij', width, 4), ['abcd', 'efgh', 'ij']);
  assert.deepEqual(wrapText('a b c d e', width, 1, 2), ['a', 'b']);
  assert.deepEqual(wrapText('  ', width, 9), []);
});

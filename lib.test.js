import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {candidates, changedDirs, prNumberFromRef} from './lib.js';

const matrix = JSON.parse(fs.readFileSync(new URL('./matrix.json', import.meta.url)));
const complex = JSON.parse(fs.readFileSync(new URL('./complex_matrix.json', import.meta.url)));

test('changedDirs keeps unique top-level dirs only', () => {
  assert.deepEqual([...changedDirs(['a/x.go', 'a/y.go', 'b/c/d', 'README.md'])], ['a', 'b']);
});

test('candidates in list mode honour filter_by', () => {
  assert.equal(candidates(matrix, 'service', false)[0][0], 'organization');
  assert.equal(candidates(matrix, 'type', false)[0][0], 'go');
  assert.equal(candidates([{svc: {name: 'x'}}], 'svc.name', false)[0][0], 'x');
});

test('candidates in slice mode', () => {
  assert.deepEqual(candidates(complex, 'services', true).map(([n]) => n), ['service1', 'resources', 'app']);
  assert.deepEqual(candidates({s: ['a', 'b']}, 's', true), [['a', 'a'], ['b', 'b']]);
  assert.throws(() => candidates(complex, 'missing', true), /not found/);
});

test('prNumberFromRef', () => {
  assert.equal(prNumberFromRef('42/merge'), 42);
  assert.equal(prNumberFromRef('feature/merge'), null);
  assert.equal(prNumberFromRef('main'), null);
});

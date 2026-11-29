import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../src/utils/validation.js', import.meta.url), 'utf8')
  .replace(/^export\s+/gm, '');
const moduleUnderTest = { exports: {} };
new Function('module', 'exports', `${source}\nmodule.exports = { isValidEmail, getPasswordError, validateLogin, validateRegistration };`)(moduleUnderTest, moduleUnderTest.exports);

const { isValidEmail, getPasswordError, validateLogin, validateRegistration } = moduleUnderTest.exports;

test('email validation accepts a normal address and rejects malformed input', () => {
  assert.equal(isValidEmail('anoop@example.com'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('  '), false);
});

test('password validation requires eight characters, a letter, and a number', () => {
  assert.match(getPasswordError('short1'), /8 characters/);
  assert.match(getPasswordError('longpassword'), /letter and one number/);
  assert.equal(getPasswordError('strongpass1'), '');
});

test('login validation reports both missing fields', () => {
  assert.deepEqual(validateLogin('', ''), {
    email: 'Enter a valid email address.',
    password: 'Enter your password.',
  });
});

test('registration validation checks all fields and password confirmation', () => {
  assert.deepEqual(validateRegistration({ name: 'Anoop', email: 'anoop@example.com', password: 'strongpass1', confirmPassword: 'strongpass1' }), {
    name: '', email: '', password: '', confirmPassword: '',
  });
  assert.equal(validateRegistration({ name: '', email: 'bad', password: 'short', confirmPassword: '' }).confirmPassword, 'Passwords do not match.');
});

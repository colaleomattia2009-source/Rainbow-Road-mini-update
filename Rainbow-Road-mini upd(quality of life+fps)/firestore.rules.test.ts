import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');

test('firestore.rules enforces global default deny catch-all', () => {
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test('firestore.rules enforces verified owner and path ID validation on /playerSaves/{userId}', () => {
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /allow get: if isValidId\(userId\) && isVerifiedOwner\(userId\)/);
  assert.match(rulesText, /allow list: if false;/);
});

test('firestore.rules validates create and update with schema blueprint, immutability, and request.time', () => {
  assert.match(rulesText, /isValidPlayerSave\(incoming\(\), userId\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.uid == existing\(\)\.uid/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
});

test('firestore.rules blocks shadow fields and bounds array sizes including challenges', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /data\.unlockedSkins\.size\(\) <= 12/);
  assert.match(
    rulesText,
    /data\.unlockedSkins\.hasOnly\(\['prism', 'sakura', 'solar', 'aurora', 'chronos', 'magnetar', 'zenith', 'omega', 'celestial'\]\)/
  );
  assert.match(rulesText, /data\.unlockedLevel <= 12/);
  assert.match(rulesText, /'l12'/);
  assert.match(rulesText, /data\.completedChallenges\.size\(\) <= 20/);
  assert.match(rulesText, /weekly_cobalt_nova/);
  assert.match(rulesText, /daily_fuchsia_pulse/);
  assert.match(rulesText, /indigo_abyss/);
  assert.match(rulesText, /challengeLastCompletedAt/);
  assert.match(rulesText, /bestInfiniteDistance/);
  assert.match(rulesText, /'language'/);
  assert.match(rulesText, /'theme'/);
  assert.match(rulesText, /'reverbEnabled'/);
  assert.match(rulesText, /'vsyncMode'/);
  assert.match(rulesText, /settings\.vsyncMode in \['on', 'off', 'adaptive'\]/);
  assert.match(rulesText, /settings\.theme in \['dark', 'light'\]/);
});

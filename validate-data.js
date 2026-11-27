#!/usr/bin/env node
/**
 * Data Validator for Project: Resonance
 * Validates cross-references between all data files
 */

import fs from 'fs';
import path from 'path';

const errors = [];
const warnings = [];

function error(msg) {
  errors.push(msg);
  console.error(`❌ ERROR: ${msg}`);
}

function warn(msg) {
  warnings.push(msg);
  console.warn(`⚠️  WARN: ${msg}`);
}

function ok(msg) {
  console.log(`✅ ${msg}`);
}

// Load all data modules
const balancePath = path.resolve('src/data/balance.js');
const modesPath = path.resolve('src/data/modes.js');
const menuPath = path.resolve('src/data/menu.js');
const migrationPath = path.resolve('src/data/saveMigration.js');
const corePath = path.resolve('src/game/core.js');
const challengesPath = path.resolve('src/game/challenges.js');
const palettesPath = path.resolve('src/game/palettes.js');
const weaponsPath = path.resolve('src/game/weapons.js');

console.log('🔍 Loading data files...\n');

const balanceContent = fs.readFileSync(balancePath, 'utf-8');
const modesContent = fs.readFileSync(modesPath, 'utf-8');
const menuContent = fs.readFileSync(menuPath, 'utf-8');
const migrationContent = fs.readFileSync(migrationPath, 'utf-8');
const coreContent = fs.readFileSync(corePath, 'utf-8');
const challengesContent = fs.readFileSync(challengesPath, 'utf-8');
const palettesContent = fs.readFileSync(palettesPath, 'utf-8');
const weaponsContent = fs.readFileSync(weaponsPath, 'utf-8');

// Extract objects using regex - balanced brace matching
function extractExport(content, name) {
  const startMarker = `export const ${name} = `;
  const startIdx = content.indexOf(startMarker);
  if (startIdx === -1) return null;
  
  // Find the opening brace
  const braceStart = content.indexOf('{', startIdx);
  if (braceStart === -1) return null;
  
  // Count braces to find the matching closing brace
  let braceCount = 0;
  let endIdx = -1;
  for (let i = braceStart; i < content.length; i++) {
    if (content[i] === '{') braceCount++;
    else if (content[i] === '}') {
      braceCount--;
      if (braceCount === 0) {
        endIdx = i;
        break;
      }
    }
  }
  
  if (endIdx === -1) return null;
  
  const code = content.substring(braceStart, endIdx + 1);
  return eval('(' + code + ')');
}

function extractArrayExport(content, name) {
  const startMarker = `export const ${name} = `;
  const startIdx = content.indexOf(startMarker);
  if (startIdx === -1) return null;
  
  // Find the opening bracket
  const bracketStart = content.indexOf('[', startIdx);
  if (bracketStart === -1) return null;
  
  // Count brackets to find the matching closing bracket
  let bracketCount = 0;
  let endIdx = -1;
  for (let i = bracketStart; i < content.length; i++) {
    if (content[i] === '[') bracketCount++;
    else if (content[i] === ']') {
      bracketCount--;
      if (bracketCount === 0) {
        endIdx = i;
        break;
      }
    }
  }
  
  if (endIdx === -1) return null;
  
  // For EXTRA_MODES, replace icon property values with strings
  let code = content.substring(bracketStart, endIdx + 1);
  code = code.replace(/icon:\s*(Clock|Target|Skull|Zap|Flag|Crown|BookOpen|Heart|RotateCcw|Repeat)\b/g, 'icon: "Icon"');
  return eval('(' + code + ')');
}

const WEAPONS = extractExport(balanceContent, 'WEAPONS');
console.log('DEBUG WEAPONS:', WEAPONS ? Object.keys(WEAPONS).join(', ') : 'NULL');
const ABILITIES = extractExport(coreContent, 'ABILITIES');
console.log('DEBUG ABILITIES:', ABILITIES ? Object.keys(ABILITIES).join(', ') : 'NULL');
const ENEMY_STATS = extractExport(balanceContent, 'ENEMY_STATS');
console.log('DEBUG ENEMY_STATS:', ENEMY_STATS ? Object.keys(ENEMY_STATS).join(', ') : 'NULL');
const BOSS_STATS = extractExport(balanceContent, 'BOSS_STATS');
console.log('DEBUG BOSS_STATS:', BOSS_STATS ? Object.keys(BOSS_STATS).join(', ') : 'NULL');
const CHALLENGES = extractArrayExport(challengesContent, 'CHALLENGES');
const EXTRA_MODES = extractArrayExport(modesContent, 'EXTRA_MODES');
const LOCKED_CHARACTERS = extractExport(palettesContent, 'LOCKED_CHARACTERS');
const LOCKED_PALETTES = extractExport(palettesContent, 'LOCKED_PALETTES');
const SECRET_WEAPONS_REWARDS = extractExport(weaponsContent, 'SECRET_WEAPON_REWARDS');
const SECRET_WEAPONS = SECRET_WEAPONS_REWARDS ? Object.values(SECRET_WEAPONS_REWARDS) : [];
const RANK_TIERS = extractArrayExport(balanceContent, 'RANK_TIERS');
const PLAYER_RANKS = extractArrayExport(balanceContent, 'PLAYER_RANKS');
const STAGE_PAR_TIMES = extractExport(balanceContent, 'STAGE_PAR_TIMES');
const ARCADE_MODES = extractExport(balanceContent, 'ARCADE_MODES');
const ARCADE_REWARDS = extractExport(balanceContent, 'ARCADE_REWARDS');
const WEAPON_SYNERGIES = extractExport(balanceContent, 'WEAPON_SYNERGIES');
const WEAPON_UPGRADES = extractExport(balanceContent, 'WEAPON_UPGRADES');
const DIFFICULTIES = extractExport(balanceContent, 'DIFFICULTIES');
const CHEAT_CODES = extractExport(balanceContent, 'CHEAT_CODES');
const ECONOMY = extractExport(balanceContent, 'ECONOMY');
const RANK_WEIGHTS = extractExport(balanceContent, 'RANK_WEIGHTS');
const RANK_DIFFICULTY_MULT = extractExport(balanceContent, 'RANK_DIFFICULTY_MULT');
const AFFIX_NAMES = ["armored", "regenerating", "explosive", "shielded", "swift", "berserk"];

const CHARACTERS = extractArrayExport(coreContent, 'CHARACTERS');
console.log('DEBUG CHARACTERS:', CHARACTERS ? CHARACTERS.length + ' characters' : 'NULL');
const SECRET_ABILITIES = extractExport(coreContent, 'SECRET_ABILITIES');

console.log('📋 Validating cross-references...\n');

// 1. Validate WEAPON_SYNERGIES references valid weapons and abilities
console.log('1. Checking WEAPON_SYNERGIES...');
if (WEAPON_SYNERGIES) {
  for (const [weaponId, synergy] of Object.entries(WEAPON_SYNERGIES)) {
    if (!WEAPONS[weaponId]) error(`WEAPON_SYNERGIES: weapon "${weaponId}" not found in WEAPONS`);
    if (!ABILITIES[synergy.ability]) error(`WEAPON_SYNERGIES: ability "${synergy.ability}" not found in ABILITIES`);
  }
  ok(`WEAPON_SYNERGIES: ${Object.keys(WEAPON_SYNERGIES).length} entries validated`);
} else {
  warn('WEAPON_SYNERGIES not found');
}

// 2. Validate weapon unlockSource references valid stages
console.log('\n2. Checking weapon unlockSource...');
for (const [id, weapon] of Object.entries(WEAPONS)) {
  if (weapon.unlockSource && weapon.unlockSource.startsWith('secretStage')) {
    const stageNum = parseInt(weapon.unlockSource.replace('secretStage', ''), 10);
    // Secret stages are 19-26 (8 stages)
    if (stageNum < 19 || stageNum > 26) {
      error(`Weapon "${id}": unlockSource "${weapon.unlockSource}" references invalid secret stage ${stageNum} (expected 19-26)`);
    } else {
      ok(`Weapon "${id}" → Secret Stage ${stageNum}`);
    }
  }
}

// 3. Validate ABILITIES unlockSource references
console.log('\n3. Checking ABILITIES unlockSource...');
for (const [id, ability] of Object.entries(ABILITIES)) {
  if (ability.unlockSource) {
    if (ability.unlockSource.startsWith('secretStage')) {
      const stageNum = parseInt(ability.unlockSource.replace('secretStage', ''), 10);
      if (stageNum >= 11 && stageNum <= 16) {
        ok(`Ability "${id}" → Secret Stage ${stageNum}`);
      } else {
        error(`Ability "${id}": unlockSource "${ability.unlockSource}" references invalid secret stage ${stageNum} (expected 11-16)`);
      }
    } else if (['Shop', 'Ability Upgrade', 'Challenge Reward', 'Postgame Reward'].includes(ability.unlockSource)) {
      ok(`Ability "${id}" → ${ability.unlockSource}`);
    } else {
      warn(`Ability "${id}": unknown unlockSource "${ability.unlockSource}"`);
    }
  }
}

// 4. Validate CHALLENGES enemyPool references
console.log('\n4. Checking CHALLENGES enemyPool references...');
for (const challenge of CHALLENGES) {
  if (challenge.enemyPool) {
    for (const enemyId of challenge.enemyPool) {
      if (!ENEMY_STATS[enemyId] && !AFFIX_NAMES.includes(enemyId)) {
        error(`Challenge "${challenge.id}": enemyPool "${enemyId}" not found in ENEMY_STATS or AFFIX_NAMES`);
      }
    }
  }
  if (challenge.boss) {
    if (!BOSS_STATS[challenge.boss]) {
      error(`Challenge "${challenge.id}": boss "${challenge.boss}" not found in BOSS_STATS`);
    }
  }
  ok(`Challenge ${challenge.id}: ${challenge.title} - references OK`);
}

// 5. Validate EXTRA_MODES
console.log('\n5. Checking EXTRA_MODES...');
for (const mode of EXTRA_MODES) {
  if (mode.route && !mode.route.startsWith('/')) {
    warn(`Mode "${mode.id}": route "${mode.route}" should start with /`);
  }
  ok(`Mode "${mode.id}": ${mode.name} (${mode.route})`);
}

// 6. Validate BOSS_STATS phases
console.log('\n6. Checking BOSS_STATS...');
for (const [id, boss] of Object.entries(BOSS_STATS)) {
  if (boss.phases) {
    for (const phase of boss.phases) {
      if (phase.addsExoshield && phase.addsExoshield !== true) {
        warn(`Boss "${id}" phase: addsExoshield should be boolean`);
      }
    }
  }
  ok(`Boss "${id}": ${boss.phases?.length || 0} phases validated`);
}

// 7. Validate WEAPON_UPGRADES
console.log('\n7. Checking WEAPON_UPGRADES...');
if (WEAPON_UPGRADES) {
  for (const level of Object.values(WEAPON_UPGRADES)) {
    if (typeof level.damageMult !== 'number') error('WEAPON_UPGRADES: damageMult must be number');
    if (typeof level.cooldownMult !== 'number') error('WEAPON_UPGRADES: cooldownMult must be number');
    if (typeof level.durabilityAdd !== 'number') error('WEAPON_UPGRADES: durabilityAdd must be number');
    if (typeof level.unlockCost !== 'number') error('WEAPON_UPGRADES: unlockCost must be number');
  }
  ok('WEAPON_UPGRADES: all levels valid');
}

// 8. Validate SECRET_WEAPONS
console.log('\n8. Checking SECRET_WEAPONS...');
if (SECRET_WEAPONS) {
  for (const id of SECRET_WEAPONS) {
    if (!WEAPONS[id]) error(`SECRET_WEAPONS: "${id}" not found in WEAPONS`);
    const weapon = WEAPONS[id];
    if (weapon.rarity !== 'secret') error(`SECRET_WEAPONS: "${id}" rarity is "${weapon.rarity}", expected "secret"`);
    if (weapon.durability === Infinity) warn(`SECRET_WEAPONS: "${id}" has infinite durability (expected finite for secret weapons)`);
  }
  ok(`SECRET_WEAPONS: ${SECRET_WEAPONS.length} weapons validated`);
}

// 9. Validate LOCKED_CHARACTERS, LOCKED_PALETTES
console.log('\n9. Checking LOCKED_CHARACTERS / LOCKED_PALETTES...');
if (LOCKED_CHARACTERS) ok(`LOCKED_CHARACTERS: ${Object.keys(LOCKED_CHARACTERS).length} entries`);
if (LOCKED_PALETTES) ok(`LOCKED_PALETTES: ${Object.keys(LOCKED_PALETTES).length} entries`);

// 10. Validate RANK_TIERS, PLAYER_RANKS
console.log('\n10. Checking RANK_TIERS / PLAYER_RANKS...');
if (RANK_TIERS) {
  let prevThreshold = -1;
  for (const tier of RANK_TIERS) {
    if (tier.minScore < prevThreshold) error(`RANK_TIERS: ${tier.tier} threshold ${tier.minScore} < previous ${prevThreshold}`);
    prevThreshold = tier.minScore;
  }
  ok(`RANK_TIERS: ${RANK_TIERS.length} ranks, thresholds ascending`);
}
if (PLAYER_RANKS) {
  let prevPoints = -1;
  for (const rank of PLAYER_RANKS) {
    if (rank.pointsNeeded < prevPoints) error(`PLAYER_RANKS: ${rank.title} points ${rank.pointsNeeded} < previous ${prevPoints}`);
    prevPoints = rank.pointsNeeded;
  }
  ok(`PLAYER_RANKS: ${PLAYER_RANKS.length} ranks, points ascending`);
}

// 11. Validate ARCADE_MODES, ARCADE_REWARDS
console.log('\n11. Checking ARCADE_MODES / ARCADE_REWARDS...');
if (ARCADE_MODES) ok(`ARCADE_MODES: ${Object.keys(ARCADE_MODES).length} modes`);
if (ARCADE_REWARDS) ok(`ARCADE_REWARDS: ${Object.keys(ARCADE_REWARDS).length} reward tiers`);

// 12. Validate SAVE_SCHEMA_VERSION matches migration
console.log('\n12. Checking SAVE_SCHEMA_VERSION...');
const versionMatch = balanceContent.match(/export const BALANCE_VERSION = (\d+);/);
if (versionMatch) {
  const balanceVersion = parseInt(versionMatch[1], 10);
  const migrationVersionMatch = migrationContent.match(/SAVE_SCHEMA_VERSION\s*=\s*(\d+)/);
  if (migrationVersionMatch) {
    const migrationVersion = parseInt(migrationVersionMatch[1], 10);
    if (balanceVersion !== migrationVersion) {
      error(`BALANCE_VERSION (${balanceVersion}) != SAVE_SCHEMA_VERSION in migration (${migrationVersion})`);
    } else {
      ok(`BALANCE_VERSION (${balanceVersion}) == SAVE_SCHEMA_VERSION (${migrationVersion})`);
    }
  }
}

// 13. Check for duplicate signature mechanics in WEAPONS
console.log('\n13. Checking unique signature mechanics...');
const signatures = new Set();
for (const [id, weapon] of Object.entries(WEAPONS)) {
  if (signatures.has(weapon.signature)) {
    error(`Duplicate signature "${weapon.signature}" on weapon "${id}"`);
  }
  signatures.add(weapon.signature);
}
ok(`All ${signatures.size} weapon signatures are unique`);

// 14. Validate DIFFICULTIES
console.log('\n14. Checking DIFFICULTIES...');
if (DIFFICULTIES) {
  for (const [id, diff] of Object.entries(DIFFICULTIES)) {
    const required = ['enemyHpMult', 'enemyDmgMult', 'playerDmgTakenMult', 'playerDmgDealtMult', 'rewardMult', 'parTimeMult'];
    for (const field of required) {
      if (typeof diff[field] !== 'number') error(`DIFFICULTIES.${id}.${field} missing or not a number`);
    }
  }
  ok(`DIFFICULTIES: ${Object.keys(DIFFICULTIES).length} difficulties validated`);
}

// 15. Validate CHEAT_CODES
console.log('\n15. Checking CHEAT_CODES...');
if (CHEAT_CODES) {
  for (const [id, cheat] of Object.entries(CHEAT_CODES)) {
    if (typeof cheat.name !== 'string') error(`CHEAT_CODES.${id}: name must be string`);
    if (typeof cheat.description !== 'string') error(`CHEAT_CODES.${id}: description must be string`);
    if (typeof cheat.reversible !== 'boolean') error(`CHEAT_CODES.${id}: reversible must be boolean`);
    if (typeof cheat.disablesRecords !== 'boolean') error(`CHEAT_CODES.${id}: disablesRecords must be boolean`);
  }
  ok(`CHEAT_CODES: ${Object.keys(CHEAT_CODES).length} codes validated`);
}

// 16. Validate STAGE_PAR_TIMES covers all stages
console.log('\n16. Checking STAGE_PAR_TIMES...');
if (STAGE_PAR_TIMES) {
  const stages = Object.keys(STAGE_PAR_TIMES).map(Number).sort((a, b) => a - b);
  ok(`STAGE_PAR_TIMES: ${stages.length} stages (1-${stages[stages.length-1]})`);
  for (let i = 1; i <= stages[stages.length-1]; i++) {
    if (!STAGE_PAR_TIMES[i]) warn(`STAGE_PAR_TIMES: missing stage ${i}`);
  }
}

// 17. Validate SECRET_ABILITIES mapping
console.log('\n17. Checking SECRET_ABILITIES...');
if (SECRET_ABILITIES) {
  for (const [stageNum, abilityId] of Object.entries(SECRET_ABILITIES)) {
    if (!ABILITIES[abilityId]) error(`SECRET_ABILITIES: stage ${stageNum} → ability "${abilityId}" not found in ABILITIES`);
  }
  ok(`SECRET_ABILITIES: ${Object.keys(SECRET_ABILITIES).length} mappings validated`);
}

// 18. Validate CHARACTERS startingAbility
console.log('\n18. Checking CHARACTERS...');
if (CHARACTERS) {
  for (const char of CHARACTERS) {
    if (char.startingAbility && !ABILITIES[char.startingAbility]) {
      error(`CHARACTERS: "${char.name}" startingAbility "${char.startingAbility}" not found in ABILITIES`);
    }
  }
  ok(`CHARACTERS: ${CHARACTERS.length} characters validated`);
}

// 19. Validate ECONOMY values
console.log('\n19. Checking ECONOMY...');
if (ECONOMY) {
  const required = ['orbsPerStage', 'orbsPerStar', 'orbsPerSecret', 'incomePerWorld', 'weaponPrice', 'abilityPrice', 'consumablePrice', 'pityHealStages'];
  for (const field of required) {
    if (typeof ECONOMY[field] !== 'number') error(`ECONOMY.${field} missing or not a number`);
  }
  ok('ECONOMY: all fields present and numeric');
}

// 20. Validate RANK_WEIGHTS and RANK_DIFFICULTY_MULT
console.log('\n20. Checking RANK_WEIGHTS / RANK_DIFFICULTY_MULT...');
if (RANK_WEIGHTS) {
  const totalWeight = Object.values(RANK_WEIGHTS).reduce((a, b) => a + b, 0);
  ok(`RANK_WEIGHTS: ${Object.keys(RANK_WEIGHTS).length} weights, sum = ${totalWeight}`);
}
if (RANK_DIFFICULTY_MULT) {
  for (const [diff, mult] of Object.entries(RANK_DIFFICULTY_MULT)) {
    if (typeof mult !== 'number') error(`RANK_DIFFICULTY_MULT.${diff} not a number`);
  }
  ok('RANK_DIFFICULTY_MULT: all difficulties have multipliers');
}

// Summary
console.log('\n' + '='.repeat(50));
console.log('VALIDATION SUMMARY');
console.log('='.repeat(50));
console.log(`Errors:   ${errors.length}`);
console.log(`Warnings: ${warnings.length}`);

if (errors.length > 0) {
  console.log('\n❌ VALIDATION FAILED');
  process.exit(1);
} else {
  console.log('\n✅ ALL VALIDATIONS PASSED');
  process.exit(0);
}
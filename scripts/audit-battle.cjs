// Exercise the battle adapter with every level-up move and ability in the game catalog.
// Run with node scripts/audit-battle.cjs. Focused interaction tests live in tests/battle.test.cjs.
const assert = require("node:assert/strict");
const { Dex } = require("@pkmn/sim");
const { BattleSession } = require("../battle.cjs");
const { createMon } = require("../rules.cjs");
const { mons } = require("../data/rules.json");

const moves = new Map(), abilities = new Map();
for (const mon of mons) {
  for (const [, move] of mon.moves) if (!moves.has(move)) moves.set(move, mon);
  for (const ability of mon.abilities) if (!abilities.has(ability)) abilities.set(ability, mon);
}

function participant(species, uid, move, ability) {
  const mon = createMon(species, 50);
  return {...mon, uid, moves:[move], ability:ability || "No Ability", nature:"Serious",
    ivs:Object.fromEntries(Object.keys(mon.ivs).map(stat => [stat, 31]))};
}

function probe(species, move, ability, mode) {
  const actor = participant(species.id, "actor", move, ability);
  const ally = participant(129, "ally", "splash");
  const rival = participant(143, "rival", "splash");
  const partner = participant(25, "partner", "splash");
  const teams = mode === "multi" ? {p1:[actor], p2:[rival], p3:[ally], p4:[partner]} :
    mode === "doubles" ? {p1:[actor, ally], p2:[rival, partner]} : {p1:[actor], p2:[rival]};
  const battle = new BattleSession({...teams, mode, seed:[1,2,3,4]});
  const turn = battle.engine.turn;
  for (const side of Object.keys(teams)) {
    const view = battle.view(side);
    const groups = mode === "solo" ? [{options:view.choices}] : view.groups;
    const command = groups.map(({options}) => {
      const available = options.filter(o => o.command && !o.disabled);
      return (available.find(o => o.target && !o.target.ally) || available[0]).command;
    }).join(", ");
    battle.choose(side, command);
  }
  assert.ok(battle.engine.ended || battle.engine.turn > turn ||
    battle.engine.sides.some(side => side.activeRequest?.forceSwitch));
}

const formats = ["solo", "doubles", "multi"];
let runs = 0, errors = 0;
for (const [kind, entries] of [["move", moves], ["ability", abilities]]) {
  for (const [id, species] of entries) {
    if (!(kind === "move" ? Dex.moves : Dex.abilities).get(id).exists) {
      console.error(kind, id, "missing simulator data");
      errors++;
      continue;
    }
    for (const mode of formats) {
      try {
        probe(species, kind === "move" ? id : "splash", kind === "ability" ? id : null, mode);
      } catch (error) {
        console.error(mode, kind, id, error.message);
        errors++;
      }
      runs++;
    }
  }
}
console.log(`${moves.size} moves, ${abilities.size} abilities, ${runs} opening turns, ${errors} errors`);
process.exitCode = errors ? 1 : 0;

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { awardMinigame } = require("../minigame-prizes.cjs");

test("all twelve participants earn prizes, with equal ranks for ties and no repeat payment after restore", () => {
  const room = {players:Array.from({length:12}, (_, id) => ({id, money:30}))};
  const scores = room.players.map(({id}) => ({id, score:id < 2 ? 12 : 12 - id}));
  const awards = awardMinigame(room, scores.reverse());
  assert.equal(awards.length, 12);
  assert.deepEqual(awards.slice(0, 4).map(row => [row.rank, row.prize]),
    [[1, 1000], [1, 1000], [3, 400], [4, 200]]);
  for (const row of awards) {
    assert.ok(row.prize > 0);
    assert.equal(room.players[row.id].money, 30 + row.prize);
  }
  const saved = structuredClone(room);
  awardMinigame(saved, scores);
  assert.deepEqual(saved, room);
});

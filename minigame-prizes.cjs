function awardMinigame(room, standings) {
  if (room.minigamePrizes) return room.minigamePrizes;
  const ordered = standings.slice().sort((a, b) =>
    b.score - a.score || (a.time ?? 0) - (b.time ?? 0));
  const podium = ordered.length === 2 ? [1300, 700] : [1000, 600, 400];
  let rank = 1;
  room.minigamePrizes = ordered.map((row, index) => {
    const previous = ordered[index - 1];
    if (previous && (previous.score !== row.score || previous.time !== row.time)) rank = index + 1;
    const prize = podium[rank - 1] ?? Math.max(20, 200 - (rank - 4) * 20);
    const player = room.players.find(p => p.id === row.id);
    player.money = (player.money ?? 0) + prize;
    return {id:row.id, rank, prize};
  });
  return room.minigamePrizes;
}

module.exports = { awardMinigame };

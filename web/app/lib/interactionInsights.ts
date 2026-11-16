type ClickSnapshot = { revision: number; url: string; scrollY: number; focus: unknown; visible: boolean };

// A response heuristic, not a claim that the action failed. No target text,
// form values, selectors or DOM contents are collected.
export function isUnresponsiveClick(before: ClickSnapshot, after: ClickSnapshot) {
  return before.visible && after.visible && before.revision === after.revision &&
    before.url === after.url && Math.abs(before.scrollY - after.scrollY) < 16 && before.focus === after.focus;
}

export function createScrollInsight(initialY = 0) {
  let previousY = initialY, direction = 0, lastEpisode = -Infinity;
  let moves: { at: number; distance: number; reversed: boolean }[] = [];
  return {
    record(y: number, at: number, viewport: number) {
      const delta = y - previousY;
      if (Math.abs(delta) < 32 || viewport <= 0) return false;
      const nextDirection = Math.sign(delta);
      moves.push({ at, distance: Math.abs(delta), reversed: direction !== 0 && nextDirection !== direction });
      moves = moves.filter(move => at - move.at <= 8000);
      previousY = y; direction = nextDirection;
      if (at - lastEpisode < 8000 || moves.filter(move => move.reversed).length < 5 || moves.reduce((sum, move) => sum + move.distance, 0) < viewport * 2) return false;
      lastEpisode = at; moves = []; return true;
    },
    reset(y: number) { previousY = y; direction = 0; moves = []; lastEpisode = -Infinity; },
  };
}

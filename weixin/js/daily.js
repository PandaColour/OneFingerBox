// Day numbers follow local midnight even where a daylight-saving day is 23h.
function dayNumber(now = new Date()) {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000)
}

// One reproducible three-floor run. Separate seeds per floor let players learn
// a layout and retry it, without changing the campaign random stream.
function randomFor(day, floor) {
  let seed = (Math.imul(day, 2654435761) + (floor + 1) * 7919) >>> 0
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function dailyRoute(day) {
  const random = randomFor(day, -1)
  // Adjacent floors always travel to different worlds.
  const world = Math.floor(random() * 4)
  return [
    [8, 1],
    [24, 3],
    [56, 8],
  ].map(
    ([min, count], i) =>
      min + Math.floor(random() * count) * 8 + ((world + i) % 4) * 2 + 1 + Math.floor(random() * 2)
  )
}

function recordDaily(previous, day, score) {
  if (previous.day === day) return { ...previous, best: Math.max(previous.best, score) }
  if (previous.day > day) return previous
  return { day, best: score, streak: previous.day === day - 1 ? previous.streak + 1 : 1 }
}

module.exports = { dayNumber, dailyRoute, randomFor, recordDaily }

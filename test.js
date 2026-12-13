import test from 'node:test'
import assert from 'node:assert/strict'
import { moves, workouts, plan } from './model.js'

const profile = { level: 0, goal: 0, shift: '', energy: 1, bag: false }
const today = new Date(2026, 11, 13, 12)
const entry = (daysAgo, effort = 1, name = 'Бой с тенью') => ({
  date: new Date(2026, 11, 13 - daysAgo, 9).getTime(),
  seconds: 300,
  effort,
  name,
})

test('У каждой техники 4 фазы и хотя бы один раунд в каталоге', () => {
  assert.equal(moves.length, 21)
  assert.ok(workouts.length >= 10)
  assert.equal(new Set(workouts.map((w) => w.name)).size, workouts.length)
  for (const w of workouts) {
    assert.ok(
      w.rounds.length &&
        w.rounds.every((id) => Number.isInteger(id) && moves[id]),
    )
    assert.ok(w.work > 0 && w.rest >= 0)
  }
  moves.forEach((move, id) => {
    assert.equal(move.steps.length, 4)
    assert.ok(move.tip && move.name && move.steps.every(Boolean))
    assert.ok(workouts.some((w) => w.rounds.includes(id)))
  })
})

test('Все уровни и цели доступны без груши, с грушей добавляется работа на ней', () => {
  for (const level of [0, 1, 2])
    for (const goal of [0, 1, 2])
      for (const bag of [true, false]) {
        const { workout } = plan({ ...profile, level, goal, bag }, [], today)
        assert.equal(workout.level, level)
        assert.equal(workout.goal, goal)
        assert.equal(workout.bag, bag && goal !== 2)
      }
})

test('Смена 24/48 через границу месяца, в обе стороны от опорной даты', () => {
  const planned = (day) =>
    plan({ ...profile, shift: '2026-03-01' }, [], new Date(2026, 2, day))
      .workout
  assert.equal(planned(-2), null)
  assert.equal(planned(1), null)
  assert.ok(planned(2).work < planned(3).work)
  assert.equal(planned(3).work, 60)
  assert.equal(planned(4), null)
})

test('Учёт восстановления, тяжести и факта выполнения', () => {
  const suggest = (...history) => plan(profile, history, today).workout
  assert.equal(plan({ ...profile, energy: 0 }, [], today).workout, null)
  assert.equal(suggest(entry(0)), null)
  assert.equal(suggest(entry(1, 2)), null)
  assert.equal(suggest(entry(1), entry(2)), null)
  assert.equal(suggest(entry(2, 2)).name, 'Работа ног')
  const history = [entry(1)]
  const lighter = plan(profile, history, today).workout
  const full = plan({ ...profile, energy: 2 }, history, today).workout
  assert.equal(lighter.name, full.name)
  assert.ok(lighter.work < full.work && lighter.rest >= full.rest)
  assert.equal(suggest().work, 60)
})

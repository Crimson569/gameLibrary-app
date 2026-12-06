
import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateGameSummary } from './summary.js'

test('empty game list', () => {
    assert.deepEqual(calculateGameSummary([]), {
        total: 0,
        completed: 0,
        completionRate: 0,
    })
})

test('calculates completed games and completion rate', () => {
    const result = calculateGameSummary([
        { status: 'complete' },
        { status: 'in_progress' },
        { status: 'unplayed' },
        { status: 'complete' },
    ])

    assert.deepEqual(result, {
        total: 4,
        completed: 2,
        completionRate: 50,
    })
})

test('all games completed', () => {
    const result = calculateGameSummary([
        { status: 'complete' },
        { status: 'complete' },
    ])

    assert.deepEqual(result, {
        total: 2,
        completed: 2,
        completionRate: 100,
    })
})

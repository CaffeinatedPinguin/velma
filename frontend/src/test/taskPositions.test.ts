import { describe, expect, it } from 'vitest'
import { TASKS_PATH, TASK_TODAY } from './tasksApiData'
import { movedTask } from './taskPositions'
import type { ApiRequest } from './apiAdapter'

const FIRST = { ...TASK_TODAY, id: 'first', position: 1 }
const SECOND = { ...TASK_TODAY, id: 'second', position: 2 }

function moveRequest(id: string, targetPosition: number): ApiRequest {
  return {
    method: 'PUT',
    url: `${TASKS_PATH}/${id}/position`,
    xsrf: null,
    data: JSON.stringify({ targetPosition }),
    params: undefined,
  }
}

describe('the position reply', () => {
  it('names the task with the contract id, not a fixture-only field', () => {
    const reply = movedTask(moveRequest(FIRST.id, 2), { tasks: [FIRST, SECOND] })

    expect(reply.status).toBe(200)
    expect(reply.data).toEqual([
      { id: SECOND.id, position: 1 },
      { id: FIRST.id, position: 2 },
    ])
  })
})

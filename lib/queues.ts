import type { Snapshot } from './schedule'

export function queueSortKey(q: string): number[] {
  return (q.match(/\d+/g) ?? []).map(Number)
}

/** Естественный порядок: 1.1, 2.1, …, 10.1, 18.1 (а не 1.1, 10.1, 11.1, …). */
export function sortQueues(queues: string[]): string[] {
  return [...queues].sort((a, b) => {
    const x = queueSortKey(a)
    const y = queueSortKey(b)
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const d = (x[i] ?? 0) - (y[i] ?? 0)
      if (d) return d
    }
    return a.localeCompare(b)
  })
}

export function snapshotQueues(snapshot: Pick<Snapshot, 'groups' | 'groupNames'>): string[] {
  return sortQueues(snapshot.groups?.length ? snapshot.groups : Object.keys(snapshot.groupNames ?? {}))
}

/** Очереди, которой больше нет в данных ДТЕК (ДТЕК поменял нумерацию). */
export function isQueueStale(snapshot: Pick<Snapshot, 'groups' | 'groupNames'>, queue: string, flag?: boolean): boolean {
  if (typeof flag === 'boolean') return flag
  const list = snapshotQueues(snapshot)
  return list.length > 0 && !list.includes(queue)
}

export const DTEK_SITE = 'https://www.dtek-dnem.com.ua/ua/shutdowns'

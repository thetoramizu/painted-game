export type EffectPriority = 'track' | 'active-player' | 'other-players';

export interface QueuedEffect<T> {
  readonly priority: EffectPriority;
  readonly seat: number;
  readonly athleteOrder: number;
  readonly sequence: number;
  readonly payload: T;
}

const PRIORITY_ORDER: Readonly<Record<EffectPriority, number>> = {
  track: 0,
  'active-player': 1,
  'other-players': 2,
};

export function compareEffects<T>(
  left: QueuedEffect<T>,
  right: QueuedEffect<T>,
  activeSeat: number,
  seatCount: number,
): number {
  const priorityDelta = PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority];
  if (priorityDelta !== 0) return priorityDelta;

  if (left.priority === 'other-players') {
    const clockwiseDelta =
      seatDistance(left.seat, activeSeat, seatCount) -
      seatDistance(right.seat, activeSeat, seatCount);
    if (clockwiseDelta !== 0) return clockwiseDelta;
  } else if (left.seat !== right.seat) {
    return left.seat - right.seat;
  }

  if (left.athleteOrder !== right.athleteOrder) {
    return left.athleteOrder - right.athleteOrder;
  }
  return left.sequence - right.sequence;
}

export function orderEffects<T>(
  effects: readonly QueuedEffect<T>[],
  activeSeat: number,
  seatCount: number,
): QueuedEffect<T>[] {
  return [...effects].sort((left, right) =>
    compareEffects(left, right, activeSeat, seatCount),
  );
}

export class EventQueue<T> {
  private readonly pending: QueuedEffect<T>[] = [];

  enqueue(effect: QueuedEffect<T>): void {
    this.pending.push(effect);
  }

  enqueueAll(effects: readonly QueuedEffect<T>[]): void {
    this.pending.push(...effects);
  }

  dequeue(activeSeat: number, seatCount: number): QueuedEffect<T> | undefined {
    if (this.pending.length === 0) return undefined;
    this.pending.sort((left, right) =>
      compareEffects(left, right, activeSeat, seatCount),
    );
    return this.pending.shift();
  }

  get size(): number {
    return this.pending.length;
  }
}

function seatDistance(seat: number, activeSeat: number, seatCount: number): number {
  return (seat - activeSeat + seatCount) % seatCount;
}

export function canonicalStateKey<T>(state: T): string {
  return JSON.stringify(sortRecursively(state));
}

function sortRecursively(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortRecursively);
  if (typeof value !== 'object' || value === null) return value;

  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, nestedValue]) => [key, sortRecursively(nestedValue)]),
  );
}

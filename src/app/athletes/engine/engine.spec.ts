import { canonicalStateKey, EventQueue, orderEffects } from './event-queue';
import {
  resolveFrogMovement,
  resolveLinearMovement,
  resolveSimultaneousMovements,
  resolveTeleport,
} from './movement-resolver';
import type { EngineAthlete } from './types';

const ATHLETES: readonly EngineAthlete[] = [
  {
    id: 'active',
    seat: 2,
    order: 0,
    definitionId: 'banane',
    position: 4,
    finishRank: null,
    bronze: 0,
    stumbled: false,
    eliminated: false,
  },
  {
    id: 'rival',
    seat: 0,
    order: 0,
    definitionId: 'centaure',
    position: 6,
    finishRank: null,
    bronze: 0,
    stumbled: false,
    eliminated: false,
  },
  {
    id: 'finished',
    seat: 1,
    order: 0,
    definitionId: 'slime',
    position: 10,
    finishRank: 1,
    bronze: 0,
    stumbled: false,
    eliminated: false,
  },
];

describe('movement resolver', () => {
  it('detects an overtake in either direction but not from a shared starting case', () => {
    const forward = resolveLinearMovement({
      athleteId: 'active',
      from: 4,
      distance: 4,
      finishPosition: 30,
      otherAthletes: ATHLETES,
      kind: 'main',
    });
    const backward = resolveLinearMovement({
      athleteId: 'active',
      from: 8,
      distance: -4,
      finishPosition: 30,
      otherAthletes: ATHLETES,
      kind: 'power',
    });
    const sharedStart = resolveLinearMovement({
      athleteId: 'active',
      from: 6,
      distance: 3,
      finishPosition: 30,
      otherAthletes: ATHLETES,
      kind: 'main',
    });

    expect(forward.overtakenAthleteIds).toEqual(['rival']);
    expect(backward.overtakenAthleteIds).toEqual(['rival']);
    expect(sharedStart.overtakenAthleteIds).toEqual([]);
  });

  it('allows negative movement without crossing the start', () => {
    const result = resolveLinearMovement({
      athleteId: 'active',
      from: 1,
      distance: -3,
      finishPosition: 30,
      otherAthletes: [],
      kind: 'main',
    });

    expect(result.to).toBe(0);
    expect(result).toMatchObject({ requestedDistance: -3, distance: -1 });
    expect(result.moved).toBe(true);
  });

  it('crosses the finish normally and blocks only an overshoot under Tatillon', () => {
    const normal = resolveLinearMovement({
      athleteId: 'active',
      from: 28,
      distance: 4,
      finishPosition: 30,
      otherAthletes: [],
      kind: 'main',
    });
    const exact = resolveLinearMovement({
      athleteId: 'active',
      from: 28,
      distance: 2,
      finishPosition: 30,
      otherAthletes: [],
      strictFinish: true,
      kind: 'main',
    });
    const blocked = resolveLinearMovement({
      athleteId: 'active',
      from: 28,
      distance: 4,
      finishPosition: 30,
      otherAthletes: [],
      strictFinish: true,
      kind: 'main',
    });

    expect(normal).toMatchObject({
      to: 30,
      requestedDistance: 4,
      distance: 2,
      crossedFinish: true,
    });
    expect(normal.crossedPositions).not.toContain(30);
    expect(exact).toMatchObject({ to: 30, crossedFinish: true });
    expect(blocked).toMatchObject({
      to: 28,
      requestedDistance: 4,
      distance: 0,
      moved: false,
      crossedFinish: false,
    });
  });

  it('skips occupied spaces while counting only free spaces for Grouille-Grenouille', () => {
    const result = resolveFrogMovement({
      athleteId: 'active',
      from: 4,
      distance: 2,
      finishPosition: 30,
      otherAthletes: ATHLETES,
      kind: 'power',
    });

    expect(result.to).toBe(7);
    expect(result.overtakenAthleteIds).toEqual(['rival']);
  });

  it('does not count simultaneous movers as overtaken one after another', () => {
    const athletes = ATHLETES.slice(0, 2);
    const results = resolveSimultaneousMovements(
      [
        { athleteId: 'active', distance: 3, kind: 'simultaneous', simultaneousGroupId: 'g' },
        { athleteId: 'rival', distance: -1, kind: 'simultaneous', simultaneousGroupId: 'g' },
      ],
      athletes,
      30,
    );

    expect(results.map((result) => result.overtakenAthleteIds)).toEqual([[], []]);
  });

  it('treats teleportation as an arrival without traversed spaces or overtakes', () => {
    const result = resolveTeleport('active', 2, 8, 30);

    expect(result).toMatchObject({
      from: 2,
      to: 8,
      kind: 'teleport',
      moved: true,
      crossedPositions: [],
      overtakenAthleteIds: [],
    });
  });
});

describe('effect queue', () => {
  it('orders track effects, active athlete, then opponents clockwise', () => {
    const effects = [
      { priority: 'other-players' as const, seat: 3, athleteOrder: 0, sequence: 3, payload: 'seat3' },
      { priority: 'active-player' as const, seat: 2, athleteOrder: 0, sequence: 2, payload: 'active' },
      { priority: 'track' as const, seat: 0, athleteOrder: 0, sequence: 1, payload: 'track' },
      { priority: 'other-players' as const, seat: 0, athleteOrder: 0, sequence: 4, payload: 'seat0' },
    ];

    expect(orderEffects(effects, 2, 4).map((effect) => effect.payload)).toEqual([
      'track',
      'active',
      'seat3',
      'seat0',
    ]);
  });

  it('only treats an identical canonical game state as the same loop state', () => {
    expect(canonicalStateKey({ position: 4, status: { stumbled: true } })).toBe(
      canonicalStateKey({ status: { stumbled: true }, position: 4 }),
    );
    expect(canonicalStateKey({ position: 4, status: { stumbled: true } })).not.toBe(
      canonicalStateKey({ position: 5, status: { stumbled: true } }),
    );
  });

  it('keeps stable ordering for effects with identical priority keys', () => {
    const queue = new EventQueue<string>();
    queue.enqueueAll([
      { priority: 'track', seat: 0, athleteOrder: 0, sequence: 1, payload: 'first' },
      { priority: 'track', seat: 0, athleteOrder: 0, sequence: 1, payload: 'second' },
    ]);

    expect(queue.dequeue(0, 4)?.payload).toBe('first');
    expect(queue.dequeue(0, 4)?.payload).toBe('second');
    expect(queue.dequeue(0, 4)).toBeUndefined();
  });
});

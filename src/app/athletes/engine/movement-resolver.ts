import type {
  AthleteMovement,
  EngineAthlete,
  ResolvedMovement,
} from './types';

export interface LinearMovementInput {
  readonly athleteId: string;
  readonly from: number;
  readonly distance: number;
  readonly finishPosition: number;
  readonly otherAthletes: readonly EngineAthlete[];
  readonly strictFinish?: boolean;
  readonly kind: AthleteMovement['kind'];
  readonly requestedDistance?: number;
}

export function resolveLinearMovement(input: LinearMovementInput): ResolvedMovement {
  const { athleteId, from, distance, finishPosition, otherAthletes, kind } = input;
  const requestedDistance = input.requestedDistance ?? distance;
  const finishDistance = finishPosition - from;
  const strictFinish = input.strictFinish === true;
  const blockedByStrictFinish =
    strictFinish && distance > 0 && distance >= finishDistance && distance !== finishDistance;
  const to = blockedByStrictFinish
    ? from
    : Math.max(0, Math.min(from + distance, finishPosition));
  const crossedFinish = from < finishPosition && to === finishPosition;
  const direction = Math.sign(to - from);
  const crossedPositions =
    direction === 0
      ? []
      : Array.from(
          { length: Math.abs(to - from) },
          (_, index) => from + direction * (index + 1),
        ).filter((position) => position < finishPosition);
  const overtakenAthleteIds = otherAthletes
    .filter((other) => {
      if (other.eliminated || other.finishRank !== null || other.id === athleteId) return false;
      return isOvertake(from, to, other.position);
    })
    .map((other) => other.id);

  return {
    athleteId,
    from,
    to,
    requestedDistance,
    distance: to - from,
    kind,
    moved: from !== to,
    crossedFinish,
    crossedPositions,
    overtakenAthleteIds,
  };
}

export function resolveFrogMovement(input: LinearMovementInput): ResolvedMovement {
  const { athleteId, from, distance, finishPosition, otherAthletes, kind } = input;
  const direction = Math.sign(distance);
  if (direction === 0) {
    return resolveLinearMovement(input);
  }

  const occupied = new Set(
    otherAthletes
      .filter(
        (other) =>
          !other.eliminated &&
          other.finishRank === null &&
          other.id !== athleteId,
      )
      .map((other) => other.position),
  );
  let destination = from;
  let spacesMoved = 0;
  const maxSteps = Math.abs(distance);

  while (spacesMoved < maxSteps) {
    const next = destination + direction;
    if (next < 0 || next > finishPosition) break;
    destination = next;
    if (!occupied.has(next)) spacesMoved += 1;
  }

  return resolveLinearMovement({
    ...input,
    distance: destination - from,
    kind,
    requestedDistance: distance,
  });
}

export function resolveSimultaneousMovements(
  movements: readonly AthleteMovement[],
  athletes: readonly EngineAthlete[],
  finishPosition: number,
): readonly ResolvedMovement[] {
  const movingIds = new Set(movements.map((movement) => movement.athleteId));
  const startingAthletes = athletes.filter(
    (athlete) => !athlete.eliminated && athlete.finishRank === null,
  );

  return movements.map((movement) => {
    const actor = startingAthletes.find((athlete) => athlete.id === movement.athleteId);
    if (!actor) throw new Error(`Athlete not found: ${movement.athleteId}`);
    const nonMovingAthletes = startingAthletes.filter(
      (athlete) => !movingIds.has(athlete.id),
    );
    return resolveLinearMovement({
      athleteId: actor.id,
      from: actor.position,
      distance: movement.distance,
      finishPosition,
      otherAthletes: nonMovingAthletes,
      kind: movement.kind,
    });
  });
}

export function resolveTeleport(
  athleteId: string,
  from: number,
  destination: number,
  finishPosition: number,
): ResolvedMovement {
  if (!Number.isInteger(destination) || destination < 0 || destination >= finishPosition) {
    throw new Error('A teleport destination must be a track case.');
  }

  return {
    athleteId,
    from,
    to: destination,
    requestedDistance: 0,
    distance: 0,
    kind: 'teleport',
    moved: from !== destination,
    crossedFinish: false,
    crossedPositions: [],
    overtakenAthleteIds: [],
  };
}

function isOvertake(from: number, to: number, otherPosition: number): boolean {
  if (from === otherPosition || from === to || to === otherPosition) return false;
  return (
    (from < otherPosition && otherPosition < to) ||
    (from > otherPosition && otherPosition > to)
  );
}

import { ATHLETES, type AthleteId } from '../models/athletes';
import type { BoardId } from './types';

export const TOURNAMENT_RACE_COUNT = 4;
export const ATHLETES_PER_PLAYER = TOURNAMENT_RACE_COUNT;
export const DRAFT_ROUNDS = 2;
export const GOLD_TROPHY_POINTS = 5;
export const SILVER_MEDAL_POINTS = 3;
export const BOARD_SEQUENCE: readonly BoardId[] = ['pepere', 'galere', 'pepere', 'galere'];

export interface TournamentPlayer {
  readonly seat: number;
  readonly pseudo: string;
  readonly team: readonly AthleteId[];
  readonly usedAthletes: readonly AthleteId[];
  readonly points: number;
}

export interface DraftPick {
  readonly seat: number;
  readonly athleteId: AthleteId;
}

export interface DraftState {
  readonly round: number;
  readonly pool: readonly AthleteId[];
  readonly remainingDeck: readonly AthleteId[];
  readonly picks: readonly DraftPick[];
  readonly order: readonly number[];
  readonly firstSeat: number;
}

export interface TournamentState {
  readonly phase: 'draft' | 'course-selection' | 'race' | 'between-races' | 'finished';
  readonly players: readonly TournamentPlayer[];
  readonly draft: DraftState | null;
  readonly courseIndex: number;
  readonly selectedAthletes: Readonly<Record<number, AthleteId | null>>;
  readonly lastRaceOrder: readonly number[];
}

export function createTournament(
  players: readonly { readonly seat: number; readonly pseudo: string }[],
  shuffledDeck: readonly AthleteId[],
  firstSeat: number,
): TournamentState {
  validatePlayers(players);
  validateDeck(shuffledDeck);
  if (!players.some((player) => player.seat === firstSeat)) {
    throw new Error('The first seat must belong to a player.');
  }

  const sortedPlayers = [...players].sort((left, right) => left.seat - right.seat);
  const firstPoolSize = sortedPlayers.length * 2;
  if (shuffledDeck.length < firstPoolSize * DRAFT_ROUNDS) {
    throw new Error('There are not enough athletes to draft a complete team.');
  }

  const firstPool = shuffledDeck.slice(0, firstPoolSize);
  const remainingDeck = shuffledDeck.slice(firstPoolSize);
  const order = makeDraftOrder(sortedPlayers.map((player) => player.seat), firstSeat);

  return {
    phase: 'draft',
    players: sortedPlayers.map((player) => ({
      ...player,
      team: [],
      usedAthletes: [],
      points: 0,
    })),
    draft: {
      round: 0,
      pool: firstPool,
      remainingDeck,
      picks: [],
      order,
      firstSeat,
    },
    courseIndex: 0,
    selectedAthletes: {},
    lastRaceOrder: [],
  };
}

export function currentDraftSeat(state: TournamentState): number | null {
  if (state.phase !== 'draft' || !state.draft) return null;
  return state.draft.order[state.draft.picks.length] ?? null;
}

export function submitDraftPick(
  state: TournamentState,
  seat: number,
  athleteId: AthleteId,
): TournamentState {
  const draft = state.draft;
  if (state.phase !== 'draft' || !draft) throw new Error('The draft is not active.');
  if (currentDraftSeat(state) !== seat) throw new Error('It is not this player’s draft turn.');
  if (!draft.pool.includes(athleteId)) throw new Error('This athlete is not in the current draft pool.');

  const pickedThisRound = draft.picks.some((pick) => pick.athleteId === athleteId);
  if (pickedThisRound) throw new Error('This athlete has already been selected.');

  const players = state.players.map((player) =>
    player.seat === seat ? { ...player, team: [...player.team, athleteId] } : player,
  );
  const picks = [...draft.picks, { seat, athleteId }];
  if (picks.length < draft.order.length) {
    return { ...state, players, draft: { ...draft, picks } };
  }

  const nextRound = draft.round + 1;
  if (nextRound === DRAFT_ROUNDS) {
    return {
      ...state,
      phase: 'course-selection',
      players,
      draft: null,
    };
  }

  const availableDeck = draft.remainingDeck.filter(
    (candidate) => !players.some((player) => player.team.includes(candidate)),
  );
  const nextPoolSize = players.length * 2;
  const nextPool = availableDeck.slice(0, nextPoolSize);
  if (nextPool.length !== nextPoolSize) {
    throw new Error('There are not enough athletes for the next draft round.');
  }

  const nextDeck = availableDeck.slice(nextPoolSize);
  const nextFirstSeat = nextSeat(players.map((player) => player.seat), draft.firstSeat);
  return {
    ...state,
    players,
    draft: {
      round: nextRound,
      pool: nextPool,
      remainingDeck: nextDeck,
      picks: [],
      order: makeDraftOrder(players.map((player) => player.seat), nextFirstSeat),
      firstSeat: nextFirstSeat,
    },
  };
}

export function selectAthleteForCourse(
  state: TournamentState,
  seat: number,
  athleteId: AthleteId,
): TournamentState {
  if (state.phase !== 'course-selection') throw new Error('Athletes cannot be selected now.');
  const player = state.players.find((candidate) => candidate.seat === seat);
  if (!player) throw new Error('Player not found.');
  if (!player.team.includes(athleteId)) throw new Error('This athlete is not on the player’s team.');
  if (player.usedAthletes.includes(athleteId)) throw new Error('This athlete already raced.');

  const selections = { ...state.selectedAthletes, [seat]: athleteId };
  const allSelected = state.players.every((candidate) => selections[candidate.seat] !== undefined);
  if (!allSelected) return { ...state, selectedAthletes: selections };

  return {
    ...state,
    phase: 'race',
    selectedAthletes: selections,
  };
}

export function completeCourse(
  state: TournamentState,
  rankedSeats: readonly number[],
  bronzePointsBySeat: Readonly<Record<number, number>> = {},
): TournamentState {
  if (state.phase !== 'race') throw new Error('There is no active race to complete.');
  validateRankedSeats(state.players, rankedSeats);
  validateBronzePoints(state.players, bronzePointsBySeat);

  const goldSeat = rankedSeats[0];
  const silverSeat = rankedSeats[1];
  const usedBySeat = state.selectedAthletes;
  const players = state.players.map((player) => {
    const selected = usedBySeat[player.seat];
    if (!selected) throw new Error('Every player must select an athlete before the race.');
    const placementPoints =
      player.seat === goldSeat
        ? GOLD_TROPHY_POINTS
        : player.seat === silverSeat
          ? SILVER_MEDAL_POINTS
          : 0;
    const bronzePoints = bronzePointsBySeat[player.seat] ?? 0;
    return {
      ...player,
      usedAthletes: [...player.usedAthletes, selected],
      points: player.points + placementPoints + bronzePoints,
    };
  });
  const isFinalCourse = state.courseIndex === TOURNAMENT_RACE_COUNT - 1;

  return {
    ...state,
    phase: isFinalCourse ? 'finished' : 'between-races',
    players,
    courseIndex: state.courseIndex + 1,
    selectedAthletes: {},
    lastRaceOrder: [...rankedSeats],
  };
}

export function beginNextCourse(state: TournamentState): TournamentState {
  if (state.phase !== 'between-races') throw new Error('The tournament is not between races.');
  return { ...state, phase: 'course-selection' };
}

export function boardForCourse(courseIndex: number): BoardId {
  const boardId = BOARD_SEQUENCE[courseIndex];
  if (!boardId) throw new Error('Course index is outside the tournament.');
  return boardId;
}

export function tournamentWinners(state: TournamentState): readonly TournamentPlayer[] {
  if (state.phase !== 'finished') return [];
  const highestScore = Math.max(...state.players.map((player) => player.points));
  return state.players.filter((player) => player.points === highestScore);
}

export function makeDraftOrder(
  seats: readonly number[],
  firstSeat: number,
): readonly number[] {
  if (seats.length < 2) throw new Error('A draft requires at least two players.');
  const firstIndex = seats.indexOf(firstSeat);
  if (firstIndex < 0) throw new Error('The first seat must belong to a player.');
  const clockwise = [...seats.slice(firstIndex), ...seats.slice(0, firstIndex)];
  return [...clockwise, ...clockwise.slice().reverse()];
}

function nextSeat(seats: readonly number[], currentSeat: number): number {
  const currentIndex = seats.indexOf(currentSeat);
  if (currentIndex < 0) throw new Error('The current seat is invalid.');
  return seats[(currentIndex + 1) % seats.length];
}

function validatePlayers(
  players: readonly { readonly seat: number; readonly pseudo: string }[],
): void {
  if (players.length < 2 || players.length > 4) {
    throw new Error('A tournament requires between two and four players.');
  }
  if (new Set(players.map((player) => player.seat)).size !== players.length) {
    throw new Error('Player seats must be unique.');
  }
  if (players.some((player) => !Number.isInteger(player.seat) || player.seat < 0 || player.seat > 3)) {
    throw new Error('Player seats must be between zero and three.');
  }
}

function validateDeck(deck: readonly AthleteId[]): void {
  const knownIds = new Set(ATHLETES.map((athlete) => athlete.id));
  if (new Set(deck).size !== deck.length) throw new Error('The athlete deck contains duplicates.');
  if (deck.some((athleteId) => !knownIds.has(athleteId))) {
    throw new Error('The athlete deck contains an unknown athlete.');
  }
}

function validateRankedSeats(
  players: readonly TournamentPlayer[],
  rankedSeats: readonly number[],
): void {
  const playerSeats = new Set(players.map((player) => player.seat));
  if (
    rankedSeats.length !== players.length ||
    new Set(rankedSeats).size !== players.length ||
    rankedSeats.some((seat) => !playerSeats.has(seat))
  ) {
    throw new Error('The race order must contain each player exactly once.');
  }
}

function validateBronzePoints(
  players: readonly TournamentPlayer[],
  bronzePointsBySeat: Readonly<Record<number, number>>,
): void {
  const playerSeats = new Set(players.map((player) => player.seat));
  for (const [seatText, points] of Object.entries(bronzePointsBySeat)) {
    const seat = Number(seatText);
    if (
      !Number.isInteger(seat) ||
      !playerSeats.has(seat) ||
      !Number.isInteger(points) ||
      points < 0
    ) {
      throw new Error('Bronze points must be non-negative integers for participating players.');
    }
  }
}

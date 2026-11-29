import { ATHLETES } from '../models/athletes';
import {
  beginNextCourse,
  boardForCourse,
  completeCourse,
  createTournament,
  currentDraftSeat,
  selectAthleteForCourse,
  submitDraftPick,
  tournamentWinners,
} from './tournament';

function draftFullTeam() {
  const players = [
    { seat: 0, pseudo: 'A' },
    { seat: 1, pseudo: 'B' },
    { seat: 2, pseudo: 'C' },
    { seat: 3, pseudo: 'D' },
  ];
  const deck = ATHLETES.map((athlete) => athlete.id);
  let state = createTournament(players, deck, 0);

  while (state.phase === 'draft') {
    const seat = currentDraftSeat(state);
    if (seat === null || !state.draft) throw new Error('Draft unexpectedly ended.');
    const athleteId = state.draft.pool.find(
      (candidate) => !state.draft?.picks.some((pick) => pick.athleteId === candidate),
    );
    if (!athleteId) throw new Error('Draft pool unexpectedly empty.');
    state = submitDraftPick(state, seat, athleteId);
  }
  return state;
}

describe('tournament drafting', () => {
  it('uses the official snake order and drafts four unique athletes per player', () => {
    const state = draftFullTeam();

    expect(state.phase).toBe('course-selection');
    expect(state.players.map((player) => player.team)).toHaveLength(4);
    expect(state.players.every((player) => player.team.length === 4)).toBe(true);
    expect(new Set(state.players.flatMap((player) => player.team)).size).toBe(16);
  });

  it('uses two Pépère courses and two Galère courses in official order', () => {
    expect([0, 1, 2, 3].map(boardForCourse)).toEqual([
      'pepere',
      'galere',
      'pepere',
      'galere',
    ]);
  });

  it('awards the official gold and silver points, then advances the course', () => {
    const draft = draftFullTeam();
    const allSelected = draft.players.reduce(
      (state, player) =>
        selectAthleteForCourse(
          state,
          player.seat,
          player.team[0],
        ),
      draft,
    );
    const afterFirstRace = completeCourse(allSelected, [0, 1, 2, 3], { 0: 3, 2: 1 });
    const nextCourse = beginNextCourse(afterFirstRace);

    expect(afterFirstRace.phase).toBe('between-races');
    expect(afterFirstRace.players.find((player) => player.seat === 0)?.points).toBe(8);
    expect(afterFirstRace.players.find((player) => player.seat === 1)?.points).toBe(3);
    expect(afterFirstRace.players.find((player) => player.seat === 2)?.points).toBe(1);
    expect(nextCourse.phase).toBe('course-selection');
    expect(nextCourse.courseIndex).toBe(1);
  });

  it('rejects invalid bronze points', () => {
    const draft = draftFullTeam();
    const allSelected = draft.players.reduce(
      (state, player) =>
        selectAthleteForCourse(state, player.seat, player.team[0]),
      draft,
    );

    expect(() => completeCourse(allSelected, [0, 1, 2, 3], { 4: 1 })).toThrow(
      'Bronze points must be non-negative integers for participating players.',
    );
    expect(() => completeCourse(allSelected, [0, 1, 2, 3], { 0: -1 })).toThrow(
      'Bronze points must be non-negative integers for participating players.',
    );
  });

  it('rejects reusing a previously raced athlete and resolves tournament ties', () => {
    let state = draftFullTeam();
    for (let courseIndex = 0; courseIndex < 4; courseIndex += 1) {
      state = state.players.reduce(
        (current, player) =>
          selectAthleteForCourse(
            current,
            player.seat,
            player.team[courseIndex],
          ),
        state,
      );
      state = completeCourse(state, [0, 1, 2, 3]);
      if (courseIndex < 3) state = beginNextCourse(state);
    }

    expect(state.phase).toBe('finished');
    expect(tournamentWinners(state).map((player) => player.seat)).toEqual([0]);
    expect(() => selectAthleteForCourse(state, 0, state.players[0].team[0])).toThrow(
      'Athletes cannot be selected now.',
    );
  });
});

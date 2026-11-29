import { createRace, playTurn, racerPoints, type RaceState } from './race-engine';

function raceWithSisyphe(position: number, bronze = 4): RaceState {
  const race = createRace([
    { seat: 0, pseudo: 'Sisyphe', athlete: 'sisyphe' },
    { seat: 1, pseudo: 'Rival', athlete: 'slime' },
  ]);
  return {
    ...race,
    racers: race.racers.map((racer) =>
      racer.seat === 0 ? { ...racer, position, bronze } : racer,
    ),
  };
}

describe('Sisyphe power', () => {
  it('starts the race with four Bronze points', () => {
    const race = createRace([
      { seat: 0, pseudo: 'Sisyphe', athlete: 'sisyphe' },
      { seat: 1, pseudo: 'Rival', athlete: 'slime' },
    ]);

    expect(race.racers[0].bronze).toBe(4);
    expect(racerPoints(race.racers[0])).toBe(4);
  });

  it('replaces a six movement with a return to the start and loses one Bronze point', () => {
    const result = playTurn(raceWithSisyphe(18), { seat: 0, roll: 6, useJog: false });
    const sisyphe = result.racers.find((racer) => racer.seat === 0);

    expect(sisyphe).toMatchObject({ position: 0, bronze: 3 });
    expect(result.events[0]).toContain('se téléporte au Départ');
  });

  it('still returns to the start when no Bronze points remain, without going below zero', () => {
    const result = playTurn(raceWithSisyphe(8, 0), { seat: 0, roll: 6, useJog: false });
    const sisyphe = result.racers.find((racer) => racer.seat === 0);

    expect(sisyphe).toMatchObject({ position: 0, bronze: 0 });
  });

  it('uses the normal movement for a result other than six', () => {
    const result = playTurn(raceWithSisyphe(8), { seat: 0, roll: 5, useJog: false });
    const sisyphe = result.racers.find((racer) => racer.seat === 0);

    expect(sisyphe).toMatchObject({ position: 13, bronze: 4 });
  });
});

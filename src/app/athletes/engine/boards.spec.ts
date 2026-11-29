import { BOARDS, getBoard, isBoardDefinitionValid } from './boards';

describe('official race boards', () => {
  it('defines interchangeable tracks with aligned cell indices and finish positions', () => {
    expect(BOARDS.pepere.cells).toHaveLength(29);
    expect(BOARDS.galere.cells).toHaveLength(29);
    expect(isBoardDefinitionValid(BOARDS.pepere)).toBe(true);
    expect(isBoardDefinitionValid(BOARDS.galere)).toBe(true);
    expect(getBoard('pepere')).toBe(BOARDS.pepere);
    expect(getBoard('galere')).toBe(BOARDS.galere);
  });

  it('keeps Pépère clear and attaches Galère effects to their board cells', () => {
    expect(BOARDS.pepere.cells.every((cell) => cell.effects.length === 0)).toBe(true);
    expect(BOARDS.galere.cells[1].effects).toEqual([{ kind: 'star', value: 1 }]);
    expect(BOARDS.galere.cells[5].effects).toEqual([{ kind: 'oops' }]);
    expect(BOARDS.galere.cells[7].effects).toEqual([
      { kind: 'arrow', value: 3, direction: 'finish' },
    ]);
    expect(BOARDS.galere.cells[13].effects).toEqual([{ kind: 'star', value: 1 }]);
    expect(BOARDS.galere.cells[25].effects).toEqual([{ kind: 'oops' }]);
  });
});

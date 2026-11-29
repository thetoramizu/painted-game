import type { BoardCell, BoardDefinition, BoardId, ScreenPoint, TrackEffect } from './types';

const PEPERE_WIDTH = 445;
const PEPERE_HEIGHT = 141;
const PEPERE_CELL_WIDTH = 28;
const PEPERE_CELL_HEIGHT = 29;
const PEPERE_TOP_FIRST_X = 112;
const PEPERE_TOP_STEP = 28;
const PEPERE_BOTTOM_FIRST_X = 421;
const PEPERE_BOTTOM_STEP = 28;
const PEPERE_TOP_Y = 27;
const PEPERE_BOTTOM_Y = 116;
const PEPERE_RIGHT_X = 421;
const PEPERE_RIGHT_FIRST_Y = 56;
const PEPERE_RIGHT_STEP = 29;

const GALERE_WIDTH = 738;
const GALERE_HEIGHT = 209;
const GALERE_CELL_WIDTH = 47;
const GALERE_CELL_HEIGHT = 46;
const GALERE_TOP_FIRST_X = 180;
const GALERE_TOP_STEP = 47;
const GALERE_BOTTOM_FIRST_X = 650;
const GALERE_BOTTOM_STEP = 47;
const GALERE_TOP_Y = 42;
const GALERE_BOTTOM_Y = 184;
const GALERE_RIGHT_X = 697;
const GALERE_RIGHT_FIRST_Y = 91;
const GALERE_RIGHT_STEP = 45;

const TOP_RUN_LENGTH = 12;
const RIGHT_RUN_LENGTH = 2;
const BOTTOM_RUN_LENGTH = 14;
const TRACK_CELL_COUNT = 1 + TOP_RUN_LENGTH + RIGHT_RUN_LENGTH + BOTTOM_RUN_LENGTH;

const EMPTY_EFFECTS: readonly TrackEffect[] = [];
export const DEFAULT_BOARD_ID: BoardId = 'pepere';
const PEPERE_LABELS: Readonly<Record<number, string>> = {
  5: '5',
  10: '10',
  15: '15',
  20: '20',
  25: '25',
};

const GALERE_EFFECTS: Readonly<Record<number, readonly TrackEffect[]>> = {
  1: [{ kind: 'star', value: 1 }],
  5: [{ kind: 'oops' }],
  7: [{ kind: 'arrow', value: 3, direction: 'finish' }],
  11: [{ kind: 'arrow', value: 1, direction: 'finish' }],
  13: [{ kind: 'star', value: 1 }],
  15: [{ kind: 'arrow', value: 4, direction: 'start' }],
  16: [{ kind: 'oops' }],
  22: [{ kind: 'arrow', value: 2, direction: 'finish' }],
  23: [{ kind: 'arrow', value: 2, direction: 'start' }],
  25: [{ kind: 'oops' }],
};

function point(x: number, y: number): ScreenPoint {
  return { x, y };
}

function createTrackCells(
  topFirstX: number,
  topStep: number,
  topY: number,
  rightX: number,
  rightFirstY: number,
  rightStep: number,
  bottomFirstX: number,
  bottomStep: number,
  bottomY: number,
  effects: Readonly<Record<number, readonly TrackEffect[]>>,
  labels: Readonly<Record<number, string>> = {},
): readonly BoardCell[] {
  const cells: BoardCell[] = [{
    index: 0,
    screen: point(topFirstX - topStep * 2, topY),
    effects: EMPTY_EFFECTS,
  }];

  for (let offset = 0; offset < TOP_RUN_LENGTH; offset += 1) {
    const index = offset + 1;
    cells.push({
      index,
      screen: point(topFirstX + topStep * offset, topY),
      label: labels[index],
      effects: effects[index] ?? EMPTY_EFFECTS,
    });
  }

  for (let offset = 0; offset < RIGHT_RUN_LENGTH; offset += 1) {
    const index = TOP_RUN_LENGTH + offset + 1;
    cells.push({
      index,
      screen: point(rightX, rightFirstY + rightStep * offset),
      label: labels[index],
      effects: effects[index] ?? EMPTY_EFFECTS,
    });
  }

  for (let offset = 0; offset < BOTTOM_RUN_LENGTH; offset += 1) {
    const index = TOP_RUN_LENGTH + RIGHT_RUN_LENGTH + offset + 1;
    cells.push({
      index,
      screen: point(bottomFirstX - bottomStep * offset, bottomY),
      label: labels[index],
      effects: effects[index] ?? EMPTY_EFFECTS,
    });
  }

  return cells;
}

function createBoard(
  id: BoardId,
  name: string,
  dimensions: ScreenPoint,
  cellSize: ScreenPoint,
  finish: ScreenPoint,
  cells: readonly BoardCell[],
): BoardDefinition {
  return {
    id,
    name,
    dimensions,
    cellSize,
    finishPosition: cells.length,
    finish,
    turnMarkers: [TOP_RUN_LENGTH, TOP_RUN_LENGTH + RIGHT_RUN_LENGTH + 1],
    cells,
  };
}

const pepereCells = createTrackCells(
  PEPERE_TOP_FIRST_X,
  PEPERE_TOP_STEP,
  PEPERE_TOP_Y,
  PEPERE_RIGHT_X,
  PEPERE_RIGHT_FIRST_Y,
  PEPERE_RIGHT_STEP,
  PEPERE_BOTTOM_FIRST_X,
  PEPERE_BOTTOM_STEP,
  PEPERE_BOTTOM_Y,
  {},
  PEPERE_LABELS,
);

const galereCells = createTrackCells(
  GALERE_TOP_FIRST_X,
  GALERE_TOP_STEP,
  GALERE_TOP_Y,
  GALERE_RIGHT_X,
  GALERE_RIGHT_FIRST_Y,
  GALERE_RIGHT_STEP,
  GALERE_BOTTOM_FIRST_X,
  GALERE_BOTTOM_STEP,
  GALERE_BOTTOM_Y,
  GALERE_EFFECTS,
);

export const BOARDS: Readonly<Record<BoardId, BoardDefinition>> = {
  pepere: createBoard(
    'pepere',
    'Pépère',
    point(PEPERE_WIDTH, PEPERE_HEIGHT),
    point(PEPERE_CELL_WIDTH, PEPERE_CELL_HEIGHT),
    point(14, PEPERE_BOTTOM_Y),
    pepereCells,
  ),
  galere: createBoard(
    'galere',
    'Galère',
    point(GALERE_WIDTH, GALERE_HEIGHT),
    point(GALERE_CELL_WIDTH, GALERE_CELL_HEIGHT),
    point(14, GALERE_BOTTOM_Y),
    galereCells,
  ),
};

export function getBoard(boardId: BoardId): BoardDefinition {
  return BOARDS[boardId];
}

export function isBoardDefinitionValid(board: BoardDefinition): boolean {
  return (
    board.cells.length === TRACK_CELL_COUNT &&
    board.finishPosition === TRACK_CELL_COUNT &&
    board.cells.every((cell, index) => cell.index === index) &&
    board.turnMarkers.every(
      (marker) => Number.isInteger(marker) && marker > 0 && marker < board.finishPosition,
    )
  );
}

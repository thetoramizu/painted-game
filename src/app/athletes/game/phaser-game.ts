import { GameObjects, Scene } from 'phaser';
import { getBoard } from '../engine/boards';
import type { BoardDefinition, BoardId, ScreenPoint, TrackEffect } from '../engine/types';

export const GAME_SCENE_KEY = 'GameScene';
export const PLAYER_COLORS = [0x4f8cff, 0xff6b6b, 0x2fbf71, 0xf5a623];
export const RACER_MOVE_DURATION_MS = 350;

export interface TrackRacer {
  seat: number;
  pseudo: string;
  position: number;
  finished: boolean;
}

interface RacerToken {
  body: GameObjects.Rectangle;
  marker: GameObjects.Text;
  name: GameObjects.Text;
}

interface BoardTransform {
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

type BoardDisplayObject = GameObjects.Rectangle | GameObjects.Text;

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 420;
const BOARD_VIEWPORT = { top: 16, width: 1160, height: 388 } as const;
const BOARD_COLORS = [0xe989b7, 0xffd24b, 0x4caf61, 0x4da2df, 0xe34937] as const;
const START_CELL_COLOR = 0x62b9e8;
const TOKEN_RADIUS = 12;
const TOKEN_OFFSETS: readonly ScreenPoint[] = [
  { x: -16, y: -14 },
  { x: 16, y: -14 },
  { x: -16, y: 14 },
  { x: 16, y: 14 },
];
export function trackPosition(
  board: BoardDefinition,
  position: number,
  seat: number,
  finished: boolean,
): ScreenPoint {
  const tokenOffset = TOKEN_OFFSETS[seat];
  if (!tokenOffset) throw new Error(`Unknown player seat: ${seat}`);

  const cellIndex = Math.max(0, Math.min(position, board.cells.length - 1));
  const trackPoint = finished ? board.finish : board.cells[cellIndex].screen;
  const transform = boardTransform(board);
  const canvasPoint = toCanvasPoint(trackPoint, transform);

  return {
    x: canvasPoint.x + tokenOffset.x,
    y: canvasPoint.y + tokenOffset.y,
  };
}

function boardTransform(board: BoardDefinition): BoardTransform {
  const scale = Math.min(
    BOARD_VIEWPORT.width / board.dimensions.x,
    BOARD_VIEWPORT.height / board.dimensions.y,
  );
  const scaledWidth = board.dimensions.x * scale;
  const scaledHeight = board.dimensions.y * scale;

  return {
    scale,
    offsetX: (CANVAS_WIDTH - scaledWidth) / 2,
    offsetY: BOARD_VIEWPORT.top + (BOARD_VIEWPORT.height - scaledHeight) / 2,
  };
}

function toCanvasPoint(point: ScreenPoint, transform: BoardTransform): ScreenPoint {
  return {
    x: transform.offsetX + point.x * transform.scale,
    y: transform.offsetY + point.y * transform.scale,
  };
}

function effectLabel(effect: TrackEffect): string {
  switch (effect.kind) {
    case 'star':
      return `★ ${effect.value ?? 1}`;
    case 'oops':
      return 'OUPS';
    case 'arrow':
      return `${effect.direction === 'finish' ? '+' : '-'}${effect.value ?? 0}`;
  }
}

export class GameScene extends Scene {
  private readonly tokens = new Map<number, RacerToken>();
  private readonly boardObjects: BoardDisplayObject[] = [];
  private activeBoard: BoardDefinition | null = null;

  constructor() {
    super(GAME_SCENE_KEY);
  }

  create(): void {
    this.add
      .rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH, CANVAS_HEIGHT, 0xfff7e8)
      .setDepth(-10);
  }

  syncRacers(
    racers: TrackRacer[],
    turnSeat: number | null,
    boardId: BoardId,
  ): void {
    if (this.activeBoard?.id !== boardId) this.drawBoard(getBoard(boardId));
    const board = this.activeBoard;
    if (!board) return;

    for (const racer of racers) {
      let token = this.tokens.get(racer.seat);
      if (!token) {
        token = this.createToken(racer, board);
        this.tokens.set(racer.seat, token);
      }
      this.animateToken(token, racer, turnSeat, board);
    }

    for (const [seat, token] of this.tokens) {
      if (!racers.some((racer) => racer.seat === seat)) {
        token.body.destroy();
        token.marker.destroy();
        token.name.destroy();
        this.tokens.delete(seat);
      }
    }
  }

  private drawBoard(board: BoardDefinition): void {
    for (const object of this.boardObjects) object.destroy();
    this.boardObjects.length = 0;
    this.activeBoard = board;

    const transform = boardTransform(board);
    for (const cell of board.cells) {
      const { x, y } = toCanvasPoint(cell.screen, transform);
      const isStart = cell.index === 0;
      const width =
        board.cellSize.x * transform.scale * (isStart ? 3 : 1);
      const height = board.cellSize.y * transform.scale;
      const fill = isStart
        ? START_CELL_COLOR
        : BOARD_COLORS[(cell.index - 1) % BOARD_COLORS.length];
      this.addBoardObject(
        this.add
          .rectangle(x, y, width, height, fill, 1)
          .setStrokeStyle(2, 0x26232e),
      );

      const label = isStart
        ? 'DÉPART'
        : cell.effects.map(effectLabel).join(' ') || cell.label;
      if (label) {
        this.addBoardObject(
          this.add
            .text(x, y, label, {
              fontFamily: 'Fredoka, system-ui, sans-serif',
              fontSize: isStart ? 14 : 12,
              fontStyle: 'bold',
              color: '#1f1d2b',
              align: 'center',
            })
            .setOrigin(0.5, 0.5),
        );
      }
    }

    const finish = toCanvasPoint(board.finish, transform);
    this.addBoardObject(
      this.add
        .rectangle(
          finish.x,
          finish.y,
          4,
          board.cellSize.y * transform.scale,
          0x1f1d2b,
          1,
        )
        .setDepth(2),
    );

    this.addBoardObject(
      this.add
        .rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 42, 250, 48, 0x1f1d2b, 0.9)
        .setDepth(1),
    );
    this.addBoardObject(
      this.add
        .text(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 42, board.name.toUpperCase(), {
          fontFamily: 'Fredoka, system-ui, sans-serif',
          fontSize: 26,
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(2),
    );
  }

  private addBoardObject<T extends BoardDisplayObject>(object: T): T {
    this.boardObjects.push(object);
    return object;
  }

  private createToken(racer: TrackRacer, board: BoardDefinition): RacerToken {
    const { x, y } = trackPosition(board, racer.position, racer.seat, racer.finished);
    const color = PLAYER_COLORS[racer.seat] ?? 0x1f1d2b;
    const body = this.add
      .rectangle(x, y, 20, 20, color, 1)
      .setAngle(45)
      .setStrokeStyle(2, 0x1f1d2b)
      .setDepth(4);
    const marker = this.add
      .text(x, y, (racer.seat + 1).toString(), {
        fontFamily: 'Fredoka, system-ui, sans-serif',
        fontSize: 16,
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(5);
    const name = this.add
      .text(x, y + TOKEN_RADIUS + 2, racer.pseudo, {
        fontFamily: 'Fredoka, system-ui, sans-serif',
        fontSize: 11,
        color: '#1f1d2b',
        backgroundColor: '#fff7e8',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5, 0)
      .setDepth(6);
    return { body, marker, name };
  }

  private animateToken(
    token: RacerToken,
    racer: TrackRacer,
    turnSeat: number | null,
    board: BoardDefinition,
  ): void {
    const { x, y } = trackPosition(board, racer.position, racer.seat, racer.finished);
    this.tweens.killTweensOf([token.body, token.marker, token.name]);
    this.tweens.add({ targets: token.body, x, y, duration: RACER_MOVE_DURATION_MS, ease: 'Quad.Out' });
    this.tweens.add({ targets: token.marker, x, y, duration: RACER_MOVE_DURATION_MS, ease: 'Quad.Out' });
    this.tweens.add({
      targets: token.name,
      x,
      y: y + TOKEN_RADIUS + 2,
      duration: RACER_MOVE_DURATION_MS,
      ease: 'Quad.Out',
    });

    const isTurn = turnSeat === racer.seat && !racer.finished;
    token.body.setScale(isTurn ? 1.15 : 1).setAlpha(racer.finished ? 0.65 : 1);
  }

  shutdown(): void {
    this.tweens.killAll();
  }
}

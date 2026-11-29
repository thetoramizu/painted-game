import type { AthleteId } from '../models/athletes';

export type BoardId = 'pepere' | 'galere';

export type MovementKind =
  | 'main'
  | 'power'
  | 'track'
  | 'push'
  | 'teleport'
  | 'simultaneous';

export type RuleEventKind =
  | 'movement'
  | 'teleport'
  | 'stumble'
  | 'elimination'
  | 'power'
  | 'track-effect'
  | 'finish'
  | 'victory'
  | 'system';

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export interface TrackEffect {
  readonly kind: 'star' | 'arrow' | 'oops';
  readonly value?: number;
  readonly direction?: 'start' | 'finish';
}

export interface BoardCell {
  readonly index: number;
  readonly screen: ScreenPoint;
  readonly label?: string;
  readonly effects: readonly TrackEffect[];
}

export interface BoardDefinition {
  readonly id: BoardId;
  readonly name: string;
  readonly dimensions: ScreenPoint;
  readonly cellSize: ScreenPoint;
  readonly finishPosition: number;
  readonly finish: ScreenPoint;
  readonly turnMarkers: readonly number[];
  readonly cells: readonly BoardCell[];
}

export interface EngineAthlete {
  readonly id: string;
  readonly seat: number;
  readonly order: number;
  readonly definitionId: AthleteId;
  readonly position: number;
  readonly finishRank: number | null;
  readonly bronze: number;
  readonly stumbled: boolean;
  readonly eliminated: boolean;
}

export interface RuleEvent {
  readonly id: number;
  readonly kind: RuleEventKind;
  readonly message: string;
  readonly actorId: string | null;
  readonly targetIds: readonly string[];
  readonly movement: MovementKind | null;
  readonly createdAtRevision: number;
}

export interface EngineState {
  readonly phase: 'setup' | 'playing' | 'finished';
  readonly boardId: BoardId;
  readonly raceIndex: number;
  readonly turnSeat: number;
  readonly turnOrder: readonly number[];
  readonly athletes: readonly EngineAthlete[];
  readonly events: readonly RuleEvent[];
  readonly revision: number;
}

export interface AthleteMovement {
  readonly athleteId: string;
  readonly distance: number;
  readonly kind: MovementKind;
  readonly simultaneousGroupId?: string;
  readonly ignoreFinishRule?: boolean;
}

export interface ResolvedMovement {
  readonly athleteId: string;
  readonly from: number;
  readonly to: number;
  readonly requestedDistance: number;
  readonly distance: number;
  readonly kind: MovementKind;
  readonly moved: boolean;
  readonly crossedFinish: boolean;
  readonly crossedPositions: readonly number[];
  readonly overtakenAthleteIds: readonly string[];
}

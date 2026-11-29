import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  EffectRef,
  Injector,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import Phaser from 'phaser';
import { AthleteDie } from './athlete-die';
import {
  GAME_SCENE_KEY,
  GameScene,
  PLAYER_COLORS,
  RACER_MOVE_DURATION_MS,
  type TrackRacer,
} from './phaser-game';
import { DEFAULT_BOARD_ID } from '../engine/boards';
import { RaceService } from '../services/race.service';
import { RoomService } from '../services/room.service';
import type { AthleteId } from '../models/athletes';
import type { Racer } from '../models/race-engine';

const DICE_FACE_INTERVAL_MS = 60;
const BOARD_DIE_DISPLAY_DURATION_MS = 900;

@Component({
  selector: 'app-game',
  templateUrl: './game.html',
  styleUrl: './game.css',
  imports: [RouterLink, AthleteDie],
})
export class Game implements AfterViewInit, OnDestroy {
  protected readonly raceService = inject(RaceService);
  private readonly roomService = inject(RoomService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  private gameContainer?: ElementRef<HTMLDivElement>;

  protected readonly roomCode = signal('');
  protected readonly rolling = signal(false);
  protected readonly launching = signal(false);
  protected readonly restarting = signal(false);
  protected readonly returning = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly lastRoll = signal<{ roll: number; useJog: boolean } | null>(null);
  protected readonly rollingFace = signal(1);
  protected readonly rollingUseJog = signal(false);
  protected readonly boardDieFace = signal<number | null>(null);

  private game?: Phaser.Game;
  private scene?: GameScene;
  private syncBoardEffect?: EffectRef;
  private destroyed = false;
  private turnAnimationTimeout: ReturnType<typeof setTimeout> | null = null;
  private boardDieTimeout: ReturnType<typeof setTimeout> | null = null;
  private diceFaceInterval: ReturnType<typeof setInterval> | null = null;
  private finishDiceAnimation?: () => void;

  @ViewChild('gameContainer')
  set gameContainerElement(element: ElementRef<HTMLDivElement> | undefined) {
    this.gameContainer = element;
    if (element && !this.game) {
      this.initPhaser();
    } else if (!element && this.game) {
      this.cleanupPhaser();
    }
  }

  ngAfterViewInit(): void {
    const code = this.route.snapshot.paramMap.get('code') ?? '';
    this.roomCode.set(code);
    void this.initializeRace(code);

    this.syncBoardEffect = effect(
      () => {
        const race = this.raceService.race();
        if (race && this.scene) {
          this.syncBoard();
        }
      },
      { injector: this.injector }  // ⚠️ nécessaire car ngAfterViewInit n'est pas un contexte d'injection
    );

    this.destroyRef.onDestroy(() => {
      this.syncBoardEffect?.destroy();
      this.cleanupPhaser();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.cancelDiceAnimationWait();
    this.stopDiceFaceAnimation();
    this.clearBoardDieTimeout();
    this.raceService.unsubscribeFromRoomPicks();
    this.raceService.unsubscribeFromRace();
    this.game?.destroy(true);
    this.game = undefined;
    this.scene = undefined;
  }

  protected mySeat(): number {
    return this.raceService.mySeat();
  }

  protected myAthleteId(): AthleteId | null {
    return this.raceService.pickFor(this.raceService.mySeat());
  }

  protected async pick(id: AthleteId): Promise<void> {
    this.actionError.set(null);
    try {
      await this.raceService.selectAthlete(id);
    } catch (error) {
      this.actionError.set(error instanceof Error ? error.message : 'Impossible d’enregistrer ce choix.');
    }
  }

  protected async launch(): Promise<void> {
    if (this.launching()) return;
    this.launching.set(true);
    this.actionError.set(null);
    try {
      await this.raceService.launchRace();
    } catch (error) {
      this.actionError.set(error instanceof Error ? error.message : 'Impossible de lancer la course.');
    } finally {
      this.launching.set(false);
    }
  }

  protected isMyTurn(): boolean {
    return this.raceService.myTurn();
  }

  protected async rollDice(): Promise<void> {
    await this.takeTurn(false);
  }

  protected async useJog(): Promise<void> {
    await this.takeTurn(true);
  }

  private async takeTurn(useJog: boolean): Promise<void> {
    if (this.rolling()) return;
    this.clearBoardDieTimeout();
    this.boardDieFace.set(null);
    this.rollingUseJog.set(useJog);
    this.rolling.set(true);
    this.actionError.set(null);
    this.rollingFace.set(1);
    this.diceFaceInterval = setInterval(() => {
      this.rollingFace.update((face) => (face % 6) + 1);
    }, DICE_FACE_INTERVAL_MS);
    try {
      const result = await this.raceService.playMyTurn(useJog);
      if (this.destroyed) return;
      await this.waitForDiceAnimation();
      if (this.destroyed) return;
      this.lastRoll.set(result);
      if (!result.useJog) {
        this.boardDieFace.set(result.roll);
        this.boardDieTimeout = setTimeout(() => {
          this.boardDieTimeout = null;
          this.boardDieFace.set(null);
        }, BOARD_DIE_DISPLAY_DURATION_MS);
      }
    } catch (error) {
      if (this.destroyed) return;
      this.actionError.set(error instanceof Error ? error.message : 'Impossible de jouer ce tour.');
    } finally {
      this.stopDiceFaceAnimation();
      this.rolling.set(false);
    }
  }

  private waitForDiceAnimation(): Promise<void> {
    return new Promise((resolve) => {
      this.finishDiceAnimation = resolve;
      this.turnAnimationTimeout = setTimeout(() => {
        this.turnAnimationTimeout = null;
        this.finishDiceAnimation = undefined;
        resolve();
      }, RACER_MOVE_DURATION_MS);
    });
  }

  private cancelDiceAnimationWait(): void {
    if (this.turnAnimationTimeout) clearTimeout(this.turnAnimationTimeout);
    this.turnAnimationTimeout = null;
    this.finishDiceAnimation?.();
    this.finishDiceAnimation = undefined;
  }

  private stopDiceFaceAnimation(): void {
    if (this.diceFaceInterval) clearInterval(this.diceFaceInterval);
    this.diceFaceInterval = null;
  }

  private clearBoardDieTimeout(): void {
    if (this.boardDieTimeout) clearTimeout(this.boardDieTimeout);
    this.boardDieTimeout = null;
  }

  protected lastRollLabel(): string | null {
    const last = this.lastRoll();
    if (!last) return null;
    return last.useJog ? 'Pouvoir : +5 cases' : `Dé : ${last.roll}`;
  }

  protected statusMessage(): string {
    const race = this.raceService.race();
    if (!race) return 'Préparez-vous…';
    if (race.phase === 'finished') {
      const winner = race.racers.find((racer) => racer.finishRank === 1);
      return winner ? `${winner.pseudo} remporte la course !` : 'Course terminée.';
    }
    const current = race.racers.find((racer) => racer.seat === race.turnSeat);
    return current ? `Au tour de ${current.pseudo}.` : 'En attente du prochain joueur.';
  }

  protected rankedRacers(): Racer[] {
    const racers = this.raceService.race()?.racers ?? [];
    return [...racers].sort((a, b) => b.position - a.position || a.seat - b.seat);
  }

  protected raceEvents(): string[] {
    return this.raceService.race()?.events.slice(-8).reverse() ?? [];
  }

  protected colorHex(seat: number): string {
    const color = PLAYER_COLORS[seat % PLAYER_COLORS.length];
    return '#' + color.toString(16).padStart(6, '0');
  }

  protected ordinal(rank: number): string {
    return rank === 1 ? '1er' : `${rank}e`;
  }

  protected backHome(): void {
    this.raceService.clear();
  }

  protected async restartRace(): Promise<void> {
    if (this.restarting()) return;
    this.restarting.set(true);
    this.actionError.set(null);
    try {
      await this.raceService.restartRace();
    } catch (error) {
      this.actionError.set(error instanceof Error ? error.message : 'Impossible de relancer la course.');
    } finally {
      this.restarting.set(false);
    }
  }

  protected async returnToLobby(): Promise<void> {
    if (this.returning()) return;
    const code = this.roomCode();
    const token = this.roomService.readToken(code);
    if (!code || !token) return;
    this.returning.set(true);
    this.actionError.set(null);
    try {
      await this.roomService.finishRoomGame(code, token);
      await this.router.navigate(['/salon', code]);
    } catch (error) {
      this.actionError.set(error instanceof Error ? error.message : 'Impossible de retourner au salon.');
    } finally {
      this.returning.set(false);
    }
  }

  protected async returnToLobbyAsPlayer(): Promise<void> {
    const code = this.roomCode();
    if (code) await this.router.navigate(['/salon', code]);
  }

  private syncBoard(): void {
    const race = this.raceService.race();
    if (!race || !this.scene) return;
    const trackRacers: TrackRacer[] = race.racers.map((racer) => ({
      seat: racer.seat,
      pseudo: racer.pseudo,
      position: racer.position,
      finished: racer.finishRank !== null,
    }));
    const turnSeat = race.phase === 'playing' ? race.turnSeat : null;
    this.scene.syncRacers(trackRacers, turnSeat, DEFAULT_BOARD_ID);
  }

  private async initializeRace(code: string): Promise<void> {
    const token = this.roomService.readToken(code);
    if (!code || !token) {
      this.actionError.set('Votre session de salle est introuvable.');
      return;
    }
    try {
      const snapshot = await this.roomService.getRoom(code, token);
      if (snapshot.gameType !== 'athletes' || snapshot.status !== 'playing') {
        await this.router.navigate(['/salon', code]);
        return;
      }
      await this.raceService.startSetup(
        code,
        snapshot.players.map((player) => ({ seat: player.seat, pseudo: player.pseudo })),
        snapshot.mySeat,
      );
      this.raceService.subscribeToRoomPicks(code);
      await this.raceService.subscribeToRace(code);
      await this.raceService.loadRace(code, token);
    } catch (error) {
      this.actionError.set(error instanceof Error ? error.message : 'Impossible de charger la course.');
    }
  }

  private initPhaser(): void {
    const parent = this.gameContainer?.nativeElement;
    if (!parent) throw new Error('Le conteneur du plateau Phaser est introuvable.');

    this.game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 1200,
      height: 420,
      parent,
      scene: [GameScene],
      backgroundColor: '#fff7e8',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    });

    this.game.events.once('ready', () => {
      this.scene = this.game?.scene.getScene(GAME_SCENE_KEY) as GameScene | undefined;
      this.syncBoard();
    });
  }

  private cleanupPhaser(): void {
    if (this.game) {
      this.scene?.shutdown();
      this.game.destroy(true);
      this.game = undefined;
      this.scene = undefined;
    }
  }
}

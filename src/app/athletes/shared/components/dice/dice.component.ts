import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, ElementRef, inject } from '@angular/core';

const DIE_FACE_INTERVAL_MS = 60;
const BOARD_DIE_DISPLAY_DURATION_MS = 900;

@Component({
  selector: 'app-dice',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dice.component.html',
  styleUrl: './dice.component.css',
})
export class DiceComponent {
  /** Whether the dice is currently rolling (animated spin) */
  @Input() rolling = false;

  /** The final face value (1-6) once the roll has settled */
  @Input() result!: number;

  /** Emitted when the dice has settled on the final result */
  @Output() rollDone = new EventEmitter<number>();

  private rollInterval: ReturnType<typeof setInterval> | null = null;
  private settleTimeout: ReturnType<typeof setTimeout> | null = null;
  private hostElement = inject(ElementRef).nativeElement;

  /** Start / restart the rolling animation */
  startRolling(): void {
    if (this.rollInterval) clearInterval(this.rollInterval);
    let face = 1;
    this.rollInterval = setInterval(() => {
      // pendant le lancer, on fait varier la rotation aléatoirement
      // la valeur de --rotate est lue dans le template ci‑dessus
      const randomFace = (Math.random() * 6) | 0 + 1;
      // on met à jour la variable CSS qui fait tourner le cube
      this.hostElement.style.setProperty('--rotate', `rotateY(${ (7 - randomFace) * 60 }deg)`);
    }, DIE_FACE_INTERVAL_MS);
  }

  /** Stop rolling, show the final face and emit rollDone after a brief display */
  settleResult(): void {
    if (this.rollInterval) {
      clearInterval(this.rollInterval);
      this.rollInterval = null;
    }
    // s'assurer que la bonne face est affichée
    this.showFace(this.result ?? 1);

    // garder le dé visible un court instant puis émettre
    this.settleTimeout = setTimeout(() => {
      this.rollDone.emit(this.result ?? 1);
      this.rollDone.complete();
    }, BOARD_DIE_DISPLAY_DURATION_MS);
  }

  /** Définit la variable CSS --rotate pour afficher la face voulue */
  private showFace(face: number): void {
    this.hostElement.style.setProperty('--rotate', `rotateY(${ (7 - face) * 60 }deg)`);
  }

  /** Annuler le timeout de settle (ex: destruction du composant) */
  cancelSettle(): void {
    if (this.settleTimeout) {
      clearTimeout(this.settleTimeout);
      this.settleTimeout = null;
    }
  }
}
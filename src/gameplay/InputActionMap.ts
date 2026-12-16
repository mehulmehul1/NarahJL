export type GameplayAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'sprint'
  | 'jump'
  | 'interact'
  | 'vehicleThrottle'
  | 'vehicleBrake'
  | 'vehicleSteerLeft'
  | 'vehicleSteerRight';

export const DEFAULT_KEY_BINDINGS: Record<GameplayAction, string[]> = {
  moveForward: ['KeyW', 'ArrowUp'],
  moveBackward: ['KeyS', 'ArrowDown'],
  moveLeft: ['KeyA', 'ArrowLeft'],
  moveRight: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  jump: ['Space'],
  interact: ['KeyE'],
  vehicleThrottle: ['KeyW', 'ArrowUp'],
  vehicleBrake: ['KeyS', 'ArrowDown'],
  vehicleSteerLeft: ['KeyA', 'ArrowLeft'],
  vehicleSteerRight: ['KeyD', 'ArrowRight'],
};

/**
 * Reusable keyboard + virtual input action mapper for player controllers & vehicles.
 */
export class InputActionMap {
  private readonly pressedKeys = new Set<string>();
  private readonly virtualValues = new Map<GameplayAction, number>();
  private readonly bindings: Record<GameplayAction, string[]>;
  private attached = false;

  constructor(customBindings?: Partial<Record<GameplayAction, string[]>>) {
    this.bindings = { ...DEFAULT_KEY_BINDINGS, ...customBindings };
  }

  private readonly onKeyDown = (ev: KeyboardEvent): void => {
    this.pressedKeys.add(ev.code);
  };

  private readonly onKeyUp = (ev: KeyboardEvent): void => {
    this.pressedKeys.delete(ev.code);
  };

  private readonly onBlur = (): void => {
    this.pressedKeys.clear();
  };

  attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.attached = true;
  }

  detach(): void {
    if (!this.attached || typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.pressedKeys.clear();
    this.attached = false;
  }

  setVirtualAction(action: GameplayAction, value: number): void {
    if (Math.abs(value) <= 1e-4) {
      this.virtualValues.delete(action);
    } else {
      this.virtualValues.set(action, Math.max(-1, Math.min(1, value)));
    }
  }

  isActive(action: GameplayAction): boolean {
    if ((this.virtualValues.get(action) ?? 0) > 0.25) return true;
    const codes = this.bindings[action] ?? [];
    for (const c of codes) {
      if (this.pressedKeys.has(c)) return true;
    }
    return false;
  }

  getAxis(negativeAction: GameplayAction, positiveAction: GameplayAction): number {
    const pos = this.isActive(positiveAction) ? 1 : 0;
    const neg = this.isActive(negativeAction) ? 1 : 0;
    return pos - neg;
  }

  getMoveAxes(): { forward: number; right: number; sprint: boolean; jump: boolean } {
    return {
      forward: this.getAxis('moveBackward', 'moveForward'),
      right: this.getAxis('moveLeft', 'moveRight'),
      sprint: this.isActive('sprint'),
      jump: this.isActive('jump'),
    };
  }

  dispose(): void {
    this.detach();
    this.virtualValues.clear();
  }
}

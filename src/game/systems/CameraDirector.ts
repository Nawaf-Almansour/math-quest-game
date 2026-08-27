import Phaser from "phaser";
import {
  DEFAULT_CAMERA_SETTINGS,
  computeLookAheadX,
  computeVerticalOffset,
  computeDeadZoneExcess,
  type CameraDirectorSettings,
  type CameraZone,
} from "./cameraMath.ts";

export {
  DEFAULT_CAMERA_SETTINGS,
  computeLookAheadX,
  computeVerticalOffset,
  computeDeadZoneExcess,
  type CameraDirectorSettings,
  type CameraZone,
};

/**
 * A platformer-specific camera director that replaces the simple
 * `startFollow` behavior with velocity-based look-ahead, vertical dead
 * zones, fall bias, and camera zones (including boss lock).
 */
export class CameraDirector {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private settings: CameraDirectorSettings;
  private target: Phaser.GameObjects.Components.Transform;
  private maxSpeed: number;

  private currentLookAhead = 0;
  private currentVerticalOffset = 0;
  private locked = false;
  private lockRect?: { x: number; y: number; width: number; height: number };
  private zones: CameraZone[] = [];
  private activeZone?: CameraZone;

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    target: Phaser.GameObjects.Components.Transform,
    maxSpeed: number,
    settings?: Partial<CameraDirectorSettings>,
  ) {
    this.camera = camera;
    this.target = target;
    this.maxSpeed = maxSpeed;
    this.settings = { ...DEFAULT_CAMERA_SETTINGS, ...settings };
    // Stop any existing follow so we take over.
    this.camera.stopFollow();
  }

  setSettings(override: Partial<CameraDirectorSettings>): void {
    this.settings = { ...this.settings, ...override };
  }

  setReducedMotion(enabled: boolean): void {
    this.settings.reducedMotion = enabled;
  }

  setZones(zones: CameraZone[]): void {
    this.zones = zones;
  }

  /** Hard-lock the camera to a rect (e.g. boss arena). */
  lockTo(rect: { x: number; y: number; width: number; height: number }, zoom = 1): void {
    this.locked = true;
    this.lockRect = rect;
    if (this.settings.reducedMotion) {
      this.camera.setZoom(zoom);
      this.camera.centerOn(rect.x + rect.width / 2, rect.y + rect.height / 2);
    } else {
      this.camera.zoomTo(zoom, 300);
    }
  }

  /** Release a hard lock and resume following. */
  release(): void {
    this.locked = false;
    this.lockRect = undefined;
    if (this.settings.reducedMotion) {
      this.camera.setZoom(1);
    } else {
      this.camera.zoomTo(1, 300);
    }
  }

  update(_deltaMs: number, isDashing: boolean, velocityX: number, velocityY: number): void {
    if (this.locked && this.lockRect) {
      const cx = this.lockRect.x + this.lockRect.width / 2;
      const cy = this.lockRect.y + this.lockRect.height / 2;
      if (this.settings.reducedMotion) {
        this.camera.centerOn(cx, cy);
      } else {
        this.camera.scrollX = Phaser.Math.Linear(this.camera.scrollX, cx - this.camera.width / 2, 0.1);
        this.camera.scrollY = Phaser.Math.Linear(this.camera.scrollY, cy - this.camera.height / 2, 0.1);
      }
      return;
    }

    // Check zone triggers.
    this.updateActiveZone();

    if (this.activeZone?.lock && this.activeZone.target) {
      const t = this.activeZone.target;
      const cx = t.x + t.width / 2;
      const cy = t.y + t.height / 2;
      const lerp = this.settings.reducedMotion ? 1 : 0.1;
      this.camera.scrollX = Phaser.Math.Linear(this.camera.scrollX, cx - this.camera.width / 2, lerp);
      this.camera.scrollY = Phaser.Math.Linear(this.camera.scrollY, cy - this.camera.height / 2, lerp);
      if (this.activeZone.zoom && this.activeZone.zoom !== this.camera.zoom) {
        if (this.settings.reducedMotion) {
          this.camera.setZoom(this.activeZone.zoom);
        } else {
          this.camera.zoomTo(this.activeZone.zoom, 300);
        }
      }
      return;
    }

    // --- Normal follow with look-ahead + vertical logic ---
    const lerpFactor = this.settings.reducedMotion ? 1 : this.settings.lookAheadLerp;
    const desiredLookAhead = computeLookAheadX(velocityX, this.maxSpeed, this.settings, isDashing);
    this.currentLookAhead = Phaser.Math.Linear(this.currentLookAhead, desiredLookAhead, lerpFactor);

    const desiredVOffset = computeVerticalOffset(velocityY, this.settings);
    this.currentVerticalOffset = Phaser.Math.Linear(this.currentVerticalOffset, desiredVOffset, this.settings.verticalLerp);

    const targetX = this.target.x + this.currentLookAhead - this.camera.width / 2;
    const targetCenterY = this.target.y + this.currentVerticalOffset;

    // Horizontal: smooth follow with look-ahead.
    this.camera.scrollX = Phaser.Math.Linear(this.camera.scrollX, targetX, lerpFactor);

    // Vertical: only move when outside the dead zone.
    const camCenterY = this.camera.scrollY + this.camera.height / 2;
    const excess = computeDeadZoneExcess(targetCenterY, camCenterY, this.settings);
    if (excess !== 0) {
      const vLerp = this.settings.reducedMotion ? 1 : this.settings.verticalLerp;
      this.camera.scrollY = Phaser.Math.Linear(this.camera.scrollY, this.camera.scrollY + excess, vLerp);
    }

    // Keep camera within world bounds.
    this.clampToBounds();
  }

  private updateActiveZone(): void {
    const px = this.target.x;
    const py = this.target.y;
    let found: CameraZone | undefined;
    for (const z of this.zones) {
      const t = z.trigger;
      if (px >= t.x && px <= t.x + t.width && py >= t.y && py <= t.y + t.height) {
        found = z;
        break;
      }
    }
    if (found !== this.activeZone) {
      this.activeZone = found;
    }
  }

  private clampToBounds(): void {
    const bounds = this.camera.getBounds();
    if (this.camera.scrollX < bounds.x) this.camera.scrollX = bounds.x;
    if (this.camera.scrollX + this.camera.width > bounds.x + bounds.width) {
      this.camera.scrollX = bounds.x + bounds.width - this.camera.width;
    }
    if (this.camera.scrollY < bounds.y) this.camera.scrollY = bounds.y;
    if (this.camera.scrollY + this.camera.height > bounds.y + bounds.height) {
      this.camera.scrollY = bounds.y + bounds.height - this.camera.height;
    }
  }
}

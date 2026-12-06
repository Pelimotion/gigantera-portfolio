/**
 * PLAYER CONTROLLER - Física e Jogabilidade de Game Web 3D (Primeira Pessoa / FPS)
 * Suporta movimentação fluida (WASD, Setas, Shift para correr), mouse look livre com Pointer Lock,
 * pitch/yaw clamping suave, head bobbing, amortecimento por fricção, limites espaciais da galeria
 * e bloqueio inteligente de rotação ao interagir com o CD na mão ou modais.
 */

import * as THREE from 'three';
import { soundEngine } from './soundEngine';
import { useAppStore } from './store';

export interface PlayerControlsConfig {
  walkSpeed: number;
  sprintMultiplier: number;
  friction: number;
  mouseSensitivity: number;
  bobIntensity: number;
  minZ: number;
  maxZ: number;
  minX: number;
  maxX: number;
}

const DEFAULT_CONFIG: PlayerControlsConfig = {
  walkSpeed: 10.5,
  sprintMultiplier: 1.65,
  friction: 0.88,
  mouseSensitivity: 0.0022,
  bobIntensity: 0.035,
  minZ: -102.0,
  maxZ: 25.0,
  minX: -12.5,
  maxX: 12.5
};

export class PlayerController {
  public camera: THREE.PerspectiveCamera;
  public config: PlayerControlsConfig;

  // Vetores de posição e física
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;

  // Ângulos de rotação Euler
  public yaw: number = 0; // Rotação horizontal
  public pitch: number = 0; // Inclinação vertical

  // Estados de teclas
  public keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false
  };

  // Head Bobbing e passos
  private stepTimer: number = 0;
  public headBobX: number = 0;
  public headBobY: number = 0;
  private lastFootstepTime: number = 0;
  private forwardHoldTime: number = 0; // Aceleração dinâmica e orgânica de passada ao caminhar continuo
  private isPointerDown: boolean = false;
  private prevMouseX: number = -1; // -1 = nunca inicializado
  private prevMouseY: number = -1;
  public isLocked: boolean = false;
  // Flag que indica que o usuário deu pelo menos 1 clique intencional no canvas 3D
  private hasClickedCanvas: boolean = false;

  // Interação e Callbacks
  public onInteract?: () => void;
  public onCancelAction?: () => void;
  public onToggleArchive?: () => void;
  public onToggleGuide?: () => void;
  public onPlayerActivity?: () => void;
  public onFlipCD?: () => void;
  public onEscape?: () => void;
  public onScrollCD?: (delta: number) => void;
  public onStepTrackCD?: (step: number) => void;
  public onPointerLockChange?: (locked: boolean) => void;

  // Suporte a Entrada Analógica Tátil / Joystick Touchscreen (360° Walk)
  public touchMoveVector = { x: 0, z: 0 };
  public onTouchJoystickChange?: (state: {
    active: boolean;
    originX: number;
    originY: number;
    currentX: number;
    currentY: number;
    deltaX: number;
    deltaY: number;
  } | null) => void;

  private moveTouchId: number | null = null;
  private moveOriginX: number = 0;
  private moveOriginY: number = 0;
  private lookTouchId: number | null = null;
  private lookPrevX: number = 0;
  private lookPrevY: number = 0;
  private tapCandidate: { id: number; startX: number; startY: number; startTime: number; moved: boolean } | null = null;
  public onNextStill?: () => void;
  public onPrevStill?: () => void;
  public onResetStillZoom?: () => void;
  public onToggleVideoAudio?: () => void;
  public onTouchTap?: (clientX: number, clientY: number) => void;
  public onSectorSelect?: (sectorNum: 1 | 2 | 3 | 4) => void;

  public isHoldingCD: boolean = false;
  public isCinemaActive: boolean = false;
  public isArchiveActive: boolean = false;

  // Sistema de Vôo Cinemático Suave (Glide para Waypoints / Obras)
  public glideTarget: { x: number; z: number; targetYaw?: number } | null = null;
  public isGliding: boolean = false;
  public obstacles: { x: number; z: number; radius: number }[] = [];
  /**
   * Caixas no chao (centro, meia largura em x e z locais, giro em y), com as medidas reais de cada objeto.
   * O visitante e um circulo de raio `raio`: encosta na superficie e desliza ao longo dela, sem parede invisivel.
   */
  public colliders: { x: number; z: number; hx: number; hz: number; rot: number }[] = [];
  public raio = 0.7;
  private glideParado = 0;

  // Sistema de Giroscópio (Janela Mágica Mobile)
  public isGyroActive: boolean = false;
  private gyroCalibrated: boolean = false;
  private gyroBaseAlpha: number = 0;
  private gyroBaseBeta: number = 0;
  private gyroBaseGamma: number = 0;
  private gyroTargetYaw: number = 0;
  private gyroTargetPitch: number = 0;
  private curGyroYaw: number = 0;
  private curGyroPitch: number = 0;

  public triggerHaptic(duration: number | number[] = 12): void {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(duration as any);
      } catch {}
    }
  }

  public glideTo(x: number, z: number, targetYaw?: number): void {
    // o destino tem que ser um lugar onde se pode ficar: dentro dos limites e fora de qualquer objeto
    const p = this.livrar(x, z);
    this.glideTarget = { x: p.x, z: p.z, targetYaw };
    this.glideParado = 0;
    this.isGliding = true;
    this.triggerHaptic(15);
  }

  public stopGlide(): void {
    this.isGliding = false;
    this.glideTarget = null;
  }

  public setGyroActive(active: boolean): void {
    this.isGyroActive = active;
    if (active) {
      this.gyroCalibrated = false;
      this.triggerHaptic([10, 30, 15]);
    } else {
      this.curGyroYaw = 0;
      this.curGyroPitch = 0;
    }
  }

  public static async requestOrientationPermission(): Promise<boolean> {
    if (typeof (DeviceOrientationEvent as any)?.requestPermission === 'function') {
      try {
        const response = await (DeviceOrientationEvent as any).requestPermission();
        return response === 'granted';
      } catch {
        return false;
      }
    }
    return true;
  }

  public updateBounds(bounds: { minZ: number; maxZ: number; minX: number; maxX: number }): void {
    this.config.minZ = bounds.minZ;
    this.config.maxZ = bounds.maxZ;
    this.config.minX = bounds.minX;
    this.config.maxX = bounds.maxX;
  }

  private domElement: HTMLElement;

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement, config?: Partial<PlayerControlsConfig>) {
    this.camera = camera;
    this.domElement = domElement;
    this.config = { ...DEFAULT_CONFIG, ...config };

    this.position = camera.position.clone();
    this.velocity = new THREE.Vector3();

    this.bindEvents();
  }

  private isRequestingLock: boolean = false;
  private lastLockRequestTime: number = 0;

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.domElement.addEventListener('wheel', this.handleWheel, { passive: false });
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);

    // Touch support para mobile
    this.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    this.domElement.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    this.domElement.addEventListener('touchend', this.handleTouchEnd);

    // Giroscópio / Sensor de Movimento Orientacional
    window.addEventListener('deviceorientation', this.handleDeviceOrientation);
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.domElement.removeEventListener('wheel', this.handleWheel);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);

    this.domElement.removeEventListener('touchstart', this.handleTouchStart);
    this.domElement.removeEventListener('touchmove', this.handleTouchMove);
    this.domElement.removeEventListener('touchend', this.handleTouchEnd);
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation);
  }

  private getLockTarget(): HTMLElement {
    return (this.domElement.querySelector('canvas') as HTMLElement) || this.domElement;
  }

  private handlePointerLockChange = (): void => {
    this.isRequestingLock = false;
    const lockEl = document.pointerLockElement;
    this.isLocked = Boolean(
      lockEl && (lockEl === this.domElement || this.domElement.contains(lockEl) || lockEl === document.body)
    );
    if (this.onPointerLockChange) {
      this.onPointerLockChange(this.isLocked);
    }
    this.isPointerDown = false;
    this.prevMouseX = -1;
    this.prevMouseY = -1;
  };

  private handlePointerLockError = (): void => {
    this.isRequestingLock = false;
    this.isLocked = false;
    if (this.onPointerLockChange) {
      this.onPointerLockChange(false);
    }
  };

  public requestLock(): void {
    if (this.isHoldingCD || this.isCinemaActive || useAppStore.getState().isMobile) return;
    if (!this.domElement || !this.domElement.isConnected) return;
    if (this.isLocked || document.pointerLockElement) return;

    const now = performance.now();
    if (this.isRequestingLock || (now - this.lastLockRequestTime < 200)) return;

    this.isRequestingLock = true;
    this.lastLockRequestTime = now;

    const target = this.getLockTarget();
    try {
      const targetWithLock = target as any;
      const promise = targetWithLock.requestPointerLock?.({ unadjustedMovement: true }) || targetWithLock.requestPointerLock?.();
      if (promise && typeof promise.then === 'function') {
        promise
          .then(() => {
            this.isRequestingLock = false;
          })
          .catch(() => {
            this.isRequestingLock = false;
          });
      } else {
        this.isRequestingLock = false;
      }
    } catch {
      this.isRequestingLock = false;
    }
  }

  public exitLock(): void {
    this.isRequestingLock = false;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignora
      }
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    // Ignora inputs se o usuário estiver digitando em um input HTML
    if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
      return;
    }

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        if (this.isHoldingCD) {
          if (this.onStepTrackCD) this.onStepTrackCD(-1);
          return;
        }
        this.keys.forward = true;
        if (this.onPlayerActivity) this.onPlayerActivity();
        break;
      case 'KeyS':
      case 'ArrowDown':
        if (this.isHoldingCD) {
          if (this.onStepTrackCD) this.onStepTrackCD(1);
          return;
        }
        this.keys.backward = true;
        if (this.onPlayerActivity) this.onPlayerActivity();
        break;
      case 'KeyA':
      case 'ArrowLeft':
        if (this.isCinemaActive) {
          if (this.onPrevStill) this.onPrevStill();
          return;
        }
        if (this.isHoldingCD) {
          if (this.onFlipCD) this.onFlipCD();
          return;
        }
        this.keys.left = true;
        if (this.onPlayerActivity) this.onPlayerActivity();
        break;
      case 'KeyD':
      case 'ArrowRight':
        if (this.isCinemaActive) {
          if (this.onNextStill) this.onNextStill();
          return;
        }
        if (this.isHoldingCD) {
          if (this.onFlipCD) this.onFlipCD();
          return;
        }
        this.keys.right = true;
        if (this.onPlayerActivity) this.onPlayerActivity();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = true;
        if (this.onPlayerActivity) this.onPlayerActivity();
        break;
      case 'KeyE':
        if (this.isCinemaActive || this.isHoldingCD) {
          this.isCinemaActive = false;
          this.isHoldingCD = false;
          this.prevMouseX = 0;
          this.prevMouseY = 0;
          if (this.onCancelAction) this.onCancelAction();
          this.requestLock();
        } else if (this.onInteract) {
          this.onInteract();
        }
        break;
      case 'KeyQ':
        if (this.isCinemaActive || this.isHoldingCD) {
          this.isCinemaActive = false;
          this.isHoldingCD = false;
          this.prevMouseX = 0;
          this.prevMouseY = 0;
          if (this.onCancelAction) this.onCancelAction();
          this.requestLock();
        }
        break;
      case 'Tab':
        // so com a mira presa: fora dela o Tab e do teclado, para andar pelos botoes
        if (!document.pointerLockElement) break;
        e.preventDefault();
        if (this.onToggleArchive) this.onToggleArchive();
        break;
      case 'KeyL':
        if (e.metaKey || e.ctrlKey || e.altKey) break;
        if (this.onToggleArchive) this.onToggleArchive();
        break;
      case 'KeyH':
        if (this.onToggleGuide) this.onToggleGuide();
        break;
      case 'Slash':
        // a tecla ? (Shift + /) abre a mesma ajuda que o H, como na Bateira
        if (e.key === '?' && this.onToggleGuide) this.onToggleGuide();
        break;
      case 'KeyF':
        if (this.onFlipCD) this.onFlipCD();
        break;
      case 'KeyR':
        if (this.isCinemaActive && this.onResetStillZoom) {
          this.onResetStillZoom();
        }
        break;
      case 'KeyM':
        if (this.isCinemaActive && this.onToggleVideoAudio) {
          this.onToggleVideoAudio();
        }
        break;
      default:
        break;
    }
    
    switch (e.code) {
      case 'Digit1':
      case 'Numpad1':
        if (!this.isCinemaActive && !this.isHoldingCD) {
          if (this.onSectorSelect) this.onSectorSelect(1);
        }
        break;
      case 'Digit2':
      case 'Numpad2':
        if (!this.isCinemaActive && !this.isHoldingCD) {
          if (this.onSectorSelect) this.onSectorSelect(2);
        }
        break;
      case 'Digit3':
      case 'Numpad3':
        if (!this.isCinemaActive && !this.isHoldingCD) {
          if (this.onSectorSelect) this.onSectorSelect(3);
        }
        break;
      case 'Digit4':
      case 'Numpad4':
        if (!this.isCinemaActive && !this.isHoldingCD) {
          if (this.onSectorSelect) this.onSectorSelect(4);
        }
        break;
      case 'BracketLeft':
        useAppStore.getState().stepDJFilter(-1);
        soundEngine.playTactileHoverTick();
        break;
      case 'BracketRight':
        useAppStore.getState().stepDJFilter(1);
        soundEngine.playTactileHoverTick();
        break;
      case 'Digit0':
      case 'Numpad0':
        if (!this.isCinemaActive && !this.isHoldingCD) {
          useAppStore.getState().resetDJFilter();
          soundEngine.playTactileHoverTick();
        }
        break;
      case 'Escape':
        if (this.isCinemaActive || this.isHoldingCD) {
          this.isCinemaActive = false;
          this.isHoldingCD = false;
          this.prevMouseX = 0;
          this.prevMouseY = 0;
          if (this.onCancelAction) this.onCancelAction();
          return;
        }
        if (this.onEscape) {
          this.onEscape();
        }
        if (this.isLocked) {
          this.exitLock();
        }
        break;
    }
  };

  public resumeAimControl(): void {
    this.isHoldingCD = false;
    this.isCinemaActive = false;
    this.prevMouseX = -1;
    this.prevMouseY = -1;
  }

  private handleKeyUp = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = false;
        break;
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    // Se estiver segurando o CD na mão, em modo cinema ou no modo acervo, NÃO captura rotação de câmera
    if (this.isHoldingCD || this.isCinemaActive || this.isArchiveActive) {
      this.isPointerDown = false;
      return;
    }

    // Não captura se o clique foi em um elemento de interface
    if ((e.target as HTMLElement).closest('button, aside, nav, .cd-viewmodel-hud-dock, .cinema-backdrop, .modal-backdrop, header, footer, [role="dialog"], .archive-portfolio-overlay')) {
      return;
    }

    if (e.button === 0) {
      this.isPointerDown = true;
      this.hasClickedCanvas = true; // Marca intenção: o usuário clicou no espaço 3D
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;

      // Se o usuário clicar no espaço 3D, solicita pointer lock para controle FPS livre
      if (!this.isLocked) {
        this.requestLock();
      }
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    // CRÍTICO: Quando segurando o CD, no cinema ou no acervo, a câmera de fundo NUNCA gira!
    if (this.isHoldingCD || this.isCinemaActive || this.isArchiveActive) {
      this.prevMouseX = -1;
      this.prevMouseY = -1;
      return;
    }

    if (this.isLocked) {
      // Modo FPS puro com Pointer Lock (Giro livre 360° sem esbarrar nas bordas da janela)
      const movementX = e.movementX || 0;
      const movementY = e.movementY || 0;

      this.yaw -= movementX * this.config.mouseSensitivity;
      this.pitch -= movementY * this.config.mouseSensitivity;
      this.pitch = Math.max(-0.72, Math.min(0.72, this.pitch));
      return;
    }

    // Modo Desbloqueado (Cursor livre):
    // Se o usuário estiver arrastando com botão esquerdo no canvas 3D (clique-e-arraste de transição):
    if (this.isPointerDown) {
      const target = e.target as HTMLElement | null;
      const isInteractiveUI = !!target?.closest?.('header, nav, aside, button, a, [role="dialog"], input, select, textarea, .modal-backdrop');
      if (isInteractiveUI) {
        this.prevMouseX = e.clientX;
        this.prevMouseY = e.clientY;
        return;
      }

      let moveX = 0;
      let moveY = 0;

      if (this.prevMouseX !== -1 && this.prevMouseY !== -1) {
        const dx = e.clientX - this.prevMouseX;
        const dy = e.clientY - this.prevMouseY;
        if (Math.abs(dx) < 150 && Math.abs(dy) < 150) {
          moveX = dx;
          moveY = dy;
        }
      }

      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;

      if (moveX !== 0 || moveY !== 0) {
        this.yaw -= moveX * this.config.mouseSensitivity * 1.25;
        this.pitch -= moveY * this.config.mouseSensitivity * 1.25;
        this.pitch = Math.max(-0.72, Math.min(0.72, this.pitch));
      }
    } else {
      this.prevMouseX = e.clientX;
      this.prevMouseY = e.clientY;
    }
  };

  private handleMouseUp = (): void => {
    this.isPointerDown = false;
  };

  private touchStartTime = 0;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchMoved = false;

  private handleTouchStart = (e: TouchEvent): void => {
    if (this.isCinemaActive || this.isArchiveActive) return;

    // Se o toque iniciou sobre a interface de navegação/botões/modais, deixa a UI nativa processar
    const target = e.target as HTMLElement | null;
    const isUI = !!target?.closest?.('header, nav, aside, button, a, [role="dialog"], input, select, textarea, .modal-backdrop, .mobile-curatorial-island, .mobile-floating-utilities, .mobile-drawer-sheet');
    if (isUI) return;

    // Se estiver segurando o CD na mão, mantém toque focado no estojo
    if (this.isHoldingCD) {
      if (e.touches.length === 1) {
        this.touchStartX = e.touches[0].clientX;
        this.touchStartY = e.touches[0].clientY;
        this.touchStartTime = performance.now();
        this.touchMoved = false;
        this.isPointerDown = true;
      }
      return;
    }

    const screenWidth = window.innerWidth;

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      const isLeftSide = touch.clientX < screenWidth * 0.52;

      // Toque na metade esquerda: Ativa o Joystick Virtual Flutuante de Caminhada
      if (this.moveTouchId === null && isLeftSide) {
        this.moveTouchId = touch.identifier;
        this.moveOriginX = touch.clientX;
        this.moveOriginY = touch.clientY;
        this.touchMoveVector.x = 0;
        this.touchMoveVector.z = 0;

        this.tapCandidate = {
          id: touch.identifier,
          startX: touch.clientX,
          startY: touch.clientY,
          startTime: performance.now(),
          moved: false
        };

        if (this.onTouchJoystickChange) {
          this.onTouchJoystickChange({
            active: true,
            originX: touch.clientX,
            originY: touch.clientY,
            currentX: touch.clientX,
            currentY: touch.clientY,
            deltaX: 0,
            deltaY: 0
          });
        }
      } else if (this.lookTouchId === null) {
        // Metade direita: Controle de Visão/Olhar da Câmera
        this.lookTouchId = touch.identifier;
        this.lookPrevX = touch.clientX;
        this.lookPrevY = touch.clientY;

        if (!this.tapCandidate) {
          this.tapCandidate = {
            id: touch.identifier,
            startX: touch.clientX,
            startY: touch.clientY,
            startTime: performance.now(),
            moved: false
          };
        }
      }
    }

    this.isPointerDown = true;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.isCinemaActive || this.isArchiveActive || this.isHoldingCD) return;

    const maxRadius = 46.0;

    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i];

      // Caso 1: Dedo do Joystick Virtual de Movimento (Caminhar / Andar)
      if (touch.identifier === this.moveTouchId) {
        const rawDx = touch.clientX - this.moveOriginX;
        const rawDy = touch.clientY - this.moveOriginY;
        const dist = Math.hypot(rawDx, rawDy);

        if (dist > 7 && this.tapCandidate?.id === touch.identifier) {
          this.tapCandidate.moved = true;
        }

        if (dist > 10 && this.isGliding) {
          this.stopGlide();
        }

        const angle = Math.atan2(rawDy, rawDx);
        const clampedDist = Math.min(dist, maxRadius);
        const knobX = this.moveOriginX + Math.cos(angle) * clampedDist;
        const knobY = this.moveOriginY + Math.sin(angle) * clampedDist;

        // Normalização analógica suave com deadzone de 5px
        const normX = clampedDist > 5 ? (Math.cos(angle) * (clampedDist / maxRadius)) : 0;
        const normZ = clampedDist > 5 ? (-Math.sin(angle) * (clampedDist / maxRadius)) : 0;

        this.touchMoveVector.x = normX;
        this.touchMoveVector.z = normZ;

        if (this.onTouchJoystickChange) {
          this.onTouchJoystickChange({
            active: true,
            originX: this.moveOriginX,
            originY: this.moveOriginY,
            currentX: knobX,
            currentY: knobY,
            deltaX: normX,
            deltaY: normZ
          });
        }
      }

      // Caso 2: Dedo de Orientação da Câmera (Olhar / Girar)
      if (touch.identifier === this.lookTouchId) {
        const deltaX = touch.clientX - this.lookPrevX;
        const deltaY = touch.clientY - this.lookPrevY;

        if (Math.hypot(deltaX, deltaY) > 7 && this.tapCandidate?.id === touch.identifier) {
          this.tapCandidate.moved = true;
        }

        this.lookPrevX = touch.clientX;
        this.lookPrevY = touch.clientY;

        this.yaw -= deltaX * this.config.mouseSensitivity * 1.5;
        this.pitch -= deltaY * this.config.mouseSensitivity * 1.5;
        this.pitch = Math.max(-0.68, Math.min(0.68, this.pitch));
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    if (this.isHoldingCD) {
      this.isPointerDown = false;
      const elapsed = performance.now() - this.touchStartTime;
      if (!this.touchMoved && elapsed < 350 && this.onTouchTap) {
        const clientX = e.changedTouches?.[0]?.clientX ?? this.touchStartX;
        const clientY = e.changedTouches?.[0]?.clientY ?? this.touchStartY;
        this.onTouchTap(clientX, clientY);
      }
      return;
    }

    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];

      // Finaliza o Joystick de Movimento
      if (touch.identifier === this.moveTouchId) {
        this.moveTouchId = null;
        this.touchMoveVector.x = 0;
        this.touchMoveVector.z = 0;
        if (this.onTouchJoystickChange) {
          this.onTouchJoystickChange(null);
        }
      }

      // Finaliza o dedo de visão
      if (touch.identifier === this.lookTouchId) {
        this.lookTouchId = null;
      }

      // Se foi um toque limpo e rápido (tap sem arrasto), aciona a ação tátil (Tap-to-Walk ou Abrir Obra)
      if (this.tapCandidate && this.tapCandidate.id === touch.identifier) {
        const elapsed = performance.now() - this.tapCandidate.startTime;
        if (!this.tapCandidate.moved && elapsed < 360 && this.onTouchTap) {
          this.onTouchTap(touch.clientX, touch.clientY);
        }
        this.tapCandidate = null;
      }
    }

    if (e.touches.length === 0) {
      this.isPointerDown = false;
      this.moveTouchId = null;
      this.lookTouchId = null;
      this.touchMoveVector.x = 0;
      this.touchMoveVector.z = 0;
      if (this.onTouchJoystickChange) {
        this.onTouchJoystickChange(null);
      }
    }
  };

  private handleDeviceOrientation = (e: DeviceOrientationEvent): void => {
    if (!this.isGyroActive || this.isHoldingCD || this.isCinemaActive || this.isArchiveActive) return;
    if (e.beta === null) return;

    if (!this.gyroCalibrated) {
      this.gyroBaseAlpha = e.alpha ?? 0;
      this.gyroBaseBeta = e.beta;
      this.gyroBaseGamma = e.gamma ?? 0;
      this.gyroCalibrated = true;
      return;
    }

    // 1. Pitch (Inclinação vertical: olhar para cima/teto ou para baixo/chão)
    const deltaBeta = e.beta - this.gyroBaseBeta;
    const clampedBeta = Math.max(-60, Math.min(60, deltaBeta));
    this.gyroTargetPitch = THREE.MathUtils.degToRad(clampedBeta) * 0.9;

    // 2. Yaw (Giro horizontal 360° pelo salão do pavilhão)
    if (e.alpha !== null) {
      let deltaAlpha = e.alpha - this.gyroBaseAlpha;
      // Normalização angular -180 a +180 para rotação contínua sem saltos
      while (deltaAlpha > 180) deltaAlpha -= 360;
      while (deltaAlpha < -180) deltaAlpha += 360;
      const yawFromAlpha = -THREE.MathUtils.degToRad(deltaAlpha);
      const yawFromGamma = (e.gamma !== null)
        ? THREE.MathUtils.degToRad(Math.max(-45, Math.min(45, e.gamma - this.gyroBaseGamma))) * 0.35
        : 0;
      this.gyroTargetYaw = yawFromAlpha + yawFromGamma;
    } else if (e.gamma !== null) {
      // Fallback em navegadores que não reportam alpha absoluto
      const deltaGamma = e.gamma - this.gyroBaseGamma;
      this.gyroTargetYaw = THREE.MathUtils.degToRad(Math.max(-60, Math.min(60, deltaGamma))) * 0.9;
    }
  };

  private wheelCDAccumulator = 0;
  private lastCDWheelTime = 0;

  private handleWheel = (e: WheelEvent): void => {
    if (this.isHoldingCD) {
      // Quando estiver segurando o CD na mão, o scroll da roda navega pelas faixas de forma suave e calibrada
      e.preventDefault();
      const now = performance.now();
      this.wheelCDAccumulator += e.deltaY;
      if (Math.abs(this.wheelCDAccumulator) >= 35 || (now - this.lastCDWheelTime > 160 && Math.abs(this.wheelCDAccumulator) > 6)) {
        const step = this.wheelCDAccumulator > 0 ? 1 : -1;
        this.wheelCDAccumulator = 0;
        this.lastCDWheelTime = now;
        if (this.onScrollCD) {
          this.onScrollCD(step);
        }
      }
    } else if (!this.isCinemaActive && !this.isArchiveActive) {
      // Quando livre no espaço, roda do mouse permite deslizar suavemente pelo eixo Z (calibrado para Trackpad de Mac e Mouse)
      e.preventDefault();
      const clampedDelta = Math.max(-100, Math.min(100, e.deltaY));
      const force = clampedDelta * 0.009; // Scroll mais responsivo e suave
      this.velocity.z += force;
    }
  };

  public isMoving(): boolean {
    return this.velocity.lengthSq() > 0.05 || this.isGliding;
  }

  /**
   * Empurra o ponto (x, z) para fora de cada caixa e circulo, e para dentro dos limites.
   * Devolve tambem a normal do ultimo contato, para tirar da velocidade o que empurra contra a superficie.
   */
  private empurrar(p: { x: number; z: number }, normais?: { x: number; z: number }[]): void {
    const R = this.raio;
    for (let volta = 0; volta < 3; volta++) {
      let mexeu = false;
      for (const c of this.colliders) {
        const cs = Math.cos(c.rot), sn = Math.sin(c.rot);
        const dx = p.x - c.x, dz = p.z - c.z;
        // para o espaco da caixa (giro em y do three: x' = x cos + z sen ... inverso)
        const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
        const qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz));
        let nx = lx - qx, nz = lz - qz; const d = Math.hypot(nx, nz);
        if (d >= R) continue;
        let fundo: number;
        if (d > 1e-6) { nx /= d; nz /= d; fundo = R - d; }
        else {
          // o centro ja esta dentro: sai pelo lado mais perto
          const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz);
          if (ex < ez) { nx = Math.sign(lx) || 1; nz = 0; fundo = ex + R; } else { nx = 0; nz = Math.sign(lz) || 1; fundo = ez + R; }
        }
        const wx = nx * cs + nz * sn, wz = -nx * sn + nz * cs;
        p.x += wx * fundo; p.z += wz * fundo; normais?.push({ x: wx, z: wz }); mexeu = true;
      }
      for (const o of this.obstacles) {
        const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), r = o.radius + R * 0.5;
        if (d >= r) continue;
        const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0;
        p.x = o.x + nx * r; p.z = o.z + nz * r; normais?.push({ x: nx, z: nz }); mexeu = true;
      }
      const cx = Math.max(this.config.minX, Math.min(this.config.maxX, p.x)), cz = Math.max(this.config.minZ, Math.min(this.config.maxZ, p.z));
      if (cx !== p.x) { normais?.push({ x: cx > p.x ? 1 : -1, z: 0 }); p.x = cx; }
      if (cz !== p.z) { normais?.push({ x: 0, z: cz > p.z ? 1 : -1 }); p.z = cz; }
      if (!mexeu) break;
    }
  }

  /** um lugar livre perto de (x, z) */
  public livrar(x: number, z: number): { x: number; z: number } {
    const p = { x, z }; this.empurrar(p); return p;
  }

  /** resolve o contato do visitante; com `deslizar`, a velocidade perde so a parte que vai contra a superficie */
  private colidir(deslizar = false): void {
    const p = { x: this.position.x, z: this.position.z }, normais: { x: number; z: number }[] = [];
    this.empurrar(p, normais);
    this.position.x = p.x; this.position.z = p.z;
    if (deslizar) for (const n of normais) {
      const vn = this.velocity.x * n.x + this.velocity.z * n.z;
      if (vn < 0) { this.velocity.x -= vn * n.x; this.velocity.z -= vn * n.z; }
    }
  }

  /**
   * Atualização a cada frame do motor físico (delta time em segundos)
   */
  public update(delta: number): void {
    if (this.isCinemaActive || this.isHoldingCD || this.isArchiveActive) {
      this.velocity.set(0, 0, 0);
      this.forwardHoldTime = 0;
      if ((this.isHoldingCD || this.isArchiveActive) && this.isLocked) {
        this.exitLock();
      }
      return;
    }

    // 1. Atualização do Vôo Cinemático Suave (Glide para Waypoints / Obras)
    if (this.isGliding && this.glideTarget) {
      const dist = Math.hypot(this.position.x - this.glideTarget.x, this.position.z - this.glideTarget.z);
      const k = 1 - Math.exp(-delta * 5.6);
      const ax = this.position.x, az = this.position.z;
      this.position.x = THREE.MathUtils.lerp(this.position.x, this.glideTarget.x, k);
      this.position.z = THREE.MathUtils.lerp(this.position.z, this.glideTarget.z, k);
      this.colidir();
      // algo no caminho: em vez de forcar contra o objeto (e tremer), para onde chegou
      const andou = Math.hypot(this.position.x - ax, this.position.z - az);
      this.glideParado = dist > 0.12 && andou < Math.max(0.002, dist * k * 0.25) ? this.glideParado + delta : 0;

      if (this.glideTarget.targetYaw !== undefined) {
        let diffYaw = this.glideTarget.targetYaw - this.yaw;
        while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
        while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
        this.yaw += diffYaw * 0.09;
      }

      if (dist < 0.12 || this.glideParado > 0.2) {
        this.isGliding = false;
        this.glideTarget = null;
      }
    }

    // Aceleração Contínua de Passada (Dynamic Stride):
    // Ao segurar W continuamente por mais de 0.8s, o passo do visitante ganha
    // embalo suave (até 1.85x), permitindo cruzar o corredor com dinamismo
    // sem exigir botões/teclas extras (Shift/Corrida). Ao soltar, reseta imediatamente.
    if (this.keys.forward && !this.keys.backward) {
      this.forwardHoldTime += delta;
    } else {
      this.forwardHoldTime = Math.max(0, this.forwardHoldTime - delta * 4.0);
    }

    const strideMultiplier = this.forwardHoldTime > 0.8
      ? Math.min(1.85, 1.0 + (this.forwardHoldTime - 0.8) * 0.85)
      : 1.0;

    const currentSpeed = this.config.walkSpeed * strideMultiplier * (this.keys.sprint ? this.config.sprintMultiplier : 1.0);

    // Vetores direcionais baseados no ângulo Yaw da câmera
    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    // Entrada direcional
    let moveDirX = 0;
    let moveDirZ = 0;

    if (this.keys.forward) {
      moveDirX += forwardX;
      moveDirZ += forwardZ;
      if (this.isGliding) this.stopGlide();
    }
    if (this.keys.backward) {
      moveDirX -= forwardX;
      moveDirZ -= forwardZ;
      if (this.isGliding) this.stopGlide();
    }
    if (this.keys.left) {
      moveDirX -= rightX;
      moveDirZ -= rightZ;
      if (this.isGliding) this.stopGlide();
    }
    if (this.keys.right) {
      moveDirX += rightX;
      moveDirZ += rightZ;
      if (this.isGliding) this.stopGlide();
    }

    // Entrada Analógica Tátil Touchscreen (Joystick Virtual / Polegar)
    const touchLen = Math.hypot(this.touchMoveVector.x, this.touchMoveVector.z);
    if (touchLen > 0.04) {
      if (this.isGliding) this.stopGlide();
      // Entrada proporcional analógica (direção do joystick combinada com o yaw da câmera)
      moveDirX += forwardX * this.touchMoveVector.z + rightX * this.touchMoveVector.x;
      moveDirZ += forwardZ * this.touchMoveVector.z + rightZ * this.touchMoveVector.x;
      useAppStore.getState().setHasPlayerMoved(true);
    }

    // Normaliza vetor de movimento se houver movimento diagonal
    const len = Math.hypot(moveDirX, moveDirZ);
    if (len > 0.001) {
      const speedScale = touchLen > 0.04 && !this.keys.forward && !this.keys.backward && !this.keys.left && !this.keys.right
        ? Math.min(1.0, touchLen)
        : 1.0;
      moveDirX /= len;
      moveDirZ /= len;

      this.velocity.x += moveDirX * currentSpeed * speedScale * delta * 4;
      this.velocity.z += moveDirZ * currentSpeed * speedScale * delta * 4;
    }

    // Aplica fricção / amortecimento
    this.velocity.x *= this.config.friction;
    this.velocity.z *= this.config.friction;

    // Atualiza posição do jogador
    this.position.x += this.velocity.x * delta;
    this.position.z += this.velocity.z * delta;

    this.colidir(true);

    // Head bobbing e detecção de passos
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    if (speed > 0.4 && !this.isGliding) {
      const bobFreq = this.keys.sprint ? 12.0 : 8.5;
      this.stepTimer += delta * bobFreq;
      this.headBobY = Math.sin(this.stepTimer) * this.config.bobIntensity;
      this.headBobX = Math.cos(this.stepTimer * 0.5) * (this.config.bobIntensity * 0.5);

      // Dispara som tátil de passo no piso de concreto
      const now = performance.now();
      if (Math.sin(this.stepTimer) < -0.94 && now - this.lastFootstepTime > 280) {
        soundEngine.playFootstepSound();
        this.lastFootstepTime = now;
      }
    } else {
      this.headBobY = THREE.MathUtils.lerp(this.headBobY, 0, 0.15);
      this.headBobX = THREE.MathUtils.lerp(this.headBobX, 0, 0.15);
    }

    // Amortecimento do Giroscópio
    if (this.isGyroActive) {
      this.curGyroPitch = THREE.MathUtils.lerp(this.curGyroPitch, this.gyroTargetPitch, 0.12);
      this.curGyroYaw = THREE.MathUtils.lerp(this.curGyroYaw, this.gyroTargetYaw, 0.12);
    } else {
      this.curGyroPitch = THREE.MathUtils.lerp(this.curGyroPitch, 0, 0.15);
      this.curGyroYaw = THREE.MathUtils.lerp(this.curGyroYaw, 0, 0.15);
    }

    // Aplica na câmera Three.js
    this.camera.position.x = this.position.x + this.headBobX;
    this.camera.position.y = 0.0 + this.headBobY; // Altura padrão dos olhos
    this.camera.position.z = this.position.z;

    // Aplica rotações Euler somando a navegação com o sensor de movimento
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw + this.curGyroYaw;
    this.camera.rotation.x = this.pitch + this.curGyroPitch;
  }
}

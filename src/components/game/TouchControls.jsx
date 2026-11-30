/**
 * TOUCH CONTROLS — feeds the same virtual actions as the keyboard.
 * Supports left/right-handed mode, haptics, opacity/size scaling, and auto-hide with keyboard/gamepad.
 * Includes PAUSE button and landscape/portrait responsive repositioning.
 */
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ArrowUp,
  Repeat2,
  X,
  Smartphone,
  RotateCcw,
  Pause,
  Activity,
} from "lucide-react";

function PadButton({ engine, action, label, icon: Icon, className = "", onFirstInput, hapticsEnabled = false }) {
  const press = (down) => {
    engine?.current?.input?.setVirtual(action, down);
    if (down && hapticsEnabled && navigator.vibrate) {
      navigator.vibrate(action === "jump" || action === "dash" ? 30 : 15);
    }
  };

  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        onFirstInput?.();
        press(true);
      }}
      onPointerUp={(event) => {
        event.preventDefault();
        press(false);
      }}
      onPointerLeave={() => press(false)}
      onPointerCancel={() => press(false)}
      onLostPointerCapture={() => press(false)}
      onContextMenu={(event) => event.preventDefault()}
      className={`pointer-events-auto relative flex touch-none select-none flex-col items-center justify-center gap-1 border border-white/25 bg-[#0a0d1c]/75 text-white backdrop-blur-sm active:border-[#4be3ff] active:bg-[#4be3ff]/25 ${className}`}
    >
      <Icon className="h-5 w-5" />
      <span className="pa-pixel text-[6px] text-white/60">{label}</span>
    </button>
  );
}

function AnalogStick({ engine, onFirstInput, hapticsEnabled = false, size = 96 }) {
  const stickRef = useRef(null);
  const activePointer = useRef(null);
  const origin = useRef(null);
  const lastHaptics = useRef({ x: 0, y: 0 });
  const [axis, setAxis] = useState({ x: 0, y: 0 });

  const release = () => {
    const input = engine?.current?.input;
    ["left", "right", "up", "down"].forEach((action) => input?.setVirtual(action, false));
    activePointer.current = null;
    setAxis({ x: 0, y: 0 });
  };

  const update = (event) => {
    const bounds = stickRef.current?.getBoundingClientRect();
    if (!bounds) return;
    const radius = bounds.width * 0.36;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    const drag = Math.max(0, length - 7);
    const adjusted = Math.max(0, drag / Math.max(1, radius - 7));
    const x = adjusted < 0.12 ? 0 : (dx * scale / radius);
    const y = adjusted < 0.12 ? 0 : (dy * scale / radius);

    setAxis({ x, y });
    const input = engine?.current?.input;
    input?.setVirtual("left", x < -0.32);
    input?.setVirtual("right", x > 0.32);
    input?.setVirtual("up", y < -0.4);
    input?.setVirtual("down", y > 0.4);

    if (hapticsEnabled && navigator.vibrate) {
      const hx = Math.round(x * 10);
      const hy = Math.round(y * 10);
      if (hx !== lastHaptics.current.x || hy !== lastHaptics.current.y) {
        lastHaptics.current = { x: hx, y: hy };
        navigator.vibrate(5);
      }
    }
  };

  return (
    <div
      ref={stickRef}
      role="application"
      aria-label="Analog movement stick"
      onPointerDown={(event) => {
        event.preventDefault();
        if (activePointer.current !== null) return;
        activePointer.current = event.pointerId;
        const bounds = event.currentTarget.getBoundingClientRect();
        origin.current = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
        event.currentTarget.setPointerCapture(event.pointerId);
        onFirstInput?.();
        update(event);
      }}
      onPointerMove={(event) => {
        if (activePointer.current === event.pointerId) update(event);
      }}
      onPointerUp={(event) => {
        if (activePointer.current === event.pointerId) release();
      }}
      onPointerCancel={release}
      className="pointer-events-auto relative touch-none rounded-full border border-white/35 bg-[#0a0d1c]/65 shadow-[0_0_24px_rgba(75,227,255,0.16)] backdrop-blur-sm"
      style={{ width: size, height: size }}
    >
      <span className="pointer-events-none absolute inset-[20%] rounded-full border border-white/15" />
      <span
        className="pointer-events-none absolute h-[42%] w-[42%] rounded-full border border-[#4be3ff]/70 bg-[#4be3ff]/30 shadow-[0_0_14px_rgba(75,227,255,0.25)]"
        style={{ left: `${50 + axis.x * 32}%`, top: `${50 + axis.y * 32}%`, transform: "translate(-50%, -50%)" }}
      />
    </div>
  );
}

function Dpad({ engine, onFirstInput, hapticsEnabled = false, size = 96 }) {
  const btnSize = Math.round(size * 0.44);
  const gap = Math.round(size * 0.03);
  const lastDir = useRef(null);

  const press = (action, down) => {
    engine?.current?.input?.setVirtual(action, down);
    if (down && hapticsEnabled && navigator.vibrate) {
      navigator.vibrate(15);
    }
  };

  return (
    <div className="pointer-events-auto grid grid-cols-3 grid-rows-3" style={{ gap }}>
      <span />
      <button
        type="button"
        aria-label="UP"
        onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); onFirstInput?.(); press("up", true); }}
        onPointerUp={(event) => { event.preventDefault(); press("up", false); }}
        onPointerLeave={() => press("up", false)}
        onPointerCancel={() => press("up", false)}
        onLostPointerCapture={() => press("up", false)}
        onContextMenu={(event) => event.preventDefault()}
        className="pointer-events-auto relative flex touch-none select-none flex-col items-center justify-center gap-1 border border-white/25 bg-[#0a0d1c]/75 text-white backdrop-blur-sm active:border-[#4be3ff] active:bg-[#4be3ff]/25 rounded-sm"
        style={{ width: btnSize, height: btnSize }}
      >
        <ArrowUp className="h-5 w-5" />
        <span className="pa-pixel text-[6px] text-white/60">UP</span>
      </button>
      <span />
      <button
        type="button"
        aria-label="LEFT"
        onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); onFirstInput?.(); press("left", true); }}
        onPointerUp={(event) => { event.preventDefault(); press("left", false); }}
        onPointerLeave={() => press("left", false)}
        onPointerCancel={() => press("left", false)}
        onLostPointerCapture={() => press("left", false)}
        onContextMenu={(event) => event.preventDefault()}
        className="pointer-events-auto relative flex touch-none select-none flex-col items-center justify-center gap-1 border border-white/25 bg-[#0a0d1c]/75 text-white backdrop-blur-sm active:border-[#4be3ff] active:bg-[#4be3ff]/25 rounded-sm"
        style={{ width: btnSize, height: btnSize }}
      >
        <ChevronLeft className="h-5 w-5" />
        <span className="pa-pixel text-[6px] text-white/60">LEFT</span>
      </button>
      <span className="rounded-full border border-white/15 bg-[#0a0d1c]/40" style={{ width: btnSize, height: btnSize }} />
      <button
        type="button"
        aria-label="RIGHT"
        onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); onFirstInput?.(); press("right", true); }}
        onPointerUp={(event) => { event.preventDefault(); press("right", false); }}
        onPointerLeave={() => press("right", false)}
        onPointerCancel={() => press("right", false)}
        onLostPointerCapture={() => press("right", false)}
        onContextMenu={(event) => event.preventDefault()}
        className="pointer-events-auto relative flex touch-none select-none flex-col items-center justify-center gap-1 border border-white/25 bg-[#0a0d1c]/75 text-white backdrop-blur-sm active:border-[#4be3ff] active:bg-[#4be3ff]/25 rounded-sm"
        style={{ width: btnSize, height: btnSize }}
      >
        <ChevronRight className="h-5 w-5" />
        <span className="pa-pixel text-[6px] text-white/60">RIGHT</span>
      </button>
      <span />
      <span />
      <span />
    </div>
  );
}

export default function TouchControls({
  engine,
  hud,
  enabled = true,
  controlMode = "joystick",
  handedness = "right",
  hapticsEnabled = false,
  onControlModeChange,
  onHandednessChange,
  onHapticsChange,
  onAutoHideChange,
  autoHide = false,
  // New settings for opacity and size
  touchOpacity = 0.75,
  touchSize = "standard",
  touchIdleOpacity = 0.4,
  onTouchOpacityChange,
  onTouchSizeChange,
  onTouchIdleOpacityChange,
  onFirstInput,
  onPause,
}) {
  const [showControls, setShowControls] = useState(true);
  const [inputDetected, setInputDetected] = useState({ keyboard: false, gamepad: false });
  const [isIdle, setIsIdle] = useState(false);
  const idleTimerRef = useRef(null);
  // Orientation state for responsive layout
  const [isPortrait, setIsPortrait] = useState(false);

  // Reset idle timer on any pointer interaction
  const resetIdleTimer = () => {
    setIsIdle(false);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => setIsIdle(true), 3000); // 3s idle -> fade
  };

  // Detect orientation changes
  useEffect(() => {
    const checkOrientation = () => {
      const isPortraitMode = window.innerHeight > window.innerWidth;
      setIsPortrait(isPortraitMode);
    };
    checkOrientation();
    window.addEventListener("resize", checkOrientation);
    window.addEventListener("orientationchange", checkOrientation);
    return () => {
      window.removeEventListener("resize", checkOrientation);
      window.removeEventListener("orientationchange", checkOrientation);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = () => setInputDetected((prev) => ({ ...prev, keyboard: true }));
    const onGamepadConnected = () => setInputDetected((prev) => ({ ...prev, gamepad: true }));
    const onGamepadDisconnected = () => {
      const gamepads = navigator.getGamepads();
      const hasGamepad = Array.from(gamepads).some((gp) => gp !== null);
      setInputDetected((prev) => ({ ...prev, gamepad: hasGamepad }));
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("gamepadconnected", onGamepadConnected);
    window.addEventListener("gamepaddisconnected", onGamepadDisconnected);

    const gamepads = navigator.getGamepads();
    setInputDetected({
      keyboard: false,
      gamepad: Array.from(gamepads).some((gp) => gp !== null),
    });

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("gamepadconnected", onGamepadConnected);
      window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (autoHide && (inputDetected.keyboard || inputDetected.gamepad)) {
      setShowControls(false);
    } else {
      setShowControls(true);
    }
  }, [autoHide, inputDetected]);

  if (!enabled || !showControls) {
    return autoHide && !showControls ? (
      <div className="pa-touch-only pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute bottom-3 left-3 flex flex-col items-start gap-2"
          style={{
            bottom: "calc(env(safe-area-inset-bottom) + 80px)", // Extra padding for Netlify badge
            left: "calc(env(safe-area-inset-left) + 12px)",
          }}
        >
          <button
            type="button"
            onClick={() => onAutoHideChange?.(false)}
            className="pointer-events-auto min-h-12 touch-none border border-white/25 bg-[#0a0d1c]/80 px-3 text-left pa-pixel text-[7px] text-white/85"
            aria-label="Show touch controls"
          >
            <Smartphone className="h-3 w-3 mr-1" /> SHOW CONTROLS
          </button>
        </div>
      </div>
    ) : null;
  }

  const isLeftHanded = handedness === "left";
  const movementSide = isLeftHanded ? "left-3" : "right-3";
  const movementSideStyle = isLeftHanded
    ? { left: "calc(env(safe-area-inset-left) + 12px)", right: "auto" }
    : { right: "calc(env(safe-area-inset-right) + 12px)", left: "auto" };
  const actionSide = isLeftHanded ? "right-3" : "left-3";
  const actionSideStyle = isLeftHanded
    ? { right: "calc(env(safe-area-inset-right) + 12px)", left: "auto" }
    : { left: "calc(env(safe-area-inset-left) + 12px)", right: "auto" };

  // Size multipliers for touch controls
  const sizeMultipliers = { compact: 0.85, standard: 1.15, large: 1.3 };
  const sizeMult = sizeMultipliers[touchSize] || 1.15;

  // Base button sizes (will be multiplied by sizeMult) - INCREASED for better touch targets
  const stickSize = Math.round(110 * sizeMult);
  const actionBtnSize = Math.round(56 * sizeMult);
  const fireBtnSize = Math.round(64 * sizeMult);
  const jumpBtnSize = Math.round(68 * sizeMult);
  const gapSize = Math.round(10 * sizeMult);

  // Opacity: fade when idle
  const currentOpacity = isIdle ? touchIdleOpacity : touchOpacity;

  // Pause button handler
  const handlePause = () => {
    onPause?.();
    if (hapticsEnabled && navigator.vibrate) navigator.vibrate(30);
  };

  return (
    <div className="pa-touch-only pointer-events-none absolute inset-0 z-20" style={{ opacity: currentOpacity }}>
      {/* PAUSE button - top right, always accessible */}
      <button
        type="button"
        onClick={handlePause}
        aria-label="Pause"
        className="pointer-events-auto absolute top-3 right-3 z-30 grid h-12 w-12 place-items-center border border-white/25 bg-[#0a0d1c]/80 text-white/85 backdrop-blur-sm rounded-full active:border-[#4be3ff] active:bg-[#4be3ff]/25"
        style={{
          top: "calc(env(safe-area-inset-top) + 12px)",
          right: "calc(env(safe-area-inset-right) + 12px)",
        }}
        onPointerDown={resetIdleTimer}
      >
        <Pause className="h-6 w-6" />
      </button>

      {/* Movement controls - left side (or right for left-handed) */}
      <div
        className={`absolute bottom-3 ${movementSide} flex flex-col items-start gap-2 ${isLeftHanded ? "items-end" : ""}`}
        style={{
          bottom: "calc(env(safe-area-inset-bottom) + 80px)", // Extra padding for Netlify badge
          ...movementSideStyle,
        }}
        onPointerDown={resetIdleTimer}
        onPointerMove={resetIdleTimer}
      >
        {controlMode === "joystick" ? (
          <AnalogStick
            engine={engine}
            onFirstInput={onFirstInput}
            hapticsEnabled={hapticsEnabled}
            size={stickSize}
          />
        ) : (
          <Dpad engine={engine} onFirstInput={onFirstInput} hapticsEnabled={hapticsEnabled} size={stickSize} />
        )}
      </div>

      {/* Action buttons - right side (or left for left-handed): VOID, SWAP, DASH, FIRE, JUMP, RELOAD */}
      <div
        className={`absolute ${actionSide} flex items-end gap-[${gapSize}px] ${isLeftHanded ? "flex-row-reverse" : ""}`}
        style={{
          bottom: `calc(env(safe-area-inset-bottom) + ${70 + gapSize}px)`,
          ...actionSideStyle,
        }}
        onPointerDown={resetIdleTimer}
        onPointerMove={resetIdleTimer}
      >
        {/* Void button - top of cluster, distinct color */}
        <PadButton
          engine={engine}
          action="void"
          label="VOID"
          icon={Activity}
          className={`h-[${actionBtnSize}px] w-[${actionBtnSize}px] rounded-full border-2 ${hud?.voidActive ? "border-[#ff3d8b] bg-[#ff3d8b]/30" : "border-white/25 bg-[#0a0d1c]/75"}`}
          onFirstInput={onFirstInput}
          hapticsEnabled={hapticsEnabled}
        />
        {/* Outer column: SWAP (top) and DASH (bottom) */}
        <div className="flex flex-col" style={{ gap: `${gapSize}px` }}>
          <PadButton engine={engine} action="swap" label="SWAP" icon={Repeat2} className={`h-[${actionBtnSize}px] w-[${actionBtnSize}px] rounded-full`} onFirstInput={onFirstInput} hapticsEnabled={hapticsEnabled} />
          <PadButton engine={engine} action="dash" label="DASH" icon={X} className={`h-[${actionBtnSize}px] w-[${actionBtnSize}px] rounded-full`} onFirstInput={onFirstInput} hapticsEnabled={hapticsEnabled} />
        </div>
        {/* Center: FIRE - primary action */}
        <PadButton engine={engine} action="fire" label="FIRE" icon={Crosshair} className={`h-[${fireBtnSize}px] w-[${fireBtnSize}px] rounded-full`} onFirstInput={onFirstInput} hapticsEnabled={hapticsEnabled} />
        {/* Inner: JUMP - slightly larger for comfort */}
        <PadButton engine={engine} action="jump" label="JUMP" icon={ArrowUp} className={`h-[${jumpBtnSize}px] w-[${jumpBtnSize}px] rounded-full`} onFirstInput={onFirstInput} hapticsEnabled={hapticsEnabled} />
        {/* RELOAD/HEAL - integrated into cluster, smaller */}
        <PadButton engine={engine} action="reload" label="RELOAD" icon={RotateCcw} className={`h-[${actionBtnSize}px] w-[${actionBtnSize}px] rounded-full`} onFirstInput={onFirstInput} hapticsEnabled={hapticsEnabled} />
      </div>

      {/* Orientation hint for portrait mode - show briefly */}
      {isPortrait && !isIdle && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-10 animate-fade-in animate-fade-out" style={{ animationDelay: "2s", bottom: "calc(env(safe-area-inset-bottom) + 80px)" }}>
          <div className="pa-panel px-3 py-1.5 bg-[#05060d]/90 border border-white/10">
            <span className="pa-pixel text-[6px] text-[#c6d2f2]/70">
              {isLeftHanded ? "← JUMP  ·  → FIRE" : "← FIRE  ·  → JUMP"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
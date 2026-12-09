import {
  HUNT_CUE_PRECEDENCE,
  type HuntCueEvent,
  type HuntCueKind,
} from '../engine/huntTimer'

export interface LiveSessionPreferences {
  sound_enabled: boolean
  vibration_enabled: boolean
  voice_enabled: boolean
}

export const DEFAULT_LIVE_SESSION_PREFERENCES: Readonly<LiveSessionPreferences> =
  {
    sound_enabled: true,
    vibration_enabled: true,
    voice_enabled: true,
  }

export function createDefaultLiveSessionPreferences(): LiveSessionPreferences {
  return { ...DEFAULT_LIVE_SESSION_PREFERENCES }
}

export interface OutdoorFeedbackController {
  playCues: (cues: readonly HuntCueEvent[], prefs: LiveSessionPreferences) => void
  warmupVoice: () => void
  isVibrationSupported: () => boolean
  isVoiceSupported: () => boolean
  acquireWakeLock: () => Promise<void>
  releaseWakeLock: () => Promise<void>
  dispose: () => void
}

export interface OutdoorFeedbackControllerOptions {
  onVoiceSupportChange?: (supported: boolean) => void
}

interface ToneStep {
  freq: number
  durationMs: number
  gapMs?: number
}

interface AudioContextHost {
  AudioContext?: typeof AudioContext
  webkitAudioContext?: typeof AudioContext
}

const CUE_PRIORITY_MAP: ReadonlyMap<HuntCueKind, number> = new Map(
  HUNT_CUE_PRECEDENCE.map((kind, idx) => [kind, idx]),
)

const VIBRATION_PATTERNS: Readonly<Record<HuntCueKind, number[]>> = {
  prep_countdown_tick: [35],
  block_countdown_tick: [35],
  block_start: [110],
  halfway_switch_side: [70, 60, 70],
  block_next: [140],
  phase_change: [120, 70, 120],
  main_ceiling_reached: [180, 80, 180],
  session_complete: [200, 90, 260],
}

let sharedAudioContext: AudioContext | null = null

function getAudioContextConstructor(): (typeof AudioContext) | null {
  const host = globalThis as unknown as AudioContextHost
  return host.AudioContext ?? host.webkitAudioContext ?? null
}

function getOrCreateAudioContext(): AudioContext | null {
  if (sharedAudioContext !== null && sharedAudioContext.state === 'closed') {
    sharedAudioContext = null
  }

  if (sharedAudioContext !== null) {
    return sharedAudioContext
  }

  const Ctor = getAudioContextConstructor()
  if (!Ctor) {
    return null
  }

  try {
    sharedAudioContext = new Ctor()
    return sharedAudioContext
  } catch {
    return null
  }
}

function resumeContextIfNeeded(ctx: AudioContext): void {
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    try {
      const maybePromise = ctx.resume()
      if (maybePromise && typeof maybePromise.catch === 'function') {
        void maybePromise.catch(() => undefined)
      }
    } catch {
      // Degradación silenciosa si el navegador bloquea la reanudación
    }
  }
}

function selectTopCue(cues: readonly HuntCueEvent[]): HuntCueEvent | null {
  if (cues.length === 0) {
    return null
  }
  let best = cues[0]
  let bestRank = CUE_PRIORITY_MAP.get(best.kind) ?? Number.MAX_SAFE_INTEGER

  for (let i = 1; i < cues.length; i += 1) {
    const candidate = cues[i]
    const rank = CUE_PRIORITY_MAP.get(candidate.kind) ?? Number.MAX_SAFE_INTEGER
    if (rank < bestRank) {
      best = candidate
      bestRank = rank
    }
  }

  return best
}

function getToneSequence(cue: HuntCueEvent): ToneStep[] {
  switch (cue.kind) {
    case 'prep_countdown_tick':
    case 'block_countdown_tick':
      return [{ freq: cue.countdown_sec === 1 ? 587 : 520, durationMs: 70 }]
    case 'block_start':
      return [
        { freq: 660, durationMs: 90, gapMs: 30 },
        { freq: 880, durationMs: 90 },
      ]
    case 'halfway_switch_side':
      return [
        { freq: 587, durationMs: 70, gapMs: 55 },
        { freq: 587, durationMs: 70 },
      ]
    case 'block_next':
      return [
        { freq: 659, durationMs: 100, gapMs: 35 },
        { freq: 784, durationMs: 100 },
      ]
    case 'phase_change':
      return [
        { freq: 523, durationMs: 80, gapMs: 30 },
        { freq: 659, durationMs: 80, gapMs: 30 },
        { freq: 784, durationMs: 80 },
      ]
    case 'main_ceiling_reached':
      return [
        { freq: 440, durationMs: 110, gapMs: 60 },
        { freq: 440, durationMs: 110, gapMs: 60 },
        { freq: 440, durationMs: 110 },
      ]
    case 'session_complete':
      return [
        { freq: 440, durationMs: 130, gapMs: 45 },
        { freq: 554, durationMs: 130, gapMs: 45 },
        { freq: 659, durationMs: 130 },
      ]
  }
}

function scheduleToneSequence(ctx: AudioContext, steps: readonly ToneStep[]): void {
  try {
    let cursor = ctx.currentTime
    for (const step of steps) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const durSec = step.durationMs / 1000

      osc.type = 'triangle'
      osc.frequency.setValueAtTime(step.freq, cursor)

      gain.gain.setValueAtTime(0.0001, cursor)
      gain.gain.linearRampToValueAtTime(0.24, cursor + Math.min(0.01, durSec / 4))
      gain.gain.exponentialRampToValueAtTime(0.0001, cursor + durSec)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(cursor)
      osc.stop(cursor + durSec + 0.01)

      cursor += durSec + (step.gapMs ?? 35) / 1000
    }
  } catch {
    // Degradación silenciosa ante fallos de Web Audio
  }
}

function getSpeechSynthesisApi(): SpeechSynthesis | null {
  if (
    typeof window === 'undefined' ||
    typeof window.speechSynthesis === 'undefined' ||
    typeof window.SpeechSynthesisUtterance !== 'function'
  ) {
    return null
  }
  return window.speechSynthesis
}

function pickLocalSpanishVoice(
  synth: SpeechSynthesis | null,
): SpeechSynthesisVoice | null {
  if (!synth || typeof synth.getVoices !== 'function') {
    return null
  }
  try {
    const voices = synth.getVoices()
    const localSpanish = voices.filter(
      (voice) =>
        voice.localService === true &&
        typeof voice.lang === 'string' &&
        voice.lang.toLowerCase().startsWith('es'),
    )
    if (localSpanish.length === 0) {
      return null
    }
    const esSpain = localSpanish.find(
      (voice) => voice.lang.toLowerCase() === 'es-es',
    )
    if (esSpain) {
      return esSpain
    }
    const defaultVoice = localSpanish.find((voice) => voice.default)
    return defaultVoice ?? localSpanish[0]
  } catch {
    return null
  }
}

export function hasLocalSpanishVoiceSupport(): boolean {
  return pickLocalSpanishVoice(getSpeechSynthesisApi()) !== null
}

function cancelActiveSpeech(synth: SpeechSynthesis | null): void {
  if (!synth || typeof synth.cancel !== 'function') {
    return
  }
  try {
    if (synth.speaking || synth.pending) {
      synth.cancel()
    }
  } catch {
    // Degradación silenciosa
  }
}

export function unlockOutdoorAudio(): void {
  const ctx = getOrCreateAudioContext()
  if (ctx) {
    resumeContextIfNeeded(ctx)
  }
}

export function suspendOutdoorAudio(): void {
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    return
  }
  try {
    const maybePromise = sharedAudioContext.suspend()
    if (maybePromise && typeof maybePromise.catch === 'function') {
      void maybePromise.catch(() => undefined)
    }
  } catch {
    // Degradación silenciosa
  }
}

export function createOutdoorFeedbackController(
  options?: OutdoorFeedbackControllerOptions,
): OutdoorFeedbackController {
  let disposed = false
  let wakeLockGen = 0
  let wakeLockSentinel: WakeLockSentinel | null = null
  let sentinelReleaseHandler: (() => void) | null = null

  const synth = getSpeechSynthesisApi()
  let cachedLocalVoice: SpeechSynthesisVoice | null = pickLocalSpanishVoice(synth)

  const refreshLocalVoice = (notifyChange: boolean): void => {
    const prevSupported = cachedLocalVoice !== null
    cachedLocalVoice = pickLocalSpanishVoice(synth)
    const nextSupported = cachedLocalVoice !== null
    if (notifyChange && nextSupported !== prevSupported) {
      try {
        options?.onVoiceSupportChange?.(nextSupported)
      } catch {
        // Evitar que un fallo en el callback rompa el controlador
      }
    }
  }

  const handleVoicesChanged = (): void => {
    if (disposed) {
      return
    }
    refreshLocalVoice(true)
  }

  if (synth && typeof synth.addEventListener === 'function') {
    try {
      synth.addEventListener('voiceschanged', handleVoicesChanged)
    } catch {
      // Degradación silenciosa
    }
  }

  const isVibrationSupported = (): boolean => {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
  }

  const isVoiceSupported = (): boolean => {
    if (!disposed && cachedLocalVoice === null) {
      refreshLocalVoice(false)
    }
    return cachedLocalVoice !== null
  }

  const warmupVoice = (): void => {
    if (disposed) {
      return
    }
    if (cachedLocalVoice === null) {
      refreshLocalVoice(false)
    }
    if (!synth || cachedLocalVoice === null) {
      return
    }
    try {
      cancelActiveSpeech(synth)
      const utterance = new window.SpeechSynthesisUtterance(' ')
      utterance.voice = cachedLocalVoice
      utterance.lang = cachedLocalVoice.lang
      utterance.volume = 0
      utterance.rate = 1
      synth.speak(utterance)
    } catch {
      // Degradación silenciosa
    }
  }

  const playCues = (
    cues: readonly HuntCueEvent[],
    prefs: LiveSessionPreferences,
  ): void => {
    if (disposed) {
      return
    }
    const topCue = selectTopCue(cues)
    if (!topCue) {
      return
    }

    if (prefs.sound_enabled) {
      const ctx = getOrCreateAudioContext()
      if (ctx) {
        resumeContextIfNeeded(ctx)
        scheduleToneSequence(ctx, getToneSequence(topCue))
      }
    }

    if (prefs.vibration_enabled && isVibrationSupported()) {
      try {
        navigator.vibrate(VIBRATION_PATTERNS[topCue.kind])
      } catch {
        // Degradación silenciosa
      }
    }

    if (prefs.voice_enabled) {
      if (cachedLocalVoice === null) {
        refreshLocalVoice(false)
      }
      if (synth && cachedLocalVoice !== null) {
        try {
          cancelActiveSpeech(synth)
          const utterance = new window.SpeechSynthesisUtterance(topCue.label)
          utterance.voice = cachedLocalVoice
          utterance.lang = cachedLocalVoice.lang
          utterance.rate = 1.15
          synth.speak(utterance)
        } catch {
          // Degradación silenciosa
        }
      }
    }
  }

  const detachSentinel = (sentinel: WakeLockSentinel): void => {
    if (
      sentinelReleaseHandler &&
      typeof sentinel.removeEventListener === 'function'
    ) {
      try {
        sentinel.removeEventListener('release', sentinelReleaseHandler)
      } catch {
        // Degradación silenciosa
      }
    }
    sentinelReleaseHandler = null
  }

  const releaseWakeLock = async (): Promise<void> => {
    wakeLockGen += 1
    const current = wakeLockSentinel
    wakeLockSentinel = null
    if (!current) {
      return
    }
    detachSentinel(current)
    try {
      await current.release()
    } catch {
      // Degradación silenciosa
    }
  }

  const acquireWakeLock = async (): Promise<void> => {
    if (disposed) {
      return
    }
    if (wakeLockSentinel !== null && !wakeLockSentinel.released) {
      return
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.wakeLock ||
      typeof navigator.wakeLock.request !== 'function'
    ) {
      return
    }

    const requestGen = ++wakeLockGen
    try {
      const sentinel = await navigator.wakeLock.request('screen')
      if (disposed || requestGen !== wakeLockGen) {
        try {
          await sentinel.release()
        } catch {
          // Degradación silenciosa
        }
        return
      }

      wakeLockSentinel = sentinel
      const onRelease = (): void => {
        if (wakeLockSentinel === sentinel) {
          detachSentinel(sentinel)
          wakeLockSentinel = null
        }
      }
      sentinelReleaseHandler = onRelease
      if (typeof sentinel.addEventListener === 'function') {
        sentinel.addEventListener('release', onRelease)
      }
    } catch {
      // Degradación silenciosa (batería baja, permiso denegado o pestaña oculta)
    }
  }

  const dispose = (): void => {
    if (disposed) {
      return
    }
    disposed = true
    void releaseWakeLock()

    if (synth && typeof synth.removeEventListener === 'function') {
      try {
        synth.removeEventListener('voiceschanged', handleVoicesChanged)
      } catch {
        // Degradación silenciosa
      }
    }

    cancelActiveSpeech(synth)
    // Nunca llama a ctx.suspend() ni ctx.close() para resistir React 19 <StrictMode>
  }

  return {
    playCues,
    warmupVoice,
    isVibrationSupported,
    isVoiceSupported,
    acquireWakeLock,
    releaseWakeLock,
    dispose,
  }
}

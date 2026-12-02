export type AudioCue =
  | 'laser'
  | 'explode'
  | 'multiKill'
  | 'bonus'
  | 'repair'
  | 'miss'
  | 'shieldHit'
  | 'baseDestroy'
  | 'factorSplit'
  | 'bounce'
  | 'win'
  | 'lose'
  | 'click'
  | 'levelUp'

interface SoundProfile {
  frequency: number
  endFrequency?: number
  duration: number
  waveform: OscillatorType
  gain?: number
}

export type AudioContextFactory = () => AudioContext

const SOUND_PROFILES: Record<AudioCue, SoundProfile> = {
  laser: { frequency: 660, endFrequency: 980, duration: 0.09, waveform: 'triangle', gain: 0.06 },
  explode: { frequency: 240, endFrequency: 90, duration: 0.14, waveform: 'square', gain: 0.055 },
  multiKill: { frequency: 523, endFrequency: 1046, duration: 0.22, waveform: 'triangle', gain: 0.075 },
  bonus: { frequency: 587, endFrequency: 1174, duration: 0.24, waveform: 'sine', gain: 0.075 },
  repair: { frequency: 440, endFrequency: 660, duration: 0.25, waveform: 'sine', gain: 0.065 },
  miss: { frequency: 170, endFrequency: 120, duration: 0.14, waveform: 'sawtooth', gain: 0.045 },
  shieldHit: { frequency: 210, endFrequency: 130, duration: 0.2, waveform: 'sawtooth', gain: 0.06 },
  baseDestroy: { frequency: 145, endFrequency: 65, duration: 0.34, waveform: 'sawtooth', gain: 0.07 },
  factorSplit: { frequency: 480, endFrequency: 720, duration: 0.14, waveform: 'triangle', gain: 0.06 },
  bounce: { frequency: 280, endFrequency: 340, duration: 0.08, waveform: 'sine', gain: 0.045 },
  win: { frequency: 523, endFrequency: 1046, duration: 0.42, waveform: 'sine', gain: 0.07 },
  lose: { frequency: 185, endFrequency: 82, duration: 0.45, waveform: 'triangle', gain: 0.07 },
  click: { frequency: 620, endFrequency: 480, duration: 0.028, waveform: 'sine', gain: 0.022 },
  levelUp: { frequency: 440, endFrequency: 880, duration: 0.3, waveform: 'triangle', gain: 0.065 },
}

const COMBO_SCALED_CUES = new Set<AudioCue>(['laser', 'explode', 'multiKill', 'factorSplit'])

function createBrowserAudioContext(): AudioContext {
  if (typeof AudioContext === 'undefined') {
    throw new Error('The Web Audio API is not available in this browser.')
  }
  return new AudioContext()
}

export function createAudioPlayer(
  contextFactory: AudioContextFactory = createBrowserAudioContext,
) {
  let context: AudioContext | undefined
  let muted = false

  function getContext(): AudioContext | null {
    try {
      context ??= contextFactory()
      return context
    } catch {
      return null
    }
  }

  return {
    async unlock() {
      const audioContext = getContext()
      if (audioContext && audioContext.state === 'suspended') {
        await audioContext.resume()
      }
    },
    play(cue: AudioCue, combo = 1) {
      if (muted) return
      if (!Number.isFinite(combo)) {
        throw new RangeError('Combo must be a finite number.')
      }

      const audioContext = getContext()
      if (!audioContext) return

      const profile = SOUND_PROFILES[cue]
      const boundedCombo = Math.min(8, Math.max(1, combo))
      const comboPitch = COMBO_SCALED_CUES.has(cue)
        ? 1 + (boundedCombo - 1) * 0.06
        : 1

      const now = audioContext.currentTime
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()
      const peakGain = profile.gain ?? 0.06

      oscillator.type = profile.waveform
      const startFreq = profile.frequency * comboPitch
      oscillator.frequency.setValueAtTime(startFreq, now)
      if (profile.endFrequency) {
        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(40, profile.endFrequency * comboPitch),
          now + profile.duration,
        )
      }

      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + profile.duration)

      oscillator.connect(gain)
      gain.connect(audioContext.destination)
      oscillator.start(now)
      oscillator.stop(now + profile.duration)
    },
    setMuted(value: boolean) {
      muted = value
    },
    isMuted() {
      return muted
    },
  }
}

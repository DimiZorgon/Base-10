export type AudioCue =
  | '+'
  | '-'
  | '*'
  | '×'
  | '/'
  | '÷'
  | '^'
  | 'sqrt'
  | '√'
  | '()'
  | '='
  | 'hit'
  | 'leak'
  | 'win'
  | 'lose'

interface SoundProfile {
  frequency: number
  duration: number
  waveform: OscillatorType
}

type AudioContextPort = Pick<
  AudioContext,
  'currentTime' | 'destination' | 'createOscillator' | 'createGain' | 'state' | 'resume'
>
export type AudioContextFactory = () => AudioContextPort

const SOUND_PROFILES: Record<AudioCue, SoundProfile> = {
  '+': { frequency: 392, duration: 0.12, waveform: 'triangle' },
  '-': { frequency: 330, duration: 0.12, waveform: 'triangle' },
  '*': { frequency: 523, duration: 0.15, waveform: 'triangle' },
  '×': { frequency: 523, duration: 0.15, waveform: 'triangle' },
  '/': { frequency: 440, duration: 0.15, waveform: 'triangle' },
  '÷': { frequency: 440, duration: 0.15, waveform: 'triangle' },
  '^': { frequency: 659, duration: 0.18, waveform: 'sine' },
  sqrt: { frequency: 587, duration: 0.18, waveform: 'sine' },
  '√': { frequency: 587, duration: 0.18, waveform: 'sine' },
  '()': { frequency: 349, duration: 0.15, waveform: 'triangle' },
  '=': { frequency: 784, duration: 0.2, waveform: 'sine' },
  hit: { frequency: 196, duration: 0.08, waveform: 'square' },
  leak: { frequency: 146, duration: 0.28, waveform: 'sawtooth' },
  win: { frequency: 880, duration: 0.38, waveform: 'sine' },
  lose: { frequency: 110, duration: 0.4, waveform: 'triangle' },
}

const OPERATION_CUES = new Set<AudioCue>([
  '+',
  '-',
  '*',
  '×',
  '/',
  '÷',
  '^',
  'sqrt',
  '√',
  '()',
  '=',
])

function createBrowserAudioContext(): AudioContextPort {
  if (typeof AudioContext === 'undefined') {
    throw new Error('The Web Audio API is not available in this browser.')
  }
  return new AudioContext()
}

export function createAudioPlayer(
  contextFactory: AudioContextFactory = createBrowserAudioContext,
) {
  let context: AudioContextPort | undefined
  let muted = false

  function getContext() {
    context ??= contextFactory()
    return context
  }

  return {
    async unlock() {
      const audioContext = getContext()
      if (audioContext.state === 'suspended') {
        await audioContext.resume()
      }
    },
    play(cue: AudioCue, combo = 1) {
      if (muted) return
      if (!Number.isFinite(combo)) {
        throw new RangeError('Combo must be a finite number.')
      }

      const audioContext = getContext()
      const profile = SOUND_PROFILES[cue]
      const boundedCombo = Math.min(2, Math.max(1, combo))
      const comboPitch = OPERATION_CUES.has(cue)
        ? 1 + (boundedCombo - 1) * 0.12
        : 1
      const now = audioContext.currentTime
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()

      oscillator.type = profile.waveform
      oscillator.frequency.setValueAtTime(profile.frequency * comboPitch, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.065, now + 0.01)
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

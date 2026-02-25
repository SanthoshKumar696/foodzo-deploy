class SoundNotificationService {
  private audioContext: AudioContext | null = null
  private initialized = false

  async initialize() {
    if (this.initialized) return
    try {
      const audioContextClass = window.AudioContext || (window as any).webkitAudioContext
      this.audioContext = new audioContextClass()
      this.initialized = true
    } catch (e) {
      console.warn("[v0] AudioContext not supported")
    }
  }

  // Play a beep sound for low stock notifications
  playLowStockAlert() {
    if (!this.audioContext) return

    try {
      const ctx = this.audioContext
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      // Set frequency for warning beep (800Hz)
      oscillator.frequency.value = 800
      oscillator.type = "sine"

      // Create beep pattern: 2 short beeps
      const now = ctx.currentTime
      gainNode.gain.setValueAtTime(0.3, now)
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1)

      oscillator.start(now)
      oscillator.stop(now + 0.1)

      // Second beep
      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.connect(gain2)
      gain2.connect(ctx.destination)

      osc2.frequency.value = 1000
      osc2.type = "sine"

      gain2.gain.setValueAtTime(0.3, now + 0.15)
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.25)

      osc2.start(now + 0.15)
      osc2.stop(now + 0.25)
    } catch (e) {
      console.warn("[v0] Failed to play notification sound:", e)
    }
  }

  // Play a success sound
  playSuccessAlert() {
    if (!this.audioContext) return

    try {
      const ctx = this.audioContext
      const now = ctx.currentTime

      // Play ascending tones
      const frequencies = [523, 659, 784] // C5, E5, G5
      frequencies.forEach((freq, index) => {
        const oscillator = ctx.createOscillator()
        const gainNode = ctx.createGain()

        oscillator.connect(gainNode)
        gainNode.connect(ctx.destination)

        oscillator.frequency.value = freq
        oscillator.type = "sine"

        const startTime = now + index * 0.1
        gainNode.gain.setValueAtTime(0.2, startTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1)

        oscillator.start(startTime)
        oscillator.stop(startTime + 0.1)
      })
    } catch (e) {
      console.warn("[v0] Failed to play success sound:", e)
    }
  }
}

export const soundNotificationService = new SoundNotificationService()

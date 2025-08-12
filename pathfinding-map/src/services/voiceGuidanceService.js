/**
 * Voice Guidance Service for turn-by-turn navigation
 */
import * as Speech from 'expo-speech';

class VoiceGuidanceService {
  constructor() {
    this.isSpeaking = false;
    this.isEnabled = true;
    this.volume = 1.0;
    this.rate = 0.9;
    this.pitch = 1.0;
    this.language = 'en-US';
    this.queue = [];
    this.isProcessingQueue = false;
  }

  /**
   * Enable or disable voice guidance
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
    if (!enabled) {
      this.stop();
    }
    return this.isEnabled;
  }

  /**
   * Set voice options
   */
  setOptions(options = {}) {
    if (options.volume !== undefined) this.volume = options.volume;
    if (options.rate !== undefined) this.rate = options.rate;
    if (options.pitch !== undefined) this.pitch = options.pitch;
    if (options.language !== undefined) this.language = options.language;
    return {
      volume: this.volume,
      rate: this.rate,
      pitch: this.pitch,
      language: this.language,
    };
  }

  /**
   * Speak a navigation instruction
   */
  async speak(text, priority = false) {
    if (!this.isEnabled || !text) return false;

    try {
      // Add to queue
      if (priority) {
        // Stop current speech and put this at the front of the queue
        await this.stop();
        this.queue.unshift(text);
      } else {
        this.queue.push(text);
      }

      // Process queue if not already processing
      if (!this.isProcessingQueue) {
        this.processQueue();
      }

      return true;
    } catch (error) {
      console.warn('Voice guidance error:', error);
      return false;
    }
  }

  /**
   * Process the speech queue
   */
  async processQueue() {
    if (this.queue.length === 0 || this.isSpeaking) {
      this.isProcessingQueue = false;
      return;
    }

    this.isProcessingQueue = true;
    const text = this.queue.shift();

    try {
      this.isSpeaking = true;
      await Speech.speak(text, {
        language: this.language,
        pitch: this.pitch,
        rate: this.rate,
        volume: this.volume,
        onDone: () => {
          this.isSpeaking = false;
          this.processQueue();
        },
        onError: error => {
          console.warn('Speech error:', error);
          this.isSpeaking = false;
          this.processQueue();
        },
      });
    } catch (error) {
      console.warn('Speech processing error:', error);
      this.isSpeaking = false;
      this.processQueue();
    }
  }

  /**
   * Stop current speech
   */
  async stop() {
    try {
      await Speech.stop();
      this.isSpeaking = false;
      return true;
    } catch (error) {
      console.warn('Failed to stop speech:', error);
      return false;
    }
  }

  /**
   * Clear the speech queue
   */
  clearQueue() {
    this.queue = [];
    return true;
  }

  /**
   * Announce upcoming turn
   */
  announceTurn(instruction, distance) {
    if (!this.isEnabled || !instruction) return;

    let announcement = '';

    // Format distance for announcement
    let formattedDistance = '';
    if (distance < 0.1) {
      formattedDistance = 'Now';
    } else if (distance < 1) {
      formattedDistance = `In ${Math.round(distance * 1000)} meters`;
    } else {
      formattedDistance = `In ${distance.toFixed(1)} kilometers`;
    }

    announcement = `${formattedDistance}, ${instruction}`;
    this.speak(announcement, distance < 0.3); // Priority if very close to turn
  }

  /**
   * Announce route deviation
   */
  announceDeviation() {
    this.speak('You have deviated from the route. Recalculating.', true);
  }

  /**
   * Announce trip start
   */
  announceStart(destination) {
    const announcement = destination
      ? `Starting trip to ${destination}. Drive safely.`
      : 'Starting trip. Drive safely.';
    this.speak(announcement, true);
  }

  /**
   * Announce trip end
   */
  announceEnd() {
    this.speak('You have arrived at your destination.', true);
  }

  /**
   * Announce trip paused
   */
  announcePaused() {
    this.speak('Trip paused.', true);
  }

  /**
   * Announce trip resumed
   */
  announceResumed() {
    this.speak('Trip resumed.', true);
  }

  /**
   * Announce trip cancelled
   */
  announceCancelled() {
    this.speak('Trip cancelled.', true);
  }

  /**
   * Announce route recalculation
   */
  announceRecalculation() {
    this.speak('Route recalculated.', true);
  }
}

// Create singleton instance
const voiceGuidanceService = new VoiceGuidanceService();

export default voiceGuidanceService;

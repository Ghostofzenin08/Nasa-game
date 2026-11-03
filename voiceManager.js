/**
 * Horizon-X | NASA Space Mission Design Game
 * Voice Chat & Voice Activity Detection (VAD) Manager
 * Features:
 * - Real microphone capture with Web Audio API AnalyserNode & Auto-Gain
 * - Robust AudioContext resume handler on browser user gesture
 * - Smooth Noise Gate & Peak Volume Detection with Hysteresis & Decay
 * - Green "Breathing" Halo animation on speaking
 * - Multiplayer sync for voice activity
 * - Audio chirp feedback & simulation fallback mode
 * - Mute / Unmute toggle [M]
 */

class VoiceChatManager {
  constructor() {
    this.audioContext = null;
    this.mediaStream = null;
    this.analyser = null;
    this.dataArray = null;
    this.isMuted = true; // Starts muted by default for user privacy
    this.isSpeaking = false;
    this.checkIntervalId = null;
    this.volumeThreshold = 14; // Calibrated sensitivity threshold (0-255)
    this.speechDecayMs = 280; // Sustain green ring between syllables
    this.decayTimer = 0;
    this.peerStreams = new Map(); // socketId -> AudioElement
    this.isSimulatedMode = false;

    this.onLocalSpeakingChanged = null;
    this.onRemoteSpeakingChanged = null;
  }

  // Request microphone permission & start Voice Activity Detection
  async initMicrophone() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('[VOICE] Browser does not support getUserMedia. Fallback to simulated VAD.');
        this.isSimulatedMode = true;
        return false;
      }

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioCtx();
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.35;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      this.isMuted = false;
      this.isSimulatedMode = false;
      this.startVADLoop();
      this.updateMicUI();
      console.log('[VOICE] Microphone initialized with hardware noise suppression & AGC.');
      return true;
    } catch (err) {
      console.warn('[VOICE] Mic permission denied or unavailable:', err.message);
      this.isSimulatedMode = true;
      return false;
    }
  }

  startVADLoop() {
    if (this.checkIntervalId) clearInterval(this.checkIntervalId);

    this.checkIntervalId = setInterval(() => {
      if (!this.analyser || this.isMuted) {
        if (this.isSpeaking) {
          this.isSpeaking = false;
          if (this.onLocalSpeakingChanged) this.onLocalSpeakingChanged(false);
          this.broadcastVoiceActivity(false);
          this.updateMicUI();
        }
        return;
      }

      this.analyser.getByteFrequencyData(this.dataArray);
      let sum = 0;
      for (let i = 0; i < this.dataArray.length; i++) {
        sum += this.dataArray[i];
      }
      const avg = sum / this.dataArray.length;

      const now = Date.now();
      let speakingNow = false;

      // Hysteresis noise gate: turn on at volumeThreshold, hold through speechDecayMs
      if (avg >= this.volumeThreshold) {
        speakingNow = true;
        this.decayTimer = now + this.speechDecayMs;
      } else if (now < this.decayTimer) {
        speakingNow = true;
      }

      if (speakingNow !== this.isSpeaking) {
        this.isSpeaking = speakingNow;
        if (this.onLocalSpeakingChanged) this.onLocalSpeakingChanged(speakingNow);
        this.broadcastVoiceActivity(speakingNow);
        this.updateMicUI();
      }
    }, 45);
  }

  toggleMute() {
    // If microphone hardware has not been requested yet
    if (!this.mediaStream && !this.isSimulatedMode) {
      this.initMicrophone().then((ok) => {
        if (!ok) {
          // Fallback to simulated radio transmission
          this.isMuted = !this.isMuted;
          if (window.showToast) {
            window.showToast(this.isMuted ? 'Radio Mic: MUTED [M]' : 'Radio Mic: LIVE (Simulated) [M]', this.isMuted ? '🔇' : '🎙️');
          }
          this.broadcastVoiceActivity(!this.isMuted);
        } else {
          if (window.showToast) {
            window.showToast('Radio Mic: LIVE [M]', '🎙️');
          }
        }
        this.playMicToggleSound(!this.isMuted);
        this.updateMicUI();
      });
      return !this.isMuted;
    }

    // Toggle mute state
    this.isMuted = !this.isMuted;

    // Resume AudioContext if suspended
    if (!this.isMuted && this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => {});
    }

    // Enable/disable hardware track
    if (this.mediaStream && this.mediaStream.getAudioTracks().length > 0) {
      this.mediaStream.getAudioTracks()[0].enabled = !this.isMuted;
    }

    if (this.isMuted && this.isSpeaking) {
      this.isSpeaking = false;
      if (this.onLocalSpeakingChanged) this.onLocalSpeakingChanged(false);
      this.broadcastVoiceActivity(false);
    }

    this.playMicToggleSound(!this.isMuted);
    this.updateMicUI();

    if (window.showToast) {
      const modeLabel = this.isSimulatedMode ? ' (Simulated)' : '';
      window.showToast(this.isMuted ? 'Radio Mic: MUTED [M]' : `Radio Mic: LIVE${modeLabel} [M]`, this.isMuted ? '🔇' : '🎙️');
    }

    return this.isMuted;
  }

  playMicToggleSound(unmuted) {
    if (window.playCommsChirp) {
      window.playCommsChirp();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = this.audioContext || new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(unmuted ? 1400 : 700, now);
      osc.frequency.exponentialRampToValueAtTime(unmuted ? 2100 : 450, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch (e) {}
  }

  broadcastVoiceActivity(isSpeaking) {
    if (window.multiplayerManager && window.multiplayerManager.isInRoom) {
      window.multiplayerManager.broadcastSync('SYNC_VOICE_ACTIVITY', {
        speaking: isSpeaking,
        socketId: window.multiplayerManager.socket?.id
      });
    }
  }

  handleRemoteVoiceActivity(socketId, isSpeaking) {
    if (this.onRemoteSpeakingChanged) {
      this.onRemoteSpeakingChanged(socketId, isSpeaking);
    }
  }

  updateMicUI() {
    const btn = document.getElementById('btnVoiceMicToggle');
    if (!btn) return;

    if (this.isMuted) {
      btn.classList.add('muted');
      btn.classList.remove('active', 'speaking');
      btn.title = 'Microphone MUTED. Press [M] to Unmute';
    } else {
      btn.classList.remove('muted');
      btn.classList.add('active');
      btn.title = 'Microphone LIVE. Press [M] to Mute';
      if (this.isSpeaking) {
        btn.classList.add('speaking');
      } else {
        btn.classList.remove('speaking');
      }
    }
  }
}

// Global Exports
window.VoiceChatManager = VoiceChatManager;
window.voiceManager = new VoiceChatManager();

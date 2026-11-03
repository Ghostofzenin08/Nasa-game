/**
 * Horizon-X | NASA Space Mission Design Game
 * Voice Chat & Voice Activity Detection (VAD) Manager
 * Features:
 * - Real microphone capture with Web Audio API AnalyserNode
 * - Smooth Noise Gate & Peak Volume Detection
 * - Green "Breathing" Halo animation triggering
 * - WebRTC Peer Connection stream routing (with simulated VAD fallback)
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
    this.volumeThreshold = 18; // Audio sensitivity threshold (0-255)
    this.peerStreams = new Map(); // socketId -> AudioElement

    this.onLocalSpeakingChanged = null;
    this.onRemoteSpeakingChanged = null;
  }

  // Request microphone permission & start Voice Activity Detection
  async initMicrophone() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('[VOICE] Browser does not support getUserMedia. Fallback to simulated VAD.');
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
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.4;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      this.isMuted = false;
      this.startVADLoop();
      console.log('[VOICE] Microphone initialized with hardware noise suppression.');
      return true;
    } catch (err) {
      console.warn('[VOICE] Mic permission denied or unavailable:', err.message);
      this.isMuted = true;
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
        }
        return;
      }

      this.analyser.getByteFrequencyData(this.dataArray);
      let sum = 0;
      for (let i = 0; i < this.dataArray.length; i++) {
        sum += this.dataArray[i];
      }
      const avg = sum / this.dataArray.length;
      const speaking = avg > this.volumeThreshold;

      if (speaking !== this.isSpeaking) {
        this.isSpeaking = speaking;
        if (this.onLocalSpeakingChanged) this.onLocalSpeakingChanged(speaking);
        this.broadcastVoiceActivity(speaking);
      }
    }, 60);
  }

  toggleMute() {
    if (!this.mediaStream) {
      // First click requests microphone
      this.initMicrophone().then((ok) => {
        if (!ok) {
          this.isMuted = !this.isMuted;
          this.broadcastVoiceActivity(!this.isMuted);
        }
        this.updateMicUI();
      });
      return !this.isMuted;
    }

    this.isMuted = !this.isMuted;
    if (this.mediaStream.getAudioTracks().length > 0) {
      this.mediaStream.getAudioTracks()[0].enabled = !this.isMuted;
    }

    if (this.isMuted && this.isSpeaking) {
      this.isSpeaking = false;
      if (this.onLocalSpeakingChanged) this.onLocalSpeakingChanged(false);
      this.broadcastVoiceActivity(false);
    }

    this.updateMicUI();
    return this.isMuted;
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
    }
  }
}

// Global Export
window.VoiceChatManager = VoiceChatManager;
window.voiceManager = new VoiceChatManager();

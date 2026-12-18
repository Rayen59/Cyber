/**
 * Synthesizes a cinematic monochrome cyber intro soundscape (sub-bass swell, CRT ignition static,
 * and precision sonar telemetry pings) routed into a target Web Audio node.
 */
export function scheduleCyberIntroAudio(
  ctx: AudioContext,
  destination: AudioNode,
  durationSeconds: number
): () => void {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.exponentialRampToValueAtTime(0.42, now + 0.35);
  master.gain.setValueAtTime(0.42, Math.max(now + 0.4, now + durationSeconds - 0.55));
  master.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);
  master.connect(destination);

  const stopCallbacks: Array<() => void> = [];

  // 1. Deep cinematic sub-bass drone (55 Hz + 110 Hz)
  const subOsc = ctx.createOscillator();
  const subFilter = ctx.createBiquadFilter();
  subOsc.type = 'sawtooth';
  subOsc.frequency.setValueAtTime(48, now);
  subOsc.frequency.exponentialRampToValueAtTime(55, now + durationSeconds * 0.65);

  subFilter.type = 'lowpass';
  subFilter.frequency.setValueAtTime(110, now);
  subFilter.frequency.exponentialRampToValueAtTime(240, now + durationSeconds * 0.55);
  subFilter.frequency.exponentialRampToValueAtTime(95, now + durationSeconds);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.55, now);

  subOsc.connect(subFilter);
  subFilter.connect(subGain);
  subGain.connect(master);
  subOsc.start(now);
  subOsc.stop(now + durationSeconds + 0.05);
  stopCallbacks.push(() => {
    try {
      subOsc.stop();
    } catch {
      // Ignore already stopped
    }
  });

  // 2. CRT ignition & shutter wipe white-noise bursts
  const sampleRate = ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, Math.floor(sampleRate * 0.45), sampleRate);
  const channelData = noiseBuffer.getChannelData(0);
  for (let i = 0; i < channelData.length; i++) {
    channelData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.14));
  }

  const playBurst = (offsetSec: number, filterFreq: number, level: number) => {
    if (offsetSec >= durationSeconds) return;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(filterFreq, now + offsetSec);
    bandpass.Q.setValueAtTime(1.8, now + offsetSec);
    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(level, now + offsetSec);

    noise.connect(bandpass);
    bandpass.connect(burstGain);
    burstGain.connect(master);
    noise.start(now + offsetSec);
    stopCallbacks.push(() => {
      try {
        noise.stop();
      } catch {
        // Ignore
      }
    });
  };

  playBurst(0.02, 1800, 0.45);
  playBurst(Math.max(0.5, durationSeconds - 0.35), 2400, 0.4);

  // 3. Precision cyber lock-on pings
  const pingTimes = [0.85, 1.95, Math.max(2.3, durationSeconds - 1.0)];
  pingTimes.forEach((offset, idx) => {
    if (offset >= durationSeconds - 0.25) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(idx === pingTimes.length - 1 ? 880 : 660, now + offset);
    g.gain.setValueAtTime(0.001, now + offset);
    g.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
    osc.connect(g);
    g.connect(master);
    osc.start(now + offset);
    osc.stop(now + offset + 0.3);
    stopCallbacks.push(() => {
      try {
        osc.stop();
      } catch {
        // Ignore
      }
    });
  });

  return () => {
    stopCallbacks.forEach((fn) => fn());
    try {
      master.disconnect();
    } catch {
      // Ignore
    }
  };
}

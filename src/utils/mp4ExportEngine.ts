import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

export interface WebCodecsCapabilities {
  supported: boolean;
  videoConfig: VideoEncoderConfig | null;
  audioConfig: AudioEncoderConfig | null;
}

const H264_CODEC_CANDIDATES = [
  'avc1.4d002a', // H.264 Main Level 4.2 (ideal Instagram / Meta Ads)
  'avc1.4d001f', // H.264 Main Level 3.1 (wide Android support)
  'avc1.42E01E', // H.264 Constrained Baseline Level 3.0
  'avc1.42001f', // H.264 Baseline Level 3.1
];

export async function probeWebCodecsMp4Support(
  width: number,
  height: number,
  sampleRate: number
): Promise<WebCodecsCapabilities> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return { supported: false, videoConfig: null, audioConfig: null };
  }

  let matchedVideo: VideoEncoderConfig | null = null;
  for (const codec of H264_CODEC_CANDIDATES) {
    const candidate: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate: 3_000_000,
      framerate: 30,
      avc: { format: 'avc' },
    };
    try {
      const res = await VideoEncoder.isConfigSupported(candidate);
      if (res.supported) {
        matchedVideo = {
          ...candidate,
          ...(res.config || {}),
          avc: { format: 'avc' },
        };
        break;
      }
    } catch {
      // Try next H.264 profile
    }
  }

  if (!matchedVideo) {
    return { supported: false, videoConfig: null, audioConfig: null };
  }

  let matchedAudio: AudioEncoderConfig | null = null;
  if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    for (const numberOfChannels of [2, 1]) {
      const candidate: AudioEncoderConfig = {
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels,
        bitrate: numberOfChannels === 2 ? 128_000 : 96_000,
      };
      try {
        const res = await AudioEncoder.isConfigSupported(candidate);
        if (res.supported) {
          matchedAudio = res.config || candidate;
          break;
        }
      } catch {
        // Try fallback channel count
      }
    }
  }

  return {
    supported: true,
    videoConfig: matchedVideo,
    audioConfig: matchedAudio,
  };
}

export interface Mp4ExportController {
  hasAudio: boolean;
  startAudioCapture: (audioCtx: AudioContext, masterMix: AudioNode) => void;
  pushVideoFrame: (canvas: HTMLCanvasElement, elapsedMs: number) => void;
  finalize: () => Promise<Blob>;
  abort: () => void;
}

export function createMp4ExportController(
  width: number,
  height: number,
  videoConfig: VideoEncoderConfig,
  audioConfig: AudioEncoderConfig | null
): Mp4ExportController {
  const target = new ArrayBufferTarget();
  const hasAudio = Boolean(audioConfig);

  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: 30,
    },
    audio: audioConfig
      ? {
          codec: 'aac',
          numberOfChannels: audioConfig.numberOfChannels,
          sampleRate: audioConfig.sampleRate,
        }
      : undefined,
    fastStart: 'in-memory',
    firstTimestampBehavior: audioConfig ? 'cross-track-offset' : 'offset',
  });

  let closed = false;
  let encoderFailed = false;
  let frameCount = 0;
  let lastVideoTimestampUs = -1;
  let audioTimestampUs = 0;

  let scriptNode: ScriptProcessorNode | null = null;
  let silentOutGain: GainNode | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      if (!closed) {
        muxer.addVideoChunk(chunk, meta);
      }
    },
    error: () => {
      encoderFailed = true;
    },
  });
  videoEncoder.configure(videoConfig);

  let audioEncoder: AudioEncoder | null = null;
  if (audioConfig) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => {
        if (!closed) {
          muxer.addAudioChunk(chunk, meta);
        }
      },
      error: () => {
        encoderFailed = true;
      },
    });
    audioEncoder.configure(audioConfig);
  }

  const disconnectAudioCapture = () => {
    if (scriptNode) {
      scriptNode.onaudioprocess = null;
      try {
        scriptNode.disconnect();
      } catch {
        // Ignore
      }
      scriptNode = null;
    }
    if (silentOutGain) {
      try {
        silentOutGain.disconnect();
      } catch {
        // Ignore
      }
      silentOutGain = null;
    }
  };

  return {
    hasAudio,
    startAudioCapture: (audioCtx, masterMix) => {
      if (!audioEncoder || !audioConfig || closed) return;

      const channels = audioConfig.numberOfChannels;
      const sampleRate = audioCtx.sampleRate;
      const bufferSize = 2048;

      scriptNode = audioCtx.createScriptProcessor(bufferSize, 2, channels);
      silentOutGain = audioCtx.createGain();
      silentOutGain.gain.value = 0;

      scriptNode.onaudioprocess = (event) => {
        if (closed || encoderFailed || !audioEncoder || audioEncoder.state !== 'configured') return;
        const inputBuffer = event.inputBuffer;
        const numFrames = inputBuffer.length;
        const planar = new Float32Array(numFrames * channels);

        for (let ch = 0; ch < channels; ch++) {
          const src = inputBuffer.getChannelData(Math.min(ch, inputBuffer.numberOfChannels - 1));
          planar.set(src, ch * numFrames);
        }

        try {
          const audioData = new AudioData({
            format: 'f32-planar',
            sampleRate,
            numberOfChannels: channels,
            numberOfFrames: numFrames,
            timestamp: audioTimestampUs,
            data: planar,
          });
          audioTimestampUs += Math.round((numFrames / sampleRate) * 1_000_000);
          audioEncoder.encode(audioData);
          audioData.close();
        } catch {
          // Ignore dropped audio frame
        }
      };

      masterMix.connect(scriptNode);
      scriptNode.connect(silentOutGain);
      silentOutGain.connect(audioCtx.destination);
    },

    pushVideoFrame: (canvas, elapsedMs) => {
      if (closed || encoderFailed || videoEncoder.state !== 'configured') return;
      if (videoEncoder.encodeQueueSize > 8) return;

      const rawUs = Math.max(0, Math.round(elapsedMs * 1000));
      const timestampUs =
        lastVideoTimestampUs < 0 ? rawUs : Math.max(lastVideoTimestampUs + 10_000, rawUs);
      lastVideoTimestampUs = timestampUs;

      try {
        const frame = new VideoFrame(canvas, {
          timestamp: timestampUs,
          duration: 33_333,
        });
        const keyFrame = frameCount % 60 === 0;
        frameCount += 1;
        videoEncoder.encode(frame, { keyFrame });
        frame.close();
      } catch {
        // Ignore transient frame errors
      }
    },

    finalize: async () => {
      if (closed) {
        return new Blob([], { type: 'video/mp4' });
      }
      disconnectAudioCapture();

      try {
        if (videoEncoder.state === 'configured') {
          await videoEncoder.flush();
        }
      } catch {
        // Ignore flush error
      }
      try {
        if (videoEncoder.state !== 'closed') {
          videoEncoder.close();
        }
      } catch {
        // Ignore
      }

      if (audioEncoder) {
        try {
          if (audioEncoder.state === 'configured') {
            await audioEncoder.flush();
          }
        } catch {
          // Ignore
        }
        try {
          if (audioEncoder.state !== 'closed') {
            audioEncoder.close();
          }
        } catch {
          // Ignore
        }
      }

      closed = true;
      muxer.finalize();
      return new Blob([target.buffer], { type: 'video/mp4' });
    },

    abort: () => {
      if (closed) return;
      closed = true;
      disconnectAudioCapture();
      try {
        if (videoEncoder.state !== 'closed') videoEncoder.close();
      } catch {
        // Ignore
      }
      if (audioEncoder) {
        try {
          if (audioEncoder.state !== 'closed') audioEncoder.close();
        } catch {
          // Ignore
        }
      }
    },
  };
}

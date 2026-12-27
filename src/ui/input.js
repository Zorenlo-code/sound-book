// Opens the interface asking for the smallest buffer and no voice processing.
export async function openGuitar(ctx, {deviceId, channel = 0, onEnded}) {
  const base = {echoCancellation: false, noiseSuppression: false, autoGainControl: false, voiceIsolation: false,
    channelCount: {ideal: 2}, latency: {ideal: 0}, sampleRate: {ideal: ctx.sampleRate}};
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio: {...base, deviceId: deviceId ? {exact: deviceId} : undefined}});
  } catch (e) {
    if (!deviceId || e.name !== 'OverconstrainedError') throw e;
    stream = await navigator.mediaDevices.getUserMedia({audio: base});
  }
  const track = stream.getAudioTracks()[0], settings = track.getSettings(), count = settings.channelCount ?? 1;
  const source = ctx.createMediaStreamSource(stream), splitter = ctx.createChannelSplitter(count);
  const output = new GainNode(ctx, {channelCount: 1, channelCountMode: 'explicit'});
  const meter = new AnalyserNode(ctx, {fftSize: 2048});
  const pitch = new AnalyserNode(ctx, {fftSize: 4096});   // long enough for a low D, for the tuner
  source.connect(splitter); splitter.connect(output, Math.min(channel, count - 1)); output.connect(meter); output.connect(pitch);
  track.addEventListener('ended', () => onEnded?.());
  return {
    output, meter, pitch, deviceId: settings.deviceId, latency: settings.latency || 0,
    setGainDb(db) { output.gain.value = 10 ** (db / 20); },
    close() { stream.getTracks().forEach(t => t.stop()); source.disconnect(); output.disconnect(); },
  };
}

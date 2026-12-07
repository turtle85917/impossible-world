type AudioEffect = "pick"|"step"|"climb"|"dock"|"connect"|"complete"|"tutorial"|"door";
type SoundNote = readonly [midi:number, duration:number, volume:number, delay?:number, waveform?:OscillatorType];

interface GameAudio{
  enable():Promise<boolean>;
  mute():void;
  effect(name:AudioEffect):void;
}

const effects:Record<AudioEffect, readonly SoundNote[]> = {
  tutorial: [[74, 0.15, 0.045], [81, 0.22, 0.038, 0.072]],
  door: [[48, 0.37, 0.045, 0, "triangle"], [60, 0.32, 0.023, 0.14]],
  pick: [[69, 0.13, 0.038]],
  step: [[46, 0.085, 0.022, 0, "triangle"]],
  climb: [[53, 0.12, 0.028, 0, "triangle"], [63, 0.09, 0.014, 0.018]],
  dock: [[57, 0.21, 0.068, 0, "triangle"], [69, 0.24, 0.026, 0.035]],
  connect: [[67, 0.34, 0.048], [72, 0.42, 0.041, 0.085], [76, 0.45, 0.037, 0.17]],
  complete: [[60, 0.44, 0.057], [67, 0.5, 0.053, 0.105], [76, 0.62, 0.047, 0.24], [84, 0.77, 0.034, 0.37]],
};

function frequency(midi:number):number{
  return 440 * 2 ** ((midi - 69) / 12);
}

function makeLoop(context:AudioContext):AudioBuffer{
  const beat = 0.78;
  const rate = Math.min(context.sampleRate, 24_000);
  const buffer = context.createBuffer(1, Math.round(rate * 32 * beat), rate);
  const samples = buffer.getChannelData(0);

  function voice(startBeat:number, midi:number, duration:number, volume:number, sustained:boolean):void{
    const start = Math.round(startBeat * beat * rate);
    const frames = Math.round(duration * rate);
    const attack = rate * (sustained ? 0.9 : 0.036);
    const release = rate * (sustained ? 1.12 : duration * 0.75);
    const pitch = 2 * Math.PI * frequency(midi) / rate;
    for(let frame = 0; frame < frames; frame++){
      const phase = pitch * frame;
      const envelope = Math.min(1, frame / attack, (frames - frame) / release);
      const overtone = sustained ? 0.072 * Math.sin(phase * 2) : 0.19 * Math.sin(phase * 3) * Math.exp(-frame / (rate * 0.28));
      samples[(start + frame) % samples.length] += (Math.sin(phase) + overtone) * envelope * volume;
    }
  }

  const chords = [[45, 52, 57, 60], [41, 48, 55, 57], [48, 55, 59, 64], [43, 50, 57, 62]];
  for(let index = 0; index < chords.length; index++){
    for(const midi of chords[index]) voice(index * 8, midi, 8.7 * beat, midi < 50 ? 0.016 : 0.008, true);
  }

  const melody = [
    [0.75, 76], [2.5, 72], [4.5, 71], [6.75, 69],
    [8.5, 72], [10.25, 77], [12.75, 76], [14.5, 72],
    [16.5, 71], [18.75, 76], [20.5, 79], [22.25, 76],
    [24.75, 74], [26.25, 69], [28, 67], [30.5, 71],
  ];
  for(const [start, midi] of melody){
    voice(start, midi, 1.68, 0.025, false);
    voice(start + 0.54, midi, 1.52, 0.006, false);
  }
  return buffer;
}

export function createAudio():GameAudio{
  let context:AudioContext|undefined;
  let loop:AudioBuffer|undefined;
  let playback:{music:AudioBufferSourceNode; output:GainNode}|undefined;
  let enabled = false;

  function syncPlayback():void{
    if(!context) return;
    const now = context.currentTime;
    if(!enabled || document.hidden || context.state !== "running"){
      if(!playback) return;
      if(context.state === "running"){
        playback.output.gain.setTargetAtTime(0, now, 0.012);
        playback.music.stop(now + 0.075);
      } else {
        playback.output.disconnect();
        playback.music.stop();
      }
      playback = undefined;
      return;
    }
    if(!loop || playback) return;

    const output = context.createGain();
    output.gain.setValueAtTime(0, now);
    output.gain.setTargetAtTime(0.8, now, 0.035);
    output.connect(context.destination);

    const music = context.createBufferSource();
    music.buffer = loop;
    music.loop = true;
    music.connect(output);
    music.onended = ():void => {
      music.disconnect();
      output.disconnect();
    };
    music.start(now);
    playback = {music, output};
  }

  function handleVisibility():void{
    if(!document.hidden && enabled && (context?.state === "suspended" || context?.state === "interrupted")){
      void context.resume().then(syncPlayback, syncPlayback);
    }
    syncPlayback();
  }

  async function enable():Promise<boolean>{
    if(typeof AudioContext === "undefined") return false;
    try {
      if(!context || context.state === "closed"){
        context = new AudioContext();
        loop = undefined;
        context.addEventListener("statechange", syncPlayback);
        document.addEventListener("visibilitychange", handleVisibility);
      }
      enabled = true;
      if(context.state !== "running") await context.resume();
      if(!enabled || context.state !== "running"){
        mute();
        return false;
      }

      loop ??= makeLoop(context);
      syncPlayback();
      return true;
    } catch {
      mute();
      return false;
    }
  }

  function mute():void{
    enabled = false;
    syncPlayback();
  }

  function effect(name:AudioEffect):void{
    if(!playback || context?.state !== "running" || document.hidden) return;
    const time = context.currentTime + 0.005;
    for(const [midi, duration, volume, delay = 0, waveform = "sine"] of effects[name]){
      const start = time + delay;
      const end = start + duration;
      const oscillator = context.createOscillator();
      oscillator.type = waveform;
      oscillator.frequency.value = frequency(midi);

      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.025, duration * 0.22));
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      oscillator.connect(envelope).connect(playback.output);
      oscillator.onended = ():void => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(end);
    }
  }

  return {enable, mute, effect};
}

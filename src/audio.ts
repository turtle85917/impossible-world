import type {LevelTheme} from "./levels";

type AudioEffect = "pick"|"step"|"climb"|"dock"|"connect"|"complete"|"tutorial"|"door"|"select"|"button"|"locked";
export interface AudioVolumes{master:number; bgm:number; sfx:number;}
export type MusicTheme = "selection"|LevelTheme;
type SoundNote = readonly [midi:number, duration:number, volume:number, delay?:number, waveform?:OscillatorType];

interface GameAudio{
  enable():Promise<boolean>;
  mute():void;
  effect(name:AudioEffect):void;
  setTheme(theme:MusicTheme):void;
  setVolumes(volumes:AudioVolumes):void;
}

const effects:Record<AudioEffect, readonly SoundNote[]> = {
  select: [[64, 0.22, 0.046], [71, 0.31, 0.042, 0.09], [76, 0.48, 0.034, 0.2]],
  button: [[72, 0.11, 0.025]],
  locked: [[49, 0.1, 0.046, 0, "triangle"], [46, 0.18, 0.037, 0.09, "triangle"]],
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

function makeLoop(context:AudioContext, theme:MusicTheme):AudioBuffer{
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

  const shift = {selection: 2, start: 0, middle: -2, late: -5, finale: -7}[theme];
  const chords = [[45, 52, 57, 60], [41, 48, 55, 57], [48, 55, 59, 64], [43, 50, 57, 62]];
  for(let index = 0; index < chords.length; index++){
    for(const midi of chords[index]) voice(index * 8, midi + shift, 8.7 * beat, midi < 50 ? 0.016 : 0.008, true);
  }

  const melody = [
    [0.75, 76], [2.5, 72], [4.5, 71], [6.75, 69],
    [8.5, 72], [10.25, 77], [12.75, 76], [14.5, 72],
    [16.5, 71], [18.75, 76], [20.5, 79], [22.25, 76],
    [24.75, 74], [26.25, 69], [28, 67], [30.5, 71],
  ];
  for(const [start, midi] of melody){
    voice(start, midi + shift, 1.68, 0.025, false);
    voice(start + 0.54, midi + shift, 1.52, 0.006, false);
  }
  return buffer;
}

export function createAudio():GameAudio{
  let context:AudioContext|undefined;
  let loop:AudioBuffer|undefined;
  let playback:{music:AudioBufferSourceNode; output:GainNode}|undefined;
  let enabled = false;
  let theme:MusicTheme = "start";
  let volumes:AudioVolumes = {master: 1, bgm: 1, sfx: 1};
  let masterGain:GainNode|undefined;
  let effectGain:GainNode|undefined;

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
    output.gain.setTargetAtTime(0.8 * volumes.bgm, now, 0.035);
    output.connect(masterGain!);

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
        masterGain = context.createGain();
        masterGain.gain.value = volumes.master;
        masterGain.connect(context.destination);
        effectGain = context.createGain();
        effectGain.gain.value = volumes.sfx;
        effectGain.connect(masterGain);
        context.addEventListener("statechange", syncPlayback);
        document.addEventListener("visibilitychange", handleVisibility);
      }
      enabled = true;
      if(context.state !== "running") await context.resume();
      if(!enabled || context.state !== "running"){
        mute();
        return false;
      }

      loop ??= makeLoop(context, theme);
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

  function setVolumes(next:AudioVolumes):void{
    volumes = next;
    if(!context) return;
    masterGain?.gain.setTargetAtTime(volumes.master, context.currentTime, 0.02);
    effectGain?.gain.setTargetAtTime(volumes.sfx, context.currentTime, 0.02);
    playback?.output.gain.setTargetAtTime(0.8 * volumes.bgm, context.currentTime, 0.02);
  }

  function setTheme(next:MusicTheme):void{
    if(theme === next) return;
    theme = next;
    if(!context) return;
    loop = makeLoop(context, theme);
    if(playback){
      playback.output.gain.setTargetAtTime(0, context.currentTime, 0.04);
      playback.music.stop(context.currentTime + 0.18);
      playback = undefined;
    }
    syncPlayback();
  }

  function effect(name:AudioEffect):void{
    if(!enabled || !effectGain || context?.state !== "running" || document.hidden) return;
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
      oscillator.connect(envelope).connect(effectGain);
      oscillator.onended = ():void => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(end);
    }
  }

  return {enable, mute, effect, setTheme, setVolumes};
}

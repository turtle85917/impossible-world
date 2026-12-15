import type {LevelTheme} from "./levels";

type AudioEffect = "pick"|"step"|"climb"|"dock"|"connect"|"complete"|"tutorial"|"door"|"select"|"button"|"locked"|"dialClose"|"dialOpen"|"reveal";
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
  // 회랑에 올라서면 다이얼이 조여 드는 낮은 두 음, 내려서면 풀려나는 오르는 두 음.
  dialClose: [[62, 0.09, 0.03, 0, "triangle"], [55, 0.16, 0.028, 0.06, "triangle"]],
  dialOpen: [[55, 0.09, 0.026, 0, "triangle"], [62, 0.18, 0.026, 0.06, "triangle"]],
  // 누름판: 눌리는 소리 뒤에 낮은 울림이 차오르며 솟아오른다.
  reveal: [[45, 0.12, 0.05, 0, "triangle"], [38, 1.0, 0.05, 0.08, "sine"], [57, 0.5, 0.022, 0.55, "sine"], [64, 0.55, 0.02, 0.78, "sine"], [69, 0.7, 0.018, 1.0, "sine"]],
  step: [[46, 0.085, 0.022, 0, "triangle"]],
  climb: [[53, 0.12, 0.028, 0, "triangle"], [63, 0.09, 0.014, 0.018]],
  dock: [[57, 0.21, 0.068, 0, "triangle"], [69, 0.24, 0.026, 0.035]],
  connect: [[67, 0.34, 0.048], [72, 0.42, 0.041, 0.085], [76, 0.45, 0.037, 0.17]],
  complete: [[60, 0.44, 0.057], [67, 0.5, 0.053, 0.105], [76, 0.62, 0.047, 0.24], [84, 0.77, 0.034, 0.37]],
};

function frequency(midi:number):number{
  return 440 * 2 ** ((midi - 69) / 12);
}

type MusicPattern = readonly (readonly [beat:number, note:number])[];

interface MusicArrangement{
  bpm:number;
  chords:readonly (readonly number[])[];
  melody:readonly MusicPattern[];
  accompaniment:MusicPattern;
  melodyLength:number;
  echoDelay:number;
}

const arrangements:Record<"start"|"middle"|"late"|"finale", MusicArrangement> = {
  start: {
    bpm: 108,
    chords: [
      [48, 55, 64, 67, 74], [45, 52, 60, 64, 67], [41, 48, 60, 65, 69], [43, 50, 59, 62, 67],
      [40, 55, 60, 64, 67], [41, 48, 57, 65, 67], [50, 57, 60, 65, 69], [43, 50, 59, 62, 69],
    ],
    melody: [
      [[0.5, 76], [1, 79], [2, 81], [3, 79]], [[0, 76], [1, 72], [2.5, 76], [3, 79]],
      [[0, 81], [0.75, 79], [2, 77], [3, 76]], [[0, 74], [1.5, 79], [2.5, 83]],
      [[0.5, 76], [1, 79], [2, 84], [3, 83]], [[0, 81], [1.5, 77], [2, 79], [3, 81]],
      [[0, 77], [0.75, 76], [2, 74], [3, 69]], [[0.5, 71], [1.5, 74], [2.5, 79]],
    ],
    accompaniment: [[0, 0], [0.5, 2], [1.5, 3], [2, 1], [2.5, 2], [3.5, 4]],
    melodyLength: 1.05,
    echoDelay: 1.5,
  },
  middle: {
    bpm: 126,
    chords: [
      [50, 57, 62, 66, 71], [47, 54, 62, 66, 69], [43, 50, 59, 66, 69], [45, 52, 59, 64, 67],
      [50, 57, 62, 66, 71], [48, 55, 60, 64, 67], [43, 50, 59, 62, 66], [45, 52, 61, 64, 69],
    ],
    melody: [
      [[0.75, 74], [1.5, 78], [2.25, 81], [2.75, 78], [3.25, 83]], [[0, 81], [1.25, 78], [2.75, 74]],
      [[0.75, 71], [1.5, 74], [2.25, 78], [2.75, 81]], [[0.5, 79], [1.75, 76], [2.5, 74], [3.25, 76]],
      [[0, 78], [0.5, 81], [1.5, 86], [2.25, 83], [3, 81]], [[0.75, 84], [1.5, 79], [2.25, 76], [3.25, 72]],
      [[0, 71], [1.25, 74], [1.75, 78], [2.5, 79]], [[0.75, 76], [1.5, 73], [2.25, 81], [3.25, 73]],
    ],
    accompaniment: [[0, 0], [0.75, 3], [1.5, 4], [2.5, 1], [3.25, 2]],
    melodyLength: 0.65,
    echoDelay: 0.75,
  },
  late: {
    bpm: 58,
    chords: [
      [38, 45, 53, 57, 62], [34, 41, 50, 57, 60], [31, 43, 50, 57, 58], [33, 45, 52, 55, 61],
      [38, 45, 53, 60, 64], [41, 48, 53, 56, 60], [34, 41, 50, 57, 60], [33, 45, 52, 58, 61],
      [38, 45, 53, 57, 62], [36, 43, 51, 55, 60], [31, 43, 50, 57, 58], [33, 45, 52, 58, 61],
      [34, 41, 50, 57, 60], [31, 43, 50, 53, 58], [33, 45, 52, 55, 61], [38, 45, 53, 57, 62],
    ],
    melody: [
      [[1.5, 57], [3, 53]], [], [[1, 58], [2.75, 57]], [[1.5, 55], [3, 61]],
      [[0.5, 62], [2.75, 64]], [[2, 60]], [], [[1.25, 58], [3, 57]],
      [[0.5, 53], [2.5, 57]], [[1.25, 55]], [[1.5, 58], [3, 62]], [[1.75, 61]],
      [], [[1.5, 57], [3, 58]], [[1.5, 55], [3, 61]], [[0.5, 62], [2.25, 50]],
    ],
    accompaniment: [[0, 0], [2.5, 1]],
    melodyLength: 2.1,
    echoDelay: 0.85,
  },
  // 7단계: 다 단조의 느린 행진. 나폴리 화음(Db)과 딸림화음(G)으로 무게를 싣고, 근음을 북처럼 두드린다.
  finale: {
    bpm: 52,
    chords: [
      [36, 43, 51, 55, 60], [32, 44, 51, 56, 60], [29, 41, 48, 53, 56], [31, 43, 50, 55, 59],
      [36, 43, 51, 55, 63], [37, 44, 49, 53, 56], [32, 44, 48, 51, 56], [31, 43, 50, 55, 59],
    ],
    melody: [
      [[0, 67], [2, 72], [3, 70]], [[0, 68], [2, 67], [3, 63]],
      [[0, 65], [1.5, 68], [3, 72]], [[0, 71], [2, 67]],
      [[0, 72], [1, 75], [2, 79], [3, 77]], [[0, 77], [1.5, 73], [3, 72]],
      [[0, 75], [2, 72], [3, 68]], [[0, 67], [2, 71], [3, 74]],
    ],
    accompaniment: [[0, 0], [1, 1], [2, 0], [2.5, 0], [3, 1]],
    melodyLength: 2.4,
    echoDelay: 1.5,
  },
};

// 곡마다 체감 음량을 맞추는 배율. 후반곡은 저음 위주라 같은 진폭에서도 작게 들려(A-가중 기준 시작곡보다 약 9.5dB 낮음) 키우고, 밝은 곡은 줄인다.
const themeGain:Record<MusicTheme, number> = {selection: 1, start: 0.5, middle: 0.68, late: 1.9, finale: 0.85};

function makeLoop(context:AudioContext, theme:MusicTheme):AudioBuffer{
  const arrangement = theme === "selection" ? undefined : arrangements[theme];
  const beat = arrangement ? 60 / arrangement.bpm : 0.78;
  const dark = theme === "late" || theme === "finale";
  const noteAttack = dark ? 0.085 : theme === "middle" ? 0.018 : 0.036;
  const noteHarmonic = dark ? 0.065 : theme === "middle" ? 0.28 : 0.19;
  // 저음 중심인 후반곡은 낮은 샘플레이트로 합성해 레벨 진입 시간을 줄인다.
  const rate = Math.min(context.sampleRate, dark ? 12_000 : 24_000);
  const buffer = context.createBuffer(1, Math.round(rate * (arrangement ? arrangement.chords.length * 4 : 32) * beat), rate);
  const samples = buffer.getChannelData(0);

  function voice(startBeat:number, midi:number, duration:number, volume:number, sustained:boolean):void{
    const start = Math.round(startBeat * beat * rate);
    const frames = Math.round(duration * rate);
    const attack = rate * (sustained ? 0.9 : noteAttack);
    const release = rate * (sustained ? 1.12 : duration * 0.75);
    const pitch = 2 * Math.PI * frequency(midi) / rate;
    for(let frame = 0; frame < frames; frame++){
      const phase = pitch * frame;
      const envelope = Math.min(1, frame / attack, (frames - frame) / release);
      const overtone = sustained ? 0.072 * Math.sin(phase * 2) : noteHarmonic * Math.sin(phase * 3) * Math.exp(-frame / (rate * 0.28));
      samples[(start + frame) % samples.length] += (Math.sin(phase) + overtone) * envelope * volume;
    }
  }

  if(arrangement){
    const {chords, melody, accompaniment, melodyLength, echoDelay} = arrangement;
    for(let bar = 0; bar < chords.length; bar++){
      const downbeat = bar * 4;
      const chord = chords[bar];
      for(let note = 0; note < chord.length; note++){
        voice(downbeat, chord[note], 4.6 * beat, note === 0 ? 0.023 : 0.008, true);
      }
      // 7단계는 한 옥타브 아래 근음을 깔아 웅장하게 받친다. 스피커가 내기 어려운 32Hz 미만으로는 내려가지 않는다.
      if(theme === "finale") voice(downbeat, Math.max(chord[0] - 12, chord[0] % 12 + 24), 4.6 * beat, 0.026, true);
      for(const [offset, note] of accompaniment){
        voice(downbeat + offset, chord[note], beat * (dark ? 1.6 : 0.72), note < 2 ? 0.016 : 0.01, false);
      }
      for(const [offset, midi] of melody[bar]){
        voice(downbeat + offset, midi, melodyLength * beat, dark ? 0.019 : 0.028, false);
        voice(downbeat + offset + echoDelay, midi, melodyLength * beat, 0.005, false);
      }
    }
    return buffer;
  }

  const shift = theme === "selection" ? 2 : -7;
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
  const loops = new Map<MusicTheme, AudioBuffer>();
  let playback:{theme:MusicTheme; music:AudioBufferSourceNode; output:GainNode}|undefined;
  let enabled = false;
  let theme:MusicTheme = "start";
  let volumes:AudioVolumes = {master: 1, bgm: 1, sfx: 1};
  let masterGain:GainNode|undefined;
  let effectGain:GainNode|undefined;

  function syncPlayback():void{
    if(!context || !masterGain) return;
    const active = enabled && !document.hidden && context.state === "running";
    if(active && playback?.theme === theme) return;

    let loop = active ? loops.get(theme) : undefined;
    if(active && !loop){
      loop = makeLoop(context, theme);
      loops.set(theme, loop);
    }
    const now = context.currentTime;
    if(playback){
      if(context.state === "running"){
        playback.output.gain.setTargetAtTime(0, now, loop ? 0.04 : 0.012);
        playback.music.stop(now + (loop ? 0.18 : 0.075));
      }else{
        playback.output.disconnect();
        playback.music.stop();
      }
      playback = undefined;
    }
    if(!loop) return;

    const output = context.createGain();
    output.gain.setValueAtTime(0, now);
    output.gain.setTargetAtTime(0.8 * volumes.bgm * themeGain[theme], now, 0.035);
    output.connect(masterGain);

    const music = context.createBufferSource();
    music.buffer = loop;
    music.loop = true;
    music.connect(output);
    music.onended = ():void => {
      music.disconnect();
      output.disconnect();
    };
    music.start(now);
    playback = {theme, music, output};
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
        loops.clear();
        playback = undefined;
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
    if(playback) playback.output.gain.setTargetAtTime(0.8 * volumes.bgm * themeGain[playback.theme], context.currentTime, 0.02);
  }

  function setTheme(next:MusicTheme):void{
    if(theme === next) return;
    theme = next;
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

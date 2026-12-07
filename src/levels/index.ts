import type {StageDefinition} from "../stage";
import {levelOne} from "./one";
import {levelTwo} from "./two";
import {tutorialStage} from "./tutorial";

export type LevelTheme = "start"|"middle"|"late"|"finale";

export interface Level{
  id:string;
  name:string;
  title:string;
  theme:LevelTheme;
  stage?:StageDefinition;
}

export const levels:readonly Level[] = [
  {id: "tutorial", name: "튜토리얼", title: "층층 정원", theme: "start", stage: tutorialStage},
  {id: "level-one", name: "1단계 · 달그림자 회랑", title: "달그림자 회랑", theme: "start", stage: levelOne},
  {id: "level-two", name: "2단계 · 회전 정원", title: "회전 정원", theme: "start", stage: levelTwo},
  {id: "level-three", name: "3단계 · 준비 중", title: "준비 중", theme: "middle"},
  {id: "level-four", name: "4단계 · 준비 중", title: "준비 중", theme: "middle"},
  {id: "level-five", name: "5단계 · 준비 중", title: "준비 중", theme: "late"},
  {id: "level-six", name: "6단계 · 준비 중", title: "준비 중", theme: "late"},
  {id: "level-seven", name: "7단계 · 준비 중", title: "준비 중", theme: "finale"},
];

const firstMissing = levels.findIndex((level, index):boolean => index > 0 && !level.stage);
export const playableCount = firstMissing < 0 ? levels.length - 1 : firstMissing - 1;

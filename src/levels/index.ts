import type {StageDefinition} from "../stage";
import {levelOne} from "./one";
import {levelTwo} from "./two";
import {tutorialStage} from "./tutorial";

export interface Level{
  id:string;
  name:string;
  stage:StageDefinition;
}

export const levels:readonly Level[] = [
  {id: "tutorial", name: "튜토리얼", stage: tutorialStage},
  {id: "level-one", name: "1단계 · 달그림자 회랑", stage: levelOne},
  {id: "level-two", name: "2단계 · 회전 정원", stage: levelTwo},
];

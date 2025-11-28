export interface NailColorRecommendation {
  hex: string;
  name: string;
  description: string;
  reason: string;
}

export interface RealProduct {
  title: string;
  brand: string;
  url: string;
}

export enum AppState {
  HOME = 'HOME',
  SEARCH = 'SEARCH',
  CAMERA = 'CAMERA',
  ANALYZING = 'ANALYZING',
  TRY_ON = 'TRY_ON',
}
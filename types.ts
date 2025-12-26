
export enum VoiceName {
  KORE = 'Kore',
  PUCK = 'Puck',
  CHARON = 'Charon',
  ZEPHYR = 'Zephyr',
  FENRIR = 'Fenrir'
}

export interface AudioState {
  isPlaying: boolean;
  duration: number;
  currentTime: number;
  isLoading: boolean;
}

export interface GenerationConfig {
  voice: VoiceName;
  pitch: number;
  speed: number;
}



export enum ApiKeySource {
  DEFAULT = 'DEFAULT',
  CUSTOM = 'CUSTOM',
}

export interface Settings {
  apiKeySource: ApiKeySource;
  customApiKeys: string[];
  currentApiKeyIndex: number;
}

export type NarrativePerspective = 'Ngôi thứ hai' | 'Ngôi thứ ba Giới hạn' | 'Ngôi thứ ba Toàn tri' | 'Nhãn Quan Toàn Tri';

// FIX: Add missing properties to WorldCreationState to match usage in GameState and components.
export interface WorldCreationState {
  genre: string;
  description: string;
  isNsfw: boolean;
  narrativePerspective?: NarrativePerspective;
  character: {
    name: string;
    gender: 'Nam' | 'Nữ' | 'Tự định nghĩa';
    customGender: string;
    personality?: string;
    biography?: string;
    skills?: string;
  };
}

export interface GameTurn {
  selectedEvent: string | null;
  storyText: string;
  omniscientInterlude?: {
    title: string;
    text: string;
  }
}

export interface NPC {
  id: string;
  name: string;
  gender: string;
  personality: string;
  relationship: string;
  status: string;
  lastInteractionSummary: string;
  isProtected?: boolean;
  sortOrder?: number;
}

export interface ChronicleEntry {
  turnNumber: number;
  timestamp: string;
  isoTimestamp?: string;
  summary: string;
}

// Dummy GameState for UI showcase
export interface GameState {
  history: GameTurn[];
  worldContext: WorldCreationState;
  npcs: NPC[];
  chronicleHistory: ChronicleEntry[];
}

export type ViewMode = 'desktop' | 'mobile';

// FIX: Added missing AI setting types for AiControlModal.tsx
export type LustModeFlavor = 'DOMINATION' | 'HARMONY' | 'SUBMISSION' | 'TEASING' | 'SEDUCTION' | 'AI_FREESTYLE';

export type NpcMindset = 'DEFAULT' | 'PRIMAL_INSTINCT' | 'TORN_MIND' | 'IRON_WILL' | 'HEDONISTIC_MIND';

export type DestinyCompassMode = 'NORMAL' | 'HARSH' | 'HELLISH';

export interface AiSettings {
    destinyCompassMode: DestinyCompassMode;
    flowOfDestinyInterval: number | null;
    isLogicModeOn: boolean;
    isStrictInterpretationOn: boolean;
    lustModeFlavor: LustModeFlavor | null;
    isConscienceModeOn: boolean;
    npcMindset: NpcMindset;
}

export interface SaveGame {
  id: string; // ISO timestamp string for unique ID
  name: string;
  timestamp: string; // ISO timestamp string
  turnNumber: number;
  characterName: string;
  gameState: GameState;
}
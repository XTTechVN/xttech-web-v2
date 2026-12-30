import { orgScreens } from './screens-org';
import { systemScreens } from './screens-system';
import type { Screen } from './types';

export const SCREENS = { ...orgScreens, ...systemScreens };
export type ScreenId = keyof typeof SCREENS;
export const screenOf = (id: string): Screen | undefined => (SCREENS as Record<string, Screen>)[id];

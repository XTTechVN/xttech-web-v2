'use client';

import { useSyncExternalStore } from 'react';
import { isIosApp } from '@/utils/platform';

const subscribe = () => () => {};

/** Server và lượt hydrate luôn là false để HTML khớp; trên app iOS đổi thành true ngay sau đó */
export const useIsIosApp = (): boolean => useSyncExternalStore(subscribe, isIosApp, () => false);

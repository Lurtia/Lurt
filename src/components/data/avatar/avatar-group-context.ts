'use client';

import { createContext, useContext } from 'react';

import type { AvatarSize } from './avatar';

export const AvatarGroupContext = createContext<{ size: AvatarSize } | null>(null);

export const useAvatarGroup = () => useContext(AvatarGroupContext);

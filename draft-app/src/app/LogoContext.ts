import { createContext } from 'react'
import { EMPTY_LOGOS } from '../data/logos.ts'
import type { LogoLookup } from '../data/logos.ts'

export const LogoContext = createContext<LogoLookup>(EMPTY_LOGOS)

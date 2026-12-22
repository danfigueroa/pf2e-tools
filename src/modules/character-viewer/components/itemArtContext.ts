import { createContext } from 'react'
import type { ItemArtApi } from './useItemArt'

// Compartilha uma só assinatura do campo da ficha entre inventário, combate e diálogos.
export const ItemArtContext = createContext<ItemArtApi | null>(null)

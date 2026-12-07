import { useEffect, useSyncExternalStore } from 'react'
import { isEn, tr } from '../../../i18n'

// Nomes de itens em português: só a apresentação. O nome original continua sendo o que identifica o item no
// inventário, na exportação para a Ficha e no pedido de descrição. São ~4.700 nomes, então o arquivo vem sob
// demanda (chunk próprio), só quando uma tela de itens abre, e nunca em inglês.

let names: Record<string, string> | null = null
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

function loadItemNames() {
  if (isEn || names || loading) return
  loading = import('./itemNames.pt.json')
    .then((m) => {
      names = m.default as Record<string, string>
      listeners.forEach((l) => l())
    })
    .catch(() => { loading = null })
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => { listeners.delete(cb) }
}
const snapshot = () => names

/** O nome de exibição de um item do catálogo (o original enquanto a lista carrega, em inglês e no conteúdo da mesa). */
export function itemName(name: string, homebrew?: unknown): string {
  return !isEn && !homebrew && names && Object.hasOwn(names, name) ? names[name] : name
}

/** Pede a lista e redesenha quando ela chega. Devolve a lista (ou `null`) para entrar nas dependências de um `useMemo`. */
export function useItemNames(): Record<string, string> | null {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot)
  useEffect(loadItemNames, [])
  return current
}

// Categorias e subcategorias da AON (`item.category`/`item.subcategory`). O que não estiver aqui aparece como veio.
const LABELS: Record<string, string> = {
  'Adjustments': tr('Ajustes', 'Adjustments'),
  'Adventuring Gear': tr('Equipamento de aventura', 'Adventuring Gear'),
  'Alchemical Items': tr('Itens alquímicos', 'Alchemical Items'),
  'Apex Items': tr('Itens ápice', 'Apex Items'),
  'Armor': tr('Armadura', 'Armor'),
  'Artifacts': tr('Artefatos', 'Artifacts'),
  'Assistive Items': tr('Itens de assistência', 'Assistive Items'),
  'Banners': tr('Estandartes', 'Banners'),
  'Blighted Boons': tr('Dádivas maculadas', 'Blighted Boons'),
  'Consumables': tr('Consumíveis', 'Consumables'),
  'Contracts': tr('Contratos', 'Contracts'),
  'Cursed Items': tr('Itens amaldiçoados', 'Cursed Items'),
  'Customizations': tr('Personalizações', 'Customizations'),
  'Grafts': tr('Enxertos', 'Grafts'),
  'Grimoires': tr('Grimórios', 'Grimoires'),
  'Held Items': tr('Itens empunhados', 'Held Items'),
  'Intelligent Items': tr('Itens inteligentes', 'Intelligent Items'),
  'Materials': tr('Materiais', 'Materials'),
  'Other': tr('Outros', 'Other'),
  'Relics': tr('Relíquias', 'Relics'),
  'Runes': tr('Runas', 'Runes'),
  'Services': tr('Serviços', 'Services'),
  'Shields': tr('Escudos', 'Shields'),
  'Shrouds': tr('Mortalhas', 'Shrouds'),
  'Snares': tr('Armadilhas', 'Snares'),
  'Spellhearts': tr('Corações de magia', 'Spellhearts'),
  'Staves': tr('Cajados', 'Staves'),
  'Structures': tr('Estruturas', 'Structures'),
  'Tattoos': tr('Tatuagens', 'Tattoos'),
  'Wands': tr('Varinhas', 'Wands'),
  'Weapons': tr('Armas', 'Weapons'),
  'Worn Items': tr('Vestíveis', 'Worn Items'),
  'Alchemical Ammunition': tr('Munição alquímica', 'Alchemical Ammunition'),
  'Alchemical Bombs': tr('Bombas alquímicas', 'Alchemical Bombs'),
  'Alchemical Elixirs': tr('Elixires alquímicos', 'Alchemical Elixirs'),
  'Alchemical Food': tr('Comida alquímica', 'Alchemical Food'),
  'Alchemical Other': tr('Outros alquímicos', 'Alchemical Other'),
  'Alchemical Poisons': tr('Venenos alquímicos', 'Alchemical Poisons'),
  'Alchemical Tools': tr('Ferramentas alquímicas', 'Alchemical Tools'),
  'Bottled Monstrosities': tr('Monstruosidades engarrafadas', 'Bottled Monstrosities'),
  'Drugs': tr('Drogas', 'Drugs'),
  'Base Armor': tr('Armadura básica', 'Base Armor'),
  'Basic Magic Armor': tr('Armadura mágica básica', 'Basic Magic Armor'),
  'Precious Material Armor': tr('Armadura de material precioso', 'Precious Material Armor'),
  'Specific Magic Armor': tr('Armadura mágica específica', 'Specific Magic Armor'),
  'Animal Companion Mobility Aids': tr('Auxílios de mobilidade para companheiros', 'Animal Companion Mobility Aids'),
  'Canes & Crutches': tr('Bengalas e muletas', 'Canes & Crutches'),
  'Mobility Devices': tr('Dispositivos de mobilidade', 'Mobility Devices'),
  'Prostheses': tr('Próteses', 'Prostheses'),
  'Tails': tr('Caudas', 'Tails'),
  'Vision Assistance': tr('Auxílio de visão', 'Vision Assistance'),
  'Fulu': tr('Fulu', 'Fulu'),
  'Gadgets': tr('Engenhocas', 'Gadgets'),
  'Magical Ammunition': tr('Munição mágica', 'Magical Ammunition'),
  'Magical Siege Ammunition': tr('Munição de cerco mágica', 'Magical Siege Ammunition'),
  'Missive': tr('Missivas', 'Missive'),
  'Oils': tr('Óleos', 'Oils'),
  'Other Consumables': tr('Outros consumíveis', 'Other Consumables'),
  'Potions': tr('Poções', 'Potions'),
  'Scrolls': tr('Pergaminhos', 'Scrolls'),
  'Spell Catalysts': tr('Catalisadores de magia', 'Spell Catalysts'),
  'Talismans': tr('Talismãs', 'Talismans'),
  'Tea': tr('Chás', 'Tea'),
  'Whetstones': tr('Pedras de amolar', 'Whetstones'),
  'Bargained Contracts': tr('Contratos barganhados', 'Bargained Contracts'),
  'Draconic Pacts': tr('Pactos dracônicos', 'Draconic Pacts'),
  'Infernal Contracts': tr('Contratos infernais', 'Infernal Contracts'),
  'Other Contracts': tr('Outros contratos', 'Other Contracts'),
  'Holsters': tr('Coldres', 'Holsters'),
  'Other Modifications': tr('Outras modificações', 'Other Modifications'),
  'Scopes': tr('Lunetas', 'Scopes'),
  'Stabilizers': tr('Estabilizadores', 'Stabilizers'),
  'Relic Seeds': tr('Sementes de relíquia', 'Relic Seeds'),
  'Accessory Runes': tr('Runas de acessório', 'Accessory Runes'),
  'Armor Property Runes': tr('Runas de propriedade de armadura', 'Armor Property Runes'),
  'Clan Dagger Filigrees': tr('Filigranas de adaga de clã', 'Clan Dagger Filigrees'),
  'Fundamental Armor Runes': tr('Runas fundamentais de armadura', 'Fundamental Armor Runes'),
  'Fundamental Weapon Runes': tr('Runas fundamentais de arma', 'Fundamental Weapon Runes'),
  'Shield Runes': tr('Runas de escudo', 'Shield Runes'),
  'Weapon Property Runes': tr('Runas de propriedade de arma', 'Weapon Property Runes'),
  'Secret Society Membership Services': tr('Filiação a sociedades secretas', 'Secret Society Membership Services'),
  'Spellcasting': tr('Conjuração', 'Spellcasting'),
  'Transportation': tr('Transporte', 'Transportation'),
  'Base Shields': tr('Escudos básicos', 'Base Shields'),
  'Precious Material Shields': tr('Escudos de material precioso', 'Precious Material Shields'),
  'Specific Shields': tr('Escudos específicos', 'Specific Shields'),
  'Magical Snares': tr('Armadilhas mágicas', 'Magical Snares'),
  'Coda': tr('Coda', 'Coda'),
  'Magic Wands': tr('Varinhas mágicas', 'Magic Wands'),
  'Specialty Wands': tr('Varinhas especiais', 'Specialty Wands'),
  'Base Weapons': tr('Armas básicas', 'Base Weapons'),
  'Basic Magic Weapons': tr('Armas mágicas básicas', 'Basic Magic Weapons'),
  'Beast Guns': tr('Armas de fera', 'Beast Guns'),
  'Precious Material Weapons': tr('Armas de material precioso', 'Precious Material Weapons'),
  'Specific Magic Weapons': tr('Armas mágicas específicas', 'Specific Magic Weapons'),
  'Companion Items': tr('Itens de companheiro', 'Companion Items'),
  'Eidolon Items': tr('Itens de eidolon', 'Eidolon Items'),
  'Other Worn Items': tr('Outros vestíveis', 'Other Worn Items'),
}

/** "Adventuring Gear" → "Equipamento de aventura". */
export const itemCategoryLabel = (value?: string): string | undefined => (value ? LABELS[value] ?? value : undefined)

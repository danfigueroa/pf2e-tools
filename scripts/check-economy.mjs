// Confere que TODO talento, habilidade e item do elenco que custa ação, reação ou Ponto Mítico
// tem um caminho na ficha que o contabiliza — sem rede: lê os JSONs das fichas e os pacotes de
// descrição (`public/descriptions/`), que já trazem `actions`, `traits` e `frequency` da AON.
//
//   node scripts/check-economy.mjs
//
// Sai com código diferente de zero quando algo do elenco fica sem cobertura. Rode depois de
// publicar/regerar um pacote (level-up de personagem novo) e depois de mexer em `activities.ts`,
// `mythicFeats.ts`, `mythicUse.ts` ou nas faixas de classe.
//
// Cobertura de cada item, na ordem:
//   1. "Usar" genérico   — `activityOf` devolve o custo (talentos/habilidades com ação, reação ou ponto);
//   2. caminho próprio   — `DEDICATED` em `activities.ts` (Rage, Shield Block, Godspeed…);
//   3. ✦ dos diálogos    — talento que só gasta ponto quando uma rolagem o pede (`mythicUse.ts`);
//   4. sem custo no turno — ação livre sem recurso, exploração (minutos) ou passivo.

import { register } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'

register('./ts-loader.mjs', import.meta.url)

const act = await import('../src/modules/character-viewer/activities.ts')
const sc = await import('../src/modules/character-viewer/spellCast.ts')
const mf = await import('../src/modules/character-viewer/mythicFeats.ts')
const mu = await import('../src/modules/character-viewer/mythicUse.ts')
const relics = await import('../src/modules/character-viewer/relics.ts')
const { specialLookupName } = await import('../src/modules/character-viewer/sharedClassFeatures.ts')
const sr = await import('../src/modules/character-viewer/strikeRoutes.ts')

// Rotas para o Golpe (`strikeRoutes.ts`): só para quem o Golpe cobra (está em `DEDICATED`), e o custo
// declarado tem de ser o da AON quando o pacote o traz.
for (const name of Object.keys(sr.STRIKE_ROUTES)) {
    if (!/^diálogo do Golpe$/.test(act.DEDICATED[name] ?? '')) fail(`strikeRoutes: "${name}" não é 'diálogo do Golpe' em DEDICATED`)
}

/** Talentos que gastam ponto numa rolagem (✦) — o `mythicUse.ts` os oferece no diálogo. */
const MYTHIC_ROLL_FEATS = new Set(['Ears that Hear the Truth', 'Feet that Stride the Sky', 'Arms that Cut the Waves', 'Unbelievably Believable', 'Prescience'])
// Um teste em que cada chamado mítico vale (o texto de cada um na AON; a matriz inteira fica no check-rolls).
const CALLING_CASE = {
    "Acrobat's Calling": ['Acrobatics', 'balance'], "Artisan's Calling": ['Crafting', 'repair'], "Bookkeeper's Calling": ['Warfare Lore', 'recall'],
    "Caretaker's Calling": ['Medicine', 'treat-wounds'], "Demagogue's Calling": ['Intimidation', 'coerce'], "Guardian's Calling": ['Athletics', 'shove'],
    "Handler's Calling": ['Nature', 'command-animal'], "Hunter's Calling": ['Perception', 'seek'], "Sage's Calling": ['Arcana', 'recall'],
    "Thespian's Calling": ['Performance', 'perform'], "Thief's Calling": ['Thievery', 'steal'], "Doomsayer's Calling": ['Crafting', 'repair'],
    "Dreamer's Calling": ['Arcana', 'recall'], "Runelord's Calling": ['Arcana', 'identify-magic'], "Saga's Calling": ['Performance', 'perform'],
}
/** Gasta ponto fora do turno / sem efeito que a ficha acompanhe: só informativo. */
const MYTHIC_INFO_ONLY = new Set(["Hydra's Bond"])

const dir = new URL('../public/', import.meta.url)
const slugOf = {
    'brukuthur10': 'brukuthur-the-barbarian-android',
    'cerosqualhanthallas10': 'cerosqualhanthallas',
    'eldarion10': 'eldarion',
    'ghanburi10': 'ghan-buri',
    'nathaniel10': 'nathaniel-o-magus',
    'thalos10': 'thalos',
    'loki7': 'loki',
    'miranda7': 'miranda-stormblade',
    'heartsfolly7': 'hearts-folly',
    'woyd7': 'woyd',
}

let failures = 0
const fail = (msg) => { failures++; console.error(`✗ ${msg}`) }

for (const file of readdirSync(new URL('characters/', dir)).filter((f) => f.endsWith('.json'))) {
    const key = file.replace('.json', '')
    const bundleSlug = slugOf[key]
    if (!bundleSlug) { fail(`${file}: sem pacote de descrições mapeado (acrescente em slugOf)`); continue }
    const build = JSON.parse(readFileSync(new URL(`characters/${file}`, dir))).build
    const entries = JSON.parse(readFileSync(new URL(`descriptions/${bundleSlug}.json`, dir))).entries
    const tally = { generic: 0, dedicated: 0, roll: 0, free: 0, items: 0 }

    const owned = [
        ...build.feats.map((f) => ({ name: f[0], desc: entries.feat?.[f[0]] })),
        ...build.specials.map((n) => ({ name: n, desc: entries.special?.[specialLookupName(build, n)] })),
    ]
    for (const { name, desc } of owned) {
        if (!desc) continue
        const timed = sc.castTimeOf(desc.actions)
        const costs = timed.kind === 'actions' || timed.kind === 'reaction' || timed.kind === 'variable'
        const point = act.spendsMythicPoint(desc)
        if (act.isDedicated(name)) {
            tally.dedicated++
            // Dedicado do Golpe que custa ações precisa do botão que leva ao Golpe.
            const route = sr.strikeRouteOf(name, desc)
            if (act.DEDICATED[name.trim().toLowerCase()] === 'diálogo do Golpe' && timed.kind === 'actions' && !route) fail(`${build.name}: "${name}" custa ${desc.actions} no Golpe e não tem rota em strikeRoutes.ts`)
            if (route && timed.kind === 'actions' && timed.n !== route.fallback) fail(`${build.name}: "${name}" custa ${timed.n} na AON e ${route.fallback} em strikeRoutes.ts`)
            continue
        }
        if (act.activityOf(name, desc)) { tally.generic++; continue }
        if (MYTHIC_ROLL_FEATS.has(name) || MYTHIC_INFO_ONLY.has(name)) { tally.roll++; continue }
        if (costs || point) fail(`${build.name}: "${name}" custa ${desc.actions || 'ponto mítico'} e nenhum caminho o contabiliza`)
        else tally.free++
    }

    // Itens com custo de ativar (poções, elixires, venenos): o Inventário paga pela AON (`fetchItemTraits`).
    for (const [name, desc] of Object.entries(entries.item ?? {})) {
        if (desc?.actions) tally.items++
        void name
    }

    // O ✦ de cada talento de rolagem que a ficha tem precisa ser oferecido em algum contexto.
    for (const feat of MYTHIC_ROLL_FEATS) {
        if (!owned.some((o) => o.name === feat)) continue
        // Ears vale também na iniciativa, mas lá o Prescience vence quem tem os dois (o Woyd): confere no Sense Motive.
        const ctx = {
            'Ears that Hear the Truth': 'sense-motive', 'Feet that Stride the Sky': 'jump', 'Arms that Cut the Waves': 'swim',
            'Unbelievably Believable': 'influence', 'Prescience': 'initiative',
        }[feat]
        if (mu.mythicOptionFor(build, ctx)?.feat !== feat) fail(`${build.name}: ${feat} não é oferecido no contexto ${ctx}`)
    }
    for (const calling of mu.callingsOf(build)) {
        const [skill, action] = CALLING_CASE[calling] ?? []
        if (mu.callingOptionFor(build, skill, action)?.feat !== calling) fail(`${build.name}: ${calling} não é oferecido em ${skill} / ${action}`)
    }
    // O Mythic Strike vira ✦ no Golpe, e só com o talento.
    const hasMythicStrike = owned.some((o) => o.name === 'Mythic Strike')
    if (hasMythicStrike !== (mu.mythicOptionFor(build, 'strike')?.feat === 'Mythic Strike')) fail(`${build.name}: ✦ do Golpe não bate com o Mythic Strike da ficha`)

    // Os talentos míticos da faixa: o custo escrito em `mythicFeats.ts` tem de bater com a AON.
    for (const def of mf.mythicFeatsOf(build)) {
        const desc = entries.feat?.[def.name]
        if (!desc) { fail(`${build.name}: ${def.name} sem descrição no pacote`); continue }
        const aon = sc.castTimeOf(desc.actions)
        if (aon.kind !== def.info.time.kind || (aon.kind === 'actions' && aon.n !== def.info.time.n)) fail(`${build.name}: ${def.name} custa ${desc.actions} na AON e ${JSON.stringify(def.info.time)} em mythicFeats.ts`)
        if (def.info.mythicPoint !== act.spendsMythicPoint(desc)) fail(`${build.name}: ${def.name} — o Ponto Mítico não bate com o texto da AON`)
    }

    console.log(`${build.name.padEnd(34)} usar ${String(tally.generic).padStart(2)} · próprio ${String(tally.dedicated).padStart(2)} · ✦ ${tally.roll} · itens ${tally.items} · sem custo ${String(tally.free).padStart(2)}`)
}

// Relíquias (`relics.ts`): o catálogo é à mão, então confere a forma — id único, dádiva com custo vira
// botão (ou é ação livre sem limite, que não cobra), runa tem o que aplicar, tier válido. Runa pode ter
// ativação própria (Shifting: Shift Weapon, 1 ação) — o Inventário só ativa a arma base, então não cobra em dobro.
const relicIds = new Set()
for (const relic of relics.RELICS) {
    if (relicIds.has(relic.id)) fail(`relíquia "${relic.id}" repetida`)
    relicIds.add(relic.id)
    const giftIds = new Set()
    for (const gift of relic.gifts) {
        const where = `relíquia ${relic.name}: "${gift.name}"`
        if (giftIds.has(gift.id)) fail(`${where}: id repetido`)
        giftIds.add(gift.id)
        if (!['minor', 'major', 'grand'].includes(gift.tier)) fail(`${where}: tier inválido`)
        if (gift.kind === 'rune' && !gift.rune) fail(`${where}: é runa e não diz o que aplica`)
        if (gift.kind === 'power' && gift.rune) fail(`${where}: é poder mas traz runa`)
        if (gift.activation && !relics.giftActivity(gift) && !(gift.activation.cost === 'free' && !gift.activation.limited)) fail(`${where}: a ativação não gera botão`)
        if (gift.activation?.limited && !gift.activation.frequency) fail(`${where}: limitada sem a frequência escrita`)
    }
}
if (relics.RELICS.length) console.log(`Relíquias: ${relics.RELICS.length} conferida(s).`)

console.log(failures ? `${failures} lacuna(s).` : 'Elenco inteiro coberto.')
process.exit(failures ? 1 : 0)

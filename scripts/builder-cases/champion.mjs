// Casos de regressão do Champion no Criador (ver `check-builder-cases.mjs`).
export const plan = { deity: 'Iomedae' }

export default [
    {
        name: 'Magia não ocupa vaga de talento: Lay on Hands em Natural Ambition reabre com aviso',
        source: 'Player Core pg. 45 (Natural Ambition dá um talento de classe de 1º nível)',
        async run({ assert, blank, choose, find }) {
            const ambition = await find('feats/ancestry/human', 'Natural Ambition')
            const spell = await find('spells/focus', 'Lay on Hands')
            const state = await blank('Champion')
            const first = (await choose(state, { 'ancestry-feat-1': { id: ambition.id } })).compiled
            const child = first.featChildren.find((c) => c.parent === 'ancestry-feat-1' || c.key.startsWith('ancestry-feat-1'))
            assert.ok(child, 'Natural Ambition não abriu a vaga do talento')
            const { compiled } = await choose(state, { 'ancestry-feat-1': { id: ambition.id }, [child.key]: { id: spell.id } })
            assert.ok(!compiled.taken.some((t) => t.entry.id === spell.id), 'a magia foi aceita como talento')
            assert.ok(compiled.warnings.some((w) => w.code === 'WRONG_SLOT'), 'faltou o aviso de vaga errada')
        },
    },
]

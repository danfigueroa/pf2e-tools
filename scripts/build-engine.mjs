// Gera os motores que o servidor roda a partir do código do cliente (TS → JS puro):
//   - `api/_lib/builder-engine.gen.js`: o Criador compila o personagem no "Aplicar na mesa" (F10.1);
//   - `api/_lib/combat-engine.gen.js`: o combate resolve a rolagem do jogador (acerto, salvaguarda, dano).
// Rode depois de mudar um deles; `check-builder` e `check-combat` falham se estiver velho.
//
//   node scripts/build-engine.mjs           grava o pacote
//   node scripts/build-engine.mjs --check   só confere (sai ≠ 0 se o pacote não bate com o código)
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const ENGINE_OUT = `${ROOT}api/_lib/builder-engine.gen.js`

export const COMBAT_OUT = `${ROOT}api/_lib/combat-engine.gen.js`

const bundle = async (entry, from) => (await build({
    entryPoints: [`${ROOT}${entry}`],
    bundle: true, format: 'esm', platform: 'node', target: 'node20', write: false, legalComments: 'none',
    banner: { js: `// GERADO por scripts/build-engine.mjs a partir de ${from}. Não edite.\n/* i18n-ignore-file */` },
    ...(entry.includes('serverCombat') ? COMBAT_OPTIONS : {}),
})).outputFiles[0].text

// As regras do combate moram ao lado de hooks e componentes. O servidor não desenha nada: `react`, o tema e a rede
// viram módulos vazios, e o que sobra é só a conta.
const COMBAT_OPTIONS = {
    treeShaking: true,
    define: { 'import.meta.env': '{}' },
    plugins: [{
        name: 'sem-tela',
        setup(b) {
            b.onResolve({ filter: /^(react|react-dom|react\/jsx-runtime|@mui\/.*|@emotion\/.*|@supabase\/.*)$/ }, (a) => ({ path: a.path, namespace: 'vazio', sideEffects: false }))
            b.onLoad({ filter: /.*/, namespace: 'vazio' }, () => ({ contents: 'module.exports = { createContext: () => ({}), memo: (c) => c, lazy: () => null, forwardRef: (c) => c }', loader: 'js' }))
        },
    }],
}

export const bundleEngine = () => bundle('src/modules/character-builder/engine/server.ts', 'src/modules/character-builder/engine/')
export const bundleCombat = () => bundle('src/modules/initiative-tracker/serverCombat.ts', 'src/modules/initiative-tracker/serverCombat.ts')

const OUTPUTS = [[ENGINE_OUT, bundleEngine], [COMBAT_OUT, bundleCombat]]
const nameOf = (path) => path.slice(ROOT.length)

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    for (const [path, make] of OUTPUTS) {
        const code = await make()
        if (process.argv.includes('--check')) {
            let current = ''
            try { current = readFileSync(path, 'utf8') } catch { /* sem pacote */ }
            if (current !== code) {
                console.error(`${nameOf(path)} está velho: rode node scripts/build-engine.mjs`)
                process.exit(1)
            }
            console.log(`${nameOf(path)} em dia.`)
        } else {
            writeFileSync(path, code)
            console.log(`${nameOf(path)}: ${Math.round(code.length / 1024)} KB`)
        }
    }
}

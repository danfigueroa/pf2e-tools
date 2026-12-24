import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { pathfinderTheme } from './theme';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { publicAccounts } from './services/mesa';
import { AuthGate } from './components/AuthGate';
// Todo módulo é carregado sob demanda. Num bundle só, quem abria a Ficha
// Virtual no celular baixava o html2canvas das exportações, a
// Iniciativa e o Escalar Monstro — mais da metade do JavaScript do site.
const CharacterViewerPage = lazy(() =>
  import('./modules/character-viewer/CharacterViewerPage').then((m) => ({ default: m.CharacterViewerPage })));
const InitiativePage = lazy(() =>
  import('./modules/initiative-tracker/InitiativePage').then((m) => ({ default: m.InitiativePage })));
const TransformationPage = lazy(() =>
  import('./modules/transformation-statblock/TransformationPage').then((m) => ({ default: m.TransformationPage })));
const MonsterScalerPage = lazy(() =>
  import('./modules/monster-scaler/MonsterScalerPage').then((m) => ({ default: m.MonsterScalerPage })));
const BattleMapPage = lazy(() => import('./modules/battle-map/BattleMapPage'));
const SessionDiaryPage = lazy(() =>
  import('./modules/session-diary/SessionDiaryPage').then((m) => ({ default: m.SessionDiaryPage })));
const CampaignJournalPage = lazy(() =>
  import('./modules/campaign-journal/CampaignJournalPage').then((m) => ({ default: m.CampaignJournalPage })));
const WikiPage = lazy(() => import('./modules/wiki/WikiPage'));
const CharactersPage = lazy(() => import('./modules/character-builder/CharactersPage'));
const RulesAdminPage = lazy(() => import('./modules/platform-admin/RulesAdminPage'));
const PlatformAdminPage = lazy(() => import('./modules/platform-admin/PlatformAdminPage'));

const MembersPage = lazy(() =>
  import('./modules/account/MembersPage').then((m) => ({ default: m.MembersPage })));
const TablesPage = lazy(() =>
  import('./modules/account/TablesPage').then((m) => ({ default: m.TablesPage })));
const TrophiesPage = lazy(() => import('./modules/trophies/TrophiesPage'));
const CreditsPage = lazy(() => import('./pages/CreditsPage').then((m) => ({ default: m.CreditsPage })));
const MesaSettingsPage = lazy(() =>
  import('./modules/account/MesaSettingsPage').then((m) => ({ default: m.MesaSettingsPage })));

const LegalPage = lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));

const page = (element: React.ReactNode) => <Suspense fallback={null}>{element}</Suspense>;

function App() {
  return (
    <ThemeProvider theme={pathfinderTheme}>
      <CssBaseline enableColorScheme />
      <Router>
        <Routes>
          {/* Públicas: quem ainda não tem conta (e o Google, na revisão do login) precisa ler. */}
          {publicAccounts && <Route path="/termos" element={page(<LegalPage doc="terms" />)} />}
          {publicAccounts && <Route path="/privacidade" element={page(<LegalPage doc="privacy" />)} />}
          <Route path="*" element={<AuthGate>
          <Routes>
            <Route path="/" element={<MainLayout />}>
              <Route index element={<HomePage />} />
              {/* A Ficha em PDF foi removida: manda para a Início em vez de deixar a
                  tela em branco para quem tiver o link antigo salvo. */}
              <Route path="character-sheet" element={<Navigate to="/" replace />} />
              <Route path="ficha-virtual" element={page(<CharacterViewerPage />)} />
              <Route path="personagens/:buildId?" element={page(<CharactersPage />)} />
              <Route path="iniciativa" element={page(<InitiativePage />)} />
              <Route path="transformation" element={page(<TransformationPage />)} />
              <Route path="escalar-monstro" element={page(<MonsterScalerPage />)} />
              <Route path="mapa/:id?" element={page(<BattleMapPage />)} />
              <Route path="historico" element={page(<SessionDiaryPage />)} />
              <Route path="diario-campanha/:id?" element={page(<CampaignJournalPage />)} />
              <Route path="wiki/:id?" element={page(<WikiPage />)} />
              <Route path="membros" element={page(<MembersPage />)} />
              <Route path="mesas" element={page(<TablesPage />)} />
              <Route path="mesa" element={page(<MesaSettingsPage />)} />
              <Route path="trofeus/:user?" element={page(<TrophiesPage />)} />
              <Route path="creditos" element={page(<CreditsPage />)} />
              <Route path="plataforma/regras" element={page(<RulesAdminPage />)} />
              <Route path="plataforma/admin" element={page(<PlatformAdminPage />)} />
              {/* O nome antigo ("Diário da Sessão") parecia um diário escrito; o link salvo continua valendo. */}
              <Route path="diario" element={<Navigate to="/historico" replace />} />
            </Route>
          </Routes>
          </AuthGate>} />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;

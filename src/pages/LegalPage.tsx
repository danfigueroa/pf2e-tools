import type { ReactNode } from 'react';
import { Box, Link, Typography } from '@mui/material';
import { supportEmail, TERMS_VERSION } from '../services/account';
import { displayFont, parchment, ink } from '../theme';
import { LanguageToggle } from '../components/LanguageToggle';
import { locale, tr } from '../i18n';

// Mudou o conteúdo de um dos dois textos: suba TERMS_VERSION (e o par no servidor), para todos aceitarem de novo.

type Block = [title: string, paragraphs: ReactNode[]];

const contact = supportEmail
  ? <Link href={`mailto:${supportEmail}`}>{supportEmail}</Link>
  : tr('o canal de contato, publicado aqui antes da abertura do cadastro', 'our contact channel, published here before sign-up opens');

const terms: Block[] = [
  [tr('O serviço', 'The service'), [
    tr('O Dice Lair é uma ferramenta de fã, não oficial, para jogar Pathfinder 2e em grupo: fichas, dados, combate, mapas e anotações. Não tem vínculo com a Paizo Inc. nem é endossado por ela.',
      'Dice Lair is an unofficial fan tool for playing Pathfinder 2e as a group: sheets, dice, combat, maps and notes. It is not affiliated with or endorsed by Paizo Inc.'),
  ]],
  [tr('Sua conta', 'Your account'), [
    tr('É preciso ter 13 anos ou mais, ou a idade mínima do seu país para usar serviços on-line sem autorização dos responsáveis, se for maior.',
      'You must be at least 13, or the minimum age in your country to use online services without parental consent, if higher.'),
    tr('Use uma senha só sua e não a divida. Você responde pelo que é feito na sua conta. Avise-nos se achar que alguém entrou nela.',
      'Use a unique password and do not share it. You are responsible for what happens in your account. Tell us if you think someone else got in.'),
  ]],
  [tr('Seu conteúdo', 'Your content'), [
    tr('Fichas, textos e imagens continuam seus. Você nos autoriza a guardar, processar e mostrar esse conteúdo às pessoas da sua mesa, só para o serviço funcionar.',
      'Your sheets, texts and images remain yours. You allow us to store, process and show that content to the people at your table, solely to run the service.'),
    tr('Envie apenas o que você tem direito de usar. O GM administra a mesa: pode editar fichas, remover pessoas e apagar conteúdo dela.',
      'Only upload what you have the right to use. The GM runs the table and can edit sheets, remove people and delete its content.'),
  ]],
  [tr('Conduta', 'Conduct'), [
    tr('Não use o serviço para assediar pessoas, publicar conteúdo ilegal, invadir contas, sobrecarregar o sistema ou copiar em massa os dados dele.',
      'Do not use the service to harass people, publish illegal content, break into accounts, overload the system or bulk-copy its data.'),
    tr('Podemos suspender ou encerrar contas que façam isso.', 'We may suspend or close accounts that do.'),
  ]],
  [tr('Preço', 'Price'), [
    tr('O acesso é gratuito durante o piloto. Se isso mudar, avisaremos antes, e nada será cobrado sem que você contrate.',
      'Access is free during the pilot. If that changes, we will tell you beforehand, and nothing will be charged unless you subscribe.'),
  ]],
  [tr('Garantias e limites', 'Warranties and limits'), [
    tr('O serviço é oferecido como está. Pode falhar, mudar ou sair do ar, e não garantimos que as regras do jogo estejam sempre corretas. Guarde uma cópia do que for importante para você.',
      'The service is provided as is. It may fail, change or go offline, and we do not guarantee that game rules are always right. Keep a copy of anything important to you.'),
    tr('Na medida permitida pela lei, não respondemos por danos indiretos. Os direitos que a lei do seu país garante ao consumidor continuam valendo.',
      'To the extent permitted by law, we are not liable for indirect damages. The consumer rights guaranteed by the law of your country still apply.'),
  ]],
  [tr('Encerramento e mudanças', 'Closing and changes'), [
    tr('Você pode excluir a conta quando quiser, em "Conta e segurança". Se estes termos mudarem, pediremos um novo aceite.',
      'You can delete your account at any time under "Account and security". If these terms change, we will ask you to accept them again.'),
  ]],
  [tr('Contato', 'Contact'), [<>{tr('Dúvidas: ', 'Questions: ')}{contact}.</>]],
];

const privacy: Block[] = [
  [tr('O que guardamos', 'What we store'), [
    tr('Conta: e-mail, nome escolhido, senha (só um código irreversível dela), idioma, foto, se você enviar uma, e datas de cadastro e acesso. Entrando com o Google, recebemos também o nome e a foto do seu perfil.',
      'Account: email, chosen name, password (only an irreversible hash of it), language, photo if you upload one, and sign-up and access dates. If you sign in with Google, we also receive your profile name and picture.'),
    tr('Mesa: fichas, rolagens, mapas, textos e imagens que você e seu grupo criam.', 'Table: the sheets, rolls, maps, texts and images you and your group create.'),
    tr('Segurança: endereço IP e registros técnicos dos pedidos. As tentativas de entrada são contadas por um código derivado do IP, apagado depois de um dia.',
      'Security: IP address and technical request logs. Sign-in attempts are counted using a code derived from the IP, deleted after a day.'),
  ]],
  [tr('Para que usamos', 'What we use it for'), [
    tr('Para prestar o serviço que você pediu (execução do contrato), proteger as contas contra abuso (legítimo interesse) e cumprir a lei. Não vendemos dados nem mostramos publicidade.',
      'To provide the service you asked for (performance of a contract), protect accounts from abuse (legitimate interests) and comply with the law. We do not sell data or show ads.'),
  ]],
  [tr('Quem vê o quê', 'Who sees what'), [
    tr('As pessoas da sua mesa veem seu nome, sua foto e o que você faz nela, nunca o seu e-mail. A administração da plataforma vê o e-mail e as mesas de cada conta, para dar suporte.',
      'People at your table see your name, your photo and what you do there, never your email. Platform administrators can see each account\'s email and tables, for support.'),
  ]],
  [tr('Empresas que tratam dados para nós', 'Companies that process data for us'), [
    tr('Supabase (banco de dados, login e imagens, em São Paulo), Vercel (hospedagem), Resend (e-mails da conta), Google (login, se você usar, e fontes da página) e Cloudflare (proteção contra robôs).',
      'Supabase (database, sign-in and images, in São Paulo), Vercel (hosting), Resend (account emails), Google (sign-in, if you use it, and page fonts) and Cloudflare (bot protection).'),
    tr('Google Gemini e Groq recebem textos de regras para traduzir e a ficha publicada para gerar o guia de combate, sem o seu e-mail.',
      'Google Gemini and Groq receive rules text to translate and the published sheet to generate the combat guide, without your email.'),
    tr('Algumas dessas empresas tratam dados fora do seu país, com as garantias contratuais que oferecem.', 'Some of these companies process data outside your country, under the contractual safeguards they offer.'),
  ]],
  [tr('Neste aparelho', 'On this device'), [
    tr('Usamos o armazenamento do navegador para manter você conectado e lembrar preferências. Não há cookies de publicidade.', 'We use browser storage to keep you signed in and remember preferences. There are no advertising cookies.'),
  ]],
  [tr('Por quanto tempo', 'How long'), [
    tr('Enquanto a conta existir. Ao excluí-la, apagamos seus dados de conta, seus troféus e as mesas em que só você participa. Fichas e textos em mesas com outras pessoas ficam lá, sem ligação com a sua conta. Cópias de segurança somem no ciclo normal de rotação.',
      'For as long as the account exists. When you delete it, we erase your account data, your trophies and any table only you belong to. Sheets and texts in tables with other people stay there, no longer linked to your account. Backups expire in their normal rotation.'),
  ]],
  [tr('Seus direitos', 'Your rights'), [
    tr('Você pode ver e corrigir seus dados no próprio site e excluir a conta em "Conta e segurança". Pelo contato abaixo, pode pedir uma cópia dos dados, tirar dúvidas ou se opor a um uso. Também pode reclamar à autoridade de proteção de dados do seu país (no Brasil, a ANPD).',
      'You can see and correct your data on the site and delete your account under "Account and security". Through the contact below you can request a copy of your data, ask questions or object to a use. You can also complain to your country\'s data protection authority (in Brazil, the ANPD).'),
  ]],
  [tr('Contato', 'Contact'), [<>{tr('Responsável pelos dados: administração do Dice Lair, em ', 'Data controller: the Dice Lair administration, at ')}{contact}.</>]],
];

/** Termos e privacidade, abertos sem login. */
export const LegalPage = ({ doc }: { doc: 'terms' | 'privacy' }) => (
  <Box sx={{ minHeight: '100dvh', bgcolor: parchment.paper, color: ink.primary, px: { xs: 2, sm: 4 }, py: { xs: 3, sm: 5 } }}>
    <Box component="main" sx={{ maxWidth: 720, mx: 'auto', overflowWrap: 'anywhere' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3 }}>
        <Link href="/" sx={{ fontFamily: displayFont, fontWeight: 700 }}>Dice Lair</Link>
        <LanguageToggle tone="paper" />
      </Box>
      <Typography component="h1" variant="h2">{doc === 'terms' ? tr('Termos de Uso', 'Terms of Use') : tr('Política de Privacidade', 'Privacy Policy')}</Typography>
      <Typography sx={{ color: ink.secondary, mt: 0.5 }}>
        {tr('Versão de ', 'Version of ')}{new Date(`${TERMS_VERSION}T12:00:00`).toLocaleDateString(locale, { dateStyle: 'long' })}
      </Typography>
      {(doc === 'terms' ? terms : privacy).map(([title, paragraphs]) => (
        <Box component="section" key={title} sx={{ mt: 3 }}>
          <Typography component="h2" variant="h4" sx={{ mb: 0.75 }}>{title}</Typography>
          {paragraphs.map((p, i) => <Typography key={i} sx={{ mb: 1, lineHeight: 1.6 }}>{p}</Typography>)}
        </Box>
      ))}
    </Box>
  </Box>
);

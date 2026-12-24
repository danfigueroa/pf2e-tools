import { useState } from 'react';
import { Divider, ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';
import { Add as AddIcon, Check as CheckIcon, GroupAdd as InviteIcon, Link as LinkIcon, TableRestaurant as TablesIcon } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { currentMesa, publicAccounts, MESAS, mesaLink, switchMesa } from '../services/mesa';
import { mesaName, useAuth, useRole } from '../services/auth';
import { tr } from '../i18n';

/**
 * O menu das mesas da pessoa: trocar recarrega a página na outra mesa (`switchMesa`); "Copiar link"
 * entrega o `?mesa=` para mandar no grupo. Quem o abre é o cartão da mesa da sidebar e o
 * botão da mesa do cabeçalho do celular. O nome de cada mesa vem do servidor (o GM pode
 * renomeá-la), com o fixo do código como reserva.
 */
export const MesaMenu = ({ anchor, onClose }: { anchor: HTMLElement | null; onClose: () => void }) => {
  const auth = useAuth();
  const { isGm } = useRole();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(mesaLink());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sem permissão de área de transferência: mostra o link para copiar à mão.
      window.prompt(tr('Link da mesa', 'Table link'), mesaLink());
    }
  };

  return (
    <Menu anchorEl={anchor} open={!!anchor} onClose={onClose}>
      {(auth.status === 'in' ? auth.mesas.map(m => ({ id: m.id, nome: m.name })) : MESAS).map((mesa) => {
        const active = mesa.id === currentMesa.id;
        return (
          <MenuItem key={mesa.id} selected={active} onClick={() => { onClose(); if (!active) switchMesa(mesa.id); }}>
            <ListItemIcon>{active && <CheckIcon fontSize="small" />}</ListItemIcon>
            <ListItemText primary={mesaName(auth, mesa.id, mesa.nome)} />
          </MenuItem>
        );
      })}
      <Divider />
      {auth.status === 'in' && [
        isGm && (
          <MenuItem key="invite" component={Link} to="/membros" onClick={onClose}>
            <ListItemIcon><InviteIcon fontSize="small" /></ListItemIcon>
            <ListItemText primary={tr('Convidar jogadores', 'Invite players')} />
          </MenuItem>
        ),
        <MenuItem key="new" component={Link} to="/mesas?nova=1" onClick={onClose}>
          <ListItemIcon><AddIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tr('Criar uma mesa', 'Create a table')} />
        </MenuItem>,
        <MenuItem key="mine" component={Link} to="/mesas" onClick={onClose}>
          <ListItemIcon><TablesIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary={tr('Minhas mesas', 'My tables')} />
        </MenuItem>,
      ]}
      {publicAccounts && <MenuItem component="a" href="/conta">{tr('Minha conta e mesas', 'My account and tables')}</MenuItem>}
      <MenuItem onClick={copyLink}>
        <ListItemIcon><LinkIcon fontSize="small" /></ListItemIcon>
        <ListItemText primary={copied ? tr('Link copiado', 'Link copied') : tr('Copiar link da mesa', 'Copy table link')} />
      </MenuItem>
    </Menu>
  );
};

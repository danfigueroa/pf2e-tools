import { useState, type KeyboardEvent } from 'react';
import { IconButton, InputAdornment, TextField, type TextFieldProps } from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { status } from '../../theme';
import { tr } from '../../i18n';

/** Senha com o olho para mostrar e o aviso de Caps Lock — o erro mais comum na entrada. */
export const PasswordField = ({ helperText, error, inputRef, ...props }: TextFieldProps) => {
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const readCaps = (e: KeyboardEvent) => setCaps(e.getModifierState('CapsLock'));
  return (
    <TextField
      {...props}
      inputRef={inputRef}
      type={shown ? 'text' : 'password'}
      error={error}
      onKeyDown={readCaps}
      onKeyUp={readCaps}
      onBlur={() => setCaps(false)}
      helperText={caps ? tr('O Caps Lock está ligado', 'Caps Lock is on') : helperText}
      FormHelperTextProps={caps ? { sx: { color: status.warning, fontWeight: 600 } } : undefined}
      InputProps={{
        endAdornment: (
          <InputAdornment position="end">
            <IconButton
              edge="end"
              size="small"
              aria-label={shown ? tr('Esconder a senha', 'Hide the password') : tr('Mostrar a senha', 'Show the password')}
              onClick={() => setShown((v) => !v)}
              onMouseDown={(e) => e.preventDefault()}
            >
              {shown ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
  );
};

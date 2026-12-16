import { Box } from '@mui/material';
import { useImageUrl } from '../../../services/images';
import forms from '../../../assets/battle-forms.webp';
import incarnations from '../../../assets/incarnations.webp';

const families = [
  'animal-form', 'aerial-form', 'insect-form', 'dinosaur-form',
  'elemental-form', 'plant-form', 'dragon-form', 'ooze-form',
  'fey-form', 'angel-form', 'fiend-form', 'monstrosity-form',
];
const legendary = ['nature-incarnate', 'element-embodied', 'avatar'];

export function SpellArt({ id }: { id: string }) {
  const special = legendary.includes(id);
  const index = special ? legendary.indexOf(id) : families.indexOf(id);
  const url = useImageUrl(special ? incarnations : forms);
  if (!url || index < 0) return null;
  const x = special ? index * 50 : (index % 4) * 100 / 3;
  const y = special ? 0 : Math.floor(index / 4) * 50;
  return (
    <Box aria-hidden className="spell-art" sx={{
      width: '100%', aspectRatio: '1', backgroundImage: `url("${url}")`,
      backgroundSize: special ? '300% 100%' : '400% 300%', backgroundPosition: `${x}% ${y}%`,
    }} />
  );
}

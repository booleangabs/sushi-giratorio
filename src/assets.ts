import { sushiSprite } from './pixel';

export interface SushiKind { name: string; img: string; color: string }

export const SUSHI: readonly SushiKind[] = [
  { name: 'Sashimi', img: sushiSprite('sashimi'), color: '#ef9a9a' },
  { name: 'Nigiri', img: sushiSprite('nigiri'), color: '#ffcc80' },
  { name: 'Onigiri', img: sushiSprite('onigiri'), color: '#cfd8dc' },
  { name: 'Tako', img: sushiSprite('tako'), color: '#ce93d8' },
  { name: 'Ikura', img: sushiSprite('ikura'), color: '#ffab91' },
  { name: 'Camarão', img: sushiSprite('camarao'), color: '#f48fb1' },
  { name: 'Maki', img: sushiSprite('maki'), color: '#a5d6a7' },
  { name: 'Tamago', img: sushiSprite('tamago'), color: '#fff59d' },
  { name: 'Temaki', img: sushiSprite('temaki'), color: '#80cbc4' },
  { name: 'Gyoza', img: sushiSprite('gyoza'), color: '#90caf9' },
];
export const RAINBOW_IMG: string = sushiSprite('rainbow');
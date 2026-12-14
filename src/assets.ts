import sashimi from './assets/sashimi.png';
import nigiri from './assets/nigiri.png';
import onigiri from './assets/onigiri.png';
import tako from './assets/tako.png';
import ikura from './assets/ikura.png';
import camarao from './assets/camarao.png';
import chef from './assets/chef.png';
import c1 from './assets/customer1.png';
import c2 from './assets/customer2.png';
import c3 from './assets/customer3.png';
import c4 from './assets/customer4.png';

// extra 16x16 pixel sprites drawn in code: [x, y, width, height, colour]
type Px = [number, number, number, number, string];
const sprite = (r: Px[]): string => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="64" height="64" shape-rendering="crispEdges">${r
    .map(([x, y, w, h, c]) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`).join('')}</svg>`);
const maki = sprite([[4,2,8,12,'#1f3b2c'],[2,4,12,8,'#1f3b2c'],[4,4,8,8,'#fff'],[6,6,4,4,'#4caf50'],[7,7,2,2,'#ff7043']]);
const tamago = sprite([[2,9,12,4,'#fff'],[2,13,12,1,'#bbb'],[2,4,12,5,'#ffd600'],[3,6,10,1,'#f9a825'],[7,4,3,9,'#1f3b2c']]);
const temaki = sprite([[3,5,10,3,'#1f3b2c'],[4,8,8,3,'#1f3b2c'],[6,11,4,2,'#1f3b2c'],[7,13,2,2,'#1f3b2c'],[4,3,8,2,'#fff'],[5,1,3,3,'#ff7043'],[9,1,2,4,'#66bb6a']]);
const gyoza = sprite([[5,4,6,2,'#8d5524'],[3,5,10,2,'#f3d9a4'],[2,7,12,4,'#f3d9a4'],[2,11,12,2,'#c98a3d'],[4,6,1,2,'#8d5524'],[7,6,1,2,'#8d5524'],[10,6,1,2,'#8d5524']]);

export interface SushiKind { name: string; img: string; color: string }

export const SUSHI: readonly SushiKind[] = [
  { name: 'Sashimi', img: sashimi, color: '#ef9a9a' },
  { name: 'Nigiri', img: nigiri, color: '#ffcc80' },
  { name: 'Onigiri', img: onigiri, color: '#cfd8dc' },
  { name: 'Tako', img: tako, color: '#ce93d8' },
  { name: 'Ikura', img: ikura, color: '#ffab91' },
  { name: 'Camarão', img: camarao, color: '#f48fb1' },
  { name: 'Maki', img: maki, color: '#a5d6a7' },
  { name: 'Tamago', img: tamago, color: '#fff59d' },
  { name: 'Temaki', img: temaki, color: '#80cbc4' },
  { name: 'Gyoza', img: gyoza, color: '#90caf9' },
];
export const CHEF: string = chef;
export const CUSTOMERS: readonly string[] = [c1, c2, c3, c4];
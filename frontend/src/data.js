// [id, nama, kelas, game yang punya, judul artikel Wikipedia untuk foto]
const A = 'Assetto Corsa Competizione', C = 'Assetto Corsa', I = 'iRacing', F = 'F1 24', L = 'Le Mans Ultimate', R = 'rFactor 2';
export const CARS = [
  ['m4', 'BMW M4 GT3', 'GT3', [A, I, L, R], 'BMW M4'],
  ['296', 'Ferrari 296 GT3', 'GT3', [A, I, L], 'Ferrari 296'],
  ['992', 'Porsche 911 GT3 R', 'GT3', [A, I, L], 'Porsche 911 GT3'],
  ['amg', 'Mercedes-AMG GT3', 'GT3', [A, C, I, R], 'Mercedes-AMG GT'],
  ['r8', 'Audi R8 LMS GT3', 'GT3', [A, C, I, R], 'Audi R8'],
  ['hur', 'Lamborghini Huracán GT3', 'GT3', [A, C, I, L], 'Lamborghini Huracán'],
  ['720', 'McLaren 720S GT3', 'GT3', [A, I, L, R], 'McLaren 720S'],
  ['amr', 'Aston Martin Vantage GT3', 'GT3', [A, I, L], 'Aston Martin Vantage'],
  ['499', 'Ferrari 499P', 'Hypercar', [L], 'Ferrari 499P'],
  ['963', 'Porsche 963', 'Hypercar', [L, I], 'Porsche 963'],
  ['gr10', 'Toyota GR010 Hybrid', 'Hypercar', [L], 'Toyota GR010 Hybrid'],
  ['sf24', 'Ferrari SF-24', 'Formula', [F], 'Ferrari SF-24'],
  ['rb20', 'Red Bull RB20', 'Formula', [F], 'Red Bull Racing RB20'],
  ['mx5', 'Mazda MX-5 Cup', 'Road', [C, I], 'Mazda MX-5'],
  ['gtr', 'Nissan GT-R', 'Road', [C], 'Nissan GT-R'],
].map(([id, name, cls, games, wiki]) => ({ id, name, cls, games, wiki }));

// [nama, negara, panjang km, tikungan, ciri]
export const TRACKS = [
  ['Monza', 'Italia', 5.793, 11, 'Lurus panjang; pakai downforce rendah dan jaga pengereman di Variante.'],
  ['Spa-Francorchamps', 'Belgia', 7.004, 19, 'Eau Rouge dan Raidillon; butuh kompromi aero antar sektor.'],
  ['Silverstone', 'Inggris', 5.891, 18, 'Tikungan cepat beruntun di Maggotts dan Becketts.'],
  ['Nürburgring GP', 'Jerman', 5.148, 15, 'Teknis, banyak pengereman berat.'],
  ['Suzuka', 'Jepang', 5.807, 18, 'Bentuk angka delapan; sektor S menuntut ritme.'],
  ['Le Mans', 'Prancis', 13.626, 38, 'Kecepatan puncak tinggi di Mulsanne.'],
  ['Barcelona', 'Spanyol', 4.657, 14, 'Bagus untuk menguji setup karena karakternya lengkap.'],
  ['Mandalika', 'Indonesia', 4.301, 17, 'Mengalir dan sempit di beberapa bagian.'],
].map(([name, country, km, turns, tip]) => ({ name, country, km, turns, tip }));

export const GAME_BIO = [
  [A, 'Kunos Simulazioni', 2019, 'Simulator resmi GT World Challenge, fokus GT3 dan GT4.'],
  [C, 'Kunos Simulazioni', 2014, 'Terkenal dengan komunitas mod mobil dan trek yang sangat besar.'],
  [I, 'iRacing.com', 2008, 'Balap online berlangganan dengan sistem rating dan lisensi.'],
  [F, 'Codemasters', 2024, 'Game resmi Formula 1 musim 2024.'],
  [R, 'Studio 397', 2013, 'Model ban dan fisika detail, populer untuk liga.'],
  [L, 'Studio 397', 2024, 'Game resmi FIA WEC: Hypercar, LMP2, dan GT3.'],
];

export const PRESETS = [
  ['GT3 Monza', { game: A, track: 'Monza', car: 'BMW M4 GT3', notes: 'Wing rendah, setup kering' }],
  ['GT3 Spa', { game: A, track: 'Spa-Francorchamps', car: 'Ferrari 296 GT3', notes: 'Wing sedang, setup kering' }],
  ['Hypercar Le Mans', { game: L, track: 'Le Mans', car: 'Ferrari 499P', notes: 'Low drag' }],
  ['F1 Silverstone', { game: F, track: 'Silverstone', car: 'Ferrari SF-24', notes: 'Time trial' }],
];

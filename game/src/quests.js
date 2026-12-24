// The five chained quests that carry the player across the whole island:
// deliver fish, repair the bridge, gather spices, build & sail a boat,
// then light the lighthouse. Each step knows where its marker points.

import { BRIDGE, DOCK, LIGHTHOUSE, BUOY } from './world.js';

export const QUESTS = [
  {
    id: 'ikan',
    title: 'Antar Ikan Segar',
    giver: 'raka',
    steps: [
      { text: 'Temui Pak Raka di dermaga', target: { npc: 'raka' } },
      { text: 'Antar 3 ikan ke Warung Ibu Sari', target: { npc: 'sari' } },
    ],
  },
  {
    id: 'jembatan',
    title: 'Perbaiki Jembatan',
    giver: 'sari',
    steps: [
      { text: 'Kumpulkan 6 kayu dari hutan', target: { x: 700, y: 900 }, count: ['wood', 6] },
      { text: 'Perbaiki jembatan di sungai', target: { x: BRIDGE.x - 110, y: BRIDGE.y } },
    ],
  },
  {
    id: 'rempah',
    title: 'Rempah Kebun Luma',
    giver: 'luma',
    steps: [
      { text: 'Seberangi jembatan ke Kebun Rempah', target: { npc: 'luma' } },
      { text: 'Petik 5 rempah di kebun', target: { x: 1720, y: 1180 }, count: ['spice', 5] },
      { text: 'Serahkan rempah ke Nenek Luma', target: { npc: 'luma' } },
    ],
  },
  {
    id: 'perahu',
    title: 'Buat & Layarkan Perahu',
    giver: 'bimo',
    steps: [
      { text: 'Kumpulkan 4 kayu untuk perahu', target: { x: 700, y: 1050 }, count: ['wood', 4] },
      { text: 'Rakit perahu di dermaga Kapten Bimo', target: { x: DOCK.x + 90, y: DOCK.y - 40 } },
      { text: 'Berlayar ke pelampung di Pantai Karang', target: { x: BUOY.x, y: BUOY.y } },
    ],
  },
  {
    id: 'mercusuar',
    title: 'Nyalakan Mercusuar',
    giver: 'dara',
    steps: [
      { text: 'Temui Dara di Mercusuar', target: { npc: 'dara' } },
      { text: 'Nyalakan lampu Mercusuar', target: { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y + 70 } },
    ],
  },
];

export const DIALOGUE = {
  raka: {
    start: ['Pagi! Ikan tangkapan hari ini segar-segar.', 'Tolong antar 3 ikan ini ke Warung Ibu Sari, ya?', 'Jalannya lewat pasar desa, tidak jauh kok.'],
    waiting: ['Ibu Sari menunggu ikannya di warung.', 'Ikuti garis titik-titik di peta kecilmu.'],
    done: ['Terima kasih! Laut hari ini baik sekali.', 'Kalau mau berlayar, bicara dengan Kapten Bimo.'],
  },
  sari: {
    start: ['Wah, ikan dari Pak Raka! Terima kasih, Nak.', 'Tapi jembatan sungai rusak diterjang arus...', 'Kumpulkan 6 kayu, lalu perbaiki jembatannya, ya.'],
    waiting: ['Kayu dari pohon hutan bisa ditebang dengan tombol E.', 'Jembatan ada di timur desa, ikuti jalannya.'],
    done: ['Jembatannya kokoh lagi! Ini tali untukmu.', 'Nenek Luma di seberang sungai butuh bantuan.'],
  },
  luma: {
    start: ['Selamat datang di Kebun Rempah, Nak.', 'Petik 5 rempah: cabai, kunyit, pala, cengkeh.', 'Yang berkilau di kebun itu yang siap dipetik.'],
    waiting: ['Rempah yang berkilau, petik dengan tombol E.', 'Hati-hati, jangan injak bedengannya.'],
    done: ['Harum sekali! Kamu memang anak pulau sejati.', 'Kapten Bimo bisa membuatkan perahu untukmu.'],
  },
  bimo: {
    start: ['Mau berlayar keliling pulau? Bisa!', 'Siapkan 4 kayu, tali sudah kamu punya.', 'Rakit di dermaga ini, lalu layarkan ke pelampung.'],
    waiting: ['Perahu butuh 4 kayu. Pohon hutan menunggumu.', 'Tahan SHIFT untuk berlari, tapi stamina terbatas.'],
    done: ['Perahumu meluncur seperti lumba-lumba!', 'Dara menunggu di Mercusuar. Nyalakan lampunya!'],
  },
  dara: {
    start: ['Kamu sampai juga ke Mercusuar!', 'Malam ini kapal-kapal butuh cahaya kita.', 'Tekan E di menara untuk menyalakan lampunya.'],
    waiting: ['Lampunya di menara, tepat di belakangku.'],
    done: ['Cahayanya menyapu laut. Pulau Arus aman malam ini.'],
  },
  tino: {
    start: ['Kak! Gunung Arus itu berapi, tapi baik hati.', 'Kalau hujan turun, berteduh di bawah pohon ya!', 'Tekan Q untuk jurnal misi, L untuk daftar tempat.'],
    waiting: ['Aku sudah menemukan 3 tempat. Kamu berapa?'],
    done: ['Kamu hebat, Kak!'],
  },
};

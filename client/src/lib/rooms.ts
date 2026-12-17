import type { RoomId } from './types';

export interface RoomTheme {
  id: RoomId;
  code: string;
  name: string;
  tagline: string;
  description: string;
  /** Latar dasar organik yang sangat tenang sesuai suasana ruangan. */
  baseColor: string;
  /** Radial vignette lembut di sudut layar. */
  vignette: string;
  /** Aksen utama (Muted Terracotta / Sage). */
  accent: string;
  defaultAmbient: 'rain' | 'brown' | 'white';
}

export const ROOMS: RoomTheme[] = [
  {
    id: 'perpustakaan-hujan',
    code: '01',
    name: 'Perpustakaan Hujan',
    tagline: 'Rak kayu, jendela berembun, rintik pelan di luar.',
    description: 'Ruang baca bernuansa abu-abu teduh untuk membaca, menulis, dan belajar panjang.',
    baseColor: '#13161A',
    vignette:
      'radial-gradient(900px 600px at 12% 8%, rgba(164, 178, 196, 0.055), transparent 65%), radial-gradient(800px 600px at 88% 92%, rgba(200, 138, 85, 0.045), transparent 65%)',
    accent: '#C88A55',
    defaultAmbient: 'rain',
  },
  {
    id: 'kafe-tengah-malam',
    code: '02',
    name: 'Kafe Tengah Malam',
    tagline: 'Lampu pijar redup, meja kayu, seduhan kopi hangat.',
    description: 'Sudut malam yang akrab untuk kerja kreatif dan merapikan daftar tugas.',
    baseColor: '#171411',
    vignette:
      'radial-gradient(850px 600px at 18% 12%, rgba(200, 138, 85, 0.075), transparent 65%), radial-gradient(700px 550px at 85% 90%, rgba(142, 114, 88, 0.05), transparent 65%)',
    accent: '#C88A55',
    defaultAmbient: 'brown',
  },
  {
    id: 'ruang-coding',
    code: '03',
    name: 'Ruang Coding',
    tagline: 'Meja lapang, layar redup, keheningan yang presisi.',
    description: 'Ruang kerja arsitektural minimalis untuk menulis kode dan deep work.',
    baseColor: '#121413',
    vignette:
      'radial-gradient(850px 600px at 50% 0%, rgba(125, 155, 118, 0.055), transparent 65%), radial-gradient(700px 550px at 90% 95%, rgba(234, 228, 217, 0.025), transparent 65%)',
    accent: '#C88A55',
    defaultAmbient: 'white',
  },
];

export function getRoom(id: string | undefined | null): RoomTheme | undefined {
  return ROOMS.find((r) => r.id === id);
}

export function isRoomId(id: unknown): id is RoomId {
  return typeof id === 'string' && ROOMS.some((r) => r.id === id);
}

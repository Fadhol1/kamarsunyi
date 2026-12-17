import type { AvatarId } from './types';

export interface AvatarOption {
  id: AvatarId;
  label: string;
  activity: string;
}

export const AVATARS: AvatarOption[] = [
  { id: 'typing', label: 'Si Pengetik', activity: 'Mengetik' },
  { id: 'reading', label: 'Si Pembaca', activity: 'Membaca' },
  { id: 'writing', label: 'Si Penulis', activity: 'Menulis' },
  { id: 'music', label: 'Si Pendengar', activity: 'Dengar musik' },
  { id: 'coffee', label: 'Si Pemikir', activity: 'Ngopi & mikir' },
  { id: 'design', label: 'Si Perancang', activity: 'Mendesain' },
];

export function isAvatarId(id: unknown): id is AvatarId {
  return typeof id === 'string' && AVATARS.some((a) => a.id === id);
}

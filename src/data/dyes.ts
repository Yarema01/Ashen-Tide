/** Armour dyes. A dye is bought once, then can be put on and washed off for free. `cloth` and `trim` replace the armour's own colours. */
export const DYES: Record<string, { id: string; name: string; price: number; colors: { cloth: number; trim: number } }> = {
  crimson: { id: 'crimson', name: 'Crimson', price: 60, colors: { cloth: 0x8e2027, trim: 0xe8b04a } },
  seablue: { id: 'seablue', name: 'Sea Blue', price: 60, colors: { cloth: 0x1f5f8b, trim: 0xbfe8fa } },
  moss: { id: 'moss', name: 'Moss Green', price: 60, colors: { cloth: 0x3f6b2f, trim: 0xd9c27a } },
  bone: { id: 'bone', name: 'Bone White', price: 120, colors: { cloth: 0xd8d2c0, trim: 0x8a3a2f } },
  midnight: { id: 'midnight', name: 'Midnight', price: 200, colors: { cloth: 0x14121c, trim: 0x9a6bff } },
};

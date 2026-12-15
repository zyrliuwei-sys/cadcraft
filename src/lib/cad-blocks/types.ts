import type { Block } from './draw';

export type CadBlock = {
  slug: string;
  name: string;
  /** Short size label shown on the card, e.g. "1600 × 900 mm". */
  size: string;
  /** One line on where the block is used. */
  use: string;
  draw: () => Block;
};

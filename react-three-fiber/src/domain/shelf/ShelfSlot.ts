export type ShelfSlot = {
  id: string;
  productId: string;
  position: [number, number, number];
  rotation?: [number, number, number];
};
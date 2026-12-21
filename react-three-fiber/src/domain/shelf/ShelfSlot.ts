type ShelfProps = {
  products: Product[];
  slots: ShelfSlot[];
  onProductSelect?: (productId: string) => void;
};
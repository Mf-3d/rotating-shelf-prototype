import { Route, Routes, useParams } from "react-router";
import { useShelfData } from "./features/shelf";
import { AudioProvider } from "./shared/audio/AudioProvider";
import { ShelfScene } from "./features/shelf/components/ShelfScene";

function ProductDetail() {
  const { productId } = useParams();

  return <div>Product: {productId}</div>;
}

function Home() {
  const { exhibits, shelfSlots, isLoading, error } = useShelfData();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  return <ShelfScene exhibits={exhibits} shelfSlots={shelfSlots} />;
}

export default function App(): React.JSX.Element {
  return (
    <AudioProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products/:productId" element={<ProductDetail />} />
        <Route path="*" element={<div>Not Found</div>} />
      </Routes>
    </AudioProvider>
  );
}

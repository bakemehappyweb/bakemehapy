import BestSellers from "../components/BestSellers";
import Contact from "../components/Contact";
import FAQ from "../components/FAQ";
import FeaturedGallery from "../components/FeaturedGallery";
import Testimonials from "../components/Testimonials";

export default function HomeBelowFold({ onOpenOrderModal }) {
  return (
    <>
      <BestSellers />
      <FeaturedGallery onOpenOrderModal={onOpenOrderModal} />
      <FAQ />
      <Testimonials />
      <Contact />
    </>
  );
}

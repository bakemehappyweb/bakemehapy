import { lazy, Suspense } from "react";
import Hero from "../components/Hero";

const HomeBelowFold = lazy(() => import("./HomeBelowFold"));

export default function HomePage({ onOpenOrderModal }) {
  return (
    <>
      <Hero onOpenOrderModal={onOpenOrderModal} />
      <Suspense
        fallback={<div className="min-h-[100svh] bg-cream" aria-hidden="true" />}
      >
        <HomeBelowFold onOpenOrderModal={onOpenOrderModal} />
      </Suspense>
    </>
  );
}

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Seo from "./components/Seo";
import WhatsAppFloat from "./components/WhatsAppFloat";
import HomePage from "./pages/HomePage";
import { categories, products } from "./data/products";
import {
  CATALOG_PRELOAD,
  IMAGE_ASSETS,
  IMAGE_SIZES,
  IMAGE_SOURCE_WIDTHS,
  RESPONSIVE_IMAGE_WIDTHS,
  getCatalogPreloadCount,
} from "./data/imageDelivery";
import { getSeoForLocation } from "./data/seo";
import {
  preloadCatalogProductImage,
  preloadImageAsset,
  preloadProductAssets,
} from "./utils/assets";

function createPreloadableComponent(loader) {
  let LoadedComponent;
  let modulePromise;

  const preload = () => {
    if (!modulePromise) {
      modulePromise = loader().then((module) => {
        LoadedComponent = module.default;
        return module;
      });
    }

    return modulePromise;
  };

  const LazyComponent = lazy(preload);

  function PreloadableComponent(props) {
    if (LoadedComponent) return <LoadedComponent {...props} />;

    return <LazyComponent {...props} />;
  }

  return [PreloadableComponent, preload];
}

const [AboutPage, loadAboutPage] = createPreloadableComponent(() =>
  import("./pages/AboutPage"),
);
const [CatalogPage, loadCatalogPage] = createPreloadableComponent(() =>
  import("./pages/CatalogPage"),
);
const [OrderPage, loadOrderPage] = createPreloadableComponent(() =>
  import("./pages/OrderPage"),
);
const [ProductPage, loadProductPage] = createPreloadableComponent(() =>
  import("./pages/ProductPage"),
);
const [CustomOrderModal, loadCustomOrderModal] = createPreloadableComponent(
  () => import("./components/CustomOrderModal"),
);
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const catalogProducts = products.filter((product) =>
  categories.includes(product.category),
);

function preloadAboutImage(fetchPriority = "high") {
  return preloadImageAsset(IMAGE_ASSETS.aboutPrimary, {
    fetchPriority,
    preferLocal: true,
    responsiveWidths: RESPONSIVE_IMAGE_WIDTHS.product,
    sizes: IMAGE_SIZES.editorial,
    sourceWidth: 1536,
  });
}

function preloadHeroImage() {
  return preloadImageAsset(IMAGE_ASSETS.heroPrimary, {
    fetchPriority: "high",
    preferLocal: true,
    responsiveWidths: RESPONSIVE_IMAGE_WIDTHS.hero,
    sizes: IMAGE_SIZES.hero,
    sourceWidth: IMAGE_SOURCE_WIDTHS.hero,
  });
}

const ROUTES = {
  "/": HomePage,
  "/quienes-somos": AboutPage,
  "/tienda": CatalogPage,
  "/pedido": OrderPage,
};

function normalizePathname(pathname) {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : "/";
}

function migrateLegacyHashRoute() {
  const legacyRoute = window.location.hash;

  if (!legacyRoute.startsWith("#/")) return;

  window.history.replaceState(
    window.history.state,
    "",
    legacyRoute.slice(1),
  );
}

function redirectLegacyCatalogRoute() {
  if (normalizePathname(window.location.pathname) !== "/catalogo") return;

  window.history.replaceState(
    window.history.state,
    "",
    `/tienda${window.location.search}${window.location.hash}`,
  );
}

function getCurrentLocation() {
  migrateLegacyHashRoute();
  redirectLegacyCatalogRoute();

  return `${normalizePathname(window.location.pathname)}${window.location.search}${window.location.hash}`;
}

function getPathname(location) {
  return normalizePathname(location.split(/[?#]/, 1)[0] || "/");
}

function isApplicationPath(pathname) {
  return Boolean(ROUTES[pathname]) || pathname.startsWith("/producto/");
}

function getCatalogPreviewProducts(location) {
  const url = new URL(location, window.location.origin);
  const requestedCategory = url.searchParams.get("categoria");
  const matchingProducts = requestedCategory
    ? catalogProducts.filter((product) => product.category === requestedCategory)
    : catalogProducts;
  const isDesktop = window.matchMedia(CATALOG_PRELOAD.desktopMedia).matches;

  return matchingProducts.slice(0, getCatalogPreloadCount(isDesktop));
}

function preloadCatalogPreview(location) {
  return Promise.all(
    getCatalogPreviewProducts(location).map((product, index) =>
      preloadCatalogProductImage(product, index === 0 ? "high" : "auto"),
    ),
  );
}

function PageLoadingFallback() {
  return (
    <div
      className="grid min-h-[100svh] place-items-center bg-cream px-5 pt-28 lg:pt-40"
      role="status"
      aria-live="polite"
    >
      <span className="inline-flex items-center gap-3 text-sm font-semibold text-plum">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-lavender border-t-plum" />
        Cargando contenido...
      </span>
    </div>
  );
}

function OrderModalLoadingFallback() {
  return (
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-ink/65 p-4 backdrop-blur-sm"
      role="status"
      aria-live="polite"
    >
      <span className="inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-plum shadow-lift">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-lavender border-t-plum" />
        Preparando formulario...
      </span>
    </div>
  );
}

export default function App() {
  const [currentLocation, setCurrentLocation] = useState(getCurrentLocation);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const currentPath = getPathname(currentLocation);
  const Page = currentPath.startsWith("/producto/")
    ? ProductPage
    : ROUTES[currentPath] ?? NotFoundPage;
  const seo = useMemo(
    () => getSeoForLocation(currentLocation, currentPath),
    [currentLocation, currentPath],
  );
  useEffect(() => {
    if (currentPath !== "/") return undefined;

    let cancelled = false;
    let idleId;
    let usesIdleCallback = false;
    const warmPrimaryRoutes = () => {
      if (cancelled) return;
      void Promise.allSettled([
        loadCatalogPage(),
        loadAboutPage(),
        loadOrderPage(),
        loadProductPage(),
        loadCustomOrderModal(),
      ]);

      if (!window.navigator.connection?.saveData) {
        void preloadCatalogPreview("/tienda");
        void preloadAboutImage("low");
      }
    };
    const scheduleNavigationWarmup = () => {
      if (cancelled) return;

      if ("requestIdleCallback" in window) {
        usesIdleCallback = true;
        idleId = window.requestIdleCallback(warmPrimaryRoutes, {
          timeout: 1200,
        });
      } else {
        idleId = window.setTimeout(warmPrimaryRoutes, 250);
      }
    };

    // El hero ya se solicita desde el <head>. Esta llamada comparte esa descarga
    // y posterga el resto hasta que el contenido visual principal esté listo.
    void preloadHeroImage().finally(scheduleNavigationWarmup);

    return () => {
      cancelled = true;
      if (usesIdleCallback && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      } else if (idleId !== undefined) {
        window.clearTimeout(idleId);
      }
    };
  }, [currentPath]);

  useEffect(() => {
    const handlePopState = () => setCurrentLocation(getCurrentLocation());
    const handleInternalNavigation = (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest("a[href]");
      const href = link?.getAttribute("href") ?? "";

      if (
        !link ||
        !href ||
        href.startsWith("#") ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);
      const pathname = normalizePathname(destination.pathname);

      if (
        destination.origin !== window.location.origin ||
        !isApplicationPath(pathname)
      ) {
        return;
      }

      event.preventDefault();
      const nextLocation = `${pathname}${destination.search}${destination.hash}`;

      if (nextLocation === currentLocation) {
        window.scrollTo({ top: 0, behavior: "auto" });
        return;
      }

      window.history.pushState({}, "", nextLocation);
      setCurrentLocation(nextLocation);
    };

    window.addEventListener("popstate", handlePopState);
    document.addEventListener("click", handleInternalNavigation);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      document.removeEventListener("click", handleInternalNavigation);
    };
  }, [currentLocation]);

  useEffect(() => {
    const prepareLinkedRoute = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest("a[href]");
      if (!link) return;

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;

      const pathname = normalizePathname(destination.pathname);

      if (pathname === "/tienda") {
        void loadCatalogPage();
        void preloadCatalogPreview(destination.href);
        return;
      }

      if (pathname === "/quienes-somos") {
        void loadAboutPage();
        void preloadAboutImage();
        return;
      }

      if (pathname === "/pedido") {
        void loadOrderPage();
        return;
      }

      if (pathname.startsWith("/producto/")) {
        void loadProductPage();
        const productId = Number.parseInt(pathname.split("/").pop(), 10);
        const product = products.find((item) => item.id === productId);
        if (product) void preloadProductAssets(product);
      }
    };

    document.addEventListener("pointerover", prepareLinkedRoute, {
      passive: true,
    });
    document.addEventListener("pointerdown", prepareLinkedRoute, {
      passive: true,
    });
    document.addEventListener("focusin", prepareLinkedRoute);

    return () => {
      document.removeEventListener("pointerover", prepareLinkedRoute);
      document.removeEventListener("pointerdown", prepareLinkedRoute);
      document.removeEventListener("focusin", prepareLinkedRoute);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [currentLocation]);

  useEffect(() => {
    if (currentPath.startsWith("/producto/")) {
      const productId = Number.parseInt(currentPath.split("/").pop(), 10);
      const product = products.find((item) => item.id === productId);

      if (product) void preloadProductAssets(product);
      return;
    }

    if (currentPath === "/tienda") {
      void preloadCatalogPreview(currentLocation);
      return;
    }

    if (currentPath === "/quienes-somos") void preloadAboutImage();
  }, [currentLocation, currentPath]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-cream text-ink">
      <Seo {...seo} />
      <a className="skip-link" href="#contenido">
        Ir al contenido
      </a>
      <Header
        currentPath={currentPath}
        onOpenOrderModal={() => setIsOrderModalOpen(true)}
      />
      <main id="contenido">
        <div key={currentLocation} className="page-enter">
          <Suspense fallback={<PageLoadingFallback />}>
            <Page
              currentPath={currentPath}
              onOpenOrderModal={() => setIsOrderModalOpen(true)}
            />
          </Suspense>
        </div>
      </main>
      <Footer />
      <WhatsAppFloat />
      {isOrderModalOpen && (
        <Suspense fallback={<OrderModalLoadingFallback />}>
          <CustomOrderModal
            isOpen
            onClose={() => setIsOrderModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

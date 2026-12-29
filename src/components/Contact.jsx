import {
  ArrowUpRight,
  Clock3,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
} from "lucide-react";
import SectionHeading from "./SectionHeading";
import { getWhatsAppUrl, SITE_CONFIG } from "../data/site";
import Reveal from "./Reveal";

const contactItems = [
  { icon: Clock3, label: "Horario de atención", value: SITE_CONFIG.hours },
  { icon: MapPin, label: "Zona de atención", value: SITE_CONFIG.location },
  {
    icon: Instagram,
    label: "Instagram",
    value: SITE_CONFIG.instagramHandle,
    href: SITE_CONFIG.instagramUrl,
  },
];

export default function Contact() {
  return (
    <section
      id="contacto"
      aria-label="Contacto"
      className="scroll-mt-20 bg-blush/35 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-xl px-5 sm:px-8 lg:max-w-6xl">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <div className="min-w-0">
            <SectionHeading
              eyebrow="Hablemos de tu idea"
              title="Hagamos algo especial para tu celebración"
              description="¿Tienes una idea para una torta personalizada? Escríbenos y te ayudamos a definir porciones, diseño, fecha y detalles del pedido."
              align="left"
            />

            <Reveal className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="button-primary w-full sm:w-auto"
              >
                <MessageCircle size={19} className="shrink-0" aria-hidden="true" />
                Escribir por WhatsApp
              </a>
              <span className="text-sm font-medium text-ink/75">
                {SITE_CONFIG.whatsappDisplay}
              </span>
            </Reveal>
          </div>

          <Reveal
            as="dl"
            className="min-w-0 divide-y divide-ink/10 rounded-2xl border border-white bg-white/85 px-4 py-1 shadow-soft sm:px-6 sm:py-2"
          >
            {contactItems.map(({ icon: Icon, label, value, href }) => (
              <div key={label} className="relative py-4 pl-14 sm:py-5">
                <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-plum">
                  <span className="absolute left-0 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-lavender-light">
                    <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  {label}
                </dt>
                <dd className="mt-1 break-words text-pretty text-sm font-medium leading-6 text-ink sm:text-base">
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-sm underline decoration-plum/50 underline-offset-4 transition-colors after:absolute after:inset-0 hover:text-plum"
                    >
                      <span>{value}</span>
                      <ArrowUpRight size={16} className="shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    value
                  )}
                </dd>
              </div>
            ))}
          </Reveal>
        </div>

        {SITE_CONFIG.showContactMap && (
          <Reveal className="relative mt-8 min-h-[380px] overflow-hidden rounded-lg bg-lavender-light shadow-soft">
            <iframe
              title="Ubicación de Bake Me Happy en Trujillo"
              src={SITE_CONFIG.mapEmbedUrl}
              className="absolute inset-0 h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 rounded-xl border border-lavender/25 bg-white/95 px-4 py-3 text-left shadow-soft backdrop-blur sm:left-4 sm:right-auto sm:w-[17rem]">
              <p className="text-sm font-semibold text-ink">
                {SITE_CONFIG.mapLabel}
              </p>
              <p className="mt-1 text-xs leading-5 text-ink/65">
                {SITE_CONFIG.mapAddress}
              </p>
            </div>
            <a
              href={SITE_CONFIG.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-4 left-1/2 z-10 inline-flex min-h-11 -translate-x-1/2 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/80 bg-white/95 px-5 py-2.5 text-sm font-semibold text-ink shadow-lift backdrop-blur transition-[color,transform,box-shadow] duration-200 hover:-translate-x-1/2 hover:-translate-y-0.5 hover:text-plum"
              aria-label="Abrir la ubicación de Bake Me Happy en Google Maps"
            >
              <Navigation size={17} aria-hidden="true" />
              Cómo llegar
            </a>
          </Reveal>
        )}
      </div>
    </section>
  );
}

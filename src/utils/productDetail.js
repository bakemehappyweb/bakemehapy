import { products, sizeGuide } from "../data/products";

export function getProductId(path) {
  return Number(path.replace("/producto/", ""));
}

export function getOptionValue(option) {
  return option?.label ?? option ?? "";
}

function getCakeSizeKey(sizeValue) {
  const normalizedSize = String(sizeValue ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalizedSize.includes("tiny")) return "tiny";
  if (normalizedSize.includes("small")) return "small";
  if (normalizedSize.includes("medium")) return "medium";
  if (normalizedSize.includes("large")) return "large";

  const [, portions] = normalizedSize.match(/(15|20|30)\s*porciones?/) ?? [];
  if (portions === "15") return "small";
  if (portions === "20") return "medium";
  if (portions === "30") return "large";

  return null;
}

function resolveOptionSurcharge(option, selectedSize = "") {
  if (!option || typeof option !== "object") return 0;

  const sizeKey = getCakeSizeKey(selectedSize);
  if (option.surchargeBySize && sizeKey) {
    return option.surchargeBySize[sizeKey] ?? 0;
  }

  return option.surcharge ?? 0;
}

export function resolveOptionSurcharges(options, selectedSize = "") {
  return options.map((option) =>
    typeof option === "object"
      ? {
          ...option,
          surcharge: resolveOptionSurcharge(option, selectedSize),
        }
      : option,
  );
}

export function getOptionSurcharge(options, selectedValue, selectedSize = "") {
  const selectedOption = options.find(
    (option) => getOptionValue(option) === selectedValue,
  );

  return resolveOptionSurcharge(selectedOption, selectedSize);
}

export function getCurrencyAmount(value) {
  if (!value || !value.toLowerCase().includes("s/")) return null;

  const [, rawAmount] = value.match(/s\/\s*([\d.,]+)/i) ?? [];
  const amount = Number(rawAmount?.replace(",", "."));
  return Number.isFinite(amount) ? amount : null;
}

export function formatSoles(amount) {
  return `S/ ${amount}`;
}

export function formatQuantityLabel(quantity) {
  return `${quantity} ${quantity === 1 ? "unidad" : "unidades"}`;
}

export function getSelectHelper(options, value) {
  const selectedOption = options.find(
    (option) => getOptionValue(option) === value,
  );
  const selectedSurcharge =
    typeof selectedOption === "object" ? selectedOption.surcharge ?? 0 : 0;
  const selectedDetailValue =
    typeof selectedOption === "object"
      ? selectedOption.value ?? selectedOption.helper
      : null;

  if (selectedSurcharge > 0) {
    return `Adicional ${formatSoles(selectedSurcharge)}`;
  }
  if (selectedDetailValue && /s\/|consultar/i.test(selectedDetailValue)) {
    return selectedDetailValue;
  }

  return null;
}

export function getStartingPriceLabel(product) {
  const numericPrices = (product?.prices ?? [])
    .map((price) => getCurrencyAmount(price))
    .filter((price) => price !== null);
  const variablePrice = (product?.prices?.length ?? 0) > 1;

  if (numericPrices.length) {
    const minimumPrice = Math.min(...numericPrices);
    return variablePrice
      ? `Desde ${formatSoles(minimumPrice)}`
      : formatSoles(minimumPrice);
  }

  const numericPrice = getCurrencyAmount(product?.price);
  if (numericPrice !== null) {
    return product.price.toLowerCase().includes("desde")
      ? `Desde ${formatSoles(numericPrice)}`
      : formatSoles(numericPrice);
  }

  return product?.price ?? "Consultar";
}

export function getPreparationTime() {
  return "24 horas";
}

function getPriceOptions(product) {
  if (product?.prices?.length) {
    return product.prices.map((price) => {
      const [label, value] = price.split(":");
      return {
        label: label?.trim() || price,
        value: value?.trim() || "Consultar",
      };
    });
  }

  return [
    {
      label: product?.servings ?? "Segun pedido",
      value: product?.price ?? "Consultar",
    },
  ];
}

function getPortionKey(value) {
  const [, amount] = value?.match(/(\d+)/) ?? [];
  return amount ?? "";
}

export function parseLocalDate(value) {
  if (!value) return null;

  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

export function getLocalDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const MINIMUM_DELIVERY_LEAD_HOURS = 24;
export const DELIVERY_OPENING_HOUR = 7;
export const DELIVERY_CLOSING_HOUR = 21;

function roundUpToMinute(date) {
  const roundedDate = new Date(date);

  if (roundedDate.getSeconds() || roundedDate.getMilliseconds()) {
    roundedDate.setMinutes(roundedDate.getMinutes() + 1);
  }

  roundedDate.setSeconds(0, 0);
  return roundedDate;
}

export function getMinimumDeliveryDateTime(now = new Date()) {
  const minimumDateTime = roundUpToMinute(
    new Date(now.getTime() + MINIMUM_DELIVERY_LEAD_HOURS * 60 * 60 * 1000),
  );
  const selectedMinutes =
    minimumDateTime.getHours() * 60 + minimumDateTime.getMinutes();
  const openingMinutes = DELIVERY_OPENING_HOUR * 60;
  const closingMinutes = DELIVERY_CLOSING_HOUR * 60;

  if (selectedMinutes < openingMinutes) {
    minimumDateTime.setHours(DELIVERY_OPENING_HOUR, 0, 0, 0);
  } else if (selectedMinutes > closingMinutes) {
    minimumDateTime.setDate(minimumDateTime.getDate() + 1);
    minimumDateTime.setHours(DELIVERY_OPENING_HOUR, 0, 0, 0);
  }

  return minimumDateTime;
}

export function getMinimumDeliveryDateValue(now = new Date()) {
  return getLocalDateValue(getMinimumDeliveryDateTime(now));
}

export function getMinimumDeliveryTimeValue(dateValue, now = new Date()) {
  const minimumDateTime = getMinimumDeliveryDateTime(now);

  if (dateValue !== getLocalDateValue(minimumDateTime)) {
    return `${String(DELIVERY_OPENING_HOUR).padStart(2, "0")}:00`;
  }

  return `${String(minimumDateTime.getHours()).padStart(2, "0")}:${String(
    minimumDateTime.getMinutes(),
  ).padStart(2, "0")}`;
}

export function isDeliveryDateAllowed(value, now = new Date()) {
  const parsedDate = parseLocalDate(value);

  return (
    parsedDate !== null &&
    getLocalDateValue(parsedDate) === value &&
    value >= getMinimumDeliveryDateValue(now)
  );
}

export function formatDisplayDate(value) {
  const date = parseLocalDate(value);
  if (!date) return "";

  return new Intl.DateTimeFormat("es-PE", {
    weekday: "short",
    day: "numeric",
    month: "long",
  }).format(date);
}

export function formatDisplayTime(value) {
  if (!value) return "";

  const [rawHours, minutes] = value.split(":");
  const hours = Number(rawHours);
  const period = hours < 12 ? "a. m." : "p. m.";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes} ${period}`;
}

export function isDeliveryTimeWithinRange(value) {
  if (!/^\d{2}:\d{2}$/.test(value ?? "")) return false;

  const [hours, minutes] = value.split(":").map(Number);
  if (hours > 23 || minutes > 59) return false;

  const selectedMinutes = hours * 60 + minutes;
  return (
    selectedMinutes >= DELIVERY_OPENING_HOUR * 60 &&
    selectedMinutes <= DELIVERY_CLOSING_HOUR * 60
  );
}

export function isDeliveryScheduleAllowed(dateValue, timeValue, now = new Date()) {
  if (
    !isDeliveryDateAllowed(dateValue, now) ||
    !isDeliveryTimeWithinRange(timeValue)
  ) {
    return false;
  }

  const date = parseLocalDate(dateValue);
  const [hours, minutes] = timeValue.split(":").map(Number);
  const selectedDateTime = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    hours,
    minutes,
  );

  return selectedDateTime >= getMinimumDeliveryDateTime(now);
}

export function getDeliveryScheduleError(dateValue, timeValue, now = new Date()) {
  if (!dateValue || !timeValue) {
    return "Selecciona la fecha y la hora de entrega.";
  }

  if (!isDeliveryTimeWithinRange(timeValue)) {
    return "Selecciona una hora entre las 7:00 a. m. y las 9:00 p. m.";
  }

  if (!isDeliveryScheduleAllowed(dateValue, timeValue, now)) {
    const minimumDateTime = getMinimumDeliveryDateTime(now);
    const minimumDate = getLocalDateValue(minimumDateTime);
    const minimumTime = getMinimumDeliveryTimeValue(minimumDate, now);

    return `La entrega más próxima es el ${formatDisplayDate(
      minimumDate,
    )} a las ${formatDisplayTime(
      minimumTime,
    )}. Elige una fecha y hora con al menos 24 horas de anticipación.`;
  }

  return "";
}

function getGuideLabel(size) {
  return `${size.portions} - ${size.name}`;
}

function findPriceByLabel(prices, label) {
  const labelKey = getPortionKey(label);

  return prices.find((price) => {
    if (price.label.toLowerCase() === label.toLowerCase()) return true;
    return labelKey && getPortionKey(price.label) === labelKey;
  });
}

export function getSizeOptions(product) {
  const productName = product?.name.toLowerCase() ?? "";
  const prices = getPriceOptions(product);
  const hasTwoTierTag = product?.tags?.some(
    (tag) => tag.toLowerCase() === "2 pisos",
  );

  if (hasTwoTierTag) {
    return prices.map((price) => ({
      label: price.label,
      value: price.value,
      helper: "Torta de 2 pisos",
    }));
  }

  if (productName.includes("two")) {
    return sizeGuide.twoTiers.map((size) => ({
      label: getGuideLabel(size),
      value: findPriceByLabel(prices, size.name)?.value ?? "Consultar",
      helper: size.dimensions,
    }));
  }

  if (productName.includes("tiny")) {
    const tinySize = sizeGuide.special.find(
      (size) => size.name.toLowerCase() === "tiny cake",
    );

    if (tinySize) {
      return [
        {
          label: getGuideLabel(tinySize),
          value: product?.price ?? "Consultar",
          helper: tinySize.dimensions,
        },
      ];
    }
  }

  if (product?.category === "Tortas tematicas") {
    return prices.map((price) => {
      const normalizedLabel = price.label.toLowerCase();
      const isHeartCake =
        productName.includes("heart") ||
        productName.includes("corazon") ||
        productName.includes("corazón");
      const matchingSize = normalizedLabel.includes("tiny")
        ? sizeGuide.special.find(
            (size) => size.name.toLowerCase() === "tiny cake",
          )
        : isHeartCake
          ? sizeGuide.special.find(
              (size) =>
                size.name.toLowerCase().includes("corazon") &&
                getPortionKey(size.portions) === getPortionKey(price.label),
            )
          : sizeGuide.oneTier.find(
              (size) =>
                getPortionKey(size.portions) === getPortionKey(price.label),
            );

      return {
        label: matchingSize ? getGuideLabel(matchingSize) : price.label,
        value: price.value,
        helper: matchingSize?.dimensions ?? "Precio base",
      };
    });
  }

  return prices.map((size) => ({
    label: size.label,
    value: size.value,
    helper: "Precio base",
  }));
}

export function isPersonalizedCake(product) {
  return product?.category === "Tortas tematicas";
}

export function isClassicCake(product) {
  return product?.category === "Tortas clasicas";
}

export function isMiniCake(product) {
  return product?.category === "Mini tortas";
}

export function isPackComplement(product) {
  return (
    product?.category === "Complementos" && product?.orderMode === "pack"
  );
}

export function isComplement(product) {
  return product?.category === "Complementos";
}

export function getComplementOptions(currentProductId) {
  return products.filter(
    (item) => item.category === "Complementos" && item.id !== currentProductId,
  );
}

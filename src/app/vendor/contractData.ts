import type { Contract } from "./store";

/* Sample contract details, derived from the PO number so each contract always shows the same values. */
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const pick = <T,>(list: T[], h: number, shift = 0) => list[(h >>> shift) % list.length];

const TITLES = [
  "Supply of school-in-a-box education kits", "Cold chain equipment and maintenance", "Water purification units and spare parts",
  "Laptops and tablets for learning centres", "Ready-to-use therapeutic food", "Medical diagnostic equipment",
  "Printing and distribution of learning materials", "Solar power systems for health centres", "Vehicle fleet servicing",
  "Mobile legal support units",
];
const ITEMS: [string, number][] = [
  ["Standard unit, packed and labelled", 42.5], ["Installation and commissioning", 1250], ["Spare parts kit", 310], ["Operator training session", 780],
  ["Extended warranty (12 months)", 560], ["Delivery to final destination", 940], ["Quality inspection and certification", 420], ["Consumables, annual supply", 185],
];
const OFFICES = ["UNICEF Supply Division, Copenhagen", "UNICEF India Country Office", "UNICEF Regional Office for South Asia", "UNICEF Procurement Services"];
const PLACES = ["New Delhi, India", "Nairobi, Kenya", "Kabul, Afghanistan", "Johannesburg, South Africa", "Copenhagen, Denmark"];

export type ContractDetails = {
  title: string; type: string; office: string; payment: string; incoterms: string; delivery: string; currency: string;
  items: { description: string; qty: number; unit: number; total: number }[]; value: number;
};

export function detailsFor(c: Contract): ContractDetails {
  const h = hash(c.po);
  const start = (h >>> 3) % ITEMS.length;
  const items = [0, 1, 2].map(i => {
    const [description, unit] = ITEMS[(start + i * 3) % ITEMS.length];
    const qty = 2 + ((h >>> (i * 4 + 5)) % (unit > 500 ? 6 : 180));
    return { description, qty, unit, total: Math.round(qty * unit * 100) / 100 };
  });
  return {
    title: pick(TITLES, h), type: pick(["Purchase order", "Long-term agreement", "Framework call-off"], h, 2), office: pick(OFFICES, h, 4),
    payment: pick(["Net 30", "Net 45", "Net 60"], h, 6), incoterms: pick(["DAP", "CIP", "FCA"], h, 8), delivery: pick(PLACES, h, 10), currency: "USD",
    items, value: items.reduce((n, i) => n + i.total, 0),
  };
}

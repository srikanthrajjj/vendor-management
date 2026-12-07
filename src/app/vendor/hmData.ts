import type { Bid, Eval, FileMeta, Vendor } from "./store";

/* Sample competing vendors and their responses, so a Hiring Manager has something to compare. */
export const VENDORS: Vendor[] = [
  { key: "v1", name: "Northwind Digital Services Ltd", country: "Kenya", contact: "Amina Odhiambo", email: "amina@northwind.example" },
  { key: "v2", name: "Baobab Technologies (Pty) Ltd", country: "South Africa", contact: "Thabo Nkosi", email: "thabo@baobab.example" },
  { key: "v3", name: "Delta Supply Partners ApS", country: "Denmark", contact: "Mads Eriksen", email: "mads@deltasupply.example" },
  { key: "v4", name: "Himalaya Systems Pvt Ltd", country: "India", contact: "Rohan Mehta", email: "rohan@himalaya.example" },
  { key: "v5", name: "Cedar Logistics SAL", country: "Lebanon", contact: "Layla Haddad", email: "layla@cedar.example" },
  { key: "v6", name: "Lumen Health Equipment Co", country: "Ghana", contact: "Kofi Mensah", email: "kofi@lumen.example" },
  { key: "v7", name: "Orion Technical Services", country: "UAE", contact: "Sara Al Mansoori", email: "sara@orion.example" },
];
/** Profile facts shown side by side when comparing vendors. */
export type VendorProfile = { type: string; years: number; similar: number; capabilities: string[]; certs: string[]; currentClient: string };
export const PROFILES: Record<string, VendorProfile> = {
  v1: { type: "Company", years: 11, similar: 7, capabilities: ["IT equipment supply", "Installation and training", "Maintenance contracts"], certs: ["ISO 9001"], currentClient: "Kenya Ministry of Education" },
  v2: { type: "Company", years: 9, similar: 5, capabilities: ["Medical equipment", "Cold chain", "Warranty and service"], certs: ["ISO 9001", "ISO 13485"], currentClient: "Gauteng Department of Health" },
  v3: { type: "Company", years: 18, similar: 14, capabilities: ["Global procurement", "Freight and customs", "Warehousing"], certs: ["ISO 9001", "ISO 14001"], currentClient: "Danish Red Cross" },
  v4: { type: "Company", years: 7, similar: 4, capabilities: ["Document management", "Software deployment", "Scanning services"], certs: ["ISO 27001"], currentClient: "Government of Karnataka" },
  v5: { type: "Company", years: 15, similar: 9, capabilities: ["Regional logistics", "Customs clearance", "Last-mile delivery"], certs: ["ISO 9001"], currentClient: "WFP Lebanon" },
  v6: { type: "Company", years: 6, similar: 3, capabilities: ["Medical supplies", "Water and sanitation kits"], certs: ["ISO 13485"], currentClient: "Ghana Health Service" },
  v7: { type: "Company", years: 12, similar: 8, capabilities: ["Technical services", "Mobile units", "Fleet maintenance"], certs: ["ISO 9001", "ISO 45001"], currentClient: "Dubai Municipality" },
  me: { type: "Individual Consultants", years: 8, similar: 6, capabilities: ["Contract management", "Tender evaluation", "Supply chain"], certs: [], currentClient: "Not available" },
};
const DAY = 864e5;
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();
const slug = (s: string) => s.split(" ")[0].replace(/[^A-Za-z]/g, "");

export function seedBids(ads: { id: string; docs: string[] }[], label: (doc: string) => string): Bid[] {
  const out: Bid[] = [];
  ads.forEach((ad, i) => {
    const n = 3 + (i % 3);
    for (let j = 0; j < n; j++) {
      const vendor = VENDORS[(i * 2 + j) % VENDORS.length];
      const at = ago(1 + ((i * 3 + j * 2) % 7));
      const docs: Record<string, FileMeta> = {};
      ad.docs.forEach((d, k) => { docs[d] = { name: `${slug(vendor.name)}-${label(d).replace(/[^A-Za-z]+/g, "-")}.pdf`, size: 180000 + ((i + j + k) * 311000) % 2800000, at }; });
      out.push({ adId: ad.id, vendor, submittedAt: at, docs, status: j === 0 && i % 2 === 0 ? "Under Review" : "Applied", replyBy: null, comments: [] });
    }
  });
  return out;
}

/* A few bids already scored, so the comparison matrix is not empty on first open. */
export function seedEvals(bids: Bid[], weights: number): Record<string, Eval> {
  const out: Record<string, Eval> = {};
  bids.filter(b => b.status === "Under Review").forEach(b => {
    let h = 3; for (const c of b.adId + b.vendor.key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    out[`${b.adId}|${b.vendor.key}`] = { scores: Array.from({ length: weights }, (_, k) => 5 + ((h >>> (k * 3)) % 5)), notes: "Strong technical approach. Delivery plan needs a closer look.", at: b.submittedAt };
  });
  return out;
}

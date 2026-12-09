// Downing Home Inspections concept — shared config
window.DHI = {
  functionsUrl: "https://qnrhpgxndmktegittmii.supabase.co/functions/v1", // Zorah (Z1 Platform)
  supabaseUrl: "https://qnrhpgxndmktegittmii.supabase.co",
  publishableKey: "sb_publishable_1cOXWznZBN2ZEMv5ul0adw_k4jpW0dz", // public by design; RLS protects the data
  tenant: "downing",
  // Public, origin-locked key: it can only submit leads from zero1co.com, never read them.
  formKey: "zf_dhi_2uG1NdjMehn5v7zCqOhz9-b7hAJsSxNa",
  passHash: "a7e5f99378a481a04a9147e4e3ee27dbd14c77b52f86ae1abe1ceb054ce9df67",
  phone: "727-243-4158",
  phoneHref: "tel:+17272434158",
  email: "neil.downing@outlook.com",

  // Starting prices from Neil (Dec 2 2026 call). The site shows "starting at" prices only;
  // Neil confirms every job's price himself. Keep in sync with tools/content.py.
  pricing: {
    general: { label: "General home inspection", from: 340 },
    prelisting: { label: "Pre-listing inspection", from: 340 },
    warranty11: { label: "11-month builder warranty inspection", from: 340 },
    wind: { label: "Wind mitigation", standalone: 150, addon: 75 },
    fourpoint: { label: "4-point inspection", standalone: 200, addon: 75 },
    pool: { label: "Pool & spa (visual)", from: 100 },
    wdo: { label: "WDO / termite report", from: 175 },
    sewer: { label: "Sewer camera inspection", from: 275 },
    rush: { label: "Express scheduling requested" }
  }
};

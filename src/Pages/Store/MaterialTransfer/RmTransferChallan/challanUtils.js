// Locations of both premises are in the same table and differ only by name prefix:
// "B34..." = B34 unit, "AL..." = Alwar unit. A challan (+ e-way bill) is needed only
// when material moves between the two sites. B34 -> B34 / AL -> AL need no challan.
// Keep in sync with backend helper/utils/rmTransferChallan.js
export const SITE_PREFIXES = ["B34", "AL"];

export const getLocationSite = (locName) => {
  const name = String(locName || "").trim().toUpperCase();
  return SITE_PREFIXES.find((p) => name.startsWith(p)) || null;
};

/** rows: [{ fromName, toName }] -> unique cross-site directions, e.g. ["B34 → AL"] */
export const getChallanDirections = (rows) => {
  const set = new Set();
  (rows || []).forEach(({ fromName, toName }) => {
    const from = getLocationSite(fromName);
    const to = getLocationSite(toName);
    if (from && to && from !== to) set.add(`${from} → ${to}`);
  });
  return [...set];
};

// challan_no "RTC08/26-27/0001" <-> url-safe "RTC08_26-27_0001"
export const challanToUrl = (challanNo) => String(challanNo).replaceAll("/", "_");
export const eWayBillPath = (challanNo) =>
  `/warehouse/e-way/rm-transfer/${challanToUrl(challanNo)}`;

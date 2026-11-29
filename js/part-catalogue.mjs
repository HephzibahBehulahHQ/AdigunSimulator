import ledger from "../library/parts-ledger.json" with { type: "json" };
import { getPartVerificationReadiness } from "./part-ledger.mjs";
import { findNativeStAdjustableRegulator, findNativeStLowCurrentRegulator } from "./native-st-adjustable-regulator.mjs";
import { hasL7805DcModel, l7805DcModel } from "./st-l78-analysis.mjs";
import { regulatorDcModel, lowCurrentRegulatorDcModel } from "./st-adjustable-regulator-analysis.mjs";
import { findNativeKingbrightDisplay } from "./native-kingbright-display.mjs";
import { findNativeB3f } from "./native-b3f.mjs";
import { findNativeEeprom } from "./native-eeprom-parts.mjs";
import { findNativeCoilcraftXgl } from "./native-xgl4020.mjs";

export const MANUFACTURER_PART_RECORDS = Object.freeze(ledger.records.map((record) => Object.freeze(record)));

export function searchManufacturerParts(query = "") {
  const terms = String(query).trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return MANUFACTURER_PART_RECORDS;
  return MANUFACTURER_PART_RECORDS.filter((record) => {
    const searchableText = [
      record.id,
      record.manufacturer,
      record.manufacturerPartNumber,
      record.category,
      record.type,
      record.package,
      record.packageEvidence?.package,
      record.lifecycle,
      record.verificationStatus
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return terms.every((term) => searchableText.includes(term));
  });
}

export function getManufacturerPartEvidenceSummary(record) {
  const readiness = getPartVerificationReadiness(record);
  const pinMap = Object.entries(record.symbolPinMap ?? {}).map(([pin, name]) => ({
    pin,
    name,
    electricalType: record.pinElectricalTypes?.[pin] ?? null,
    pad: record.footprintPadMap?.[pin] ?? null
  }));
  return Object.freeze({
    partId: record.id,
    status: record.verificationStatus,
    verified: readiness.verified,
    requiresHumanReview: readiness.requiresHumanReview,
    readyForHumanReview: readiness.readyForHumanReview,
    evidenceBlocked: readiness.evidenceBlockerCodes.length > 0,
    missingEvidenceCodes: readiness.missingEvidenceCodes,
    evidenceBlockerCodes: readiness.evidenceBlockerCodes,
    simulationStatus: record.modelStatus ?? record.simulationModel?.status ?? "unspecified",
    runtimeModel: findNativeCoilcraftXgl(record.id)?.runtimeModel ?? findNativeEeprom(record.id)?.runtimeModel ?? findNativeB3f(record.id)?.runtimeModel ?? findNativeKingbrightDisplay(record.id)?.runtimeModel ?? (findNativeStAdjustableRegulator(record.id) ? regulatorDcModel : null) ?? (findNativeStLowCurrentRegulator(record.id) ? lowCurrentRegulatorDcModel : null) ?? (hasL7805DcModel(record.id) ? l7805DcModel : null),
    datasheetUrl: record.datasheet?.url ?? null,
    datasheetChecksumPresent: Boolean(record.datasheet?.sha256),
    pinMap: Object.freeze(pinMap.map(Object.freeze)),
    ratings: Object.freeze((record.ratings ?? []).map((rating) => Object.freeze({ ...rating }))),
    footprintEvidencePath: record.footprintEvidence?.assetPath ?? null,
    footprintEvidenceStatus: record.footprintEvidence?.designStatus ?? record.footprintAsset?.designStatus ?? "not-recorded",
    breadboardAdapter: record.breadboard?.compatible === false ? record.breadboard.adapter ?? null : null
  });
}

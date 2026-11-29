import { findNativeCataloguePart } from "./native-catalogue-parts.mjs";
import { padCopperSections } from "./pcb-pad-geometry.mjs";
import sot89 from "../library/assets/footprints/nexperia.bcx51-115/footprint.json" with { type: "json" };
import sot223 from "../library/assets/footprints/nexperia.bcp51-115/footprint.json" with { type: "json" };
import { boardGeometryErrors } from "./pcb-board.mjs";
import { auditPcbCopper } from "./pcb-copper.mjs";
import { boardOutlineContainsBox } from "./pcb-outline.mjs";

const defaultBoard = { widthMm: 40, heightMm: 24, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 };

export function nativePcbBodyErrors(project, pcb = project.pcbFabrication) {
  if (!pcb?.board || !Array.isArray(pcb.pads)) return [];
  const bodies = (project.components ?? []).flatMap(component => {
    const size = findNativeCataloguePart(component.libraryId)?.pcbBodySize;
    if (!size) return [];
    const pads = pcb.pads.filter(pad => pad.instanceId === component.instanceId);
    if (!pads.length) return [];
    const rotated = pcb.parts?.find(part => part.instanceId === component.instanceId)?.rotationDeg % 180 === 90;
    return [{ component, x: pads.reduce((sum, pad) => sum + pad.xMm, 0) / pads.length,
      y: pads.reduce((sum, pad) => sum + pad.yMm, 0) / pads.length,
      halfWidth: (rotated ? size.heightMm : size.widthMm) / 2,
      halfHeight: (rotated ? size.widthMm : size.heightMm) / 2 }];
  });
  const errors = [];
  for (const [index, body] of bodies.entries()) {
    if (!boardOutlineContainsBox(pcb.board, body.x, body.y, body.halfWidth, body.halfHeight)) {
      errors.push(`${body.component.reference} body extends outside the PCB outline.`);
    }
    for (const other of bodies.slice(index + 1)) {
      if (Math.abs(body.x - other.x) < body.halfWidth + other.halfWidth &&
          Math.abs(body.y - other.y) < body.halfHeight + other.halfHeight) {
        errors.push(`${body.component.reference} and ${other.component.reference} bodies overlap. Move one footprint before exporting.`);
      }
    }
  }
  return errors;
}

export function placeNativeCatalogueFootprint(project, component, definition) {
  const land = definition.footprint ?? (definition.package === "SOT89" ? sot89 : sot223);
  const technology = definition.technology ?? "smd";
  const plated = technology === "through-hole";
  const current = project.pcbFabrication ?? { board: { ...defaultBoard, copperLayers: ["F.Cu"] }, parts: [], pads: [], routes: [] };
  if (current.copperZones?.length || !Array.isArray(current.parts) || !Array.isArray(current.pads) || !Array.isArray(current.routes) ||
      !current.board || boardGeometryErrors(current).length || auditPcbCopper(current).length) return project;
  const { board } = current;
  const part = {
    instanceId: component.instanceId, reference: component.reference, footprint: definition.package, technology,
    manufacturer: definition.manufacturer ?? "Nexperia", manufacturerPartNumber: definition.defaultValue,
    sourceUrl: land.source?.url ?? land.packageOutline?.sourceUrl ?? `https://assets.nexperia.com/documents/package-information/${definition.package}.pdf`,
    ...(definition.designStatus || plated ? { designStatus: definition.designStatus ?? "educational-candidate" } : {})
  };
  const clearance = board.minimumClearanceMm;
  const occupied = [...current.pads, ...(current.vias ?? [])].flatMap(padCopperSections);
  const rowStep = land.padPattern?.shape === "circle" ? 5 : 10;
  const columnStep = definition.pcbBodySize ? 5 : 10;
  for (let y = 5; y <= board.heightMm - 5 && y <= 205; y += rowStep) {
    for (let x = 5; x <= board.widthMm - 5 && x <= 205; x += columnStep) {
      const pads = land.pads.map(({ number, xMm, yMm, ...geometry }) => ({
        ...(plated ? { diameterMm: geometry.widthMm, drillMm: geometry.drillMm, copperShape: geometry.shape === "rectangle" ? "square" : "round" } : structuredClone(geometry)),
        instanceId: component.instanceId, reference: component.reference, number, pin: number,
        technology, xMm: x + xMm, yMm: y + yMm, netId: "NC"
      }));
      const sections = pads.flatMap(padCopperSections);
      const overlaps = sections.some(pad => occupied.some(other =>
        Math.abs(pad.xMm - other.xMm) < ((pad.widthMm ?? pad.diameterMm) + (other.widthMm ?? other.diameterMm)) / 2 + clearance &&
        Math.abs(pad.yMm - other.yMm) < ((pad.heightMm ?? pad.diameterMm) + (other.heightMm ?? other.diameterMm)) / 2 + clearance
      ));
      const keepoutConflict = sections.some(pad => (current.keepouts ?? []).some(box =>
        Math.abs(pad.xMm - box.xMm - box.widthMm / 2) <= ((pad.widthMm ?? pad.diameterMm) + box.widthMm) / 2 + clearance &&
        Math.abs(pad.yMm - box.yMm - box.heightMm / 2) <= ((pad.heightMm ?? pad.diameterMm) + box.heightMm) / 2 + clearance
      ));
      if (overlaps || keepoutConflict) continue;
      const next = { ...current, parts: [...current.parts, part], pads: [...current.pads, ...pads] };
      if (!boardGeometryErrors(next).length && !auditPcbCopper(next).length &&
          (!definition.pcbBodySize || !nativePcbBodyErrors(project, next).length)) return { ...project, pcbFabrication: next };
    }
  }
  return project;
}

export function syncNativeCataloguePadNets(project) {
  const pcb = project.pcbFabrication;
  if (!pcb?.parts?.length) return project;
  const instances = new Set(project.components.filter(component => findNativeCataloguePart(component.libraryId)).map(component => component.instanceId));
  if (!instances.size) return project;
  const nets = new Map(project.nets.flatMap(net => net.endpoints.map(pin => [pin, net.id])));
  const pads = pcb.pads.map(pad => instances.has(pad.instanceId)
    ? { ...pad, netId: nets.get(pad.instanceId + ":" + pad.pin) ?? "NC" }
    : pad);
  return { ...project, pcbFabrication: { ...pcb, pads } };
}

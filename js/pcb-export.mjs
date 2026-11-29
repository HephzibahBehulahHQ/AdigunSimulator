import { hasRoundCopper, padCopperSections, validSmdPad } from "./pcb-pad-geometry.mjs";
import { readPcbNetClasses } from "./pcb-net-classes.mjs";
import { boardDefinitionErrors, boardGeometryErrors, minimumPcbTraceWidth } from "./pcb-board.mjs";
import { auditPcbCopper, netPairClearance, disconnectedPcbNets } from "./pcb-copper.mjs";
import { pcbCopperPads, validatePcbVias } from "./pcb-vias.mjs";
import { boardOutlinePoints } from "./pcb-outline.mjs";
import { findNativeCataloguePart } from "./native-catalogue-parts.mjs";
import { nativePcbBodyErrors } from "./bcp-pcb-placement.mjs";
import { findNativeStL78 } from "./native-st-l78.mjs";
import { findNativeStTriac } from "./native-st-triac.mjs";
import { findNativeStAdjustableRegulator, findNativeStLowCurrentRegulator } from "./native-st-adjustable-regulator.mjs";
const round = (value) => Number(Number(value).toFixed(6)).toString();
const gerberCoord = (value) => String(Math.round(value * 1_000_000)).padStart(10,"0");
const pointEqual = (a,b) => Array.isArray(b) && b.length === 2 && b.every(Number.isFinite) && Math.hypot(a.xMm-b[0],a.yMm-b[1]) <= 0.001;
function matchesSourceLands(pads, lands, rotation) {
  const origin = lands[0];
  const anchor = pads.find(pad => pad.pin === origin.number);
  if (!anchor || pads.length !== lands.length) return false;
  const quarterTurns = rotation / 90;
  return lands.every(land => {
    const pad = pads.find(item => item.pin === land.number && item.number === land.number);
    if (pad?.technology !== "smd" || pad.shape !== land.shape || pad.copperRects !== undefined) return false;
    let { xMm, yMm, widthMm, heightMm } = land;
    xMm -= origin.xMm;
    yMm -= origin.yMm;
    for (let turn = 0; turn < quarterTurns; turn++) {
      [xMm, yMm] = [-yMm, xMm];
      [widthMm, heightMm] = [heightMm, widthMm];
    }
    return pad.widthMm === widthMm && pad.heightMm === heightMm
      && pointEqual(pad, [anchor.xMm + xMm, anchor.yMm + yMm]);
  });
}
function segmentHitsRect(a,b,rect,padding=0){
  if (![a,b].every((point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))) return false;
  const x0=rect.xMm-padding,y0=rect.yMm-padding,x1=rect.xMm+rect.widthMm+padding,y1=rect.yMm+rect.heightMm+padding;
  const dx=b[0]-a[0],dy=b[1]-a[1],p=[-dx,dx,-dy,dy],q=[a[0]-x0,x1-a[0],a[1]-y0,y1-a[1]];
  let t0=0,t1=1;
  for(let i=0;i<4;i++){if(p[i]===0){if(q[i]<0)return false;continue;}const t=q[i]/p[i];if(p[i]<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);if(t0>t1)return false;}
  return true;
}

export function validatePcbFabrication(project) {
  const errors = [];
  const warnings = [];
  const pcb = project?.pcbFabrication;
  if (!pcb || typeof pcb !== "object") return { status:"blocked", errors:["Project has no PCB fabrication data."], warnings };
  const { board, parts, routes } = pcb;
  if (!board || !Number.isFinite(board.widthMm) || !Number.isFinite(board.heightMm) || board.widthMm <= 0 || board.heightMm <= 0) return { status:"blocked", errors:["Board dimensions must be positive millimetres."], warnings };
  errors.push(...boardDefinitionErrors(board));
  if (errors.length) return { status: "blocked", errors, warnings };
  const supportedCopperLayers = ["F.Cu", "B.Cu"];
  if (!Array.isArray(board?.copperLayers) || board.copperLayers.length < 1 || board.copperLayers.length > 2 || board.copperLayers[0] !== "F.Cu" || board.copperLayers.some((layer) => !supportedCopperLayers.includes(layer)) || new Set(board.copperLayers).size !== board.copperLayers.length) errors.push("Copper layers must be F.Cu, optionally followed by B.Cu.");
  if (!Array.isArray(parts) || !Array.isArray(pcb.pads) || !Array.isArray(routes)) return { status:"blocked", errors:[...errors,"Parts, pads, and routes must be arrays."], warnings };
  const policyErrors = readPcbNetClasses(pcb, new Set((project.nets ?? []).map(net=>net.id))).errors;
  if (policyErrors.length) return { status: "blocked", errors: [...errors, ...policyErrors], warnings };
  const viaErrors = validatePcbVias(pcb, new Set((project.nets ?? []).map((net) => net.id)));
  if (viaErrors.length) return { status:"blocked", errors:[...errors, ...viaErrors], warnings };
  const pads = pcbCopperPads(pcb);
  const copperIssues = auditPcbCopper(pcb);
  if (copperIssues.some((issue) => ["invalid-geometry", "work-limit"].includes(issue.type))) return { status:"blocked", errors:[...errors,"Copper clearance audit blocked: invalid or excessive geometry."], warnings };
  errors.push(...boardGeometryErrors(pcb));
  errors.push(...nativePcbBodyErrors(project, pcb));
  const components = new Map((project.components ?? []).map((component) => [component.instanceId,component]));
  const knownNets = new Map((project.nets ?? []).map((net) => [net.id,new Set(net.endpoints ?? [])]));
  const endpointNets = new Map((project.nets ?? []).flatMap(net => (net.endpoints ?? []).map(endpoint => [endpoint, net.id])));
  const partIds = new Set();
  for (const part of parts) {
    if (!components.has(part.instanceId)) errors.push(`PCB part ${part.reference ?? part.instanceId} has no matching project component.`);
    if (partIds.has(part.instanceId)) errors.push(`PCB component ${part.reference ?? part.instanceId} is listed more than once.`);
    partIds.add(part.instanceId);
    if (part.rotationDeg !== undefined && (!Number.isInteger(part.rotationDeg) || part.rotationDeg < 0 || part.rotationDeg >= 360 || part.rotationDeg % 90 !== 0)) errors.push(`PCB part ${part.reference ?? part.instanceId} has an invalid quarter-turn rotation.`);
    if (!part.footprint || !["through-hole","smd"].includes(part.technology)) errors.push(`PCB part ${part.reference ?? part.instanceId} needs a package and supported technology.`);
  }
  for (const component of components.values()) {
    const nativePart = findNativeCataloguePart(component.libraryId);
    if (nativePart && (!nativePart.views.pcb || !partIds.has(component.instanceId))) {
      errors.push(`${component.reference} (${nativePart.defaultValue}) has no PCB footprint placement. ${nativePart.mappingDiagnostics?.pcb ?? "Place the source-backed footprint before export."}`);
    }
    const lowCurrent = findNativeStLowCurrentRegulator(component.libraryId);
    for (const pin of lowCurrent?.noConnectPins ?? []) {
      if (endpointNets.has(`${component.instanceId}:${pin}`)) errors.push(`${component.reference} pin ${pin} is no-connect. Disconnect it before exporting.`);
    }
    for (const [a, b] of nativePart?.fixedContactPairs ?? []) {
      const first = endpointNets.get(`${component.instanceId}:${a}`);
      const second = endpointNets.get(`${component.instanceId}:${b}`);
      if (first && second && first !== second) {
        errors.push(`${component.reference} pins ${a} and ${b} are permanently connected. Assign both to the same net before exporting.`);
      }
    }
  }
  const padKeys = new Set();
  for (const pad of pads) {
    const key = `${pad.instanceId}:${pad.pin}`;
    if (pad.isVia) continue; // Via geometry/net/bounds were validated above; no fictitious component pin.
    if (!components.has(pad.instanceId) || !partIds.has(pad.instanceId)) errors.push(`Pad ${pad.reference ?? key} has no listed PCB component.`);
    if (padKeys.has(key)) errors.push(`Pad ${pad.reference ?? key} is duplicated.`);
    padKeys.add(key);
    const electricalEndpoint=pad.bridgeEndpoint??key;
    if (pad.netId==="NC") { if ([...knownNets.values()].some((endpoints)=>endpoints.has(key))) errors.push(`No-connect pad ${pad.reference ?? key} is attached to a project net.`); }
    else if (!knownNets.get(pad.netId)?.has(electricalEndpoint)) errors.push(`Pad ${pad.reference ?? key} is not attached to declared net ${pad.netId}.`);
    if (![pad.xMm,pad.yMm].every(Number.isFinite) || pad.xMm < 0 || pad.yMm < 0 || pad.xMm > board.widthMm || pad.yMm > board.heightMm) errors.push(`Pad ${pad.reference ?? key} is outside the board outline.`);
    if (pad.technology === "through-hole" && (!Number.isFinite(pad.drillMm) || pad.drillMm <= 0 || pad.drillMm >= pad.diameterMm)) errors.push(`Through-hole pad ${pad.reference ?? key} needs a valid drill diameter.`);
    if (pad.technology === "smd" && !validSmdPad(pad)) errors.push(`SMD pad ${pad.reference ?? key} needs valid copper dimensions.`);
  }
  for (const component of project.components ?? []) {
    const isPhysical = partIds.has(component.instanceId);
    const triac = findNativeStTriac(component.libraryId);
    const regulator = findNativeStAdjustableRegulator(component.libraryId);
    const fixedRegulator = findNativeStL78(component.libraryId);
    const sourcePart = triac ?? regulator ?? findNativeStLowCurrentRegulator(component.libraryId) ?? fixedRegulator;
    if (isPhysical && sourcePart?.footprint) {
      const part = parts.find(item => item.instanceId === component.instanceId);
      const rotation = part.rotationDeg ?? 0;
      const lands = pcb.pads.filter(pad => pad.instanceId === component.instanceId);
      if (part.footprint !== sourcePart.package || part.technology !== "smd" ||
          (Number.isInteger(rotation) && rotation >= 0 && rotation < 360 && rotation % 90 === 0 &&
          !matchesSourceLands(lands, sourcePart.footprint.pads, rotation))) {
        const tab = fixedRegulator ? "GND" : triac ? "A2" : "OUT";
        const hint = sourcePart.package === "SO-8" ? "Restore all eight numbered lands and their original geometry."
          : `Restore the numbered lands, including ${tab} on the tab.`;
        errors.push(`PCB footprint for ${component.reference} differs from the source-backed ${sourcePart.package} land pattern. ${hint}`);
      }
    }
    if (isPhysical) for (const pin of (project.nets ?? []).flatMap((net) => net.endpoints ?? []).filter((endpoint) => endpoint.startsWith(component.instanceId + ":")).map((endpoint) => endpoint.split(":")[1])) {
      if (!padKeys.has(`${component.instanceId}:${pin}`)) errors.push(`PCB footprint for ${component.reference} is missing electrical pin ${pin}.`);
    }
  }
  const clearance = Number(board.minimumClearanceMm);
  if (!Number.isFinite(clearance) || clearance <= 0) errors.push("Minimum copper clearance must be a positive millimetre value.");
  const padGap=(a,b)=>{
    const dx=Math.abs(a.xMm-b.xMm),dy=Math.abs(a.yMm-b.yMm);
    if(hasRoundCopper(a)&&hasRoundCopper(b))return Math.hypot(dx,dy)-(a.diameterMm+b.diameterMm)/2;
    if(!hasRoundCopper(a)&&!hasRoundCopper(b))return Math.hypot(Math.max(0,dx-(a.widthMm+b.widthMm)/2),Math.max(0,dy-(a.heightMm+b.heightMm)/2));
    const circle=hasRoundCopper(a)?a:b,rect=hasRoundCopper(a)?b:a;
    const nearestX=Math.max(0,dx-rect.widthMm/2),nearestY=Math.max(0,dy-rect.heightMm/2);
    return Math.hypot(nearestX,nearestY)-circle.diameterMm/2;
  };
  for (let i=0;i<pads.length;i++) for (let j=i+1;j<pads.length;j++) {
    const a=pads[i],b=pads[j];
    if (a.netId===b.netId && a.netId!=="NC") continue;
    const spacing=Math.min(...padCopperSections(a).flatMap(first => padCopperSections(b).map(second => padGap(first,second))));
    const required = netPairClearance(pcb, a.netId, b.netId);
    if (spacing + 1e-9 < required) errors.push(`Copper pads ${a.reference}.${a.number} and ${b.reference}.${b.number} violate ${round(required)} mm clearance.`);
  }
  for (const route of routes) {
    if (!knownNets.has(route.netId) || !Array.isArray(route.pointsMm) || route.pointsMm.length < 2 || route.pointsMm.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) || !Number.isFinite(route.widthMm) || route.widthMm <= 0) { errors.push(`Route for ${route.netId ?? "unknown net"} is incomplete.`); continue; }
    const requiredWidth = minimumPcbTraceWidth(pcb, route.netId);
    if (!Number.isFinite(requiredWidth) || route.widthMm + 1e-9 < requiredWidth) errors.push(`Route ${route.netId} violates the board/net-class minimum trace width (${requiredWidth} mm).`);
    if (!supportedCopperLayers.includes(route.layer) || !Array.isArray(board?.copperLayers) || !board.copperLayers.includes(route.layer)) errors.push(`Route ${route.netId} is on an undeclared copper layer.`);
    for (const [x,y] of route.pointsMm) if (![x,y].every(Number.isFinite) || x < 0 || y < 0 || x > board.widthMm || y > board.heightMm) errors.push(`Route ${route.netId} leaves the board outline.`);
    const startEndpoint = pads.find((pad) => pad.netId===route.netId && pointEqual(pad,route.pointsMm[0]));
    const endEndpoint = pads.find((pad) => pad.netId===route.netId && pointEqual(pad,route.pointsMm.at(-1)));
    if (route.layer === "B.Cu" && [startEndpoint,endEndpoint].some((pad) => !pad || pad.technology !== "through-hole")) errors.push(`Route ${route.netId} on B.Cu must terminate on plated through-hole pads.`);
    else if (!startEndpoint || !endEndpoint) errors.push(`Route ${route.netId} must terminate on pads belonging to that net.`);
  }
  const routedNets=new Set(routes.map((route)=>route.netId));
  const nativePhysicalNets=new Set((project.nets??[]).filter((net)=>(net.endpoints??[]).some((endpoint)=>partIds.has(endpoint.split(":")[0]))).map((net)=>net.id));
  const pcbPhysicalNets=new Set(pads.filter((pad)=>pad.netId!=="NC").map((pad)=>pad.netId));
  if(nativePhysicalNets.size!==pcbPhysicalNets.size||[...nativePhysicalNets].some((net)=>!pcbPhysicalNets.has(net))) errors.push("PCB copper netlist does not match the native project netlist.");
  for(const net of project.nets ?? []){
    const physicalPads=pads.filter((pad)=>pad.netId===net.id);
    if(physicalPads.length>=2&&!routedNets.has(net.id)) errors.push(`Net ${net.id} has physical pads but no copper route.`);
    for(const pad of physicalPads){
      const covered=routes.some((route)=>route.netId===net.id&&(route.layer==="F.Cu"||pad.technology==="through-hole")&&route.pointsMm?.some((point)=>pointEqual(pad,point)));
      if(!covered) errors.push(`Pad ${pad.reference}.${pad.number} on ${net.id} is not reached by its copper route.`);
    }
  }
  const declaredHeaderPads=(pcb.headerMap??[]).flatMap((group)=>group.pins.map((pin)=>({...pin,group:group.id})));
  for(const declared of declaredHeaderPads){
    const match=pads.find((pad)=>pad.headerGroup===declared.group&&String(pad.number)===String(declared.number));
    if(!match||Math.hypot(match.xMm-declared.xMm,match.yMm-declared.yMm)>0.001||match.headerFunction!==declared.function)errors.push(`Header map ${declared.group} pin ${declared.number} does not match its physical pad.`);
  }
  for(const pad of pads.filter((item)=>item.headerGroup)){
    if(!declaredHeaderPads.some((declared)=>declared.group===pad.headerGroup&&String(declared.number)===String(pad.number)))errors.push(`Physical header pad ${pad.headerGroup}.${pad.number} is absent from the declared header map.`);
  }
  for(const keepout of pcb.keepouts??[]){
    if(![keepout.xMm,keepout.yMm,keepout.widthMm,keepout.heightMm].every(Number.isFinite)||keepout.widthMm<=0||keepout.heightMm<=0){errors.push(`Keep-out ${keepout.id??"unnamed"} has invalid dimensions.`);continue;}
    for(const pad of pads.flatMap(padCopperSections)){
      const radius=hasRoundCopper(pad)?pad.diameterMm/2:0;
      const left=!hasRoundCopper(pad)?pad.widthMm/2:radius,top=!hasRoundCopper(pad)?pad.heightMm/2:radius;
      if(pad.xMm+left>=keepout.xMm&&pad.xMm-left<=keepout.xMm+keepout.widthMm&&pad.yMm+top>=keepout.yMm&&pad.yMm-top<=keepout.yMm+keepout.heightMm)errors.push(`Pad ${pad.reference}.${pad.number} overlaps keep-out ${keepout.id??"unnamed"}.`);
    }
    for(const route of routes)for(let i=1;i<(route.pointsMm??[]).length;i++)if(segmentHitsRect(route.pointsMm[i-1],route.pointsMm[i],keepout,route.widthMm/2)){errors.push(`Route ${route.netId} intersects keep-out ${keepout.id??"unnamed"}.`);break;}
  }
  for (const issue of copperIssues) {
    if (issue.type === "invalid-geometry" || issue.type === "work-limit") { errors.push(`Copper clearance audit blocked: ${issue.type}.`); continue; }
    const route = routes[issue.routeIndex];
    const target = issue.type === "trace-pad" ? `pad ${pads[issue.padIndex].reference}.${pads[issue.padIndex].number}` : `route ${routes[issue.otherRouteIndex].netId}`;
    errors.push(`Copper route ${route.netId} on ${route.layer} violates ${round(issue.requiredMm)} mm clearance to ${target} (gap ${round(issue.gapMm)} mm).`);
  }
  if (!routes.length) errors.push("At least one routed copper net is required.");
  for (const net of disconnectedPcbNets(pcb)) errors.push(`Net ${net} has disconnected copper groups.`);
  return { status:errors.length ? "failed" : "passed", errors, warnings, checks:["board bounds","supported F.Cu/B.Cu layers","declared net-to-pad mapping","native/PCB netlist equivalence","connected routed endpoints","no unrouted physical nets","all physical pads appear on copper paths","inter-net pad clearance","trace-to-pad clearance including no-connect pads","same-layer trace-to-trace clearance","net-class pair clearances","through-hole drill dimensions","declared header map","declared mechanical keep-outs"] };
}

function gerberFile(pcb, { outline=false, layer="F.Cu" }={}) {
  const apertures = new Map();
  const apertureCode = (key, definition) => { if (!apertures.has(key)) apertures.set(key,{code:10+apertures.size,definition}); return apertures.get(key).code; };
  const padDraws = outline ? [] : pcbCopperPads(pcb).filter((pad) => layer === "F.Cu" || pad.technology === "through-hole").flatMap(padCopperSections).map((pad) => {
    const key=hasRoundCopper(pad) ? `C:${round(pad.diameterMm)}` : `R:${round(pad.widthMm)}x${round(pad.heightMm)}`;
    const definition=hasRoundCopper(pad) ? `C,${round(pad.diameterMm)}` : `R,${round(pad.widthMm)}X${round(pad.heightMm)}`;
    return { pad, code:apertureCode(key,definition) };
  });
  const traceDraws = outline ? [] : pcb.routes.filter((route) => route.layer === layer).map((route) => ({route,code:apertureCode(`C:${round(route.widthMm)}`,`C,${round(route.widthMm)}`)}));
  const outlineCode = outline ? apertureCode("C:0.100","C,0.100") : null;
  const layerDescription=pcb.board.copperLayers.includes("B.Cu")?layer:"single-sided";
  const lines=[`G04 AdigunSimulator ${layerDescription} educational output; verify before manufacture*`,`%FSLAX46Y46*%`,`%MOMM*%`,`%IPPOS*%`];
  for (const {code,definition} of apertures.values()) lines.push(`%ADD${code}${definition}*%`);
  if (outline) {
    const points = boardOutlinePoints(pcb.board);
    lines.push(`D${outlineCode}*`,`X${gerberCoord(points[0][0])}Y${gerberCoord(points[0][1])}D02*`);
    for (const [x,y] of points.slice(1)) lines.push(`X${gerberCoord(x)}Y${gerberCoord(y)}D01*`);
    lines.push(`X${gerberCoord(points[0][0])}Y${gerberCoord(points[0][1])}D01*`);
  } else {
    for (const {route,code} of traceDraws) {
      lines.push(`D${code}*`);
      route.pointsMm.forEach(([x,y],index)=>lines.push(`X${gerberCoord(x)}Y${gerberCoord(y)}D${index===0?"02":"01"}*`));
    }
    for (const {pad,code} of padDraws) lines.push(`D${code}*`,`X${gerberCoord(pad.xMm)}Y${gerberCoord(pad.yMm)}D03*`);
  }
  lines.push("M02*");
  return lines.join("\n")+"\n";
}

function drillFile(pcb) {
  const holes=pcbCopperPads(pcb).filter((pad)=>pad.technology==="through-hole").sort((a,b)=>a.drillMm-b.drillMm||a.reference.localeCompare(b.reference)||String(a.number).localeCompare(String(b.number)));
  const sizes=[...new Set(holes.map((pad)=>pad.drillMm))];
  const lines=["M48","; AdigunSimulator educational Excellon drill output","METRIC,TZ"];
  sizes.forEach((size,index)=>lines.push(`T${String(index+1).padStart(2,"0")}C${round(size)}`));
  lines.push("%");
  holes.forEach((pad)=>lines.push(`T${String(sizes.indexOf(pad.drillMm)+1).padStart(2,"0")}`,`X${gerberCoord(pad.xMm)}Y${gerberCoord(pad.yMm)}`));
  lines.push("M30");
  return lines.join("\n")+"\n";
}

function bomFile(project, pcb) {
  const sourceFields = part => [part.manufacturer, part.manufacturerPartNumber, part.sourceUrl].map(value => {
    const cell = String(value ?? "");
    return /^[\s]*[=+@-]|^[\t\r\n]/.test(cell) ? "'" + cell : cell;
  });
  const hasSource = part => part.manufacturer && part.manufacturerPartNumber && /^https:\/\//i.test(part.sourceUrl ?? "");
  const includeSource = pcb.parts.some(hasSource);
  const rows=[["Designator","Quantity","Value","Footprint","Technology","Status",
    ...(includeSource ? ["Manufacturer","MPN","Source URL"] : [])]];
  for(const part of [...pcb.parts].sort((a,b)=>a.reference.localeCompare(b.reference))){
    const component=project.components.find((item)=>item.instanceId===part.instanceId);
    const status = part.designStatus === "educational-candidate" ? "Educational land pattern; verify fit and fabrication rules" : hasSource(part) ? "Project records manufacturer identity; confirm before ordering" : "Generic footprint; verify selected real part";
    rows.push([part.reference,"1",component.value,part.footprint,part.technology,status,
      ...(includeSource ? sourceFields(part) : [])]);
  }
  return rows.map((row)=>row.map((cell)=>`"${String(cell).replaceAll('"','""')}"`).join(",")).join("\r\n")+"\r\n";
}

export function exportPcbFabrication(project) {
  const drc=validatePcbFabrication(project);
  if(drc.status!=="passed")return {status:"blocked",drc,files:{}};
  const pcb=project.pcbFabrication;
  const files={
    "board-F_Cu.gbr":gerberFile(pcb,{layer:"F.Cu"}),
    "board-Edge_Cuts.gbr":gerberFile(pcb,{outline:true}),
    "board-PTH.drl":drillFile(pcb),
    "BOM.csv":bomFile(project,pcb)
  };
  if(pcb.board.copperLayers.includes("B.Cu"))files["board-B_Cu.gbr"]=gerberFile(pcb,{layer:"B.Cu"});
  return {status:"passed",drc,files};
}

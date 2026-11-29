import { findNativeKingbrightDisplay } from "./native-kingbright-display.mjs";
import { runKingbrightSegmentAnalysis } from "./kingbright-segment-analysis.mjs";
import { findNativeB3f } from "./native-b3f.mjs";
import { runB3fSettledAnalysis } from "./b3f-settled-analysis.mjs";
import { findNativeHvd308x } from "./native-hvd308x.mjs";
import { findNativeCoilcraftXgl } from "./native-xgl4020.mjs";
import { findNativeCataloguePart } from "./native-catalogue-parts.mjs";
import { findNativeEeprom } from "./native-eeprom-parts.mjs";
import { findNativeSamtecHeader } from "./native-samtec-headers.mjs";
import { runStAdjustableRegulatorAnalysis } from "./st-adjustable-regulator-analysis.mjs";
import { findNativeStAdjustableRegulator, findNativeStLowCurrentRegulator } from "./native-st-adjustable-regulator.mjs";
import { hasL7805DcModel, runL7805Analysis } from "./st-l78-analysis.mjs";
import { findNativeStL78 } from "./native-st-l78.mjs";
import { findNativeStTriac } from "./native-st-triac.mjs";
import { findNativeSmbj } from "./native-smbj.mjs";
import { findNativeMosfet } from "./native-mosfet-parts.mjs";
import { runLadderSimulation } from './ladder-simulation.mjs';

import { runSupportedAnalysis, validateProject } from "./core.mjs";
import { findNativeBipolar } from "./bcp-native-parts.mjs";
import { analyticalScopeRecording } from './analytical-scope-recording.mjs';
import { analyticalDcScopeRecording } from './analytical-dc-scope.mjs';
import { analyzeDcVoltmeter } from "./dc-voltmeter-analysis.mjs";
import { analyzeDcAmmeter } from "./dc-ammeter-analysis.mjs";
import { captureTriggeredPulse } from "./oscilloscope-trigger.mjs";
import { measureTwoChannelPhase } from "./phase-measurement.mjs";
import { captureLogicAnalyzer } from "./logic-analyzer-capture.mjs";
import { measureFrequency } from "./frequency-counter.mjs";
import { analyzeRcBode } from "./rc-bode-analysis.mjs";
import { analyzeRlcStep } from "./rlc-transient.mjs";
import { runParameterSweep } from "./parameter-sweep.mjs";
import { runMonteCarloTolerance } from "./monte-carlo-tolerance.mjs";
import { analyzeThermalWarningBoundary } from "./thermal-warning-boundary.mjs";
import { analyzeConvergenceStudy } from "./convergence-study.mjs";
import { diagnoseFloatingNode } from "./floating-node-diagnosis.mjs";
import { diagnoseSupplyShort } from "./short-circuit-diagnosis.mjs";
import { diagnoseMissingGround } from "./missing-ground-diagnosis.mjs";
import { reportUnavailableModel } from "./model-unavailable-diagnosis.mjs";
import { runNetCrossProbe } from "./net-cross-probe.mjs";
import { runPlcStartStopSequence } from "./plc-start-stop-sequence.mjs";
import { runTrafficLightSequence } from "./traffic-light-sequence.mjs";
import { runTankLevelController } from "./tank-level-controller.mjs";
import { runConveyorCounter } from "./conveyor-counter.mjs";
import { runStarDeltaStarter } from "./star-delta-starter.mjs";
import { runForwardReverseInterlock } from "./forward-reverse-interlock.mjs";
import { runEmergencyStopConcept } from "./emergency-stop-concept.mjs";
import { runDoorInterlockConcept } from "./door-interlock-concept.mjs";
import { runTemperatureAlarm } from "./temperature-alarm.mjs";
import { runWaterLeakAlarm } from "./water-leak-alarm.mjs";
import { runFanThermostat } from "./fan-thermostat.mjs";
import { runPwmFanController } from "./pwm-fan-controller.mjs";
import { runAutomaticNightLight } from "./automatic-night-light.mjs";
import { runSmartIrrigation } from "./smart-irrigation.mjs";
import { runGarageDoorConcept } from "./garage-door-concept.mjs";
import { runElevatorCallQueue } from "./elevator-call-queue.mjs";
import { runFireAlarmZone } from "./fire-alarm-zone.mjs";
import { runAccessStrikeLock } from "./access-strike-lock.mjs";
import { runWarehouseBeacon } from "./warehouse-beacon.mjs";
import { runMachineFaultAnnunciator } from "./machine-fault-annunciator.mjs";
import { runBreadboardSchematicSync } from "./breadboard-schematic-sync.mjs";
import { runSchematicPcbSync } from "./schematic-pcb-sync.mjs";
import { runThreeViewLedHistory } from "./three-view-led-history.mjs";
import { runUnsupportedBreadboardPackage } from "./view-projection.mjs";
import { runMissingFootprintWorkflow } from "./pcb-update-resolution.mjs";
import { runPinIncompatibleSubstitution } from "./pin-substitution-preview.mjs";
import { runUnitConversionCalculator } from "./unit-conversion-calculator.mjs";
import { runResistorColorCodeReader } from "./resistor-color-code.mjs";
import { runLedResistorCalculator } from "./led-resistor-calculator.mjs";
import { runVoltageDividerCalculator } from "./voltage-divider-calculator.mjs";
import { runRcTimingCalculator } from "./rc-timing-calculator.mjs";
import { runOpAmpGainCalculator } from "./op-amp-gain-calculator.mjs";
import { runPcbTraceWidthAdvisor } from "./pcb-trace-width-advisor.mjs";
import { runBomExportPlaceholder } from "./bom-report.mjs";
import { runBotComponentExplainer } from "./bot-component-explainer.mjs";
import { runBotFloatingNodeRepair } from "./bot-floating-node-repair.mjs";
import { runBotCircuitProposal } from "./bot-circuit-proposal.mjs";
import { runFourLanguageUiSweep } from "./locale-ui-sweep.mjs";
import { runOfflineRecoveryScenario } from "./offline-recovery-scenario.mjs";
import { runLinearAcSweep } from "./linear-ac-analysis.mjs";
import { getCoilcraftXglAcModel } from "./native-xgl4020.mjs";
import { runDigitalEventSimulation } from "./digital-event-analysis.mjs";
import { runLinearRlcTransient } from "./linear-rlc-transient.mjs";
import { runNonlinearDcOperatingPoint } from "./nonlinear-dc-analysis.mjs";

export function runProjectAnalysis(project) {
  const nativeParts = (project?.components ?? []).filter(component => findNativeCataloguePart(component?.libraryId));
  if (project?.linearAcSweep && nativeParts.some(component => getCoilcraftXglAcModel(component.libraryId))) return runLinearAcSweep(project);
  if (nativeParts.some(component => findNativeB3f(component.libraryId))) return runB3fSettledAnalysis(project);
  if (nativeParts.some(component => findNativeKingbrightDisplay(component.libraryId))) return runKingbrightSegmentAnalysis(project);
  if (nativeParts.some(component => findNativeStAdjustableRegulator(component.libraryId) || findNativeStLowCurrentRegulator(component.libraryId))) return runStAdjustableRegulatorAnalysis(project);
  if (nativeParts.some(component => hasL7805DcModel(component.libraryId))) return runL7805Analysis(project);
  const unmodelled = nativeParts.filter(component => !findNativeEeprom(component.libraryId)?.simulation);
  if (unmodelled.length > 0) {
    const validation = validateProject(project);
    const wiringErrors = validation.errors.map(({ rule, message, fix }) => ({ code: rule, message, fix }));
    const modelErrors = unmodelled.map(component => ({
      code: findNativeCoilcraftXgl(component.libraryId) ? "INDUCTOR_MODEL_UNAVAILABLE" : findNativeStL78(component.libraryId) ? "L78_MODEL_UNAVAILABLE" : findNativeStTriac(component.libraryId) ? "TRIAC_MODEL_UNAVAILABLE" : findNativeHvd308x(component.libraryId) ? "RS485_MODEL_UNAVAILABLE" : findNativeSmbj(component.libraryId) ? "TVS_MODEL_UNAVAILABLE" : findNativeSamtecHeader(component.libraryId) ? "CONNECTOR_MODEL_UNAVAILABLE" : findNativeEeprom(component.libraryId) ? "EEPROM_MODEL_UNAVAILABLE" : findNativeMosfet(component.libraryId) ? "MOSFET_MODEL_UNAVAILABLE" : findNativeBipolar(component.libraryId).package === "SOT89" ? "BCX_MODEL_UNAVAILABLE" : "BCP_MODEL_UNAVAILABLE",
      message: `${component.reference} (${findNativeCataloguePart(component.libraryId).defaultValue}) has no validated device model for this analysis.`,
      fix: getCoilcraftXglAcModel(component.libraryId)
        ? "Select Linear AC sweep, use an AC voltage source, and use the frequency range in the component catalogue."
        : "Use a supported device and circuit topology in a separate simulation project, or qualify a model for this exact order code."
    }));
    return {
      state: "blocked",
      engine: "Component model availability check",
      message: wiringErrors.length ? "Resolve the listed wiring errors before analysis. This circuit also needs a validated device model." : "Analysis needs a validated model for each listed component in this circuit.",
      errors: [...wiringErrors, ...modelErrors],
      warnings: validation.warnings,
      result: null,
      diagnostics: { analysisAttempted: false, actions: [...new Set([...wiringErrors, ...modelErrors].map(error => error.fix).filter(Boolean))] }
    };
  }
  const primary=nativeParts.length ? runSupportedAnalysis(project) : runPrimaryAnalysis(project);
  if (nativeParts.length && (primary.state === "unsupported" ||
      (primary.state === "complete" && primary.result?.kind !== "i2c-eeprom-write-read"))) {
    return { ...primary, state: "blocked", message: "Use one EEPROM with the single-byte I²C transaction fixture, DC supply, ground, bypass capacitor and two pull-ups.", result: null };
  }
  if(primary.state!=='complete')return primary;
  // Workflow reports remain intact; a supported electrical analysis supplies the scope.
  const electrical=['missing-footprint-resolution-report','schematic-pcb-netlist-pad-sync'].includes(primary.result?.kind) ? runSupportedAnalysis(project) : primary;
  const recording=analyticalScopeRecording(project,electrical);
  const dcRecording=analyticalDcScopeRecording(project,electrical);
  return {...primary,...(electrical!==primary&&electrical.state==='complete'?{scopeElectrical:electrical}:{}),...(recording?{scopeRecording:recording}:{}),...(dcRecording?{scopeDcRecording:dcRecording}:{})};
}
function runPrimaryAnalysis(project) {
  if(project.components?.some(c=>c.libraryId?.startsWith('plc.')))return runLadderSimulation(project);
  if (project.shockleyDcOperatingPoint) return runNonlinearDcOperatingPoint(project);
  if (project.linearAcSweep) return runLinearAcSweep(project);
  if (project.linearRlcTransient) return runLinearRlcTransient(project);
  if (project.digitalEventSimulation) return runDigitalEventSimulation(project);
  return project.offlineRecoveryScenario ? runOfflineRecoveryScenario(project) : project.localeUiSweep ? runFourLanguageUiSweep(project) : project.botCircuitProposal ? runBotCircuitProposal(project) : project.botRepairPreview ? runBotFloatingNodeRepair(project) : project.botExplainComponent ? runBotComponentExplainer(project) : project.bomExportPlaceholder ? runBomExportPlaceholder(project) : project.pcbTraceWidthAdvisor ? runPcbTraceWidthAdvisor(project) : project.opAmpGainCalculator ? runOpAmpGainCalculator(project) : project.rcTimingCalculator ? runRcTimingCalculator(project) : project.voltageDividerCalculator ? runVoltageDividerCalculator(project) : project.ledResistorCalculator ? runLedResistorCalculator(project) : project.resistorColorCodeReader ? runResistorColorCodeReader(project) : project.unitConversionCalculator ? runUnitConversionCalculator(project) : project.substitutionPreview ? runPinIncompatibleSubstitution(project) : project.missingFootprintWorkflow ? runMissingFootprintWorkflow(project) : project.unsupportedBreadboardPackage ? runUnsupportedBreadboardPackage(project) : project.threeViewLedHistory ? runThreeViewLedHistory(project) : project.schematicPcbSync ? runSchematicPcbSync(project) : project.breadboardSchematicSync ? runBreadboardSchematicSync(project) : project.machineFaultAnnunciator ? runMachineFaultAnnunciator(project) : project.warehouseBeacon ? runWarehouseBeacon(project) : project.accessStrikeLock ? runAccessStrikeLock(project) : project.fireAlarmZone ? runFireAlarmZone(project) : project.elevatorCallQueue ? runElevatorCallQueue(project) : project.garageDoorConcept ? runGarageDoorConcept(project) : project.smartIrrigation ? runSmartIrrigation(project) : project.automaticNightLight ? runAutomaticNightLight(project) : project.pwmFanController ? runPwmFanController(project) : project.fanThermostat ? runFanThermostat(project) : project.waterLeakAlarm ? runWaterLeakAlarm(project) : project.temperatureAlarm ? runTemperatureAlarm(project) : project.doorInterlock ? runDoorInterlockConcept(project) : project.emergencyStopConcept ? runEmergencyStopConcept(project) : project.forwardReverseMotor ? runForwardReverseInterlock(project) : project.starDeltaStarter ? runStarDeltaStarter(project) : project.conveyorCounter ? runConveyorCounter(project) : project.tankLevelController ? runTankLevelController(project) : project.trafficLight ? runTrafficLightSequence(project) : project.plcMotorSequence ? runPlcStartStopSequence(project) : project.crossProbe ? runNetCrossProbe(project) : project.modelAvailabilityFixture ? reportUnavailableModel(project) : project.missingGroundFixture ? diagnoseMissingGround(project) : project.shortCircuitFixture ? diagnoseSupplyShort(project) : project.floatingNodeDiagnosis ? diagnoseFloatingNode(project) : project.convergenceStudy ? analyzeConvergenceStudy(project) : project.thermalBoundary ? analyzeThermalWarningBoundary(project) : project.monteCarloTolerance ? runMonteCarloTolerance(project) : project.parameterSweep ? runParameterSweep(project) : project.instrument?.type === "dc-voltmeter" ? analyzeDcVoltmeter(project) : project.instrument?.type === "dc-ammeter" ? analyzeDcAmmeter(project) : project.phaseScope ? measureTwoChannelPhase(project) : project.logicCapture ? captureLogicAnalyzer(project) : project.bodeAnalysis ? analyzeRcBode(project) : project.rlcTransient ? analyzeRlcStep(project) : project.frequencyCounter ? measureFrequency(project) : project.oscilloscope ? captureTriggeredPulse(project) : runSupportedAnalysis(project);
}

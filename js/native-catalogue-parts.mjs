import { findNativeKingbrightDisplay } from "./native-kingbright-display.mjs";
import { findNativeB3f } from "./native-b3f.mjs";
import { findNativeHvd308x } from "./native-hvd308x.mjs";
import { findNativeBipolar } from "./bcp-native-parts.mjs";
import { findNativeMosfet } from "./native-mosfet-parts.mjs";
import { findNativeEeprom } from "./native-eeprom-parts.mjs";
import { findNativeSamtecHeader } from "./native-samtec-headers.mjs";
import { findNativeStAdjustableRegulator, findNativeStLowCurrentRegulator } from "./native-st-adjustable-regulator.mjs";
import { findNativeStL78 } from "./native-st-l78.mjs";
import { findNativeStTriac } from "./native-st-triac.mjs";
import { findNativeSmbj } from "./native-smbj.mjs";
import { findNativeCoilcraftXgl } from "./native-xgl4020.mjs";

export const findNativeCataloguePart = id => findNativeBipolar(id) ?? findNativeMosfet(id) ?? findNativeEeprom(id) ?? findNativeSamtecHeader(id) ?? findNativeSmbj(id) ?? findNativeHvd308x(id) ?? findNativeB3f(id) ?? findNativeKingbrightDisplay(id) ?? findNativeStTriac(id) ?? findNativeStAdjustableRegulator(id) ?? findNativeStLowCurrentRegulator(id) ?? findNativeStL78(id) ?? findNativeCoilcraftXgl(id);

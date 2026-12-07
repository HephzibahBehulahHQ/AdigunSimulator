import {createVoltageDividerProject,runSupportedAnalysis} from './core.mjs';
import {dividerConservation} from './divider-conservation.mjs';
export const DEFAULT_LANDING_DIVIDER=Object.freeze({supplyV:'9',upperKOhm:'1',lowerKOhm:'2'});
export function calculateLandingDivider(inputs){
 if(!inputs||Object.values(inputs).some(x=>typeof x!=='string'||!x.trim()))return null;
 const supplyV=Number(inputs.supplyV),upperKOhm=Number(inputs.upperKOhm),lowerKOhm=Number(inputs.lowerKOhm);
 if(![supplyV,upperKOhm,lowerKOhm].every(Number.isFinite)||supplyV<0||supplyV>24||upperKOhm<.1||upperKOhm>100||lowerKOhm<.1||lowerKOhm>100)return null;
 const project=createVoltageDividerProject({sourceValue:`${supplyV} V`,upperResistanceValue:`${upperKOhm} kΩ`,lowerResistanceValue:`${lowerKOhm} kΩ`});
 const analysis=runSupportedAnalysis(project),evidence=dividerConservation(project,analysis);
 return evidence?{input:{supplyV,upperResistanceOhm:upperKOhm*1000,lowerResistanceOhm:lowerKOhm*1000},engine:analysis.engine,result:analysis.result,evidence}:null;
}

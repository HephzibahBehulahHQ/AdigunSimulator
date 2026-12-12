const key='adigun-simulator.interface.v1';
export const locales=['en','de','yo','pcm'];
export function readInterfacePreferences(storage){
 try{const source=storage??globalThis.localStorage;const value=JSON.parse(source.getItem(key)||'{}');return {locale:locales.includes(value?.locale)?value.locale:'en',theme:value?.theme==='light'?'light':'dark'};}catch{return {locale:'en',theme:'dark'};}
}
export function saveInterfacePreference(name,value,storage){
 if(name==='locale'?!locales.includes(value):name==='theme'?!['dark','light'].includes(value):true)return false;
 try{const source=storage??globalThis.localStorage;source.setItem(key,JSON.stringify({...readInterfacePreferences(source),[name]:value}));return true;}catch{return false;}
}

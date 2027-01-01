// The clock is TDB, in seconds from 29 Dec 2026 00:00 TDB. UTC is for display and input only:
// TDB - UTC = 69.184 s, from Horizons (public/ephemeris/manifest.json). Periodic terms under
// 0.002 s are neglected, and no new leap second is assumed.
export const DAY=86400,TDB_UTC=69.184;
const EPOCH=Date.UTC(2026,11,29); // The calendar label of the epoch, in ms.
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export const toUTC=seconds=>EPOCH+Math.round((seconds-TDB_UTC)*1000); // Unix ms, as Date uses.
export const fromUTC=ms=>(ms-EPOCH)/1000+TDB_UTC;

// The TDB calendar day that holds a time. The end of coverage belongs to the last day.
export const dayOf=(seconds,duration)=>Math.min(Math.floor(seconds/DAY),duration/DAY-1);
export const dateOf=day=>new Date(EPOCH+day*DAY*1000).toISOString().slice(0,10);
export function dayFrom(date){ // NaN if it is no date, such as 30 February.
 const day=(Date.parse(date+'T00:00:00Z')-EPOCH)/1000/DAY;
 return isNaN(day)||dateOf(day)!==date?NaN:day;
}
export const longDate=ms=>{const d=new Date(ms);return d.getUTCDate()+' '+months[d.getUTCMonth()]+' '+d.getUTCFullYear()};
export const longDay=day=>longDate(EPOCH+day*DAY*1000);
export const clockText=s=>[s/3600,s/60%60,s%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':');
// Whole seconds that have passed, never rounded up.
export const textUTC=seconds=>{const ms=toUTC(seconds);return longDate(ms)+' '+new Date(ms).toISOString().slice(11,19)};

// Complements AbortController for adapters that cannot cancel underlying work.
export function createLatestRequestGate() {
  let generation=0;
  return {
    invalidate:()=>{generation++;},
    begin:()=>{const current=++generation;return ()=>current===generation;},
    snapshot:()=>{const current=generation;return ()=>current===generation;},
  };
}

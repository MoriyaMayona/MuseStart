// Existing D32 firmware order: reverse each group of eight once, in the page.
(()=>{function parse(line){const m=line.trim().match(/^D32,([01]{32})$/);if(!m)return null;return {type:'matrix',bits:Array.from({length:4},(_,r)=>m[1].slice(r*8,r*8+8).split('').reverse().join('')).join('')}}window.MatrixTestInput={parse};if(typeof module!=='undefined')module.exports={parse}})();

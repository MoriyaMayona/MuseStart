// Full-controller pots share the exact public settings used by voice and melody keys.
(()=>{const valid=(msg)=>msg?.type==='setting'&&(
 msg.key==='tonic'&&Number.isInteger(msg.value)&&msg.value>=0&&msg.value<=11||
 msg.key==='meter'&&['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8'].includes(msg.value)||
 msg.key==='scale'&&Object.hasOwn(window.ChordRules.modes,msg.value)
);window.FullHardwareInput={valid};})();

// Regression entry: melody feedback plus the current independent drum-track contract.
const {spawnSync}=require('node:child_process');for(const file of ['test-melody-feedback.cjs','test-drum-tracks-v2.cjs']){const r=spawnSync(process.execPath,[require('node:path').join(__dirname,file)],{stdio:'inherit'});if(r.status!==0)process.exit(r.status||1)}

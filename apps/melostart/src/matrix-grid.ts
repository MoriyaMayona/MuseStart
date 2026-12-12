export function matrixColumns(meter:string){const [n,d]=meter.split('/').map(Number);return Math.min(8,d===8?n:n*2);}
export function matrixStep(meter:string){const [n,d]=meter.split('/').map(Number);return n*4/d/matrixColumns(meter);}

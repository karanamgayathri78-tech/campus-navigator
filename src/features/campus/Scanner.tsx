import { useEffect, useRef, useState } from 'react';
import { Camera, X, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
export function Scanner({onScan,onClose}:{onScan:(v:string)=>void;onClose:()=>void}) {
const [error,setError]=useState('');const scanner=useRef<import('html5-qrcode').Html5Qrcode|null>(null);const input=useRef<HTMLInputElement>(null);
useEffect(()=>{let disposed=false;let current:import('html5-qrcode').Html5Qrcode|null=null;
void import('html5-qrcode').then(async ({Html5Qrcode})=>{if(disposed)return;current=new Html5Qrcode('camera-reader');scanner.current=current;try {await current.start({facingMode:'environment'},{fps:10,qrbox:220},value=>{if(!disposed)onScan(value);},()=>{});if(disposed&&current.isScanning)await current.stop();}catch{if(!disposed)setError('Camera unavailable. Allow camera access, upload a QR photo, or select your starting building manually.');}});
return ()=>{disposed=true;if(current?.isScanning)void current.stop().catch(()=>{});};},[]);
return <div className="modal-backdrop"><section className="scanner-modal" role="dialog" aria-modal="true" aria-label="Scan entrance QR"><div className="flex items-center justify-between"><h2><Camera/> Scan entrance QR</h2><Button variant="ghost" size="icon" aria-label="Close scanner" onClick={onClose}><X/></Button></div><div id="camera-reader"/>{error&&<p role="alert" className="notice">{error}</p>}<input ref={input} type="file" accept="image/*" className="hidden" onChange={async e=>{const file=e.target.files?.[0];if(!file||!scanner.current)return;try{if(scanner.current.isScanning)await scanner.current.stop();onScan(await scanner.current.scanFile(file,true));}catch{setError('No entrance QR code found in this photo. Please try another.');}}}/><Button variant="outline" onClick={()=>input.current?.click()}><Upload/> Upload QR photo</Button></section></div>;
}

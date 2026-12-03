import { Link } from '@tanstack/react-router';
import { Compass, Navigation, ShieldCheck, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
export function Shell({children}:{children:ReactNode}) {
return <div className="app-shell"><header className="site-header"><Link to="/" className="brand"><span className="brand-symbol"><Compass size={26}/></span><span>VIGNAN<span className="brand-sub">CAMPUS NAVIGATOR</span></span></Link><nav><Button asChild variant="ghost"><Link to="/"><Navigation/> Explore campus</Link></Button><Button asChild variant="outline"><Link to="/admin"><ShieldCheck/> Staff access</Link></Button></nav></header>{children}<footer className="site-footer"><span><MapPin size={14}/> Vignan University · Vadlamudi, Andhra Pradesh</span><span>Every journey starts here.</span></footer></div>;
}

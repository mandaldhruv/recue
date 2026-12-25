import Link from "next/link";
import { BookOpen, Layers3, LogOut } from "lucide-react";
import { signOut } from "@/app/sign-in/actions";
import { ExportButton } from "./export-button";
export function Brand() {
  return <Link href="/" className="brand" aria-label="Recue home"><span className="brand-mark"><Layers3 size={23} strokeWidth={2.2}/></span><span>recue<span className="brand-dot">.</span></span></Link>;
}
export function Shell({ children, local = false, libraryHome = false }: { children: React.ReactNode; local?: boolean; libraryHome?: boolean }) {
  const content = <><header className="topbar"><div className="topbar-inner"><Brand/><nav aria-label="Main navigation"><Link className="nav-library" href="/"><BookOpen size={17}/> Library</Link></nav><div className="top-actions"><ExportButton/>{local ? <span className="preview-badge"><i/> Local preview</span> : <form action={signOut}><button className="icon-button" title="Sign out" aria-label="Sign out"><LogOut size={19}/></button></form>}</div></div></header>{children}<footer className="footer"><span>Recue</span><span>Personal study space</span></footer></>;
  return libraryHome ? <div className="library-shell">{content}</div> : content;
}

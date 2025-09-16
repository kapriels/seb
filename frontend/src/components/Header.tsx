'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function Header() {
  const pathname = usePathname();

  return (
    <header className="bg-white border-b border-slate-100 text-slate-800 px-4 lg:px-6 py-2 shadow-sm">
      <div className="flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center min-w-0 flex-shrink">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-light tracking-tight text-slate-900">tangram</h1>
          </div>
        </div>
        
        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
          <Link href="/">
            <Button 
              variant="ghost" 
              size="sm"
              className={`whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full transition-all duration-200 ${pathname === '/' 
                ? "text-slate-900 bg-slate-100 hover:bg-slate-200 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="hidden sm:inline">Examples</span>
              <span className="sm:hidden">Ex</span>
            </Button>
          </Link>
          <Link href="/corrugated">
            <Button 
              variant="ghost" 
              size="sm"
              className={`whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full transition-all duration-200 ${pathname === '/corrugated' 
                ? "text-slate-900 bg-slate-100 hover:bg-slate-200 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="hidden sm:inline">Corrugated System</span>
              <span className="sm:hidden">Corrugated</span>
            </Button>
          </Link>
          <Link href="/clt">
            <Button 
              variant="ghost" 
              size="sm"
              className={`whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full transition-all duration-200 ${pathname === '/clt' 
                ? "text-slate-900 bg-slate-100 hover:bg-slate-200 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              CLT
            </Button>
          </Link>
          <Link href="/structural">
            <Button 
              variant="ghost" 
              size="sm"
              className={`whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full transition-all duration-200 ${pathname === '/structural' 
                ? "text-slate-900 bg-slate-100 hover:bg-slate-200 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="hidden sm:inline">Structural</span>
              <span className="sm:hidden">Struct</span>
            </Button>
          </Link>
          <Link href="/beam">
            <Button 
              variant="ghost" 
              size="sm"
              className={`whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full transition-all duration-200 ${pathname === '/beam' 
                ? "text-slate-900 bg-slate-100 hover:bg-slate-200 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              Beam
            </Button>
          </Link>
          <Link href="/seb">
            <Button 
              variant="ghost" 
              size="sm"
              className={`whitespace-nowrap text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-full transition-all duration-200 ${pathname === '/seb' 
                ? "text-slate-900 bg-slate-100 hover:bg-slate-200 shadow-sm" 
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <span className="hidden sm:inline">Composite Slab</span>
              <span className="sm:hidden">Slab</span>
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
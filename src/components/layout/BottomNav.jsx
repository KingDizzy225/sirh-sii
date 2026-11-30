import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Calendar, Search, Network, Menu } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';

export function BottomNav({ onMenuClick }) {
    const location = useLocation();
    const { user } = useAuth();

    const isEmployee = !['ADMIN', 'Administrator', 'HR'].includes(user?.role);

    const items = [
        { label: 'Accueil', path: isEmployee ? '/my-space' : '/', icon: Home },
        { label: 'Organigramme', path: '/org-chart', icon: Network },
        { label: 'Congés', path: '/leaves', icon: Calendar }
    ];

    const isActive = (path) => location.pathname === path;

    return (
        <nav
            className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-2px_12px_-3px_rgba(0,0,0,0.08)]"
            aria-label="Navigation principale mobile"
        >
            <div className="flex items-stretch justify-around">
                {items.map((item) => {
                    const active = isActive(item.path);
                    return (
                        <Link
                            key={item.label}
                            to={item.path}
                            className={cn(
                                'relative flex flex-col items-center justify-center gap-1 flex-1 py-2.5 min-h-[56px] transition-colors',
                                active ? 'text-[#002B7F]' : 'text-slate-400 hover:text-slate-700'
                            )}
                        >
                            {active && <span className="absolute top-0 left-3 right-3 h-0.5 bg-[#002B7F] rounded-b-full" />}
                            <item.icon size={19} strokeWidth={active ? 2.5 : 2} />
                            <span className="text-[10px] font-bold leading-none">{item.label}</span>
                        </Link>
                    );
                })}

                <button
                    type="button"
                    onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
                    className="flex flex-col items-center justify-center gap-1 flex-1 py-2.5 min-h-[56px] text-slate-400 hover:text-[#002B7F] transition-colors"
                    aria-label="Recherche universelle"
                >
                    <Search size={19} />
                    <span className="text-[10px] font-bold leading-none">Chercher</span>
                </button>

                <button
                    type="button"
                    onClick={onMenuClick}
                    className="flex flex-col items-center justify-center gap-1 flex-1 py-2.5 min-h-[56px] text-slate-400 hover:text-[#002B7F] transition-colors"
                    aria-label="Ouvrir le menu complet"
                >
                    <Menu size={19} />
                    <span className="text-[10px] font-bold leading-none">Menu</span>
                </button>
            </div>
        </nav>
    );
}

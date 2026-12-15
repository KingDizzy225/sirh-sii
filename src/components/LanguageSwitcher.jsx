import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';

export function LanguageSwitcher() {
    const { i18n } = useTranslation();

    const toggleLanguage = () => {
        const nextLang = i18n.language === 'fr' ? 'en' : 'fr';
        i18n.changeLanguage(nextLang);
    };

    return (
        <button
            onClick={toggleLanguage}
            className="flex items-center justify-between w-full px-2.5 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/15 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
            <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-white/80" />
                <span>Langue: {i18n.language === 'fr' ? 'FR' : 'EN'}</span>
            </div>
        </button>
    );
}

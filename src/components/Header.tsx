import React from 'react';
import {
  Tag,
  Bus,
  MapPin,
  Users,
  Building2,
  Sparkles,
  Sun,
  Moon,
  GraduationCap,
  MessageCircleQuestion,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { PricesSummaryStats } from './PricesPage';

export type ActiveTab =
  | 'prices'
  | 'transport'
  | 'ai-transport-finder'
  | 'branches'
  | 'instructors'
  | 'branch-info'
  | 'training'
  | 'faq';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  pricesStats: PricesSummaryStats;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  pricesStats,
}) => {

  return (
    <header className="lg:hidden sticky top-0 z-40 bg-white dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-slate-800 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 sm:gap-6 h-16">
          {/* Zone 1: Official Logo in brand container on mobile/tablet */}
          <div className="flex items-center gap-3 shrink-0 lg:hidden">
            <a
              href="#prices"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('prices');
              }}
              className="flex items-center bg-[#064E3B] px-3 py-1.5 rounded-xl border border-emerald-400/20 shadow-2xs hover:opacity-95 transition-opacity"
              title="Eco Drive Driving institute"
            >
              <img
                src="/assets/eco-drive-logo-white.png"
                alt="Eco Drive Driving institute"
                className="h-7 w-auto object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://www.ecodrivedubai.com/wp-content/uploads/2026/01/eco-drive-logo_White-01-768x313.png';
                }}
              />
            </a>
          </div>

          {/* Zone 2: Navigation links on tablet / medium screens */}
          <nav className="hidden sm:flex lg:hidden items-center gap-1 text-sm font-medium overflow-x-auto">
            <button
              onClick={() => setActiveTab('prices')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                activeTab === 'prices'
                  ? 'bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Prices</span>
            </button>

            <button
              onClick={() => setActiveTab('transport')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                activeTab === 'transport'
                  ? 'bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bus className="w-3.5 h-3.5" />
              <span>Transportation</span>
            </button>

            <button
              onClick={() => setActiveTab('ai-transport-finder')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                activeTab === 'ai-transport-finder'
                  ? 'bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Bus Finder</span>
            </button>

            <button
              onClick={() => setActiveTab('branches')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                activeTab === 'branches'
                  ? 'bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Branches</span>
            </button>

            <button
              onClick={() => setActiveTab('branch-info')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                activeTab === 'branch-info'
                  ? 'bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Branch Info</span>
            </button>

            <button
              onClick={() => setActiveTab('instructors')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 text-xs font-semibold ${
                activeTab === 'instructors'
                  ? 'bg-[#F0FDF4] dark:bg-emerald-950/70 text-[#006B45] dark:text-emerald-300 border border-[#D1FAE5] dark:border-emerald-800/70'
                  : 'text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Instructors</span>
            </button>
            <button onClick={() => setActiveTab('training')} aria-current={activeTab === 'training' ? 'page' : undefined} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 text-xs font-semibold ${activeTab === 'training' ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-300'}`}>
              <GraduationCap className="w-3.5 h-3.5" /> Training
            </button>
            <button onClick={() => setActiveTab('faq')} aria-current={activeTab === 'faq' ? 'page' : undefined} className={'flex items-center gap-1.5 px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 text-xs font-semibold '+(activeTab === 'faq' ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-300')}><MessageCircleQuestion className="w-3.5 h-3.5" /> FAQs</button>
          </nav>


        </div>

        {/* Mobile Navigation Bar */}
        <div className="sm:hidden flex items-center justify-between overflow-x-auto gap-1 py-2 border-t border-[#E2E8F0] dark:border-slate-800 text-xs font-medium text-[#64748B] dark:text-slate-400">
          <button
            onClick={() => setActiveTab('prices')}
            className={`flex flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${
              activeTab === 'prices'
                ? 'text-[#006B45] dark:text-emerald-300 font-bold bg-[#F0FDF4] dark:bg-emerald-950/70'
                : ''
            }`}
          >
            <Tag className="w-4 h-4" />
            <span className="text-[10px]">Prices</span>
          </button>
          <button
            onClick={() => setActiveTab('transport')}
            className={`flex flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${
              activeTab === 'transport'
                ? 'text-[#006B45] dark:text-emerald-300 font-bold bg-[#F0FDF4] dark:bg-emerald-950/70'
                : ''
            }`}
          >
            <Bus className="w-4 h-4" />
            <span className="text-[10px]">Bus</span>
          </button>
          <button
            onClick={() => setActiveTab('ai-transport-finder')}
            className={`flex flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${
              activeTab === 'ai-transport-finder'
                ? 'text-[#006B45] dark:text-emerald-300 font-bold bg-[#F0FDF4] dark:bg-emerald-950/70'
                : ''
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px]">AI Finder</span>
          </button>
          <button
            onClick={() => setActiveTab('branches')}
            className={`flex flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${
              activeTab === 'branches'
                ? 'text-[#006B45] dark:text-emerald-300 font-bold bg-[#F0FDF4] dark:bg-emerald-950/70'
                : ''
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span className="text-[10px]">Branches</span>
          </button>
          <button
            onClick={() => setActiveTab('branch-info')}
            className={`flex flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${
              activeTab === 'branch-info'
                ? 'text-[#006B45] dark:text-emerald-300 font-bold bg-[#F0FDF4] dark:bg-emerald-950/70'
                : ''
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span className="text-[10px]">Info</span>
          </button>
          <button
            onClick={() => setActiveTab('instructors')}
            className={`flex flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${
              activeTab === 'instructors'
                ? 'text-[#006B45] dark:text-emerald-300 font-bold bg-[#F0FDF4] dark:bg-emerald-950/70'
                : ''
            }`}
          >
            <Users className="w-4 h-4" />
            <span className="text-[10px]">Instructors</span>
          </button>
          <button onClick={() => setActiveTab('training')} aria-current={activeTab === 'training' ? 'page' : undefined} className={`flex shrink-0 flex-col items-center gap-1 py-1 px-1.5 rounded-lg ${activeTab === 'training' ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 font-bold' : ''}`}>
            <GraduationCap className="w-4 h-4" />
            <span className="text-[10px]">Training</span>
          </button>
          <button onClick={() => setActiveTab('faq')} aria-current={activeTab === 'faq' ? 'page' : undefined} className={'flex shrink-0 flex-col items-center gap-1 py-1 px-1.5 rounded-lg '+(activeTab === 'faq' ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 font-bold' : '')}><MessageCircleQuestion className="w-4 h-4"/><span className="text-[10px]">FAQs</span></button>
        </div>
      </div>
    </header>
  );
};

export const ThemeToggle: React.FC = () => {
  const { isDark, toggleTheme } = useTheme();
  return (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-pressed={isDark}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[#0F172A] dark:text-slate-100 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#006B45]"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="inline">Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#064E3B] shrink-0" />
                  <span className="hidden md:inline">Dark Mode</span>
                </>
              )}
            </button>

          </div>
  );
};

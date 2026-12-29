import {
  Bookmark,
  BookOpen,
  Calendar,
  Coffee,
  Droplets,
  HeartPulse,
  MapPin,
  Moon,
  Settings2,
  Sparkles,
  Sun,
  UserCircle2,
} from 'lucide-react';
import {
  CURSOR_STYLE_OPTIONS,
  CursorStyle,
  PlannerView,
  UserProfile,
} from '../types/planner';
import { APP_THEMES, useAppearance } from '../lib/appearance';
import { ART_ASSETS, BLUE_ART_ASSETS, CAT_ART_ASSETS, GREEN_ART_ASSETS } from '../types/planner';
import { formatMediumDate } from '../lib/dates';
import { getAgeFromDob } from '../lib/profileHelpers';
import { AmbientSoundPlayer } from './AmbientSoundPlayer';

interface FloatingInfoSidebarProps {
  profile: UserProfile;
  userDisplayName: string;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  isSignedIn: boolean;
  isDemoMode?: boolean;
  isOnline: boolean;
  loadingCloud: boolean;
  authBusy: boolean;
  accentColor: string;
  softColor: string;
  activeView: PlannerView;
  pagesWritten: number;
  memoriesCount: number;
  tasksDone: number;
  tasksTotal: number;
  onOpenAccount: (tab: 'signin' | 'register') => void;
  onSelectView: (view: PlannerView) => void;
  onUpdatePrefs: (patch: Partial<Pick<UserProfile, 'coverTheme' | 'cursorStyle'>>) => void;
}

export function FloatingInfoSidebar({
  profile,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  isSignedIn,
  isDemoMode = false,
  isOnline,
  loadingCloud,
  authBusy,
  accentColor,
  softColor,
  activeView,
  pagesWritten,
  memoriesCount,
  tasksDone,
  tasksTotal,
  onOpenAccount,
  onSelectView,
  onUpdatePrefs,
}: FloatingInfoSidebarProps) {
  const { themeId, isDark, isCat, mascot, setTheme, setMode } = useAppearance();
  const dobLabel = profile.dob && /^\d{4}-\d{2}-\d{2}$/.test(profile.dob)
    ? formatMediumDate(profile.dob)
    : '';
  const age = profile.dob ? getAgeFromDob(profile.dob) : null;
  const hasBloodType = Boolean(profile.bloodType && profile.bloodType !== 'unknown');
  const hasPersonalDetails = Boolean(
    dobLabel || hasBloodType || profile.location || profile.favoriteDrink || profile.emergencyName
  );

  const syncText = !isOnline
    ? 'Offline · saved locally'
    : isSignedIn
    ? loadingCloud
      ? 'Syncing pages...'
      : 'Cloud sync active'
    : isDemoMode
    ? 'Demo Mode · local preview'
    : 'Local preview';

  return (
    <section
      aria-label="Info and book settings"
      className="w-full overflow-x-hidden"
    >
      {/* Top woven cloth accent header strip */}
      <div
        className="h-2 w-full"
        style={{
          background: `linear-gradient(90deg, ${accentColor}, ${softColor}, ${accentColor})`,
        }}
      />

      <div className="p-4 sm:p-5 space-y-4">
        <div className="pb-3 border-b border-[#EFE7EE]">
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wide text-[#84748A]">
              Info &amp; Settings
            </p>
            <h2 className="font-display text-lg font-medium text-[#2D2430] dark:text-[#F3E9DF] leading-tight truncate mt-0.5 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full overflow-hidden bunny-medallion-frame flex items-center justify-center p-0.5 shrink-0">
                <img
                  src={mascot.logoSrc}
                  alt={mascot.logoAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </span>
              <span className="truncate">{mascot.getDisplayTitle(profile.plannerTitle)}</span>
            </h2>
          </div>

        </div>

        {/* Account & Sync Block */}
        <div className="rounded-2xl p-3.5 border border-[#EFE6EC] bg-[#FAF5F7]/90 space-y-2.5">
          <div className="flex items-center gap-2.5">
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={userDisplayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-white shadow-xs shrink-0"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-full text-white text-sm font-semibold flex items-center justify-center shadow-xs shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                {(userDisplayName || 'M').slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#2D2430] truncate">
                {userDisplayName || 'Friend'}
              </p>
              <p className="text-[11px] text-[#5E564E] truncate">
                {userEmail || syncText}
              </p>
            </div>
          </div>

          {profile.motto && (
            <p className="font-display italic text-xs text-[#5A4B60] border-t border-[#ECE2EA] pt-2 leading-relaxed">
              &ldquo;{profile.motto}&rdquo;
            </p>
          )}

          {isSignedIn ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => onOpenAccount('signin')}
              className="w-full h-9 rounded-xl border border-[#DFD2DC] bg-white text-xs font-medium text-[#2D2430] hover:bg-[#F6EEF3] hover:border-[#CFB8C8] active:scale-[0.98] transition-all inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <UserCircle2 className="w-3.5 h-3.5" style={{ color: accentColor }} />
              Manage account
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOpenAccount('signin')}
                className="h-9 rounded-xl border border-[#DFD2DC] bg-white text-xs font-medium text-[#2D2430] hover:bg-[#F6EEF3] hover:border-[#CFB8C8] active:scale-[0.98] transition-all disabled:opacity-60"
              >
                Sign in
              </button>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => onOpenAccount('register')}
                className="h-9 rounded-xl text-xs font-medium text-white transition-all hover:opacity-92 hover:-translate-y-[0.5px] active:translate-y-0 active:scale-[0.98] disabled:opacity-60"
                style={{ backgroundColor: accentColor }}
              >
                Register
              </button>
            </div>
          )}
        </div>

        {/* Compact Live Book Stats */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] py-2 px-1">
            <p className="font-mono-num text-sm font-semibold text-[#2D2430]">{pagesWritten}</p>
            <p className="text-[10px] text-[#7A6B7F]">Pages</p>
          </div>
          <div className="rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] py-2 px-1">
            <p className="font-mono-num text-sm font-semibold text-[#2D2430]">
              {tasksDone}/{tasksTotal}
            </p>
            <p className="text-[10px] text-[#7A6B7F]">Tasks</p>
          </div>
          <div className="rounded-xl bg-[#FAF5F7] border border-[#EFE6EC] py-2 px-1">
            <p className="font-mono-num text-sm font-semibold text-[#2D2430]">{memoriesCount}</p>
            <p className="text-[10px] text-[#7A6B7F]">Memories</p>
          </div>
        </div>

        {/* Personal Card Peek */}
        <div className="space-y-2 pt-3 border-t border-[#EFE7EE]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#7A6B7F]">
              Personal info
            </span>
            <button
              type="button"
              onClick={() => onSelectView('settings')}
              className="text-[11px] font-medium underline underline-offset-2 text-[#5A4B60] hover:text-[#2D2430]"
            >
              Edit
            </button>
          </div>

          {hasPersonalDetails ? (
            <ul className="space-y-1.5 text-xs text-[#4A3E4E]">
              {dobLabel && (
                <li className="flex items-center gap-2 min-w-0">
                  <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate font-mono-num text-[11px]">
                    {dobLabel}
                    {age !== null ? ` (${age}y)` : ''}
                  </span>
                </li>
              )}
              {hasBloodType && (
                <li className="flex items-center gap-2">
                  <Droplets className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="font-mono-num text-[11px]">Blood type: {profile.bloodType}</span>
                </li>
              )}
              {profile.location && (
                <li className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate text-[11px]">{profile.location}</span>
                </li>
              )}
              {profile.favoriteDrink && (
                <li className="flex items-center gap-2 min-w-0">
                  <Coffee className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate text-[11px]">{profile.favoriteDrink}</span>
                </li>
              )}
              {profile.emergencyName && (
                <li className="flex items-center gap-2 min-w-0">
                  <HeartPulse className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate text-[11px]">
                    ICE: {profile.emergencyName}
                    {profile.emergencyPhone ? ` · ${profile.emergencyPhone}` : ''}
                  </span>
                </li>
              )}
            </ul>
          ) : (
            <p className="text-[11px] text-[#7A6B7F] leading-relaxed">
              Add your birthday, blood type, city, or favorite drink in Book settings.
            </p>
          )}
        </div>

        {/* Theme & Dark Mode Selector */}
        <div className="space-y-2.5 pt-3 border-t border-[#EFE7EE] dark:border-[#3F3534]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[#7A6B7F] dark:text-[#C5B4A5]">
              Theme &amp; mode
            </span>
            <div className="bunny-segment inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setMode('light')}
                aria-pressed={!isDark}
                className="inline-flex items-center gap-1 px-2 h-6 rounded-md text-[10px] font-medium transition-colors"
                style={
                  !isDark
                    ? { backgroundColor: '#FFFFFF', color: '#3D2E25', boxShadow: '0 1px 2px rgba(45,36,48,0.1)' }
                    : { color: '#BAA99B' }
                }
              >
                <Sun className="w-2.5 h-2.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setMode('dark')}
                aria-pressed={isDark}
                className="inline-flex items-center gap-1 px-2 h-6 rounded-md text-[10px] font-medium transition-colors"
                style={
                  isDark
                    ? { backgroundColor: '#2E2627', color: '#F3E9DF', boxShadow: '0 1px 2px rgba(0,0,0,0.35)' }
                    : { color: '#5E564E' }
                }
              >
                <Moon className="w-2.5 h-2.5" />
                Dark
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            {APP_THEMES.map((t) => {
              const active = themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-active={active}
                  onClick={() => {
                    setTheme(t.id);
                    onUpdatePrefs({ coverTheme: t.coverThemeFallback });
                  }}
                  aria-pressed={active}
                  className="bunny-chip flex items-center gap-1.5 px-2.5 h-7 text-[10.5px] font-medium text-left min-w-0"
                  style={
                    active
                      ? {
                          backgroundColor: isDark ? t.darkSoft : t.soft,
                          borderColor: isDark ? t.darkAccent : t.accent,
                          color: isDark ? '#F3E9DF' : '#3D2E25',
                        }
                      : {
                          backgroundColor: isDark ? '#221D1E' : '#FFFFFF',
                          borderColor: isDark ? '#463A39' : '#E5D8CE',
                          color: isDark ? '#C5B4A5' : '#6A5A4E',
                        }
                  }
                >
                  {t.id === 'cat' ? (
                    <span className="w-4 h-4 rounded-full bg-white border border-[#242424] overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={CAT_ART_ASSETS.blackSit}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </span>
                  ) : t.id === 'bunny' ? (
                    <span className="w-4 h-4 rounded-full bg-[#FBF5EA] border border-[#B7BFA4] overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={ART_ASSETS.stickerMedallion}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </span>
                  ) : t.id === 'blue' ? (
                    <span className="w-4 h-4 rounded-full bg-[#DCE8FA] border border-[#5E82B5] overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={BLUE_ART_ASSETS.pupSitSmile}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </span>
                  ) : t.id === 'green' ? (
                    <span className="w-4 h-4 rounded-full bg-[#FCF9F2] border border-[#4E6B33] overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={GREEN_ART_ASSETS.bunnyStandNotes}
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain mix-blend-multiply"
                      />
                    </span>
                  ) : (
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border"
                      style={{
                        backgroundColor: isDark ? t.darkAccent : t.accent,
                        borderColor: t.swatchBorder,
                      }}
                    />
                  )}
                  <span className="truncate">{t.label}</span>
                  {active && (t.id === 'cat' || t.id === 'blue' || t.id === 'green') && (
                    <span className="ml-auto text-[9px] leading-none">
                      {t.id === 'cat' ? '✦' : t.id === 'blue' ? '★' : '✿'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cursor Style Switch */}
        <div className="space-y-2 pt-3 border-t border-[#EFE7EE]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" style={{ color: accentColor }} />
            <span className="text-[11px] font-medium text-[#7A6B7F]">
              Cursor effect
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2]">
            {CURSOR_STYLE_OPTIONS.map((opt) => {
              const active = profile.cursorStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdatePrefs({ cursorStyle: opt.id as CursorStyle })}
                  className="h-8 rounded-lg text-[10.5px] font-medium transition-all whitespace-nowrap hover:text-[#2D2430] hover:bg-white/60"
                  style={
                    active
                      ? {
                          backgroundColor: '#FFFFFF',
                          color: '#2D2430',
                          boxShadow: '0 1px 2px rgba(45,36,48,0.1)',
                        }
                      : { color: '#5E564E' }
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Ambient Sound Player */}
        <div className="pt-3 border-t border-[#EFE7EE]">
          <AmbientSoundPlayer accentColor={accentColor} softColor={softColor} compact />
        </div>

        {/* Quick Links */}
        <div className="space-y-1.5 pt-3 border-t border-[#EFE7EE]">
          <button
            type="button"
            onClick={() => onSelectView('memories')}
            className="w-full h-9 px-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all hover:bg-[#FAF5F7] hover:shadow-xs active:scale-[0.98]"
            style={
              activeView === 'memories'
                ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#3E3243' }
            }
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
            Memories &amp; recent
          </button>

          <button
            type="button"
            onClick={() => onSelectView('settings')}
            className="w-full h-9 px-3 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all hover:bg-[#FAF5F7] hover:shadow-xs active:scale-[0.98]"
            style={
              activeView === 'settings'
                ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#3E3243' }
            }
          >
            <Settings2 className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
            Book settings
          </button>

          {activeView !== 'today' && (
            <button
              type="button"
              onClick={() => onSelectView('today')}
              className="w-full h-9 px-3 rounded-xl border border-[#E5DAE2] bg-[#FAF5F7] text-xs font-medium text-[#2D2430] flex items-center gap-2 hover:bg-[#F2E8EE] hover:border-[#D4BECC] active:scale-[0.98] transition-all"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
              Back to today&apos;s book
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

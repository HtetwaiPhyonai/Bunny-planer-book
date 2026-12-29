import { useEffect, useState } from 'react';
import { X, Stamp, Coffee, Sun, Moon, Flower2, CloudRain, Gift, Heart, Sparkles } from 'lucide-react';
import { ART_ASSETS, BLUE_ART_ASSETS, CAT_ART_ASSETS, GREEN_ART_ASSETS } from '../types/planner';
import { useAppearance } from '../lib/appearance';
import { CoquetteBow } from './CoquetteBow';

export interface StickerCatalogItem {
  id: string;
  title: string;
  category: 'vintage' | 'stamps' | 'seasonal' | 'icons';
  src: string;
  description: string;
  tape?: 'gingham' | 'sage' | 'blush' | 'sage-plaid';
}

export const STICKER_CATALOG: StickerCatalogItem[] = [
  {
    id: 'st_bouquet',
    title: 'Wildflower Bunny',
    category: 'vintage',
    src: ART_ASSETS.stickerBouquet,
    description: 'Holding baby’s breath',
    tape: 'sage-plaid',
  },
  {
    id: 'st_heart',
    title: 'Heart Hug Bunny',
    category: 'vintage',
    src: ART_ASSETS.stickerHeart,
    description: 'Hugging a blush heart',
    tape: 'blush',
  },
  {
    id: 'st_daisy_nap',
    title: 'Daisy Nap Bunny',
    category: 'vintage',
    src: ART_ASSETS.stickerDaisyNap,
    description: 'Resting on petals',
    tape: 'gingham',
  },
  {
    id: 'st_peeking',
    title: 'Peeking Bunny',
    category: 'vintage',
    src: ART_ASSETS.stickerPeeking,
    description: 'Tiny paws peeking up',
    tape: 'sage',
  },
  {
    id: 'st_medallion',
    title: 'Tulip Wreath',
    category: 'vintage',
    src: ART_ASSETS.stickerMedallion,
    description: 'Sage stitched medallion',
    tape: 'sage-plaid',
  },
  {
    id: 'st_sheet',
    title: 'Memo Sheet Pack',
    category: 'vintage',
    src: ART_ASSETS.stickerSheetRef,
    description: 'Vintage journal sheet',
    tape: 'gingham',
  },
  {
    id: 'st_tea',
    title: 'Morning Tea',
    category: 'stamps',
    src: ART_ASSETS.stickerTea,
    description: 'Cozy ceramic teacup',
    tape: 'sage',
  },
  {
    id: 'st_garden',
    title: 'Garden Carrot',
    category: 'stamps',
    src: ART_ASSETS.stickerGarden,
    description: 'Fresh little harvest',
    tape: 'sage-plaid',
  },
  {
    id: 'st_moon',
    title: 'Sleepy Moon',
    category: 'stamps',
    src: ART_ASSETS.stickerMoon,
    description: 'Starry night rest',
    tape: 'blush',
  },
  {
    id: 'st_spring',
    title: 'Spring Blossom',
    category: 'seasonal',
    src: ART_ASSETS.monthMarBreeze,
    description: 'Gentle sakura breeze',
    tape: 'blush',
  },
  {
    id: 'st_rain',
    title: 'Rain Showers',
    category: 'seasonal',
    src: ART_ASSETS.monthAprRain,
    description: 'Cozy rainy droplets',
    tape: 'sage',
  },
  {
    id: 'st_sun',
    title: 'Summer Meadow',
    category: 'seasonal',
    src: ART_ASSETS.monthAugMeadow,
    description: 'Sunny clover field',
    tape: 'sage-plaid',
  },
  {
    id: 'st_autumn',
    title: 'Autumn Harvest',
    category: 'seasonal',
    src: ART_ASSETS.monthOctHarvest,
    description: 'Golden maple leaves',
    tape: 'gingham',
  },
  {
    id: 'st_winter',
    title: 'Snowflake Tea',
    category: 'seasonal',
    src: ART_ASSETS.monthJanFrostTea,
    description: 'Warm morning frost',
    tape: 'sage',
  },
  {
    id: 'st_hydrangea',
    title: 'Hydrangea Bloom',
    category: 'seasonal',
    src: ART_ASSETS.monthJunHydrangea,
    description: 'Soft pastel petals',
    tape: 'blush',
  },
];

export const CAT_STICKER_CATALOG: StickerCatalogItem[] = [
  { id: 'catty_big_peek', title: 'Peeking Paws', category: 'vintage', src: CAT_ART_ASSETS.cattyBigPeek, description: 'Big eyes over edge', tape: 'sage' },
  { id: 'catty_box', title: 'Box Cat', category: 'vintage', src: CAT_ART_ASSETS.cattyBox, description: 'Inside a paw box', tape: 'gingham' },
  { id: 'catty_sit_sparkle', title: 'Sparkle Kuro', category: 'vintage', src: CAT_ART_ASSETS.cattySitSparkle, description: 'Sitting with stars', tape: 'sage' },
  { id: 'catty_stretch', title: 'Big Stretch', category: 'vintage', src: CAT_ART_ASSETS.cattyStretch, description: 'Happy heart stretch', tape: 'gingham' },
  { id: 'catty_nap_top', title: 'Border Nap', category: 'vintage', src: CAT_ART_ASSETS.cattyNapTop, description: 'Sleeping on edge', tape: 'sage' },
  { id: 'catty_butt_tail', title: 'Tail Over Edge', category: 'vintage', src: CAT_ART_ASSETS.cattyButtTail, description: 'Cheeky curled tail', tape: 'gingham' },
  { id: 'catty_tiny_eyes', title: 'Tiny Eyes Peek', category: 'vintage', src: CAT_ART_ASSETS.cattyTinyEyes, description: 'Just ears & eyes', tape: 'sage' },
  { id: 'catty_head_sleepy', title: 'Sleepy Peek', category: 'vintage', src: CAT_ART_ASSETS.cattyHeadSleepy, description: 'Drowsy whiskers', tape: 'gingham' },
  { id: 'catty_wed_peek', title: 'Corner Curious', category: 'vintage', src: CAT_ART_ASSETS.cattyWedPeek, description: 'Peeking from corner', tape: 'sage' },
  { id: 'cat_sit', title: 'Sitting Kuro', category: 'vintage', src: CAT_ART_ASSETS.blackSit, description: 'Classic black cat', tape: 'gingham' },
  { id: 'cat_loaf', title: 'Cat Loaf', category: 'vintage', src: CAT_ART_ASSETS.blackLoaf, description: 'Cozy loafing rest', tape: 'sage' },
  { id: 'cat_peek', title: 'Peeking Shiro', category: 'vintage', src: CAT_ART_ASSETS.tabbyPeek, description: 'Peeking over ledge', tape: 'gingham' },
  { id: 'cat_tsit', title: 'Happy Shiro', category: 'vintage', src: CAT_ART_ASSETS.tabbySit, description: 'Smiling tabby cat', tape: 'sage' },
  { id: 'cat_wave', title: 'Waving Paw', category: 'vintage', src: CAT_ART_ASSETS.tabbyWave, description: 'Saying hello!', tape: 'gingham' },
  { id: 'cat_walk', title: 'Strolling Kuro', category: 'vintage', src: CAT_ART_ASSETS.blackWalk, description: 'Tail curled high', tape: 'sage' },
  { id: 'cat_grin', title: 'Big Grin Kuro', category: 'vintage', src: CAT_ART_ASSETS.blackGrin, description: 'Cheeky toothy smile', tape: 'gingham' },
  { id: 'cat_happy', title: 'Excited Kuro', category: 'vintage', src: CAT_ART_ASSETS.blackHappy, description: 'Pure joy > <', tape: 'sage' },
  { id: 'cat_prance', title: 'Prancing Shiro', category: 'vintage', src: CAT_ART_ASSETS.tabbyPrance, description: 'Light little steps', tape: 'gingham' },
  { id: 'cat_smile', title: 'Tabby Smile', category: 'vintage', src: CAT_ART_ASSETS.tabbySmile, description: 'Warm friendly face', tape: 'sage' },
  { id: 'cat_exclaim', title: 'Notice Me!!', category: 'vintage', src: CAT_ART_ASSETS.blackExclaim, description: 'Surprised peek', tape: 'gingham' },
  { id: 'cat_quest', title: 'Curious ?', category: 'vintage', src: CAT_ART_ASSETS.blackQuest, description: 'Thinking cat', tape: 'sage' },
  { id: 'cat_thumb', title: 'Good Job!', category: 'stamps', src: CAT_ART_ASSETS.blackThumb, description: 'Black cat thumbs up', tape: 'sage' },
  { id: 'cat_flag', title: 'Cat Flag', category: 'stamps', src: CAT_ART_ASSETS.blackFlag, description: 'Little banner stamp', tape: 'gingham' },
  { id: 'cat_tea', title: 'Paw Tea Cup', category: 'stamps', src: CAT_ART_ASSETS.pawTea, description: 'Warm paw mug', tape: 'sage' },
  { id: 'cat_paw', title: 'Big Paw', category: 'stamps', src: CAT_ART_ASSETS.pawBig, description: 'Cute ink paw print', tape: 'gingham' },
  { id: 'cat_paws', title: 'Tiny Paw Steps', category: 'stamps', src: CAT_ART_ASSETS.pawPair, description: 'Walking paw prints', tape: 'sage' },
  { id: 'cat_bow', title: 'Satin Bow Charm', category: 'stamps', src: CAT_ART_ASSETS.bowCharm, description: 'Ribbon & heart charm', tape: 'gingham' },
  { id: 'cat_weekly_sheet', title: 'Weekly Cat Sheet', category: 'seasonal', src: CAT_ART_ASSETS.weeklyPlannerRef, description: 'Black cats & scallops', tape: 'sage' },
  { id: 'cat_sheet', title: 'Cat Sticker Sheet', category: 'seasonal', src: CAT_ART_ASSETS.stickerSheetRef, description: 'Full B&W sticker pack', tape: 'gingham' },
  { id: 'cat_planner', title: 'Daily Planner Ref', category: 'seasonal', src: CAT_ART_ASSETS.plannerRef, description: 'Coquette bow layout', tape: 'sage' },
];

export const BLUE_STICKER_CATALOG: StickerCatalogItem[] = [
  { id: 'blue_pup_write', title: 'Desk Puppy', category: 'vintage', src: BLUE_ART_ASSETS.pupWrite, description: 'Writing today’s notes', tape: 'sage' },
  { id: 'blue_pup_nap', title: 'Sleeping Pup', category: 'vintage', src: BLUE_ART_ASSETS.pupNap, description: 'Napping on ledge', tape: 'gingham' },
  { id: 'blue_pup_smile', title: 'Sunny Smile', category: 'vintage', src: BLUE_ART_ASSETS.pupSitSmile, description: 'Happy little daydream', tape: 'sage' },
  { id: 'blue_pup_ear', title: 'Ear Hang Pup', category: 'vintage', src: BLUE_ART_ASSETS.pupEarHang, description: 'Cozy Friday lounge', tape: 'gingham' },
  { id: 'blue_pup_stand', title: 'Side Profile', category: 'vintage', src: BLUE_ART_ASSETS.pupStand, description: 'Watching the clouds', tape: 'sage' },
  { id: 'blue_bird_hat', title: 'Cool Bird', category: 'vintage', src: BLUE_ART_ASSETS.birdHat, description: 'Hat & sunglasses', tape: 'gingham' },
  { id: 'blue_cloud', title: 'Watercolor Cloud', category: 'stamps', src: BLUE_ART_ASSETS.cloud, description: 'Soft sky puff', tape: 'sage' },
  { id: 'blue_stars', title: 'Denim Stars', category: 'stamps', src: BLUE_ART_ASSETS.stars, description: 'Two painted stars', tape: 'gingham' },
  { id: 'blue_hearts', title: 'Heart Paper Scrap', category: 'stamps', src: BLUE_ART_ASSETS.heartsScrap, description: 'Torn denim hearts', tape: 'sage' },
  { id: 'blue_wave', title: 'Blue Hill Scrap', category: 'stamps', src: BLUE_ART_ASSETS.waveScrap, description: 'Periwinkle torn edge', tape: 'gingham' },
  { id: 'blue_sheet', title: 'Weekly Sky Sheet', category: 'seasonal', src: BLUE_ART_ASSETS.plannerRef, description: 'Think Positive planner', tape: 'sage' },
];

export const GREEN_STICKER_CATALOG: StickerCatalogItem[] = [
  { id: 'green_hero', title: 'Cottage Bunny', category: 'vintage', src: GREEN_ART_ASSETS.bunnyHouseHero, description: 'Bunny, house & leaves', tape: 'gingham' },
  { id: 'green_read', title: 'Book Time', category: 'vintage', src: GREEN_ART_ASSETS.bunnyRead, description: 'Reading a green book', tape: 'sage' },
  { id: 'green_hold', title: 'Flower Gift', category: 'vintage', src: GREEN_ART_ASSETS.bunnyHoldFlower, description: 'Holding orange daisy', tape: 'gingham' },
  { id: 'green_stand_fl', title: 'Daisy Walk', category: 'vintage', src: GREEN_ART_ASSETS.bunnyFlowerStand, description: 'Next to a bloom', tape: 'sage' },
  { id: 'green_sit', title: 'Orange Dress', category: 'vintage', src: GREEN_ART_ASSETS.bunnySitOrange, description: 'Sitting quietly', tape: 'gingham' },
  { id: 'green_notes', title: 'Garden Bunny', category: 'vintage', src: GREEN_ART_ASSETS.bunnyStandNotes, description: 'Standing ready', tape: 'sage' },
  { id: 'green_peek_o', title: 'Orange Peek', category: 'vintage', src: GREEN_ART_ASSETS.bunnyPeekOrange, description: 'Peeking bunny', tape: 'gingham' },
  { id: 'green_head_g', title: 'Olive Dress', category: 'vintage', src: GREEN_ART_ASSETS.bunnyHeadGreen, description: 'Sweet green outfit', tape: 'sage' },
  { id: 'green_corner', title: 'Corner Peek', category: 'vintage', src: GREEN_ART_ASSETS.bunnyPeekCorner, description: 'Tiny bottom peek', tape: 'gingham' },
  { id: 'green_house', title: 'Garden Cottage', category: 'stamps', src: GREEN_ART_ASSETS.orangeHouse, description: 'House & yellow flower', tape: 'sage' },
  { id: 'green_flowers', title: 'Flower Trio', category: 'stamps', src: GREEN_ART_ASSETS.flowerTrio, description: 'Three orange daisies', tape: 'gingham' },
  { id: 'green_tree', title: 'Citrus Tree', category: 'stamps', src: GREEN_ART_ASSETS.tree, description: 'Tiny fruit tree', tape: 'sage' },
  { id: 'green_sheet', title: 'Daily Garden Sheet', category: 'seasonal', src: GREEN_ART_ASSETS.plannerRef, description: 'Progress not perfection', tape: 'gingham' },
];

const TAPE_CLASS: Record<NonNullable<StickerCatalogItem['tape']>, string> = {
  gingham: 'washi-tape-gingham',
  sage: 'washi-tape-sage',
  blush: 'washi-tape-blush',
  'sage-plaid': 'washi-tape-sage-plaid',
};

interface StickerTrayDrawerProps {
  open: boolean;
  onClose: () => void;
  onPlaceSticker: (item: { src: string; title: string }) => void;
  accentColor: string;
  softColor: string;
}

export function StickerTrayDrawer({
  open,
  onClose,
  onPlaceSticker,
  accentColor,
  softColor,
}: StickerTrayDrawerProps) {
  const { isCat, isBlue, isGreen, mascot } = useAppearance();
  const [activeTab, setActiveTab] = useState<'vintage' | 'stamps' | 'seasonal' | 'icons'>('vintage');

  useEffect(() => {
    if (open) setActiveTab('vintage');
  }, [open, isCat, isBlue, isGreen]);

  if (!open) return null;

  const catalog = isCat
    ? CAT_STICKER_CATALOG
    : isBlue
    ? BLUE_STICKER_CATALOG
    : isGreen
    ? GREEN_STICKER_CATALOG
    : STICKER_CATALOG;
  const filteredItems = catalog.filter((item) => item.category === activeTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sticker tray and stamp drawer"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#1A1617]/40 backdrop-blur-[3px] p-4 flex items-end sm:items-center justify-center animate-page-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[540px] memo-stitched-cream overflow-hidden flex flex-col max-h-[85vh] shadow-[0_28px_72px_-24px_rgba(20,20,22,0.4)]"
      >
        {/* Decorative top tape strip or black satin bow */}
        {isCat ? (
          <CoquetteBow className="absolute -top-1 left-1/2 -translate-x-1/2 w-11 h-8 z-20" />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 w-24 h-3.5 washi-tape-gingham -rotate-1 z-20"
          />
        )}

        {/* Drawer Header */}
        <div
          className="px-5 pt-6 pb-3.5 border-b border-dashed border-[#DFCEB8] dark:border-[#4A4440] flex items-center justify-between"
          style={{
            background: isCat
              ? undefined
              : `radial-gradient(ellipse at 18% 0%, ${softColor} 0%, rgba(251,245,234,0) 72%)`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bunny-medallion-frame flex items-center justify-center overflow-hidden p-0.5 shrink-0">
              <img
                src={mascot.logoSrc}
                alt={mascot.logoAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain mix-blend-multiply"
              />
            </div>
            <div>
              <p className="text-[10px] font-medium tracking-wide text-[#7D6B5D] dark:text-[#B8B0A6]">
                {mascot.drawerSubtitle}
              </p>
              <h2 className="font-display text-base font-medium text-[#3D2E25] dark:text-[#F3EFEA] leading-tight">
                {mascot.drawerTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sticker drawer"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#7D6B5D] dark:text-[#C8C0B8] hover:text-[#3D2E25] dark:hover:text-white hover:bg-white/80 dark:hover:bg-white/10 transition-all"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-5 pt-3 pb-2.5 border-b border-dashed border-[#E6D7C2] dark:border-[#403A38] flex flex-wrap gap-1.5 bg-[#FCF8F0] dark:bg-[#1E1C1D]">
          {(isCat
            ? [
                { id: 'vintage', label: 'B&W Cats' },
                { id: 'stamps', label: 'Paws & Bows' },
                { id: 'seasonal', label: 'Full Sheets' },
                { id: 'icons', label: 'Mini Icons' },
              ]
            : isBlue
            ? [
                { id: 'vintage', label: 'Puppies & Bird' },
                { id: 'stamps', label: 'Clouds & Stars' },
                { id: 'seasonal', label: 'Full Sheet' },
                { id: 'icons', label: 'Mini Icons' },
              ]
            : isGreen
            ? [
                { id: 'vintage', label: 'Garden Bunnies' },
                { id: 'stamps', label: 'Flowers & House' },
                { id: 'seasonal', label: 'Full Sheet' },
                { id: 'icons', label: 'Mini Icons' },
              ]
            : [
                { id: 'vintage', label: 'Vintage Bunnies' },
                { id: 'stamps', label: 'Cozy Stamps' },
                { id: 'seasonal', label: 'Seasonal Art' },
                { id: 'icons', label: 'Mini Icons' },
              ]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={active}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className="bunny-chip px-2.5 h-6 text-[10.5px] font-medium whitespace-nowrap shrink-0"
                style={
                  active
                    ? isCat
                      ? { backgroundColor: '#1F1F1F', borderColor: '#1F1F1F', color: '#FFFFFF' }
                      : isBlue
                      ? { backgroundColor: '#DCE8FA', borderColor: '#5E82B5', color: '#243352' }
                      : isGreen
                      ? { backgroundColor: '#4E6B33', borderColor: '#3C5426', color: '#FFFFFF' }
                      : { backgroundColor: '#EEF0E6', borderColor: '#98A283', color: '#2F3526' }
                    : isCat
                    ? { backgroundColor: '#FFFFFF', borderColor: '#363636', color: '#2A2A2A' }
                    : isBlue
                    ? { backgroundColor: '#FFFFFF', borderColor: '#B4C7E2', color: '#384D70' }
                    : isGreen
                    ? { backgroundColor: '#FCFAF3', borderColor: '#7F9468', color: '#3F4D34' }
                    : { backgroundColor: '#FFFFFF', borderColor: '#E2D3BE', color: '#6E5D4F' }
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Sticker / Stamp Grid */}
        <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#FAF4E8] dark:bg-[#181718]">
          {activeTab === 'icons' ? (
            <>
              {[
                { title: isCat ? 'Paw Tea' : 'Morning Tea', icon: Coffee, desc: 'Cozy warm cup' },
                { title: 'Sunshine', icon: Sun, desc: 'Sunny day' },
                { title: 'Sleepy Moon', icon: Moon, desc: 'Night peace' },
                { title: isCat ? 'Sparkle' : 'Blossom Petal', icon: isCat ? Sparkles : Flower2, desc: isCat ? 'Tiny starshine' : 'Spring blossom' },
                { title: 'Raindrop', icon: CloudRain, desc: 'Gentle showers' },
                { title: 'Gift Box', icon: Gift, desc: 'Little surprise' },
              ].map((iconItem) => {
                const IconComponent = iconItem.icon;
                return (
                  <button
                    key={iconItem.title}
                    type="button"
                    onClick={() => {
                      onPlaceSticker({
                        src: isCat
                          ? CAT_ART_ASSETS.pawBig
                          : isBlue
                          ? BLUE_ART_ASSETS.stars
                          : isGreen
                          ? GREEN_ART_ASSETS.flowerTrio
                          : ART_ASSETS.stickerHeart,
                        title: iconItem.title,
                      });
                      onClose();
                    }}
                    className="group relative rounded-xl p-3 pt-4 border border-dashed border-[#D8C5AC] dark:border-[#4A4846] bg-[#FFFDF8] dark:bg-[#232224] hover:bg-white dark:hover:bg-[#2B2A2D] hover:-translate-y-0.5 transition-all flex flex-col items-center text-center gap-1.5"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-9 h-2.5 washi-tape-sage rounded-[1px]"
                    />
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform"
                      style={{ backgroundColor: accentColor, color: isCat ? (document.documentElement.classList.contains('dark') ? '#181818' : '#FFFFFF') : '#FFFFFF' }}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-[#3D2E25] dark:text-[#F1F1EE]">{iconItem.title}</p>
                      <p className="text-[9.5px] text-[#7D6B5D] dark:text-[#B5B0A8]">{iconItem.desc}</p>
                    </div>
                  </button>
                );
              })}
            </>
          ) : (
            filteredItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onPlaceSticker({
                    src: item.src,
                    title: item.title,
                  });
                  onClose();
                }}
                className="group relative rounded-xl p-2.5 pt-4 border border-dashed border-[#D8C5AC] dark:border-[#4A4846] bg-[#FFFDF8] dark:bg-[#232224] hover:bg-white dark:hover:bg-[#2B2A2D] hover:-translate-y-0.5 transition-all flex flex-col items-center text-center gap-2"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-10 h-2.5 rounded-[1px] ${
                    TAPE_CLASS[item.tape || 'gingham']
                  } ${idx % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}
                />
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-white p-1 border border-[#EFE3D0] dark:border-[#48484A] group-hover:scale-105 transition-transform flex items-center justify-center">
                  <img
                    src={item.src}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full rounded-lg ${
                      item.id === 'st_sheet' || item.id === 'cat_sheet' || item.id === 'cat_planner' || item.id === 'cat_weekly_sheet' || item.id === 'cat_bow'
                        ? 'object-cover'
                        : 'object-contain mix-blend-multiply'
                    }`}
                  />
                </div>
                <div className="min-w-0 w-full">
                  <p className="text-[11px] font-medium text-[#3D2E25] dark:text-[#F1F1EE] truncate">{item.title}</p>
                  <p className="text-[9.5px] text-[#7D6B5D] dark:text-[#B5B0A8] truncate">{item.description}</p>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Footer instruction */}
        <div className="px-5 py-2.5 bg-[#F4ECE0] dark:bg-[#1E1D1F] border-t border-dashed border-[#DFCEB8] dark:border-[#403A38] flex items-center justify-between text-[10.5px] text-[#6E5D4F] dark:text-[#C5BEB6]">
          <span className="flex items-center gap-1.5">
            {isCat ? (
              <span aria-hidden="true" className="text-xs leading-none">✦</span>
            ) : (
              <Heart className="w-3 h-3 shrink-0" fill="#D59A96" style={{ color: '#C07F7B' }} />
            )}
            {mascot.drawerHint}
          </span>
          <Stamp className="w-3.5 h-3.5 text-[#9AA386] dark:text-[#A5A5A2] shrink-0" />
        </div>
      </div>
    </div>
  );
}

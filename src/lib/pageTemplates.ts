import { MoodType, StickerType, TaskPriority, WeatherType } from '../types/planner';

export type TemplateCategory = 'morning' | 'focus' | 'reset' | 'reflection';

export interface PageTemplateTask {
  text: string;
  priority: TaskPriority;
  timeSlot?: string;
}

export interface PageTemplate {
  id: string;
  name: string;
  tagline: string;
  category: TemplateCategory;
  mood: MoodType;
  weather: WeatherType;
  sticker: StickerType;
  title: string;
  note: string;
  gratitude: string;
  tasks: PageTemplateTask[];
  tapeClass: string;
}

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  morning: 'Morning',
  focus: 'Focus',
  reset: 'Reset',
  reflection: 'Reflection',
};

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'morning',
  'focus',
  'reset',
  'reflection',
];

export const PAGE_TEMPLATES: PageTemplate[] = [
  {
    id: 'slow-morning',
    name: 'Slow Morning',
    tagline: 'Tea, a stretch, and three gentle priorities.',
    category: 'morning',
    mood: 'calm',
    weather: 'cloudy',
    sticker: 'tea',
    title: 'Slow morning',
    note: "Today starts softly.\n• One thing I'm looking forward to:\n• One thing I can take slowly:\n• A small treat for later:",
    gratitude: 'A warm drink and a quiet start',
    tasks: [
      { text: 'Drink a glass of water', priority: 'gentle', timeSlot: '08:00' },
      { text: '10-minute stretch', priority: 'gentle', timeSlot: '08:15' },
      { text: 'Choose my top 3 for today', priority: 'important' },
    ],
    tapeClass: 'washi-tape-gingham',
  },
  {
    id: 'garden-day',
    name: 'Garden Day',
    tagline: 'Fresh air, little errands, and home tending.',
    category: 'morning',
    mood: 'happy',
    weather: 'sunny',
    sticker: 'garden',
    title: 'Garden day',
    note: 'Things to grow today:\n• Outside:\n• Around the house:\n• Something just for me:',
    gratitude: 'Sunlight on the windowsill',
    tasks: [
      { text: 'Water the plants', priority: 'gentle' },
      { text: 'Grocery run', priority: 'normal', timeSlot: '10:00' },
      { text: 'Tidy one shelf', priority: 'normal' },
    ],
    tapeClass: 'washi-tape-sage',
  },
  {
    id: 'deep-focus',
    name: 'Deep Focus',
    tagline: 'One priority, one timer, zero extra tabs.',
    category: 'focus',
    mood: 'busy',
    weather: 'sunny',
    sticker: 'none',
    title: 'Deep focus',
    note: "My one must-finish task:\n\nWhat I'm ignoring on purpose:\n\nReward when the timer rings:",
    gratitude: 'Uninterrupted time to think',
    tasks: [
      { text: 'Choose my one priority task', priority: 'important' },
      { text: '25-minute focus block', priority: 'important', timeSlot: '09:30' },
      { text: 'Clear inbox for 10 minutes', priority: 'gentle' },
    ],
    tapeClass: 'washi-tape-sage-plaid',
  },
  {
    id: 'study-sprint',
    name: 'Study Sprint',
    tagline: 'Short study chunks with real breaks.',
    category: 'focus',
    mood: 'busy',
    weather: 'cloudy',
    sticker: 'tea',
    title: 'Study sprint',
    note: "What I'm studying:\n\nQuestions I still have:\n\nOne thing I'll teach back to myself:",
    gratitude: 'A quiet corner to study in',
    tasks: [
      { text: 'Review notes for 20 minutes', priority: 'normal', timeSlot: '16:00' },
      { text: 'Practice 5 problems', priority: 'important' },
      { text: 'Take a 10-minute walk break', priority: 'gentle' },
    ],
    tapeClass: 'washi-tape-blush',
  },
  {
    id: 'sunday-reset',
    name: 'Sunday Reset',
    tagline: 'Review the week, plan the next, tidy your space.',
    category: 'reset',
    mood: 'calm',
    weather: 'rainy',
    sticker: 'tea',
    title: 'Sunday reset',
    note: "This week in three lines:\n• What went well:\n• What felt heavy:\n• What I'm carrying into next week:",
    gratitude: 'A slow day to reset',
    tasks: [
      { text: 'Weekly review', priority: 'important', timeSlot: '17:00' },
      { text: "Pick next week's top 3", priority: 'important' },
      { text: 'Refill water bottle & tidy desk', priority: 'gentle' },
    ],
    tapeClass: 'washi-tape-gingham',
  },
  {
    id: 'room-reset',
    name: 'Room Reset',
    tagline: 'Fifteen minutes per corner, one drawer at a time.',
    category: 'reset',
    mood: 'cozy',
    weather: 'breezy',
    sticker: 'garden',
    title: 'Room reset',
    note: 'Reset checklist notes:\n\nDonation pile:\n\nOne thing that will make this room feel nicer:',
    gratitude: 'A calm room to come home to',
    tasks: [
      { text: 'Clear the desk', priority: 'normal' },
      { text: 'Start one load of laundry', priority: 'normal' },
      { text: 'Open a window for five minutes', priority: 'gentle' },
    ],
    tapeClass: 'washi-tape-sage',
  },
  {
    id: 'sleepy-wind-down',
    name: 'Sleepy Wind-Down',
    tagline: 'Slow the day down before bed.',
    category: 'reflection',
    mood: 'sleepy',
    weather: 'breezy',
    sticker: 'moon',
    title: 'Wind-down',
    note: "Three things from today:\n• Something I finished:\n• Something I appreciated:\n• Something I'll leave for tomorrow:",
    gratitude: 'A soft place to land tonight',
    tasks: [
      { text: 'Dim the lights & stretch', priority: 'gentle', timeSlot: '21:30' },
      { text: "Write tomorrow's top 3", priority: 'normal', timeSlot: '21:45' },
      { text: 'Screens away 30 minutes before bed', priority: 'normal', timeSlot: '22:00' },
    ],
    tapeClass: 'washi-tape-blush',
  },
  {
    id: 'weekly-review',
    name: 'Weekly Review',
    tagline: 'Notice what worked and what to let go.',
    category: 'reflection',
    mood: 'cozy',
    weather: 'cloudy',
    sticker: 'moon',
    title: 'Weekly review',
    note: "Three wins this week:\n1.\n2.\n3.\n\nOne thing I'm letting go of:\n\nMy focus for next week:",
    gratitude: 'Another week of showing up',
    tasks: [
      { text: 'List three wins from this week', priority: 'normal' },
      { text: 'Pick one thing to let go', priority: 'gentle' },
      { text: 'Choose next week’s main focus', priority: 'important' },
    ],
    tapeClass: 'washi-tape-sage-plaid',
  },
];

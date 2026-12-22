export interface TimerState {
  hours: number;
  minutes: number;
  seconds: number;
  phase: 'upcoming' | 'active' | 'expired' | 'completed' | 'unavailable';
  displayText: string;
  badgeLabel: string;
  badgeColor: string;
}

export const DEFAULT_DEMO_ROOM_PHOTO =
  'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80';

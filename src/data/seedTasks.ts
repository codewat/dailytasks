import type { DailyTask } from '@/types/task';
import { addDays, getTodayKey } from '@/utils/date';

export function buildSeedTasks(): DailyTask[] {
  const tomorrow = addDays(getTodayKey(), 1);
  const nowIso = new Date().toISOString();

  return [
    {
      id: 'seed_brush_teeth',
      title: 'Brush Teeth & Morning Freshen Up',
      notes: 'Start the morning fresh right after the 6:30 AM wake-up alarm.',
      category: 'routine',
      time: '06:30',
      alarmEnabled: true,
      repeatMode: 'everyday',
      checklist: [
        { id: 'c_brush_1', text: 'Brush teeth (2 minutes)' },
        { id: 'c_brush_2', text: 'Floss & rinse' },
        { id: 'c_brush_3', text: 'Drink a glass of water' },
      ],
      workoutExercises: [],
      createdAt: nowIso,
    },
    {
      id: 'seed_breakfast',
      title: 'Prepare Breakfast',
      notes: 'Tap any item below as you cook so nothing gets missed.',
      category: 'meal',
      time: '07:00',
      alarmEnabled: true,
      repeatMode: 'everyday',
      checklist: [
        { id: 'c_bfast_1', text: '2 Scrambled or boiled eggs' },
        { id: 'c_bfast_2', text: 'Garlic rice or oatmeal' },
        { id: 'c_bfast_3', text: 'Brew hot coffee' },
        { id: 'c_bfast_4', text: '1 Banana / sliced fruit' },
      ],
      workoutExercises: [],
      createdAt: nowIso,
    },
    {
      id: 'seed_workout',
      title: 'Morning Workout Sets',
      notes: 'Tap each set when done — the rest timer starts automatically!',
      category: 'workout',
      time: '07:45',
      alarmEnabled: false,
      repeatMode: 'weekdays',
      weekdays: [1, 2, 3, 4, 5, 6],
      checklist: [
        { id: 'c_wo_1', text: '5-min dynamic warm-up & stretching' },
        { id: 'c_wo_2', text: 'Refill water bottle' },
      ],
      workoutExercises: [
        {
          id: 'ex_pushups',
          name: 'Push-ups',
          sets: 3,
          reps: '15 reps',
          restSeconds: 45,
        },
        {
          id: 'ex_squats',
          name: 'Bodyweight Squats',
          sets: 4,
          reps: '15 reps',
          restSeconds: 60,
        },
        {
          id: 'ex_plank',
          name: 'Core Plank Hold',
          sets: 3,
          reps: '45 sec',
          restSeconds: 45,
        },
      ],
      createdAt: nowIso,
    },
    {
      id: 'seed_tomorrow_errand',
      title: 'Buy Groceries for the Week',
      notes: 'Scheduled specifically for tomorrow — check pantry before leaving.',
      category: 'personal',
      time: '17:30',
      alarmEnabled: true,
      repeatMode: 'once',
      specificDate: tomorrow,
      checklist: [
        { id: 'c_groc_1', text: 'Eggs (1 tray)' },
        { id: 'c_groc_2', text: 'Chicken breast & veggies' },
        { id: 'c_groc_3', text: 'Coffee beans & milk' },
      ],
      workoutExercises: [],
      createdAt: nowIso,
    },
    {
      id: 'seed_wind_down',
      title: 'Plan Tomorrow & Set Alarm',
      notes: 'Review tomorrow’s tasks and prepare clothes / breakfast ingredients.',
      category: 'reminder',
      time: '21:30',
      alarmEnabled: true,
      repeatMode: 'everyday',
      checklist: [
        { id: 'c_night_1', text: 'Check tomorrow’s task list' },
        { id: 'c_night_2', text: 'Confirm 6:30 AM alarm is ON' },
      ],
      workoutExercises: [],
      createdAt: nowIso,
    },
  ];
}

export const LIFECYCLE_STAGES = [
  { id: 'preparing', label: 'Preparing for family life', hint: 'Single, dating, or building toward marriage' },
  { id: 'engaged', label: 'Engaged', hint: 'Planning a wedding and a marriage' },
  { id: 'newly_married', label: 'Newly married', hint: 'The first years together' },
  { id: 'married', label: 'Married', hint: 'Building life as a couple' },
  { id: 'young_children', label: 'Young children', hint: 'Little ones at home' },
  { id: 'teenagers', label: 'Teenagers', hint: 'Raising young adults' },
  { id: 'blended', label: 'Blended family', hint: 'Two families becoming one' },
  { id: 'established', label: 'Established family', hint: 'Grown children, full table' },
  { id: 'legacy', label: 'Legacy & heritage', hint: 'Preserving stories for generations' },
] as const;
export type LifecycleStage = (typeof LIFECYCLE_STAGES)[number]['id'];

export const MODULES = [
  { id: 'chat', label: 'Family chat', hint: 'Private messages, only within your family' },
  { id: 'calendar', label: 'Calendar & weekends', hint: 'Plan days, weekends and celebrations together' },
  { id: 'tasks', label: 'Tasks & chores', hint: 'Share the load around the home' },
  { id: 'goals', label: 'Goals & vision', hint: 'Dream and grow together' },
  { id: 'prayer', label: 'Prayer', hint: 'Private journal and shared family prayers' },
  { id: 'bible', label: 'Bible', hint: 'Read and study Scripture together' },
] as const;
export type ModuleId = (typeof MODULES)[number]['id'];
export const DEFAULT_MODULES: ModuleId[] = MODULES.map((m) => m.id);

export const FAMILY_COOKIE = 'oe_family';

import {
  Banknote,
  Baby,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  Dumbbell,
  Ellipsis,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  Lightbulb,
  Music,
  PawPrint,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Wifi,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

// Keys are the ones in apps/api/src/categories/categories.constants.ts. An
// unknown key falls back to Tag, so a list that drifts never breaks a screen.
const ICONS: Record<string, LucideIcon> = {
  tag: Tag,
  'shopping-cart': ShoppingCart,
  'shopping-bag': ShoppingBag,
  utensils: Utensils,
  coffee: Coffee,
  car: Car,
  bus: Bus,
  fuel: Fuel,
  house: House,
  lightbulb: Lightbulb,
  wifi: Wifi,
  smartphone: Smartphone,
  'heart-pulse': HeartPulse,
  pill: Pill,
  shirt: Shirt,
  'graduation-cap': GraduationCap,
  'book-open': BookOpen,
  'gamepad-2': Gamepad2,
  film: Film,
  music: Music,
  plane: Plane,
  gift: Gift,
  baby: Baby,
  'paw-print': PawPrint,
  dumbbell: Dumbbell,
  wrench: Wrench,
  scissors: Scissors,
  sparkles: Sparkles,
  receipt: Receipt,
  briefcase: Briefcase,
  wallet: Wallet,
  banknote: Banknote,
  'piggy-bank': PiggyBank,
  'trending-up': TrendingUp,
  landmark: Landmark,
  ellipsis: Ellipsis,
};

const FALLBACK_COLOR = '#5a6b7a';

// The icon on a round badge in the category colour. Decorative: the name is
// always printed next to it.
export function CategoryBadge({
  icon,
  color,
  size = 40,
  outlined = false,
}: {
  icon: string;
  color: string | null;
  /** Pixels, or a CSS length. */
  size?: number | string;
  /** Colour on the border and icon instead of the fill. */
  outlined?: boolean;
}) {
  const Icon = ICONS[icon] ?? Tag;
  const paint = color ?? FALLBACK_COLOR;
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${outlined ? 'border-2' : 'text-white'}`}
      style={{
        width: size,
        height: size,
        ...(outlined
          ? { borderColor: paint, color: paint }
          : { backgroundColor: paint }),
      }}
    >
      <Icon size={typeof size === 'number' ? size * 0.55 : '55%'} />
    </span>
  );
}

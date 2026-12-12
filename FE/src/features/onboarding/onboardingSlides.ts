import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type OnboardingSlide = {
  key: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
};

export const onboardingSlides: OnboardingSlide[] = [
  {
    key: 'welcome',
    icon: 'leaf',
    title: "Nature's goodness, delivered",
    description: 'Teas, herbal remedies and natural beauty products from trusted Sri Lankan sellers.',
  },
  {
    key: 'browse',
    icon: 'basket',
    title: 'Find what you need, fast',
    description: 'Browse by category, compare products and add favourites to your cart in a few taps.',
  },
  {
    key: 'checkout',
    icon: 'shield-checkmark',
    title: 'Safe checkout, island-wide',
    description: 'Pay securely with PayHere and track your order until it reaches your door.',
  },
];

// Import each weight on its own, so only these 4 of Rubik's 18 font files are bundled.
import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_600SemiBold } from '@expo-google-fonts/rubik/600SemiBold';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/features/auth/context/AuthProvider';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { CartProvider } from '@/features/cart/context/CartProvider';
import { FavouritesProvider } from '@/features/favourites/context/FavouritesProvider';
import { OnboardingProvider, useOnboarding } from '@/features/onboarding/context/OnboardingProvider';
import { colors } from '@/theme';

// Keep the splash screen up until fonts, the saved login and the onboarding flag are loaded.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
    Rubik_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <OnboardingProvider>
        <AuthProvider>
          <CartProvider>
            <FavouritesProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </FavouritesProvider>
          </CartProvider>
        </AuthProvider>
      </OnboardingProvider>
    </SafeAreaProvider>
  );
}

// Route protection: each group of screens is only reachable in the right state.
// When the state changes (login, logout, token expired) the router moves to the
// first screen that is allowed, so a signed-out user can never open the shop screens.
function RootNavigator() {
  const { status } = useAuth();
  const { hasSeenOnboarding } = useOnboarding();
  const isReady = status !== 'loading' && hasSeenOnboarding !== null;

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  const isSignedIn = status === 'signedIn';

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={isSignedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="order-placed" options={{ gestureEnabled: false }} />
        <Stack.Screen name="orders" />
        <Stack.Screen name="favourites" />
        <Stack.Screen name="order/[id]" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="profile/password" />
        <Stack.Screen name="addresses/index" />
        <Stack.Screen name="addresses/new" />
        <Stack.Screen name="addresses/[id]" />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn && !hasSeenOnboarding}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn && hasSeenOnboarding === true}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

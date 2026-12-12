// Keys for data saved on the device. Kept in one place so two features never clash.

// AsyncStorage: plain app data that is not secret.
export const StorageKeys = {
  onboardingSeen: 'hercey.onboardingSeen', // true once the intro slides were shown
  rememberedEmail: 'hercey.rememberedEmail', // pre-fills the login form when "Remember me" was ticked
  cachedUser: 'hercey.cachedUser', // last known profile, used when the app starts offline
  cart: 'hercey.cart', // last loaded cart (with its owner's id), shown at once on launch and when offline
  favourites: 'hercey.favourites', // favourite products, one list per user id; kept only on this phone
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];

// SecureStore (Android Keystore / iOS Keychain): secrets only.
export const SecureKeys = {
  session: 'hercey.session', // login token + expiry, saved only when "Remember me" is ticked
} as const;

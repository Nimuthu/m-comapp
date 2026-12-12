// App-wide config. On a real device, localhost is the phone itself:
// use your PC's LAN IP, or 10.0.2.2 on the Android emulator.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000/api/v1';

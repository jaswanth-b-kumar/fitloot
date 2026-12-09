import { Redirect } from 'expo-router';

/** Workouts now live in Home's first tab; keep old links working. */
export default function WorkoutsScreen() {
  return <Redirect href="/" />;
}

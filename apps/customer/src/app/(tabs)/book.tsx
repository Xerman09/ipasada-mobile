import { Redirect } from 'expo-router';

/** The centre "+" tab only opens the Ride tab (its button never selects this route). */
export default function Book() {
  return <Redirect href="/" />;
}

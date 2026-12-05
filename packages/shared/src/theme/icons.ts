import Ionicons from '@expo/vector-icons/Ionicons';
import { cssInterop } from 'nativewind';

// Lets icons take their color from a class (className="text-ink"), so they follow light and dark
// mode like text does. A color prop still works and wins when both are set.
cssInterop(Ionicons, { className: { target: 'style', nativeStyleToProp: { color: true } } });

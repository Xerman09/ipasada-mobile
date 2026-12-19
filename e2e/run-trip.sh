#!/usr/bin/env bash
# One whole trip on two Android emulators against the local, seeded backend:
#   rider goes online → passenger books, cancels, books again → rider accepts, enters the PIN,
#   drops off, finishes → passenger rates.
#
# Needs: Maestro (https://maestro.mobile.dev), adb, two running emulators with the debug builds of
# both apps installed, the backend on the address the apps were built with, and the itrike-mysql
# container (the script reads the trip's boarding PIN from the database, as the driver would
# hear it from the passenger).
#
#   PASSENGER_DEVICE=emulator-5554 RIDER_DEVICE=emulator-5556 e2e/run-trip.sh
#
# Defaults match the demo data (php artisan db:seed --class=DemoDataSeeder). Every demo account
# uses DEMO_ACCOUNT_PASSWORD, read from ../itrike-backend/.env unless already set.
set -euo pipefail
cd "$(dirname "$0")"

PASSENGER_DEVICE="${PASSENGER_DEVICE:-emulator-5554}"
RIDER_DEVICE="${RIDER_DEVICE:-emulator-5556}"
PASSENGER_PHONE="${PASSENGER_PHONE:-+639170000112}"
RIDER_PHONE="${RIDER_PHONE:-+639170000100}"
TERMINAL="${TERMINAL:-Poblacion Public Market Terminal}"
DB="${DB:-itrike_db}"

if [ -z "${DEMO_ACCOUNT_PASSWORD:-}" ]; then
  DEMO_ACCOUNT_PASSWORD="$(grep -E '^DEMO_ACCOUNT_PASSWORD=' ../../itrike-backend/.env | cut -d= -f2- | tr -d '"\r')"
fi
[ -n "$DEMO_ACCOUNT_PASSWORD" ] || { echo "Set DEMO_ACCOUNT_PASSWORD." >&2; exit 1; }

# The container knows its own root password (from the .env next to docker-compose.yml).
sql() { docker exec itrike-mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot "$@"' sh "$DB" -N -B -e "$1" 2>/dev/null; }

# Real GPS fixes (not a mock-location app, which both apps refuse): the rider at the terminal,
# the passenger about 100 m away, inside the same TODA's area.
read -r LAT LNG <<<"$(sql "SELECT ST_Latitude(location), ST_Longitude(location) FROM terminals WHERE name = '${TERMINAL//\'/\'\'}' LIMIT 1")"
[ -n "${LAT:-}" ] || { echo "No terminal named \"$TERMINAL\" in $DB." >&2; exit 1; }
adb -s "$RIDER_DEVICE" emu geo fix "$LNG" "$LAT"
adb -s "$PASSENGER_DEVICE" emu geo fix "$(awk -v v="$LNG" 'BEGIN{print v + 0.0007}')" "$(awk -v v="$LAT" 'BEGIN{print v + 0.0007}')"

echo "1/4 Rider goes online at $TERMINAL"
maestro --device "$RIDER_DEVICE" test -e PHONE="$RIDER_PHONE" -e PASSWORD="$DEMO_ACCOUNT_PASSWORD" \
  -e TERMINAL="$TERMINAL" rider/go-online.yaml

echo "2/4 Passenger books, cancels and books again"
maestro --device "$PASSENGER_DEVICE" test -e PHONE="$PASSENGER_PHONE" -e PASSWORD="$DEMO_ACCOUNT_PASSWORD" \
  passenger/book-cancel-rebook.yaml

PIN="$(sql "SELECT b.boarding_pin FROM bookings b JOIN users u ON u.id = b.passenger_id
  WHERE u.phone_number = '$PASSENGER_PHONE' ORDER BY b.created_at DESC LIMIT 1")"
[[ "$PIN" =~ ^[0-9]{4}$ ]] || { echo "Could not read the boarding PIN." >&2; exit 1; }

echo "3/4 Rider accepts, enters the PIN, drops off and finishes"
maestro --device "$RIDER_DEVICE" test -e PIN1="${PIN:0:1}" -e PIN2="${PIN:1:1}" -e PIN3="${PIN:2:1}" -e PIN4="${PIN:3:1}" \
  rider/accept-and-drive.yaml

echo "4/4 Passenger rates the ride"
maestro --device "$PASSENGER_DEVICE" test passenger/rate.yaml

echo "Trip flow passed."

import { isAxiosError } from 'axios';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { getConfig } from '../config';
import { authErrorMessage, useAuthStore } from '../stores/authStore';
import { normalizePhone } from '../ui/LoginScreen';
import { AuthScaffold, Choice, ErrorBox, Field, isStrongPassword, PasswordStrength, PrimaryButton, Section, TextLink } from './AuthScaffold';
import { useSignupStore } from './signupStore';

/** A real calendar date written YYYY-MM-DD, or null. */
function parseDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  // Rejects dates like 2028-02-30 that JavaScript would roll over into March.
  return date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d ? date : null;
}

function today(): Date {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
}

/** True for a real date written YYYY-MM-DD that is after today. */
export function isFutureDate(value: string): boolean {
  const date = parseDate(value);
  return !!date && date > today();
}

/** True for a real birthday written YYYY-MM-DD: before today and after 1900. */
export function isBirthday(value: string): boolean {
  const date = parseDate(value);
  return !!date && date < today() && date.getFullYear() > 1900;
}

/** Letters (Ñ and accents included), spaces, periods, apostrophes and hyphens. Matches the server. */
const isName = (v: string) => v.trim().length >= 1 && !/[0-9_!@#$%^&*()+=[\]{};:"\\|,<>/?~`]/.test(v);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const isMobile = (v: string) => /^\+639\d{9}$/.test(normalizePhone(v));

/** Last sign-up step: name, password, and the passenger's or driver's own details. */
export function DetailsScreen() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const { phone, code, privacyAccepted, termsAccepted, set, reset } = useSignupStore();
  const driver = getConfig().allowedRole === 'DRIVER';

  const [first, setFirst] = useState('');
  const [middle, setMiddle] = useState('');
  const [last, setLast] = useState('');
  // Passengers
  const [birthday, setBirthday] = useState('');
  const [sex, setSex] = useState<'MALE' | 'FEMALE' | null>(null);
  const [email, setEmail] = useState('');
  const [street, setStreet] = useState('');
  const [barangay, setBarangay] = useState('');
  const [city, setCity] = useState('');
  const [contactName, setContactName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  // Drivers
  const [license, setLicense] = useState('');
  const [expiry, setExpiry] = useState('');
  // Everyone
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountExists, setAccountExists] = useState(false);

  const namesOk = isName(first) && isName(last) && (middle.trim() === '' || isName(middle));
  const contactIsOwn = isMobile(contactPhone) && normalizePhone(contactPhone) === phone;
  const passengerOk =
    driver ||
    (isBirthday(birthday) &&
      !!sex &&
      (email.trim() === '' || isEmail(email)) &&
      barangay.trim() !== '' &&
      city.trim() !== '' &&
      contactName.trim() !== '' &&
      relationship.trim() !== '' &&
      isMobile(contactPhone) &&
      !contactIsOwn);
  const licenseOk = !driver || (/^[A-Za-z0-9-]{5,50}$/.test(license.trim()) && isFutureDate(expiry));
  const passwordOk = isStrongPassword(password) && confirm === password;
  const canSubmit = namesOk && passengerOk && licenseOk && passwordOk && privacyAccepted && termsAccepted;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await register({
        phone_number: phone,
        otp: code,
        first_name: first.trim(),
        middle_name: middle.trim() || undefined,
        last_name: last.trim(),
        password,
        password_confirmation: confirm,
        ...(driver
          ? { license_number: license.trim().toUpperCase(), license_expiration_date: expiry }
          : {
              birth_date: birthday,
              sex: sex ?? undefined,
              email: email.trim() || undefined,
              address_street: street.trim() || undefined,
              address_barangay: barangay.trim(),
              address_city: city.trim(),
              emergency_contact_name: contactName.trim(),
              emergency_contact_relationship: relationship.trim(),
              emergency_contact_phone: normalizePhone(contactPhone),
            }),
      });
      reset(); // signed in: the app switches to the signed-in screens
    } catch (e) {
      const errors = isAxiosError(e) ? (e.response?.data as { errors?: Record<string, string[]> })?.errors : undefined;
      if (errors?.otp) {
        // Wrong or expired code: back to the code screen to get a new one.
        set({ codeError: errors.otp[0] });
        router.dismissTo('/otp');
        return;
      }
      // Number already registered (e.g. an earlier attempt went through but timed out): offer sign-in.
      setAccountExists(!!errors?.phone_number);
      setError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const nameHint = (v: string) => (v !== '' && !isName(v) ? 'Use letters only.' : undefined);

  return (
    <AuthScaffold
      title={driver ? 'Driver details' : 'About you'}
      subtitle={driver ? 'Use your name exactly as printed on your LTO driver’s license.' : 'Your driver sees your first name. The rest stays private.'}
    >
      <Section title="Your name">
        <Field
          label="First name"
          value={first}
          onChangeText={setFirst}
          placeholder="Juan"
          autoComplete="given-name"
          textContentType="givenName"
          hint={nameHint(first)}
        />
        <Field
          label="Middle name (optional)"
          value={middle}
          onChangeText={setMiddle}
          placeholder="Santos"
          autoComplete="additional-name"
          textContentType="middleName"
          hint={nameHint(middle)}
        />
        <Field
          label="Last name"
          value={last}
          onChangeText={setLast}
          placeholder="Dela Cruz"
          autoComplete="family-name"
          textContentType="familyName"
          hint={nameHint(last)}
        />
      </Section>

      {!driver && (
        <>
          <Section title="Personal details">
            <Field
              label="Birthday"
              value={birthday}
              onChangeText={setBirthday}
              placeholder="YYYY-MM-DD"
              keyboardType="numbers-and-punctuation"
              autoComplete="birthdate-full"
              maxLength={10}
              hint={birthday.length === 10 && !isBirthday(birthday) ? 'Enter a real date in the past, for example 1995-08-21.' : 'For example 1995-08-21.'}
            />
            <Choice
              label="Sex"
              value={sex}
              onChange={setSex}
              options={[
                { value: 'FEMALE', label: 'Female' },
                { value: 'MALE', label: 'Male' },
              ]}
            />
            <Field
              label="Email (optional)"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              hint={email.trim() !== '' && !isEmail(email) ? 'Check the email address.' : 'For ride receipts and account recovery.'}
            />
          </Section>

          <Section title="Home address">
            <Field
              label="House no. and street (optional)"
              value={street}
              onChangeText={setStreet}
              placeholder="12 Rizal St."
              autoComplete="street-address"
              textContentType="streetAddressLine1"
            />
            <Field label="Barangay" value={barangay} onChangeText={setBarangay} placeholder="Poblacion" />
            <Field
              label="City or municipality"
              value={city}
              onChangeText={setCity}
              placeholder="Lipa City"
              autoComplete="postal-address-locality"
              textContentType="addressCity"
            />
          </Section>

          <Section title="Emergency contact" hint="We text them a live link to your ride if you press SOS.">
            <Field label="Name" value={contactName} onChangeText={setContactName} placeholder="Maria Dela Cruz" autoComplete="off" />
            <Field label="Relationship" value={relationship} onChangeText={setRelationship} placeholder="Mother, spouse, friend…" />
            <Field
              label="Mobile number"
              value={contactPhone}
              onChangeText={setContactPhone}
              placeholder="0917 123 4567"
              keyboardType="phone-pad"
              autoComplete="off"
              hint={
                contactIsOwn
                  ? 'Add someone else’s number, not your own.'
                  : contactPhone !== '' && !isMobile(contactPhone)
                    ? 'Use a Philippine mobile number, for example 0917 123 4567.'
                    : undefined
              }
            />
          </Section>
        </>
      )}

      {driver && (
        <Section title="Driver’s license">
          <Field
            label="License number"
            value={license}
            onChangeText={(v) => setLicense(v.toUpperCase())}
            placeholder="N01-23-456789"
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <Field
            label="Expiry date"
            value={expiry}
            onChangeText={setExpiry}
            placeholder="YYYY-MM-DD"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            hint={
              expiry.length === 10 && !isFutureDate(expiry)
                ? 'Enter a valid date after today, for example 2028-06-30.'
                : 'As printed on your license, for example 2028-06-30.'
            }
          />
        </Section>
      )}

      <Section title="Password" hint="You sign in with your number and this password. On a new phone we also text you a code.">
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder="Create a password"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <PasswordStrength password={password} />
        <Field
          label="Confirm password"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Type it again"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          hint={confirm !== '' && confirm !== password ? 'The two passwords do not match.' : undefined}
        />
      </Section>

      <ErrorBox message={error} />
      {accountExists ? (
        <TextLink
          label="Go to sign in"
          onPress={() => {
            reset();
            router.dismissTo('/sign-in');
          }}
        />
      ) : (
        <PrimaryButton label="Create account" busyLabel="Creating account" onPress={submit} disabled={!canSubmit} busy={busy} />
      )}
    </AuthScaffold>
  );
}

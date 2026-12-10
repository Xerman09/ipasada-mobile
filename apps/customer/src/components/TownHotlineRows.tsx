import { callNumber, useMyTown } from '@itrike/shared';
import { Linking } from 'react-native';

import { useTl } from '../i18n';
import { Row, Section } from './account/AccountUI';

const useTown = () => useMyTown({ useLocation: true }).data;

/**
 * Phase 35.3: rows to call or email the user's town, shown on the Safety and Help screens.
 * Nothing shows until the town is known and has a hotline or email.
 */
export function TownHotlineRows({ last = false }: { last?: boolean }) {
  const tl = useTl();
  const town = useTown();
  if (!town || (!town.hotline_phone && !town.support_email)) return null;
  const phone = town.hotline_phone;
  const email = town.support_email;

  return (
    <>
      {phone ? (
        <Row
          icon="call-outline"
          title={tl('Call the {town} hotline', { town: town.name })}
          subtitle={phone}
          onPress={() => callNumber(phone)}
          last={last && !email}
        />
      ) : null}
      {email ? (
        <Row
          icon="mail-outline"
          title={tl('Email {town} support', { town: town.name })}
          subtitle={email}
          onPress={() => void Linking.openURL(`mailto:${email}`).catch(() => undefined)}
          last={last}
        />
      ) : null}
    </>
  );
}

/** The same rows in their own section, for screens without a help list. */
export function TownHotlineSection() {
  const tl = useTl();
  const town = useTown();
  if (!town || (!town.hotline_phone && !town.support_email)) return null;
  return (
    <Section title={tl('Your town')}>
      <TownHotlineRows last />
    </Section>
  );
}

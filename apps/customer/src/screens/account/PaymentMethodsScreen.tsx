import { AccountPage, Badge, Row, Section, SoonNote } from '../../components/account/AccountUI';

/**
 * Cash, GCash and Maya are picked per ride on the fare sheet (BookingRequest.payment_method).
 * There is no saved wallet or default method on the backend yet, so nothing here is editable.
 */
export function PaymentMethodsScreen() {
  return (
    <AccountPage>
      <Section title="Pay for rides with" footer="Choose how to pay each time you book, on the fare screen.">
        <Row icon="cash-outline" title="Cash" subtitle="Pay your driver when you arrive" right={<Badge label="Default" tone="emerald" />} />
        <Row icon="phone-portrait-outline" title="GCash" subtitle="Prepay when you book" />
        <Row icon="card-outline" title="Maya" subtitle="Prepay when you book" last />
      </Section>

      <SoonNote>Linking your GCash or Maya account and choosing a default payment method are coming soon.</SoonNote>
    </AccountPage>
  );
}

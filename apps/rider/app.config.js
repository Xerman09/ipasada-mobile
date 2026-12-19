// Adds build-time settings on top of app.json. Android cleartext (plain HTTP) is allowed only
// for builds that talk to an http dev server; see scripts/network-policy.js (VULN-005).
// Builds that talk to the production server pin its CA keys; see scripts/cert-pinning.js (VULN-021).
// Android backups and phone-to-phone transfers skip the app's data; see scripts/no-backup.js (VULN-023).
const { withNetworkPolicy } = require('../../scripts/network-policy');
const { withCertPinning } = require('../../scripts/cert-pinning');
const { withNoBackup } = require('../../scripts/no-backup');

module.exports = ({ config }) => withNoBackup(withCertPinning(withNetworkPolicy(config)));

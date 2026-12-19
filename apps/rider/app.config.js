// Adds build-time settings on top of app.json. Android cleartext (plain HTTP) is allowed only
// for builds that talk to an http dev server; see scripts/network-policy.js (VULN-005).
const { withNetworkPolicy } = require('../../scripts/network-policy');

module.exports = ({ config }) => withNetworkPolicy(config);

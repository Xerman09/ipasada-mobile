// VULN-021: checks that the live server's certificate chain matches the pins in cert-pinning.js.
// Run it before every release and before changing the server's certificate:
//   node scripts/check-pins.js                 (every pinned host)
//   node scripts/check-pins.js --wrong-pins    (self-test: must report a MISMATCH)
const tls = require('tls');
const crypto = require('crypto');
const { PINNED_HOSTS } = require('./cert-pinning');

function spkiHash(cert) {
  const der = new crypto.X509Certificate(cert.raw).publicKey.export({ type: 'spki', format: 'der' });
  return crypto.createHash('sha256').update(der).digest('base64');
}

function chainOf(host) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port: 443, servername: host }, () => {
      const chain = [];
      let cert = socket.getPeerCertificate(true);
      while (cert && cert.raw && !chain.some((c) => c.fingerprint256 === cert.fingerprint256)) {
        chain.push(cert);
        cert = cert.issuerCertificate;
      }
      socket.end();
      resolve(chain);
    });
    socket.setTimeout(15000, () => socket.destroy(new Error('timed out')));
    socket.on('error', reject);
  });
}

async function main() {
  const wrong = process.argv.includes('--wrong-pins');
  let failed = false;
  for (const [host, realPins] of Object.entries(PINNED_HOSTS)) {
    const pins = wrong ? ['AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='] : realPins;
    const chain = await chainOf(host);
    const matches = chain.filter((c) => pins.includes(spkiHash(c)));
    for (const c of chain) console.log(`  ${pins.includes(spkiHash(c)) ? 'PIN ' : '    '} ${c.subject.CN}  ${spkiHash(c)}`);
    console.log(`${matches.length > 0 ? 'MATCH' : 'MISMATCH'} ${host}`);
    if (matches.length === 0) failed = true;
  }
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 2;
});

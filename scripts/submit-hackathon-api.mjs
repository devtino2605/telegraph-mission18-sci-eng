import { fileURLToPath } from 'node:url';
import { verifyMessage } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { loadRuntimeConfig } from '../src/config.mjs';

export const DEFAULT_ANJOMAN_ACCOUNT = '0x439c3e5c62eEc7F98c485194Ea080F6b21c1C602';

export function buildHackathonSignedMessage({
  action = 'submit',
  track,
  item,
  account = DEFAULT_ANJOMAN_ACCOUNT,
  issuedIso = new Date().toISOString(),
}) {
  if (!['submit', 'edit', 'withdraw', 'list'].includes(action)) {
    throw new Error(`Unsupported action: ${action}`);
  }
  if (action !== 'list' && !['MINER', 'WASM', 'EVAL'].includes(track)) {
    throw new Error(`Unsupported track: ${track}`);
  }
  if (action === 'list') {
    return [
      'Telegraph Hackathon S2P2',
      'Action: list',
      `Account: ${account}`,
      `Issued: ${issuedIso}`,
    ].join('\n');
  }
  if (!item) throw new Error('item (registrationId or eval row hash) is required');
  return [
    'Telegraph Hackathon S2P2',
    `Action: ${action}`,
    `Track: ${track}`,
    `Item: ${item}`,
    `Account: ${account}`,
    `Issued: ${issuedIso}`,
  ].join('\n');
}

export async function signHackathonSubmission({
  privateKey,
  action = 'submit',
  track,
  item,
  account = DEFAULT_ANJOMAN_ACCOUNT,
  issuedIso = new Date().toISOString(),
}) {
  const signer = privateKeyToAccount(privateKey);
  const message = buildHackathonSignedMessage({ action, track, item, account, issuedIso });
  const signature = await signer.signMessage({ message });
  const valid = await verifyMessage({ address: signer.address, message, signature });
  if (!valid) throw new Error('EIP-191 self-verification failed');
  return {
    signerAddress: signer.address,
    account,
    message,
    signature,
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const cfg = loadRuntimeConfig();
  const track = process.env.HACKATHON_TRACK || 'MINER';
  const item = process.env.HACKATHON_ITEM || '';
  const pk = process.env.PRIVATE_KEY || '';
  if (!pk || !item) {
    console.log(
      JSON.stringify(
        {
          ready: true,
          targetAccount: cfg.payoutAccount,
          note: 'Set PRIVATE_KEY, HACKATHON_TRACK (MINER|WASM|EVAL), HACKATHON_ITEM, and TELEGRAPH_BACKEND_URL after initial 1-click wallet sign-in on Anjoman.',
          sampleUnsignedMessage: buildHackathonSignedMessage({
            action: 'submit',
            track: 'WASM',
            item: '0xf8ae9e1453cad2d80ad08a990377c0949183650265151e400d9a54fe080da086',
            account: cfg.payoutAccount,
          }),
        },
        null,
        2
      )
    );
    process.exit(0);
  }
}

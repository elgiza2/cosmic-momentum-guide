/** Operator-only Google Play one-time products. Dry run first; credentials never logged. */
import { SignJWT, importPKCS8 } from 'jose';
import { PLAY_GIFT_CATALOG } from '../src/lib/payments/playCatalog';

const apply = process.argv.includes('--apply');
const activate = process.argv.includes('--activate');
if (!apply) {
  console.log(JSON.stringify({ packageName: 'si.ceyo.app', products: PLAY_GIFT_CATALOG }, null, 2));
} else {
  const raw = process.env['GOOGLE_PLAY_SERVICE_ACCOUNT'];
  if (!raw) throw new Error('Google operator credential required; no products changed');
  const sa = JSON.parse(raw);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/androidpublisher' })
    .setProtectedHeader({ alg: 'RS256' }).setIssuer(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token').setIssuedAt().setExpirationTime('1h')
    .sign(await importPKCS8(sa.private_key, 'RS256'));
  const login = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  if (!login.ok) throw new Error('Google operator authorization failed');
  const { access_token } = await login.json();
  if (!access_token) throw new Error('Google operator authorization unavailable');
  const root = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/si.ceyo.app';
  async function request(path: string, method = 'GET', body?: unknown) {
    const res = await fetch(root + path, {
      method, headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (res.status === 404 && method === 'GET') return null;
    if (!res.ok) {
      const failure = await res.json().catch(() => ({}));
      throw new Error(`Google gift configuration HTTP ${res.status}: ${failure.error?.message || 'request rejected'}; existing products retained`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : {};
  }
  for (const gift of PLAY_GIFT_CATALOG) {
    const path = `/onetimeproducts/${gift.productId}`;
    // Google uses different casing for reads and writes in this API.
    const readPath = `/oneTimeProducts/${gift.productId}`;
    let product = await request(readPath);
    if (!product) {
      const prices = await request('/pricing:convertRegionPrices', 'POST', {
        price: { currencyCode: 'USD', units: String(gift.usd), nanos: 0 },
      });
      const regionalPricingAndAvailabilityConfigs = Object.entries(prices.convertedRegionPrices).map(
        ([regionCode, value]: [string, any]) => ({ regionCode, price: value.price, availability: 'AVAILABLE' }),
      );
      // A rejected regional price creates nothing. Omit unsupported markets, never lower a gift's price.
      for (let attempt = 0; attempt < 200; attempt++) {
        try {
          product = await request(`${path}?${new URLSearchParams({ allowMissing: 'true', updateMask: 'listings,purchaseOptions', 'regionsVersion.version': prices.regionVersion.version })}`, 'PATCH', {
            packageName: 'si.ceyo.app', productId: gift.productId,
            listings: [{ languageCode: 'en-US', title: gift.title, description: `One-time ${gift.title}. Redeem the code for a Ceyo subscription. Does not subscribe the purchaser or renew automatically.` }],
            purchaseOptions: [{ purchaseOptionId: 'gift-card', buyOption: { legacyCompatible: true }, regionalPricingAndAvailabilityConfigs }],
          });
          break;
        } catch (error) {
          const message = error instanceof Error ? error.message : '';
          const region = /HTTP 400:.*Price for ([A-Z]{2}) must be/.exec(message)?.[1];
          const index = regionalPricingAndAvailabilityConfigs.findIndex(r => r.regionCode === region);
          if (!region || index < 0 || region === 'US') throw error;
          regionalPricingAndAvailabilityConfigs.splice(index, 1);
          console.log(`${gift.productId}: ${region} exceeds Google's regional price limit; not sold there`);
        }
      }
      if (!product) throw new Error(`Product creation stopped for ${gift.productId}`);
    }
    const option = product.purchaseOptions?.find((o: any) => o.purchaseOptionId === 'gift-card');
    if (!option?.buyOption) throw new Error(`Existing ${gift.productId} differs; not overwritten`);
    if (activate && option.state !== 'ACTIVE') {
      await request(`/oneTimeProducts/${gift.productId}/purchaseOptions:batchUpdateStates`, 'POST', {
        requests: [{ activatePurchaseOptionRequest: { packageName: 'si.ceyo.app', productId: gift.productId, purchaseOptionId: 'gift-card' } }],
      });
    }
    const verified = await request(readPath);
    const state = verified?.purchaseOptions?.find((o: any) => o.purchaseOptionId === 'gift-card')?.state;
    if (activate && state !== 'ACTIVE') throw new Error(`Activation read-back failed for ${gift.productId}`);
    console.log(`${gift.productId}: ${state}; current product retained`);
  }
}
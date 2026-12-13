import type { Page } from '@playwright/test';

import { open, signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

// Runs on the Chromium projects only (see playwright.config.ts): the virtual authenticator comes
// from the Chrome DevTools Protocol, and WebKit has no equivalent in Playwright.

/** A platform authenticator (like Touch ID) that approves every request automatically. */
async function addVirtualAuthenticator(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}

// The virtual authenticator may answer the background autofill request on its own, which makes
// the button flow nondeterministic. Autofill is covered by unit tests, so turn it off here.
async function disablePasskeyAutofill(page: Page): Promise<void> {
  await page.addInitScript(() => {
    PublicKeyCredential.isConditionalMediationAvailable = () => Promise.resolve(false);
  });
}

const section = (page: Page) => page.getByRole('region', { name: 'Passkeys' });
const passkeys = (page: Page) => section(page).getByRole('list', { name: 'Your passkeys' });

test('adds a passkey, signs in with it, renames and deletes it', async ({ page }, testInfo) => {
  await disablePasskeyAutofill(page);
  await addVirtualAuthenticator(page);
  await signUp(page, 'Dana', uniqueEmail('passkey', testInfo.project.name));

  await page.getByRole('button', { name: 'Add a passkey' }).click();
  await expect(passkeys(page).getByText('Passkey', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');
  await open(page, '/sign-in');
  await page.getByRole('button', { name: 'Sign in with a passkey' }).click();
  await expect(page).toHaveURL('/profile');
  await expect(page.getByRole('navigation', { name: 'Main' }).getByText('Dana')).toBeVisible();

  await section(page).getByRole('button', { name: 'Rename Passkey' }).click();
  const name = section(page).getByRole('textbox', { name: 'Passkey name' });
  await expect(name).toBeFocused();
  await name.fill('Work laptop');
  await section(page).getByRole('button', { name: 'Save' }).click();
  await expect(name).toBeHidden();
  await expect(passkeys(page).getByText('Work laptop', { exact: true })).toBeVisible();

  await section(page).getByRole('button', { name: 'Delete Work laptop' }).click();
  await section(page).getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('You have no passkeys yet.')).toBeVisible();
});

test('shows a clear message when the passkey is not recognized', async ({ page }) => {
  // No passkey is registered on this authenticator for the site.
  await disablePasskeyAutofill(page);
  await addVirtualAuthenticator(page);
  await open(page, '/sign-in');

  await page.getByRole('button', { name: 'Sign in with a passkey' }).click();

  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL('/sign-in');
});

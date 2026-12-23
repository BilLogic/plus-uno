import { button, calls, expect, focus, wait } from '../scripts/lib.mjs';

export const title = 'Enter pressed twice, or held, on Claim certificate starts the LinkedIn share';

export const checks = {
    'Enter pressed twice opens the certificate and stops there': async (open) => {
        const page = await open('home-certificate');
        await button(page, /^Claim certificate/).focus();
        await page.keyboard.press('Enter');
        await wait(page, 180);
        await page.keyboard.press('Enter');
        await wait(page, 300);
        const shared = await calls(page, 'onAddCertificateToLinkedIn');
        expect(!shared.length, 'the second Enter pressed Add to LinkedIn');
    },
    'Enter held opens the certificate and stops there': async (open) => {
        const page = await open('home-certificate');
        await button(page, /^Claim certificate/).focus();
        for (let i = 0; i < 14; i += 1) {
            await page.keyboard.down('Enter');
            await wait(page, 33);
        }
        await page.keyboard.up('Enter');
        const shared = await calls(page, 'onAddCertificateToLinkedIn');
        expect(!shared.length, `Add to LinkedIn ran ${shared.length} times`);
    },
};

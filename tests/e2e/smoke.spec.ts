import { expect, test } from '@playwright/test';

// Each run uses a fresh email so tests never collide.
const unique = () =>
    `e2e.${Date.now()}.${Math.floor(Math.random() * 1e6)}@fugazibyus.test`;
const PASSWORD = 'E2e-Smoke-Test-1!';

test('homepage shows the hero and the AI stats widget', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
        'builds itself',
    );
    await expect(page.getByTestId('ai-stats-widget')).toBeVisible();
    await expect(page.getByText('Spent on AI')).toBeVisible();
});

test('a visitor can register, set their name and log out', async ({ page }) => {
    await page.goto('/?auth=register');

    const modal = page.getByTestId('auth-modal');
    await expect(modal).toBeVisible();
    await modal.getByLabel('Email address').fill(unique());
    await modal.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await modal.getByLabel('Confirm password').fill(PASSWORD);
    await expect(modal.getByTestId('register-user-button')).toHaveText(
        'Create your account',
    );
    await modal.getByRole('button', { name: 'Create your account' }).click();

    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByText('Your account is ready')).toBeVisible();
    await expect(page.getByTestId('user-menu')).toBeVisible();
    await expect(page.getByTestId('open-register')).toHaveCount(0);

    await page.getByLabel('First name').fill('Eve');
    await page.getByLabel('Last name').fill('Tester');
    await page.getByTestId('save-profile').click();
    await expect(page.getByText('Your details have been saved.')).toBeVisible();

    await page.getByTestId('account-logout').click();
    await expect(page.getByText('You have been logged out.')).toBeVisible();
});

test('wrong login details show an error', async ({ page }) => {
    await page.goto('/?auth=login');
    const modal = page.getByTestId('auth-modal');
    await modal.getByLabel('Email address').fill('nobody@fugazibyus.test');
    await modal
        .getByLabel('Password', { exact: true })
        .fill('Not-The-Password-1!');
    await modal.getByTestId('login-button').click();
    await expect(
        modal.getByText('These credentials do not match our records.'),
    ).toBeVisible();
});

test('the contact page shows its heading and title', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'Get in touch',
    );
    await expect(page).toHaveTitle(/^Contact - /);
});

test('the header menu links to the contact page as "Contact"', async ({
    page,
    isMobile,
}) => {
    await page.goto('/');
    if (isMobile) {
        await page.getByRole('button', { name: 'Open menu' }).click();
    }
    const menu = page.getByRole('navigation', {
        name: isMobile ? 'Mobile' : 'Main',
    });
    const contactLink = menu.getByRole('link', {
        name: 'Contact',
        exact: true,
    });
    await expect(contactLink).toHaveText('Contact');
    await expect(menu.getByText('Contact Us')).toHaveCount(0);

    await contactLink.click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(page).toHaveTitle(/^Contact - /);
    await expect(
        page
            .getByRole('navigation', { name: 'Footer' })
            .getByRole('link', { name: 'Contact', exact: true }),
    ).toBeVisible();

    if (!isMobile) {
        // The desktop menu highlights the page you're on.
        await expect(contactLink).toHaveClass(/(^|\s)bg-accent(\s|$)/);
    }
});

test('the header "Sign up" button opens the register modal', async ({
    page,
    isMobile,
}) => {
    await page.goto('/');
    // The desktop buttons sit in the header, the mobile ones in the ☰ menu.
    if (isMobile) {
        await page.getByRole('button', { name: 'Open menu' }).click();
    }
    const menu = isMobile ? page.getByRole('dialog') : page.getByRole('banner');

    await expect(
        menu.getByRole('button', { name: 'Log in', exact: true }),
    ).toBeVisible();
    await expect(
        menu.getByRole('button', { name: 'Register', exact: true }),
    ).toHaveCount(0);

    const signUp = menu.getByRole('button', { name: 'Sign up', exact: true });
    // The icon is decorative, so it's hidden from screen readers.
    await expect(signUp.locator('svg')).toHaveAttribute('aria-hidden', 'true');

    // Sign up is red; Log in keeps its own style.
    await expect(signUp).toHaveAttribute('data-variant', 'destructive');
    await expect(signUp).toHaveClass(/(^|\s)bg-destructive(\s|$)/);
    const logIn = menu.getByRole('button', { name: 'Log in', exact: true });
    await expect(logIn).not.toHaveAttribute('data-variant', 'destructive');
    await expect(logIn).not.toHaveClass(/(^|\s)bg-destructive(\s|$)/);

    await signUp.click();
    const modal = page.getByTestId('auth-modal');
    await expect(modal).toBeVisible();
    await expect(
        modal.getByRole('heading', { name: 'Create your account' }),
    ).toBeVisible();
});

test('the "Log in" buttons are green and open the login modal', async ({
    page,
    isMobile,
}) => {
    await page.goto('/');
    if (isMobile) {
        await page.getByRole('button', { name: 'Open menu' }).click();
    }
    const menu = isMobile ? page.getByRole('dialog') : page.getByRole('banner');

    const logIn = menu.getByRole('button', { name: 'Log in', exact: true });
    await expect(logIn).toHaveAttribute('data-variant', 'success');
    await expect(logIn).toHaveClass(/(^|\s)bg-success(\s|$)/);

    // Sign up keeps its own red style.
    const signUp = menu.getByRole('button', { name: 'Sign up', exact: true });
    await expect(signUp).toHaveAttribute('data-variant', 'destructive');

    await logIn.click();
    const modal = page.getByTestId('auth-modal');
    await expect(modal).toBeVisible();
    const submit = modal.getByTestId('login-button');
    await expect(submit).toHaveText('Log in');
    await expect(submit).toHaveAttribute('data-variant', 'success');
    await expect(submit).toHaveClass(/(^|\s)bg-success(\s|$)/);
});

test('the contact form sends a message', async ({ page }) => {
    await page.goto('/contact');
    await page.getByLabel('Your name').fill('Smoke Test');
    await page.getByLabel('Email address').fill(unique());
    await page.getByLabel('Subject').fill('Smoke test');
    await page.getByLabel('Message').fill('Automated smoke test from CI.');
    await expect(page.getByTestId('contact-submit')).toHaveText('Send');
    await page.getByTestId('contact-submit').click();
    await expect(page.getByText('Your message has been sent')).toBeVisible();
});

test('the contact form marks its required fields', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.getByTestId('required-fields-note')).toHaveText(
        '* Required fields',
    );

    for (const label of ['Your name', 'Email address', 'Subject', 'Message']) {
        // The asterisk is hidden from screen readers, so the accessible name stays exact.
        const field = page.getByRole('textbox', { name: label, exact: true });
        await expect(field).toHaveAttribute('required');
        await expect(
            page.locator(`label[for="${await field.getAttribute('id')}"]`),
        ).toContainText('*');
    }

    await expect(page.locator('label[for="website"]')).not.toContainText('*');
    await expect(page.locator('form').getByTestId('required-mark')).toHaveCount(
        5,
    );

    // The note sits below the fields, on the submit button's row, to its left,
    // and the button stays on the right.
    const form = await page.locator('form').boundingBox();
    const note = await page.getByTestId('required-fields-note').boundingBox();
    const submit = await page.getByTestId('contact-submit').boundingBox();
    const message = await page.getByLabel('Message').boundingBox();
    expect(note!.y).toBeGreaterThan(message!.y + message!.height);
    expect(note!.y + note!.height / 2).toBeGreaterThan(submit!.y);
    expect(note!.y + note!.height / 2).toBeLessThan(submit!.y + submit!.height);
    expect(note!.x).toBeCloseTo(form!.x, 0);
    expect(note!.x + note!.width).toBeLessThan(submit!.x);
    expect(submit!.x + submit!.width).toBeCloseTo(form!.x + form!.width, 0);
});

test('contact FAQ answers open and close by mouse and keyboard', async ({
    page,
}) => {
    await page.goto('/contact');
    const faq = page.getByTestId('contact-faq');
    const questions = faq.getByRole('button');
    await expect(questions).toHaveCount(4);
    for (const question of await questions.all()) {
        await expect(question).toHaveAttribute('aria-expanded', 'false');
    }

    const question = faq.getByRole('button', { name: 'Who reads my message?' });
    const answer = faq.getByText('Real people on the FugaziByUs team.');
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'true');
    await expect(answer).toBeVisible();
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'false');
    await expect(answer).toBeHidden();

    await question.focus();
    await page.keyboard.press('Enter');
    await expect(answer).toBeVisible();
    await page.keyboard.press('Space');
    await expect(answer).toBeHidden();
});

test('the AI workflow section title shows the same icon as the section menu', async ({
    page,
}) => {
    const heading = page.getByRole('heading', { level: 2 });
    const headingIcon = page.getByTestId('section-heading-icon');
    const menuIcon = (id: string) =>
        page.getByTestId(`section-${id}`).locator('svg').innerHTML();

    await page.goto('/ai-workflow#agents');
    await expect(heading).toHaveAccessibleName('Agents');
    await expect(headingIcon).toBeVisible();
    await expect(headingIcon).toHaveAttribute('aria-hidden', 'true');
    expect(await headingIcon.innerHTML()).toBe(await menuIcon('agents'));

    await page.getByTestId('section-faq').click();
    await expect(heading).toHaveAccessibleName('FAQ by role');
    await expect(heading).toBeFocused();
    expect(await headingIcon.innerHTML()).toBe(await menuIcon('faq'));
});

test('the AI workflow "Back to top" button appears after scrolling and works by keyboard', async ({
    page,
}) => {
    await page.goto('/ai-workflow#commands');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(
        'Commands',
    );
    const button = page.getByTestId('back-to-top');
    await expect(button).toBeHidden();

    await page.evaluate(() =>
        window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect(button).toBeVisible();
    await expect(button).toHaveAccessibleName('Back to top');

    // It never sits on top of the section menu.
    const menu = await page
        .getByRole('navigation', { name: 'Handbook sections' })
        .boundingBox();
    const box = await button.boundingBox();
    expect(
        box!.y >= menu!.y + menu!.height || box!.x >= menu!.x + menu!.width,
    ).toBe(true);
    // At the end of the page it rests above the footer instead of covering it.
    const footer = await page.getByRole('contentinfo').boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(footer!.y);

    await button.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(button).toBeHidden();
});

test('the AI workflow "Back to top" button jumps straight up when motion is reduced', async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/ai-workflow#commands');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(
        'Commands',
    );
    await page.evaluate(() =>
        window.scrollTo(0, document.documentElement.scrollHeight),
    );

    await page.getByTestId('back-to-top').click();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

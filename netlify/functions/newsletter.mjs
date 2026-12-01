const endpoint = 'https://script.google.com/macros/s/AKfycbxIxG-7F3QJZMVcykOapSVy42PYNR4AjzaB7aE4TPk-CGdE1nMv5JQ7PAF9ONJkHv8SYQ/exec';

// Common disposable domains from github.com/disposable-email-domains/disposable-email-domains.
const excludedDomains = [
    'dispostable.com', 'grr.la', 'guerrillamail.com', 'guerrillamailblock.com',
    'maildrop.cc', 'mailinator.com', 'sharklasers.com', 'trashmail.com', 'yopmail.com',
    'example.com', 'example.net', 'example.org'
];

export default async function newsletter(request) {
    const reply = (status, message) => {
        const options = { status, headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' } };
        if (request.headers.get('accept')?.includes('text/html')) return new Response(message, options);
        return Response.json({ message }, options);
    };
    if (request.method !== 'POST') return reply(405, 'Use the signup form.');
    const data = new URLSearchParams(await request.text());
    if (!data.get('email') || data.get('email').length > 254 || data.get('consent') !== 'yes' || data.get('website')) {
        return reply(400, 'Please check your email address.');
    }
    const email = data.get('email').trim().toLowerCase();
    if (!/^[a-z0-9.!#$%&'*+\-/=?^_`{|}~]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email)) return reply(400, 'Please check your email address.');
    const domain = email.slice(email.lastIndexOf('@') + 1);
    if (excludedDomains.some(blocked => domain === blocked || domain.endsWith('.' + blocked))) {
        return reply(400, 'Please use a permanent email address.');
    }
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            body: new URLSearchParams({ email, consent: 'yes' }),
            signal: AbortSignal.timeout(15000)
        });
        const page = await response.text();
        if (response.ok && page.includes('Your signup has been received.')) return reply(200, 'Thanks for subscribing!');
        if (response.ok && page.includes('enter a valid email address.')) return reply(400, 'Please check your email address.');
    } catch {
        // A timeout can occur after Google has already saved the address.
    }
    return reply(502, 'Could not confirm your signup. Please try again.');
}

import { getStore } from '@netlify/blobs';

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
        const queue = getStore('newsletter-pending');
        await queue.setJSON(crypto.randomUUID(), { email, consent: 'yes' });
        return reply(202, 'Signup received');
    } catch {
        return reply(503, 'Could not confirm your signup. Please try again.');
    }
}

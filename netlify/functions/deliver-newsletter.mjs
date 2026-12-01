import { getStore } from '@netlify/blobs';

const endpoint = 'https://script.google.com/macros/s/AKfycbxIxG-7F3QJZMVcykOapSVy42PYNR4AjzaB7aE4TPk-CGdE1nMv5JQ7PAF9ONJkHv8SYQ/exec';

export const config = { schedule: '* * * * *' };

export default async function deliverNewsletter() {
    const queue = getStore({ name: 'newsletter-pending', consistency: 'strong' });
    const deadline = Date.now() + 12000;
    for await (const page of queue.list({ paginate: true })) {
        for (const { key } of page.blobs) {
            if (Date.now() >= deadline) return;
            try {
                const signup = await queue.get(key, { type: 'json' });
                if (!signup) continue;
                const response = await fetch(endpoint, {
                    method: 'POST',
                    body: new URLSearchParams(signup),
                    signal: AbortSignal.timeout(10000)
                });
                if (!response.ok || !(await response.text()).includes('Your signup has been received.')) {
                    throw new Error('Unconfirmed delivery');
                }
                await queue.delete(key);
            } catch {
                console.error('Newsletter delivery pending. Will retry on the next run.');
            }
        }
    }
}

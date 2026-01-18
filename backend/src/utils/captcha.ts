const captchaEndpoint =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

if (!process.env.CAPTCHA_KEY) {
  throw new Error('captcha secret key missing');
}

async function verifyCaptcha(token: string) {
  const formData = new FormData();

  formData.append('secret', process.env.CAPTCHA_KEY!);
  formData.append('response', token);

  const res = await fetch(captchaEndpoint, {
    method: 'POST',
    body: formData,
  });

  return await res.json();
}

export { verifyCaptcha };

import Razorpay from 'razorpay';
import QRCode from 'qrcode';
import crypto from 'crypto';

export function getRazorpayClient(mode: 'test' | 'live' = 'test') {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_demo';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret_demo';

  return {
    mode,
    keyId,
    isMock: keyId === 'rzp_test_demo' || !process.env.RAZORPAY_KEY_SECRET,
    client: new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    }),
  };
}

export async function generateUpiQrDataUrl(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  transactionRef: string;
  note?: string;
}): Promise<{ upiUri: string; qrDataUrl: string }> {
  const upiUri = `upi://pay?pa=${encodeURIComponent(params.upiId)}&pn=${encodeURIComponent(
    params.payeeName
  )}&am=${params.amount.toFixed(2)}&cu=INR&tr=${encodeURIComponent(
    params.transactionRef
  )}&tn=${encodeURIComponent(params.note || 'RestroSutra Order Payment')}`;

  const qrDataUrl = await QRCode.toDataURL(upiUri, {
    width: 280,
    margin: 2,
    color: { dark: '#14110F', light: '#FFFDF7' },
  });

  return { upiUri, qrDataUrl };
}

export function verifyRazorpaySignature(rawBody: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

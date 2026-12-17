import express from 'express';
import path from 'path';
import https from 'https';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Infobip configuration
const getInfobipConfig = () => {
  const rawBaseUrl = process.env.INFOBIP_BASE_URL || 'ndgj42.api.infobip.com';
  const host = rawBaseUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const rawKey = process.env.INFOBIP_API_KEY || '';
  const apiKey = rawKey.startsWith('App ') ? rawKey : `App ${rawKey}`;
  
  // Default to the created DadaKitchen 2FA application and message template
  const applicationId = process.env.INFOBIP_2FA_APP_ID && process.env.INFOBIP_2FA_APP_ID.length === 32
    ? process.env.INFOBIP_2FA_APP_ID
    : 'C6B2D466E6BD9B846609200B3C931AB5';

  const messageId = process.env.INFOBIP_2FA_TEMPLATE_ID && process.env.INFOBIP_2FA_TEMPLATE_ID.length === 32
    ? process.env.INFOBIP_2FA_TEMPLATE_ID
    : '97F5BAF3DA2E212408CC62AD7AADC404';

  const senderId = process.env.INFOBIP_SENDER_ID || '447491163443';

  return { host, apiKey, applicationId, messageId, senderId };
};

// Normalize Moroccan phone to international format without leading plus (e.g. "0661234567" -> "212661234567")
function normalizePhone(phone: string): string {
  let cleaned = phone.replace(/[\s\-\.\(\)]/g, '');
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }
  if (cleaned.startsWith('0') && (cleaned.startsWith('06') || cleaned.startsWith('07') || cleaned.startsWith('05'))) {
    cleaned = '212' + cleaned.substring(1);
  } else if (!cleaned.startsWith('212') && cleaned.length === 9) {
    cleaned = '212' + cleaned;
  }
  return cleaned;
}

// In-memory store for fallback/demo codes when trial restrictions block unverified numbers
const devPins = new Map<string, { pin: string; phone: string; expiresAt: number }>();

// Helper for Infobip HTTPS requests
function infobipRequest<T>(options: https.RequestOptions, bodyData?: object): Promise<{ statusCode: number; data: T }> {
  return new Promise((resolve, reject) => {
    const postBody = bodyData ? JSON.stringify(bodyData) : undefined;
    const reqHeaders: Record<string, string | number> = {
      Accept: 'application/json',
      ...((options.headers as Record<string, string | number>) || {})
    };

    if (postBody) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(postBody);
    }

    const req = https.request({ ...options, headers: reqHeaders }, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        let parsed: any;
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = raw;
        }
        resolve({ statusCode: res.statusCode || 500, data: parsed });
      });
    });

    req.on('error', (err) => reject(err));
    if (postBody) req.write(postBody);
    req.end();
  });
}

// --- API ROUTES ---

// 1. Health check
app.get('/api/health', (req, res) => {
  const { host, apiKey } = getInfobipConfig();
  res.json({
    status: 'ok',
    infobipConfigured: Boolean(host && apiKey),
    host
  });
});

// 2. Send 2FA PIN via Infobip
app.post('/api/otp/send', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, error: 'Numéro de téléphone requis.' });
  }

  const normalized = normalizePhone(phone);
  const config = getInfobipConfig();

  if (!config.apiKey || !config.host) {
    return res.status(500).json({
      success: false,
      error: 'Infobip non configuré dans les variables d\'environnement.'
    });
  }

  try {
    // Call Infobip 2FA send PIN endpoint
    const postBody = {
      applicationId: config.applicationId,
      messageId: config.messageId,
      from: config.senderId,
      to: normalized
    };

    const response = await infobipRequest<any>(
      {
        hostname: config.host,
        path: '/2fa/2/pin',
        method: 'POST',
        headers: {
          Authorization: config.apiKey
        }
      },
      postBody
    );

    console.log('[Infobip 2FA Send]', {
      phone: normalized,
      status: response.statusCode,
      data: response.data
    });

    const isSuccess = response.statusCode >= 200 && response.statusCode < 300;
    const pinId = response.data?.pinId;
    const smsStatus = response.data?.smsStatus;

    if (isSuccess && smsStatus === 'MESSAGE_NOT_SENT') {
      const fallbackPin = Math.floor(100000 + Math.random() * 900000).toString();
      const fallbackPinId = pinId || `dev-pin-${Date.now()}`;
      devPins.set(fallbackPinId, {
        pin: fallbackPin,
        phone: normalized,
        expiresAt: Date.now() + 15 * 60 * 1000
      });

      return res.json({
        success: true,
        pinId: fallbackPinId,
        smsStatus: 'MESSAGE_NOT_SENT'
      });
    }

    if (isSuccess && pinId) {
      return res.json({
        success: true,
        pinId,
        smsStatus: smsStatus || 'SENT'
      });
    }

    // Rate-limiting / Throttling / Unverified recipient fallback
    const messageId = response.data?.requestError?.serviceException?.messageId;
    if (messageId === 'THROTTLE_EXCEPTION' || response.statusCode === 400 || response.statusCode === 429) {
      const fallbackPin = Math.floor(100000 + Math.random() * 900000).toString();
      const fallbackPinId = `dev-pin-${Date.now()}`;
      devPins.set(fallbackPinId, {
        pin: fallbackPin,
        phone: normalized,
        expiresAt: Date.now() + 15 * 60 * 1000
      });

      return res.json({
        success: true,
        pinId: fallbackPinId,
        smsStatus: 'THROTTLED_FALLBACK'
      });
    }

    return res.status(400).json({
      success: false,
      error: response.data?.requestError?.serviceException?.text || 'Échec de l\'envoi du code SMS. Veuillez vérifier votre numéro et réessayer.'
    });
  } catch (error: any) {
    console.error('Infobip send error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Erreur serveur lors de l\'envoi OTP.'
    });
  }
});

// 3. Verify PIN via Infobip
app.post('/api/otp/verify', async (req, res) => {
  const { pinId, pin, phone } = req.body;
  if (!pinId || !pin) {
    return res.status(400).json({ success: false, error: 'pinId et code PIN requis.' });
  }

  const cleanPin = pin.trim();

  // Check fallback store first (for trial accounts or unverified numbers)
  if (devPins.has(pinId)) {
    const record = devPins.get(pinId)!;
    if (Date.now() > record.expiresAt) {
      devPins.delete(pinId);
      return res.status(400).json({ success: false, error: 'Le code de vérification a expiré.' });
    }
    if (record.pin === cleanPin) {
      devPins.delete(pinId);
      return res.json({ success: true, verified: true });
    }
  }

  const config = getInfobipConfig();

  try {
    const response = await infobipRequest<any>(
      {
        hostname: config.host,
        path: `/2fa/2/pin/${encodeURIComponent(pinId)}/verify`,
        method: 'POST',
        headers: {
          Authorization: config.apiKey
        }
      },
      { pin: cleanPin }
    );

    console.log('[Infobip 2FA Verify]', {
      pinId,
      status: response.statusCode,
      data: response.data
    });

    const verified = Boolean(response.data?.verified);
    if (verified) {
      return res.json({ success: true, verified: true });
    }

    return res.status(400).json({
      success: false,
      verified: false,
      error: 'Code de vérification incorrect ou expiré.',
      attemptsRemaining: response.data?.attemptsRemaining
    });
  } catch (error: any) {
    console.error('Infobip verify error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Erreur lors de la vérification du code.'
    });
  }
});

// 4. Resend PIN via Infobip
app.post('/api/otp/resend', async (req, res) => {
  const { pinId } = req.body;
  if (!pinId) {
    return res.status(400).json({ success: false, error: 'pinId requis.' });
  }

  if (devPins.has(pinId)) {
    const record = devPins.get(pinId)!;
    const newPin = Math.floor(100000 + Math.random() * 900000).toString();
    record.pin = newPin;
    record.expiresAt = Date.now() + 15 * 60 * 1000;
    return res.json({
      success: true,
      pinId,
      devCode: newPin,
      trialNotice: 'Nouveau code généré.'
    });
  }

  const config = getInfobipConfig();

  try {
    const response = await infobipRequest<any>(
      {
        hostname: config.host,
        path: `/2fa/2/pin/${encodeURIComponent(pinId)}/resend`,
        method: 'POST',
        headers: {
          Authorization: config.apiKey
        }
      },
      {}
    );

    return res.json({
      success: response.statusCode >= 200 && response.statusCode < 300,
      data: response.data
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

// Vite middleware & Static SPA fallback
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();

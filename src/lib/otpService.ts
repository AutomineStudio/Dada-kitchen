/**
 * Infobip OTP Service
 * Communicates with the backend /api/otp routes to send and verify SMS PIN codes
 */

export interface SendOtpResult {
  success: boolean;
  pinId?: string;
  smsStatus?: string;
  error?: string;
}

export interface VerifyOtpResult {
  success: boolean;
  verified: boolean;
  error?: string;
  attemptsRemaining?: number;
}

export async function sendInfobipOtp(phone: string): Promise<SendOtpResult> {
  try {
    const res = await fetch('/api/otp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ phone })
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        success: false,
        error: data.error || 'Erreur lors de l\'envoi du code SMS.'
      };
    }

    return {
      success: true,
      pinId: data.pinId,
      smsStatus: data.smsStatus
    };
  } catch (err: any) {
    console.error('sendInfobipOtp fetch error:', err);
    return {
      success: false,
      error: err.message || 'Impossible de joindre le service de messagerie SMS.'
    };
  }
}

export async function verifyInfobipOtp(pinId: string, pin: string, phone: string): Promise<VerifyOtpResult> {
  try {
    const res = await fetch('/api/otp/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ pinId, pin, phone })
    });

    const data = await res.json();
    if (!res.ok || !data.verified) {
      return {
        success: false,
        verified: false,
        error: data.error || 'Code de vérification incorrect.',
        attemptsRemaining: data.attemptsRemaining
      };
    }

    return {
      success: true,
      verified: true
    };
  } catch (err: any) {
    console.error('verifyInfobipOtp fetch error:', err);
    return {
      success: false,
      verified: false,
      error: err.message || 'Erreur lors de la vérification du code.'
    };
  }
}

export async function resendInfobipOtp(pinId: string): Promise<SendOtpResult> {
  try {
    const res = await fetch('/api/otp/resend', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ pinId })
    });

    const data = await res.json();
    return {
      success: Boolean(data.success),
      pinId: data.pinId || pinId,
      error: data.error
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Erreur lors du renvoi du code.'
    };
  }
}

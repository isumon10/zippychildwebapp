import { useState, useCallback } from 'react';
import {
  AdminAuthUser,
  reissueAdminActivationCode,
  triggerAdminPasswordReset,
} from '../modules/auth/authApi';

export interface IssuedActivationPayload {
  userId: string;
  name: string;
  email: string;
  role: AdminAuthUser['role'];
  activationCode: string;
  activationExpiresAt?: string;
  flowType: 'invite' | 'reissue' | 'reset';
}

export function buildActivationUrl(email: string, activationCode: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/activate?activate=${encodeURIComponent(activationCode)}&email=${encodeURIComponent(email)}`;
}

export function useAdminActivation(token: string | null) {
  const [issuedCredentials, setIssuedCredentials] = useState<IssuedActivationPayload | null>(null);
  const [triggeringId, setTriggeringId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'code' | 'link' | 'message' | null>(null);
  const [activationError, setActivationError] = useState<string | null>(null);

  const presentIssuedCredentials = useCallback(
    (
      user: AdminAuthUser,
      activationCode: string,
      flowType: IssuedActivationPayload['flowType'],
    ) => {
      setIssuedCredentials({
        userId: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        activationCode,
        activationExpiresAt: user.activationExpiresAt,
        flowType,
      });
    },
    [],
  );

  const reissueActivation = useCallback(
    async (admin: AdminAuthUser): Promise<AdminAuthUser | null> => {
      setTriggeringId(admin.id);
      setActivationError(null);
      try {
        const res = await reissueAdminActivationCode(token, admin.id);
        presentIssuedCredentials(res.user, res.activationCode, 'reissue');
        return res.user;
      } catch (err) {
        setActivationError(
          err instanceof Error ? err.message : 'Unable to reissue activation code.',
        );
        return null;
      } finally {
        setTriggeringId(null);
      }
    },
    [token, presentIssuedCredentials],
  );

  const triggerPasswordReset = useCallback(
    async (admin: AdminAuthUser): Promise<AdminAuthUser | null> => {
      setTriggeringId(admin.id);
      setActivationError(null);
      try {
        const res = await triggerAdminPasswordReset(token, admin.id);
        presentIssuedCredentials(res.user, res.activationCode, 'reset');
        return res.user;
      } catch (err) {
        setActivationError(
          err instanceof Error ? err.message : 'Unable to trigger password reset.',
        );
        return null;
      } finally {
        setTriggeringId(null);
      }
    },
    [token, presentIssuedCredentials],
  );

  const copyText = useCallback(
    async (text: string, field: 'code' | 'link' | 'message') => {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
      } catch {
        // ignore clipboard unavailability
      }
    },
    [],
  );

  const dismissCredentials = useCallback(() => {
    setIssuedCredentials(null);
  }, []);

  return {
    issuedCredentials,
    triggeringId,
    copiedField,
    activationError,
    setActivationError,
    presentIssuedCredentials,
    reissueActivation,
    triggerPasswordReset,
    copyText,
    dismissCredentials,
  };
}

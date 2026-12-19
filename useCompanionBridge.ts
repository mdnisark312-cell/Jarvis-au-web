import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CompanionActionType,
  CompanionBridgeStatus,
  CompanionCommandRecord,
} from '../types/jarvis';

export function useCompanionBridge() {
  // Keep bearer token strictly in React memory (never persisted in localStorage)
  const webTokenRef = useRef<string | null>(null);
  const streamAbortRef = useRef<AbortController | null>(null);

  const [status, setStatus] = useState<CompanionBridgeStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamConnected, setStreamConnected] = useState(false);

  const stopStream = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    setStreamConnected(false);
  }, []);

  const connectStream = useCallback(async () => {
    const token = webTokenRef.current;
    if (!token) return;
    stopStream();

    const controller = new AbortController();
    streamAbortRef.current = controller;

    try {
      const res = await fetch('/api/companion/stream', {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        setStreamConnected(false);
        return;
      }

      setStreamConnected(true);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';
        for (const block of parts) {
          const line = block
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const parsed = JSON.parse(line.slice(6)) as CompanionBridgeStatus;
            setStatus(parsed);
          } catch {
            // Ignore malformed keepalive fragment
          }
        }
      }
    } catch {
      // Aborted or temporarily disconnected
    } finally {
      if (streamAbortRef.current === controller) {
        streamAbortRef.current = null;
        setStreamConnected(false);
      }
    }
  }, [stopStream]);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  const createPairingCode = useCallback(async (): Promise<CompanionBridgeStatus | null> => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (webTokenRef.current) {
        headers.Authorization = `Bearer ${webTokenRef.current}`;
      }
      const res = await fetch('/api/companion/pair/create', {
        method: 'POST',
        headers,
      });
      const json = (await res.json()) as {
        webToken?: string;
        status?: CompanionBridgeStatus;
        error?: string;
      };
      if (!res.ok || !json.status) {
        setError(json.error || 'Could not generate pairing code.');
        return null;
      }
      if (json.webToken) {
        webTokenRef.current = json.webToken;
      }
      setStatus(json.status);
      void connectStream();
      return json.status;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [connectStream]);

  const sendCommand = useCallback(
    async (
      action: CompanionActionType,
      label: string,
      params: Record<string, unknown> = {}
    ): Promise<{ ok: boolean; command?: CompanionCommandRecord; error?: string }> => {
      const token = webTokenRef.current;
      if (!token) {
        return {
          ok: false,
          error: 'No Android companion phone is paired yet. Generate a pairing code first.',
        };
      }
      setError(null);
      try {
        const res = await fetch('/api/companion/command', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action, label, params }),
        });
        const json = (await res.json()) as {
          command?: CompanionCommandRecord;
          status?: CompanionBridgeStatus;
          error?: string;
        };
        if (json.status) setStatus(json.status);
        if (!res.ok) {
          const msg = json.error || 'Failed to send command to phone.';
          setError(msg);
          return { ok: false, error: msg };
        }
        return { ok: true, command: json.command };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error.';
        setError(msg);
        return { ok: false, error: msg };
      }
    },
    []
  );

  const approveCommand = useCallback(
    async (commandId: string, decision: 'approve' | 'reject'): Promise<boolean> => {
      const token = webTokenRef.current;
      if (!token) return false;
      setError(null);
      try {
        const res = await fetch('/api/companion/approve', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ commandId, decision }),
        });
        const json = (await res.json()) as {
          status?: CompanionBridgeStatus;
          error?: string;
        };
        if (json.status) setStatus(json.status);
        if (!res.ok) {
          setError(json.error || 'Could not update approval.');
          return false;
        }
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Network error.');
        return false;
      }
    },
    []
  );

  const disconnect = useCallback(async () => {
    const token = webTokenRef.current;
    stopStream();
    webTokenRef.current = null;
    setStatus(null);
    setError(null);
    if (!token) return;
    try {
      await fetch('/api/companion/disconnect', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Session already dropped client-side
    }
  }, [stopStream]);

  const refreshStatus = useCallback(async () => {
    const token = webTokenRef.current;
    if (!token) return;
    try {
      const res = await fetch('/api/companion/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        webTokenRef.current = null;
        stopStream();
        setStatus(null);
        return;
      }
      const json = (await res.json()) as { status?: CompanionBridgeStatus };
      if (json.status) setStatus(json.status);
    } catch {
      // Ignore transient refresh failure
    }
  }, [stopStream]);

  return {
    status,
    loading,
    error,
    streamConnected,
    createPairingCode,
    sendCommand,
    approveCommand,
    disconnect,
    refreshStatus,
    isPaired: Boolean(status?.paired),
    isDeviceOnline: Boolean(status?.deviceOnline),
  };
}

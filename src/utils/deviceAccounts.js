// Manages multiple AROVION accounts remembered on the same device

const STORAGE_KEY = "arovion_device_accounts_v1";

export function getDeviceAccounts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDeviceAccount(account) {
  if (!account?.id) return;
  const list = getDeviceAccounts();
  const idx = list.findIndex((a) => a.id === account.id);

  const merged = {
    ...(idx !== -1 ? list[idx] : {}),
    ...account,
    lastUsed: Date.now(),
  };

  if (idx !== -1) {
    list[idx] = merged;
  } else {
    list.push(merged);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function removeDeviceAccount(userId) {
  const next = getDeviceAccounts().filter((a) => a.id !== userId);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

/**
 * Attempts to seamlessly switch to another remembered account on this device.
 * Returns { ok: true } if switched, or { ok: false, reason } if re-login is needed.
 */
export async function switchToDeviceAccount(supabase, targetAccount) {
  if (!targetAccount?.access_token || !targetAccount?.refresh_token) {
    return { ok: false, reason: "Session expired. Please log in again." };
  }

  try {
    const { data, error } = await supabase.auth.setSession({
      access_token: targetAccount.access_token,
      refresh_token: targetAccount.refresh_token,
    });

    if (error || !data?.session) {
      return { ok: false, reason: error?.message || "Session expired." };
    }

    // Save the freshly rotated tokens back to device storage
    saveDeviceAccount({
      ...targetAccount,
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });

    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err.message || "Could not switch account." };
  }
}
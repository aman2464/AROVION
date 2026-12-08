import { supabase } from "../supabaseClient";

export function getLocalTodayIso() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().split("T")[0];
}

export async function fetchTodayWaterCount(userId) {
  if (!userId) return 0;
  const localToday = getLocalTodayIso();

  const { data, error } = await supabase
    .from("water_logs")
    .select("glasses, logged_date")
    .eq("user_id", userId)
    .eq("logged_date", localToday);

  if (error) {
    console.error("Failed to fetch water logs:", error);
    return 0;
  }

  return Math.max(
    0,
    (data || []).reduce((sum, row) => sum + (Number(row.glasses) || 0), 0)
  );
}

export async function saveTodayWaterCount(userId, nextGlasses) {
  if (!userId) return 0;
  const localToday = getLocalTodayIso();
  const cleanCount = Math.max(0, Math.round(Number(nextGlasses) || 0));

  const { error: delErr } = await supabase
    .from("water_logs")
    .delete()
    .eq("user_id", userId)
    .eq("logged_date", localToday);

  if (delErr) {
    console.error("Failed to clear previous today water log:", delErr);
    throw delErr;
  }

  const { data, error: insErr } = await supabase
    .from("water_logs")
    .insert({
      user_id: userId,
      glasses: cleanCount,
      logged_date: localToday,
    })
    .select("glasses")
    .single();

  if (insErr) {
    console.error("Failed to insert water log:", insErr);
    throw insErr;
  }

  return Math.max(0, Number(data?.glasses ?? cleanCount) || 0);
}
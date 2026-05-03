import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PRAYER_NAMES = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

function getSupabaseClient(req: Request) {
  const authHeader = req.headers.get("Authorization");
  const apiKey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;

  return createClient(supabaseUrl, apiKey!, {
    global: {
      headers: authHeader ? { Authorization: authHeader } : {},
    },
  });
}

// ─── Prayer Times ────────────────────────────────────────
async function getPrayerTimes(city: string, country: string, method: number) {
  const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`;
  const response = await fetch(url);
  const data = await response.json();

  if (data.code !== 200) {
    throw new Error("Aladhan API error");
  }

  const timings = data.data.timings;
  const dateInfo = data.data.date;

  return {
    prayers: {
      Fajr: timings.Fajr || "N/A",
      Sunrise: timings.Sunrise || "N/A",
      Dhuhr: timings.Dhuhr || "N/A",
      Asr: timings.Asr || "N/A",
      Maghrib: timings.Maghrib || "N/A",
      Isha: timings.Isha || "N/A",
    },
    date: dateInfo.readable,
    hijri: dateInfo.hijri.date,
    hijri_month: dateInfo.hijri.month.en,
    city,
    country,
    method,
  };
}

function getNextPrayer(prayerTimes: Record<string, string>) {
  const now = new Date();
  for (const name of PRAYER_NAMES) {
    const timeStr = (prayerTimes[name] || "N/A").split(" ")[0].trim();
    if (timeStr === "N/A") continue;
    const [h, m] = timeStr.split(":").map(Number);
    const prayerDate = new Date(now);
    prayerDate.setHours(h, m, 0, 0);
    if (prayerDate > now) {
      const diff = Math.floor((prayerDate.getTime() - now.getTime()) / 1000);
      return { name, time: timeStr, remaining_seconds: diff };
    }
  }
  const fajrStr = (prayerTimes["Fajr"] || "05:00").split(" ")[0].trim();
  return { name: "Fajr (Tomorrow)", time: fajrStr, remaining_seconds: 0 };
}

// ─── AI Chat ─────────────────────────────────────────────
const SYSTEM_PROMPT = `You are JARVIS, an intelligent AI study assistant for a university student. You help with academics, exam preparation, assignment planning, concept explanations, study strategies, and time management. Be concise, helpful, and proactive. When the user mentions a task or deadline, suggest adding it to their task list. When asked about prayer times, let them know they can check the Prayer tab. Respond in English. Keep responses under 300 words unless detailed explanation is needed. Use bullet points and clear formatting when explaining concepts.`;

async function chatWithAI(message: string, history: Array<{role: string; content: string}>) {
  const geminiKey = Deno.env.get("GEMINI_API_KEY");

  if (geminiKey) {
    const messages = history.slice(-10).map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    messages.push({ role: "user", parts: [{ text: message }] });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: messages,
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        }),
      }
    );

    const data = await response.json();
    if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }
    throw new Error(data.error?.message || "Gemini API error");
  }

  return "AI chat requires a GEMINI_API_KEY to be configured. Please add it in the edge function secrets. For now, I can help you with tasks, prayers, and scheduling!";
}

// ─── Route Handler ───────────────────────────────────────
serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname.replace("/jarvis-api", "").replace("/functions/v1/jarvis-api", "");
    const supabase = getSupabaseClient(req);

    // ─── Chat ──────────────────────────────────────────
    if (path === "/chat" && req.method === "POST") {
      const body = await req.json();
      if (!body.message) {
        return Response.json({ error: "Message is required." }, { status: 400, headers: corsHeaders });
      }
      const history = (body.history || []).map((m: Record<string, string>) => ({
        role: m.role || "user",
        content: m.parts || m.text || "",
      }));
      const response = await chatWithAI(body.message, history);
      return Response.json({ response }, { headers: corsHeaders });
    }

    // ─── Prayer Times ─────────────────────────────────
    if (path === "/prayers" && req.method === "GET") {
      const city = url.searchParams.get("city") || "Islamabad";
      const country = url.searchParams.get("country") || "PK";
      const method = parseInt(url.searchParams.get("method") || "2");
      const prayerTimes = await getPrayerTimes(city, country, method);
      const nextPrayer = getNextPrayer(prayerTimes.prayers);
      return Response.json({ prayer_times: prayerTimes, next_prayer: nextPrayer }, { headers: corsHeaders });
    }

    // ─── Prayer Log ───────────────────────────────────
    if (path === "/prayers/log" && req.method === "GET") {
      const dateStr = url.searchParams.get("date") || new Date().toISOString().split("T")[0];
      const { data, error } = await supabase
        .from("prayer_log")
        .select("*")
        .eq("date", dateStr);
      if (error) throw error;
      return Response.json({ log: data || [] }, { headers: corsHeaders });
    }

    if (path === "/prayers/toggle" && req.method === "POST") {
      const body = await req.json();
      if (!body.prayer_name) {
        return Response.json({ error: "prayer_name is required." }, { status: 400, headers: corsHeaders });
      }
      const dateStr = body.date || new Date().toISOString().split("T")[0];

      const { data: existing } = await supabase
        .from("prayer_log")
        .select("*")
        .eq("prayer_name", body.prayer_name)
        .eq("date", dateStr)
        .maybeSingle();

      let completed: boolean;
      if (!existing) {
        const { error } = await supabase
          .from("prayer_log")
          .insert({ prayer_name: body.prayer_name, date: dateStr, completed: true, completed_at: new Date().toISOString() });
        if (error) throw error;
        completed = true;
      } else {
        completed = !existing.completed;
        const { error } = await supabase
          .from("prayer_log")
          .update({ completed, completed_at: completed ? new Date().toISOString() : null })
          .eq("id", existing.id);
        if (error) throw error;
      }

      return Response.json({ prayer_name: body.prayer_name, date: dateStr, completed }, { headers: corsHeaders });
    }

    // ─── Tasks ─────────────────────────────────────────
    if (path === "/tasks" && req.method === "GET") {
      let query = supabase.from("tasks").select("*");
      const category = url.searchParams.get("category");
      const priority = url.searchParams.get("priority");
      const status = url.searchParams.get("status");
      const search = url.searchParams.get("search");

      if (category) query = query.eq("category", category);
      if (priority) query = query.eq("priority", priority);
      if (status) query = query.eq("status", status);
      if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);

      const sort = url.searchParams.get("sort") || "created_at";
      const sortDir = url.searchParams.get("sort_dir") || "DESC";
      query = query.order(sort, { ascending: sortDir === "ASC" });

      const { data, error } = await query;
      if (error) throw error;
      return Response.json({ tasks: data || [] }, { headers: corsHeaders });
    }

    if (path === "/tasks" && req.method === "POST") {
      const body = await req.json();
      if (!body.title?.trim()) {
        return Response.json({ error: "Task title is required." }, { status: 400, headers: corsHeaders });
      }
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          title: body.title.trim(),
          description: body.description || "",
          category: body.category || "other",
          priority: body.priority || "medium",
          due_date: body.due_date || null,
          due_time: body.due_time || null,
          subject: body.subject || "",
          status: "pending",
        })
        .select()
        .single();
      if (error) throw error;
      return Response.json({ task: data }, { status: 201, headers: corsHeaders });
    }

    if (path === "/tasks/today" && req.method === "GET") {
      const today = new Date().toISOString().split("T")[0];
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("due_date", today)
        .order("due_time", { ascending: true });
      if (error) throw error;
      return Response.json({ tasks: data || [] }, { headers: corsHeaders });
    }

    if (path === "/tasks/stats" && req.method === "GET") {
      const { count: total } = await supabase.from("tasks").select("*", { count: "exact", head: true });
      const { count: completed } = await supabase.from("tasks").select("*", { count: "exact", head: true }).eq("status", "completed");
      const { count: pending } = await supabase.from("tasks").select("*", { count: "exact", head: true }).eq("status", "pending");
      const { count: in_progress } = await supabase.from("tasks").select("*", { count: "exact", head: true }).eq("status", "in_progress");

      const today = new Date().toISOString().split("T")[0];
      const { count: overdue } = await supabase.from("tasks").select("*", { count: "exact", head: true }).lt("due_date", today).neq("status", "completed");
      const { count: todayCount } = await supabase.from("tasks").select("*", { count: "exact", head: true }).eq("due_date", today);

      return Response.json({
        stats: { total: total || 0, completed: completed || 0, pending: pending || 0, in_progress: in_progress || 0, overdue: overdue || 0, today: todayCount || 0 },
      }, { headers: corsHeaders });
    }

    // Single task operations
    const taskMatch = path.match(/^\/tasks\/([a-f0-9-]+)$/);
    if (taskMatch) {
      const taskId = taskMatch[1];

      if (req.method === "GET") {
        const { data, error } = await supabase.from("tasks").select("*").eq("id", taskId).maybeSingle();
        if (error) throw error;
        if (!data) return Response.json({ error: "Task not found." }, { status: 404, headers: corsHeaders });
        return Response.json({ task: data }, { headers: corsHeaders });
      }

      if (req.method === "PUT") {
        const body = await req.json();
        const updateData: Record<string, unknown> = {};
        if (body.title !== undefined) updateData.title = body.title;
        if (body.description !== undefined) updateData.description = body.description;
        if (body.category !== undefined) updateData.category = body.category;
        if (body.priority !== undefined) updateData.priority = body.priority;
        if (body.due_date !== undefined) updateData.due_date = body.due_date;
        if (body.due_time !== undefined) updateData.due_time = body.due_time;
        if (body.subject !== undefined) updateData.subject = body.subject;
        if (body.status !== undefined) {
          updateData.status = body.status;
          updateData.completed_at = body.status === "completed" ? new Date().toISOString() : null;
        }

        const { data, error } = await supabase.from("tasks").update(updateData).eq("id", taskId).select().maybeSingle();
        if (error) throw error;
        if (!data) return Response.json({ error: "Task not found." }, { status: 404, headers: corsHeaders });
        return Response.json({ task: data }, { headers: corsHeaders });
      }

      if (req.method === "DELETE") {
        const { error } = await supabase.from("tasks").delete().eq("id", taskId);
        if (error) throw error;
        return Response.json({ message: "Task deleted." }, { headers: corsHeaders });
      }
    }

    // ─── Schedule ──────────────────────────────────────
    if (path === "/schedule/today" && req.method === "GET") {
      const city = url.searchParams.get("city") || "Islamabad";
      const country = url.searchParams.get("country") || "PK";
      const today = new Date().toISOString().split("T")[0];

      const [prayerData, prayerLogData, tasksData] = await Promise.all([
        getPrayerTimes(city, country, 2),
        supabase.from("prayer_log").select("*").eq("date", today),
        supabase.from("tasks").select("*").eq("due_date", today).order("due_time", { ascending: true }),
      ]);

      const prayerLog: Record<string, boolean> = {};
      (prayerLogData.data || []).forEach((l: Record<string, unknown>) => {
        prayerLog[l.prayer_name as string] = l.completed as boolean;
      });

      const schedule: Array<Record<string, unknown>> = [];

      for (const [name, timeStr] of Object.entries(prayerData.prayers)) {
        if (timeStr === "N/A") continue;
        const cleanTime = (timeStr as string).split(" ")[0].trim();
        schedule.push({
          time: cleanTime,
          title: `${name} Prayer`,
          type: "prayer",
          status: prayerLog[name] ? "completed" : "pending",
          sortable: cleanTime,
        });
      }

      for (const task of tasksData.data || []) {
        const t = task.due_time || "";
        schedule.push({
          time: t || "All Day",
          title: task.title,
          type: task.category || "other",
          status: task.status || "pending",
          task_id: task.id,
          priority: task.priority,
          subject: task.subject,
          sortable: t || "99:99",
        });
      }

      schedule.sort((a, b) => (a.sortable as string).localeCompare(b.sortable as string));

      // Suggest study blocks
      const timed = schedule.filter((s) => s.sortable !== "99:99");
      for (let i = 0; i < timed.length - 1; i++) {
        const t1 = (timed[i].sortable as string).split(":").map(Number);
        const t2 = (timed[i + 1].sortable as string).split(":").map(Number);
        const gapMin = (t2[0] * 60 + t2[1]) - (t1[0] * 60 + t1[1]);
        if (gapMin >= 60) {
          const midH = t1[0];
          const midM = t1[1] + 15;
          const midTime = `${midH.toString().padStart(2, "0")}:${(midM % 60).toString().padStart(2, "0")}`;
          schedule.push({
            time: midTime,
            title: `Study Block (${gapMin - 30} min)`,
            type: "suggestion",
            status: "suggested",
            sortable: midTime,
          });
        }
      }

      schedule.sort((a, b) => (a.sortable as string).localeCompare(b.sortable as string));
      schedule.forEach((s) => delete s.sortable);

      return Response.json({ schedule }, { headers: corsHeaders });
    }

    return Response.json({ error: "Not found" }, { status: 404, headers: corsHeaders });
  } catch (err) {
    console.error("Edge function error:", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
});
